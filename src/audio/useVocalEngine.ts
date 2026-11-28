import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  FormantVowelId,
  SimMode,
  VocalFrame,
  VoiceType,
  VowelId,
} from '../types/vocal';
import {
  estimateFormantsLPC,
  evaluateFormants,
  getScaledVowelTargets,
} from './formantAnalyzer';
import {
  buildPitchReading,
  detectPitchMPM,
  getBaseRootMidi,
  midiToFreq,
} from './pitchDetector';

interface UseVocalEngineOptions {
  voiceType: VoiceType;
  customRootMidi?: number;
  targetMidi: number | null;
  targetVowel: VowelId;
  toleranceCents?: number;
  simMode?: SimMode;
}

const EMPTY_FRAME: VocalFrame = {
  pitch: {
    frequency: 0,
    midi: 0,
    nearestMidi: 0,
    noteName: '--',
    solfege: '--',
    isAccidental: false,
    centsFromNearest: 0,
    centsFromTarget: null,
    clarity: 0,
    rms: 0,
    status: 'silent',
    timestamp: 0,
  },
  formant: {
    f1: 0,
    f2: 0,
    detectedVowel: null,
    targetMatch: 0,
    mouthFeedback: '点击下方麦克风开始发声，或开启「模拟演示」体验实时反馈',
    f1Hint: 'ok',
    f2Hint: 'ok',
    valid: false,
  },
  stability: 0,
  diagnosis: {
    tag: '准备就绪',
    tip: '先听一遍标准音，在心里默唱半秒再轻轻发声～',
    focusArea: 'none',
    mood: 'happy',
  },
};

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

export function useVocalEngine(options: UseVocalEngineOptions) {
  const {
    voiceType,
    customRootMidi,
    targetMidi,
    targetVowel,
    toleranceCents = 28,
    simMode = 'off',
  } = options;

  const [isListening, setIsListening] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [frame, setFrame] = useState<VocalFrame>(EMPTY_FRAME);

  // History ring buffer for smooth 60fps piano roll canvas
  const historyRef = useRef<{ time: number; midi: number; status: VocalFrame['pitch']['status'] }[]>([]);

  // Audio refs
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const bufferRef = useRef<Float32Array<ArrayBuffer> | null>(null);

  // Smoothing filters
  const freqHistRef = useRef<number[]>([]);
  const midiStdHistRef = useRef<number[]>([]);
  const smoothF1Ref = useRef<number>(0);
  const smoothF2Ref = useRef<number>(0);

  // Keep latest options in ref so RAF loop never restarts
  const optsRef = useRef({
    voiceType,
    customRootMidi,
    targetMidi,
    targetVowel,
    toleranceCents,
    simMode,
  });
  optsRef.current = {
    voiceType,
    customRootMidi,
    targetMidi,
    targetVowel,
    toleranceCents,
    simMode,
  };

  const computeDiagnosis = useCallback(
    (
      pitch: VocalFrame['pitch'],
      formant: VocalFrame['formant'],
      stability: number,
      vowel: VowelId
    ): VocalFrame['diagnosis'] => {
      if (pitch.status === 'silent') {
        return {
          tag: '等待发声',
          tip:
            vowel === 'u'
              ? '双唇轻轻聚拢成小竖圆，后槽牙打开，像含着半口温水发「呜」～'
              : '深吸一口气让腰腹微微撑开，对准目标绿线轻轻发声！',
          focusArea: vowel === 'u' ? 'lips' : 'diaphragm',
          mood: 'listening',
        };
      }

      if (pitch.status === 'off-pitch') {
        const diff = pitch.centsFromTarget ?? 0;
        const dirText = diff < 0 ? '太低了，跨过半音啦' : '太高了，跨过半音啦';
        return {
          tag: '跑调预警',
          tip: `你现在唱到了 ${pitch.noteName}（${pitch.solfege}），${dirText}！点一下「示范音」再跟唱吧`,
          focusArea: 'mask',
          mood: 'alert',
        };
      }

      if (pitch.status === 'flat') {
        return {
          tag: `偏低 ${Math.abs(pitch.centsFromTarget ?? pitch.centsFromNearest)} 音分`,
          tip: '音高掉下来一点点！腰腹轻轻向外托住气息，同时把上膛后方「软腭」像半打哈欠一样抬高！',
          focusArea: 'soft-palate',
          mood: 'encouraging',
        };
      }

      if (pitch.status === 'sharp') {
        return {
          tag: `偏高 +${Math.abs(pitch.centsFromTarget ?? pitch.centsFromNearest)} 音分`,
          tip: '稍微有点紧哦！检查下巴和脖子是不是用力了？松开下巴，让喉结安稳落回绿色安全区～',
          focusArea: 'larynx',
          mood: 'encouraging',
        };
      }

      // On-pitch! Now check formant & stability
      if (formant.valid && formant.targetMatch < 65 && ['u', 'o', 'a', 'e', 'i'].includes(vowel)) {
        return {
          tag: '音准棒！再微调口型',
          tip: formant.mouthFeedback,
          focusArea: formant.f2Hint !== 'ok' ? 'lips' : 'tongue',
          mood: 'encouraging',
        };
      }

      if (stability < 55) {
        return {
          tag: '音准对啦！稳住气息',
          tip: '音高已经踩进绿区，试着把气流送得像细水长流一样均匀！',
          focusArea: 'diaphragm',
          mood: 'happy',
        };
      }

      return {
        tag: '精准命中',
        tip:
          formant.valid && formant.targetMatch >= 70
            ? '太棒了！音高精准 + 共振峰口型完美，声音正顺着面罩高位置发射出去！'
            : '非常准！保持住这种轻松稳定的感觉！',
        focusArea: 'mask',
        mood: 'celebrating',
      };
    },
    []
  );

  const stopMic = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      void audioCtxRef.current.close();
      audioCtxRef.current = null;
    }
    analyserRef.current = null;
    setIsListening(false);
    setFrame(EMPTY_FRAME);
  }, []);

  const startLoop = useCallback(
    (isSimOnly: boolean) => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);

      const tick = () => {
        const {
          voiceType: vt,
          customRootMidi: cRoot,
          targetMidi: tMidi,
          targetVowel: tVowel,
          toleranceCents: tol,
          simMode: sim,
        } = optsRef.current;

        const rootMidi = getBaseRootMidi(vt, cRoot);
        const now = performance.now();

        let freq = 0;
        let clarity = 0;
        let rms = 0;
        let f1 = 0;
        let f2 = 0;
        let formantValid = false;

        if (sim !== 'off') {
          // Built-in realistic simulator for mic-less demo & testing
          const baseTarget = tMidi ?? rootMidi;
          const vibrato = Math.sin(now * 0.018) * 0.05; // subtle +-5 cents
          let offsetSemitones = 0;
          if (sim === 'flat') offsetSemitones = -0.38; // -38 cents
          else if (sim === 'sharp') offsetSemitones = 0.36; // +36 cents
          else if (sim === 'off-pitch') offsetSemitones = 1.1; // +110 cents (wrong semitone!)
          else if (sim === 'perfect' || sim === 'wrong-vowel') offsetSemitones = 0.03;

          freq = midiToFreq(baseTarget + offsetSemitones + vibrato);
          clarity = 0.94;
          rms = 0.14 + Math.sin(now * 0.007) * 0.02;

          const targets = getScaledVowelTargets(vt);
          const vKey: FormantVowelId =
            tVowel === 'u' || tVowel === 'o' || tVowel === 'a' || tVowel === 'e' || tVowel === 'i'
              ? tVowel
              : 'u';

          if (sim === 'wrong-vowel') {
            // Simulate singing a flat/spread mouth instead of rounded u (or closed instead of a)
            f1 = vKey === 'a' ? 420 : 540;
            f2 = vKey === 'u' ? 1550 : 880;
          } else {
            f1 = Math.round(targets[vKey].f1 + Math.sin(now * 0.005) * 18);
            f2 = Math.round(targets[vKey].f2 + Math.cos(now * 0.006) * 32);
          }
          formantValid = true;
        } else if (!isSimOnly && analyserRef.current && audioCtxRef.current && bufferRef.current) {
          analyserRef.current.getFloatTimeDomainData(bufferRef.current);
          const raw = detectPitchMPM(bufferRef.current, audioCtxRef.current.sampleRate);
          rms = raw.rms;
          clarity = raw.clarity;

          if (raw.frequency > 0) {
            freqHistRef.current.push(raw.frequency);
            if (freqHistRef.current.length > 4) freqHistRef.current.shift();
            freq = median(freqHistRef.current);

            const lpc = estimateFormantsLPC(bufferRef.current, audioCtxRef.current.sampleRate);
            if (lpc.valid) {
              smoothF1Ref.current =
                smoothF1Ref.current === 0 ? lpc.f1 : smoothF1Ref.current * 0.72 + lpc.f1 * 0.28;
              smoothF2Ref.current =
                smoothF2Ref.current === 0 ? lpc.f2 : smoothF2Ref.current * 0.72 + lpc.f2 * 0.28;
              f1 = Math.round(smoothF1Ref.current);
              f2 = Math.round(smoothF2Ref.current);
              formantValid = true;
            }
          } else {
            freqHistRef.current = [];
            smoothF1Ref.current = 0;
            smoothF2Ref.current = 0;
          }
        }

        const pitch = buildPitchReading(freq, clarity, rms, rootMidi, tMidi, tol);
        const formant = evaluateFormants(f1, f2, formantValid, tVowel, vt);

        // Compute short-term pitch steadiness
        let stability = 0;
        if (pitch.status !== 'silent') {
          midiStdHistRef.current.push(pitch.midi);
          if (midiStdHistRef.current.length > 16) midiStdHistRef.current.shift();
          const mean =
            midiStdHistRef.current.reduce((s, v) => s + v, 0) / midiStdHistRef.current.length;
          const variance =
            midiStdHistRef.current.reduce((s, v) => s + (v - mean) ** 2, 0) /
            midiStdHistRef.current.length;
          const stdCents = Math.sqrt(variance) * 100;
          stability = Math.max(0, Math.min(100, Math.round(100 - stdCents * 1.4)));
        } else {
          midiStdHistRef.current = [];
        }

        // Push to history buffer (keep last 6 seconds)
        historyRef.current.push({
          time: now,
          midi: pitch.status === 'silent' ? -1 : pitch.midi,
          status: pitch.status,
        });
        while (historyRef.current.length > 0 && now - historyRef.current[0].time > 6500) {
          historyRef.current.shift();
        }

        const diagnosis = computeDiagnosis(pitch, formant, stability, tVowel);
        setFrame({ pitch, formant, stability, diagnosis });

        rafRef.current = requestAnimationFrame(tick);
      };

      rafRef.current = requestAnimationFrame(tick);
    },
    [computeDiagnosis]
  );

  const startMic = useCallback(async () => {
    setMicError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: false, // keep sustained singing vowels intact!
          autoGainControl: false,
        },
      });
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 2048;
      analyser.smoothingTimeConstant = 0;
      source.connect(analyser);

      audioCtxRef.current = ctx;
      analyserRef.current = analyser;
      streamRef.current = stream;
      bufferRef.current = new Float32Array(new ArrayBuffer(analyser.fftSize * 4));
      setIsListening(true);
      startLoop(false);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : '无法访问麦克风，请检查浏览器权限，或点击「模拟演示」体验功能。';
      setMicError(`麦克风未开启：${msg}`);
      setIsListening(false);
    }
  }, [startLoop]);

  // Automatically run simulation loop if simMode !== 'off' even without mic
  useEffect(() => {
    if (simMode !== 'off') {
      startLoop(true);
      return () => {
        if (!isListening && rafRef.current !== null) {
          cancelAnimationFrame(rafRef.current);
          rafRef.current = null;
        }
      };
    } else if (!isListening) {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      setFrame(EMPTY_FRAME);
    }
  }, [simMode, isListening, startLoop]);

  useEffect(() => {
    return () => {
      stopMic();
    };
  }, [stopMic]);

  const clearHistory = useCallback(() => {
    historyRef.current = [];
  }, []);

  return {
    isListening,
    micError,
    frame,
    historyRef,
    startMic,
    stopMic,
    clearHistory,
  };
}
