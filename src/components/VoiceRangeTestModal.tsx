import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  AudioLines,
  CheckCircle2,
  Mic,
  MicOff,
  RotateCcw,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import { midiToNoteName } from '../audio/pitchDetector';
import { soundEngine } from '../audio/pianoSynth';
import { useVocalEngine } from '../audio/useVocalEngine';
import type { VoiceRangeProfile, VoiceType } from '../types/vocal';
import { MiwuMascot } from './MiwuMascot';

interface VoiceRangeTestModalProps {
  initialVoiceType: VoiceType;
  onClose: () => void;
  onApplyProfile: (profile: VoiceRangeProfile) => void;
}

type TestStage = 'comfort' | 'low' | 'high' | 'result';

function classifyVoiceProfile(
  comfortableMidi: number,
  minMidi: number,
  maxMidi: number
): VoiceRangeProfile {
  const safeMin = Math.min(minMidi, comfortableMidi);
  const safeMax = Math.max(maxMidi, comfortableMidi);

  let recommendedVoiceType: VoiceType = 'alto';
  if (comfortableMidi <= 53) {
    recommendedVoiceType = 'male';
  } else if (comfortableMidi >= 60) {
    recommendedVoiceType = 'female';
  }

  // Pick a comfortable starting root for 1-5 / 1-b7 exercises so high notes don't strain beginners
  // Ideally root sits slightly above minMidi (min + 3) and comfortably below max - 7
  const idealFromRange = Math.round(Math.min(comfortableMidi - 1, safeMax - 8));
  const customRootMidi = Math.max(43, Math.min(64, Math.max(safeMin + 2, idealFromRange)));

  return {
    minMidi: safeMin,
    maxMidi: safeMax,
    comfortableMidi,
    customRootMidi,
    recommendedVoiceType,
  };
}

const VOICE_TYPE_LABELS: Record<VoiceType, string> = {
  female: '女声 / 偏高声部',
  alto: '中音 / 通用声部',
  male: '男声 / 偏低声部',
};

export const VoiceRangeTestModal: React.FC<VoiceRangeTestModalProps> = ({
  initialVoiceType,
  onClose,
  onApplyProfile,
}) => {
  const [stage, setStage] = useState<TestStage>('comfort');
  const [comfortSamples, setComfortSamples] = useState<number[]>([]);
  const [lowestMidi, setLowestMidi] = useState<number | null>(null);
  const [highestMidi, setHighestMidi] = useState<number | null>(null);
  const [simActive, setSimActive] = useState(false);

  const stageTargetSimMidi =
    stage === 'comfort' ? 54 : stage === 'low' ? 46 : stage === 'high' ? 65 : 54;

  const { isListening, micError, frame, startMic, stopMic } = useVocalEngine({
    voiceType: initialVoiceType,
    targetMidi: simActive ? stageTargetSimMidi : null,
    targetVowel: 'a',
    simMode: simActive ? 'perfect' : 'off',
  });

  const lastSampleTsRef = useRef(0);

  // Collect stable voiced frames cleanly per stage
  useEffect(() => {
    if (stage === 'result') return;
    if (frame.pitch.status === 'silent' || frame.pitch.midi < 36 || frame.pitch.midi > 84) return;
    if (frame.pitch.clarity < 0.72) return;

    const now = performance.now();
    if (now - lastSampleTsRef.current < 80) return;
    lastSampleTsRef.current = now;

    const rounded = Math.round(frame.pitch.midi);

    if (stage === 'comfort') {
      setComfortSamples((prev) => (prev.length >= 24 ? prev : [...prev, rounded]));
    } else if (stage === 'low') {
      setLowestMidi((prev) => (prev === null ? rounded : Math.min(prev, rounded)));
    } else if (stage === 'high') {
      setHighestMidi((prev) => (prev === null ? rounded : Math.max(prev, rounded)));
    }
  }, [frame, stage]);

  const comfortableMidi = useMemo(() => {
    if (comfortSamples.length === 0) return null;
    const sorted = [...comfortSamples].sort((a, b) => a - b);
    return sorted[Math.floor(sorted.length / 2)];
  }, [comfortSamples]);

  const comfortPct = Math.min(100, Math.round((comfortSamples.length / 18) * 100));

  // Auto-advance from comfort stage once enough clean frames are collected
  useEffect(() => {
    if (stage === 'comfort' && comfortSamples.length >= 18) {
      soundEngine.playSuccessChime();
      const timer = window.setTimeout(() => {
        setStage('low');
      }, 450);
      return () => window.clearTimeout(timer);
    }
  }, [stage, comfortSamples.length]);

  const finalProfile = useMemo(() => {
    if (stage !== 'result') return null;
    const c = comfortableMidi ?? 55;
    const lo = lowestMidi ?? c - 6;
    const hi = highestMidi ?? c + 9;
    return classifyVoiceProfile(c, lo, hi);
  }, [stage, comfortableMidi, lowestMidi, highestMidi]);

  const handleRestart = () => {
    setComfortSamples([]);
    setLowestMidi(null);
    setHighestMidi(null);
    setStage('comfort');
  };

  const handleConfirmLow = () => {
    soundEngine.playSuccessChime();
    setStage('high');
  };

  const handleFinish = () => {
    stopMic();
    setSimActive(false);
    soundEngine.playFanfare();
    setStage('result');
  };

  const stageStepNum = stage === 'comfort' ? 1 : stage === 'low' ? 2 : stage === 'high' ? 3 : 4;
  const liveMidiPct =
    frame.pitch.status === 'silent'
      ? 0
      : Math.max(4, Math.min(98, ((frame.pitch.midi - 38) / (76 - 38)) * 100));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]">
      <div className="duo-card relative w-full max-w-[560px] overflow-hidden bg-white p-5 sm:p-6">
        {/* Header */}
        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#DDF4FF] text-[#147DB3]">
              <AudioLines className="h-5 w-5 stroke-[2.5]" />
            </span>
            <div>
              <h2 className="text-lg font-black text-[#3C3C3C]">30 秒个人音域与声部测试</h2>
              <p className="text-xs font-bold text-[#888888]">
                实测你的舒适区，自动把所有练声曲移到最顺手的调
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              stopMic();
              onClose();
            }}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl text-[#AFAFAF] transition hover:bg-[#F2F2F2] hover:text-[#4B4B4B]"
            aria-label="关闭测试"
          >
            <X className="h-5 w-5 stroke-[2.8]" />
          </button>
        </div>

        {/* 3-Step Indicator Bar */}
        <div className="mb-5 flex items-center gap-2">
          {[
            { num: 1, label: '1. 自然音' },
            { num: 2, label: '2. 最低音' },
            { num: 3, label: '3. 最高音' },
          ].map((s) => {
            const done = stageStepNum > s.num;
            const active = stageStepNum === s.num;
            return (
              <div
                key={s.num}
                className={`flex-1 rounded-xl border-2 px-2.5 py-1.5 text-center text-xs font-black transition ${
                  done
                    ? 'border-[#58CC02] bg-[#D7FFB8] text-[#468A00]'
                    : active
                    ? 'border-[#1CB0F6] bg-[#DDF4FF] text-[#147DB3]'
                    : 'border-[#EFEFEF] bg-[#FAFAFA] text-[#AFAFAF]'
                }`}
              >
                {s.label}
              </div>
            );
          })}
        </div>

        {stage !== 'result' ? (
          <div className="space-y-4">
            {/* Stage Prompt with Miwu */}
            <MiwuMascot
              size="sm"
              mood={frame.pitch.status !== 'silent' ? 'listening' : 'happy'}
              tag={
                stage === 'comfort'
                  ? '第一步 · 找最放松的自然音'
                  : stage === 'low'
                  ? '第二步 · 慢慢滑向最低音'
                  : '第三步 · 轻松唱到舒适最高音'
              }
              message={
                stage === 'comfort'
                  ? '像平时轻松叹气一样发一声「啊 ——」，保持 1.5 秒让我记住你的自然中音！'
                  : stage === 'low'
                  ? '从刚才的声音慢慢往下滑，直到你还能清晰轻松发出的最低音，锁住后点「下一步」！'
                  : '不要扯嗓子硬喊！用轻松的「呜」或「啊」往上滑到舒适最高音，完成后点「生成报告」！'
              }
            />

            {/* Live Pitch Meter Box */}
            <div className="rounded-2xl border-2 border-[#EFEFEF] bg-[#FAFAFA] p-4">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-extrabold text-[#777777]">实时检测音高</span>
                <span className="rounded-xl bg-white px-3 py-1 text-base font-black text-[#3C3C3C] shadow-2xs">
                  {frame.pitch.status === 'silent' ? '--' : frame.pitch.noteName}{' '}
                  <span className="text-xs font-bold text-[#999999]">
                    {frame.pitch.frequency > 0 ? `${Math.round(frame.pitch.frequency)} Hz` : ''}
                  </span>
                </span>
              </div>

              {/* Visual Pitch Range Track (D2 -> E5) */}
              <div className="relative h-5 w-full overflow-hidden rounded-full bg-[#E8E8E8]">
                <div className="absolute inset-y-0 left-[22%] right-[24%] bg-[#D7FFB8]/60" />
                {frame.pitch.status !== 'silent' && (
                  <div
                    className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-[#58CC02] shadow transition-all duration-75"
                    style={{ left: `${liveMidiPct}%` }}
                  />
                )}
              </div>
              <div className="mt-1 flex justify-between text-[10px] font-extrabold text-[#AFAFAF]">
                <span>低音 D2</span>
                <span>中音 C4</span>
                <span>高音 E5</span>
              </div>

              {/* Stage-specific live capture metric */}
              {stage === 'comfort' && (
                <div className="mt-3">
                  <div className="mb-1 flex justify-between text-xs font-extrabold">
                    <span className="text-[#468A00]">自然音采集进度</span>
                    <span className="text-[#468A00]">{comfortPct}%</span>
                  </div>
                  <div className="h-3 w-full overflow-hidden rounded-full bg-[#E5E5E5]">
                    <div
                      className="h-full rounded-full bg-[#58CC02] transition-all duration-100"
                      style={{ width: `${comfortPct}%` }}
                    />
                  </div>
                </div>
              )}

              {stage === 'low' && (
                <div className="mt-3 flex items-center justify-between rounded-xl bg-[#DDF4FF] px-3.5 py-2.5 text-xs font-black text-[#147DB3]">
                  <span className="inline-flex items-center gap-1.5">
                    <ArrowDown className="h-4 w-4" />
                    已锁定舒适最低音
                  </span>
                  <span className="text-base">
                    {lowestMidi !== null ? midiToNoteName(lowestMidi) : '等待发声...'}
                  </span>
                </div>
              )}

              {stage === 'high' && (
                <div className="mt-3 flex items-center justify-between rounded-xl bg-[#F3E5FF] px-3.5 py-2.5 text-xs font-black text-[#8C42C2]">
                  <span className="inline-flex items-center gap-1.5">
                    <ArrowUp className="h-4 w-4" />
                    已锁定舒适最高音
                  </span>
                  <span className="text-base">
                    {highestMidi !== null ? midiToNoteName(highestMidi) : '等待发声...'}
                  </span>
                </div>
              )}
            </div>

            {micError && (
              <div className="rounded-xl border-2 border-[#FF9B9B] bg-[#FFF2F2] px-3 py-2 text-xs font-bold text-[#EA2B2B]">
                {micError}
              </div>
            )}

            {/* Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex flex-wrap items-center gap-2">
                {!isListening ? (
                  <button
                    onClick={() => {
                      setSimActive(false);
                      void startMic();
                    }}
                    className="duo-btn-green inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-black"
                  >
                    <Mic className="h-4 w-4" />
                    <span>开启麦克风测试</span>
                  </button>
                ) : (
                  <button
                    onClick={stopMic}
                    className="duo-btn-orange inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-black"
                  >
                    <MicOff className="h-4 w-4" />
                    <span>暂停麦克风</span>
                  </button>
                )}

                <button
                  onClick={() => {
                    if (isListening) stopMic();
                    setSimActive((v) => !v);
                  }}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-black transition ${
                    simActive
                      ? 'duo-btn-purple'
                      : 'duo-btn-white text-[#777777]'
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>{simActive ? '停止模拟' : '无麦模拟'}</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                {stage === 'low' && (
                  <button
                    onClick={handleConfirmLow}
                    disabled={lowestMidi === null}
                    className="duo-btn-blue cursor-pointer rounded-xl px-4 py-2.5 text-sm font-black disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    下一步：测最高音
                  </button>
                )}
                {stage === 'high' && (
                  <button
                    onClick={handleFinish}
                    disabled={highestMidi === null}
                    className="duo-btn-green cursor-pointer rounded-xl px-4 py-2.5 text-sm font-black disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    生成我的音域报告
                  </button>
                )}
              </div>
            </div>
          </div>
        ) : (
          /* Result View */
          finalProfile && (
            <div className="space-y-4">
              <div className="rounded-2xl border-2 border-[#A5ED6E] bg-[#F3FFE8] p-4 text-center">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-black text-[#468A00] shadow-2xs">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  测试完成 · 推荐声部
                </span>
                <h3 className="mt-2 text-2xl font-black text-[#3C3C3C]">
                  {VOICE_TYPE_LABELS[finalProfile.recommendedVoiceType]}
                </h3>
                <p className="mt-1 text-xs font-bold text-[#4E7A20]">
                  系统已为你定制专属练声起步调：{midiToNoteName(finalProfile.customRootMidi)}，确保每节课都在最舒服的音区内！
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2.5 text-center">
                <div className="rounded-2xl border-2 border-[#DDF4FF] bg-[#F4FBFF] p-3">
                  <span className="text-[11px] font-extrabold text-[#147DB3]">舒适最低音</span>
                  <p className="mt-1 text-xl font-black text-[#3C3C3C]">
                    {midiToNoteName(finalProfile.minMidi)}
                  </p>
                </div>
                <div className="rounded-2xl border-2 border-[#C6F29E] bg-[#F4FFE9] p-3">
                  <span className="text-[11px] font-extrabold text-[#468A00]">自然舒适音</span>
                  <p className="mt-1 text-xl font-black text-[#3C3C3C]">
                    {midiToNoteName(finalProfile.comfortableMidi)}
                  </p>
                </div>
                <div className="rounded-2xl border-2 border-[#E8D0FF] bg-[#FAF5FF] p-3">
                  <span className="text-[11px] font-extrabold text-[#8C42C2]">舒适最高音</span>
                  <p className="mt-1 text-xl font-black text-[#3C3C3C]">
                    {midiToNoteName(finalProfile.maxMidi)}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-2">
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleRestart}
                    className="duo-btn-white inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-black"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>重新测一遍</span>
                  </button>
                  <button
                    onClick={() => soundEngine.playPianoNote(finalProfile.customRootMidi, 1.1, 0.25)}
                    className="duo-btn-white inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-black text-[#147DB3]"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    <span>试听基准音</span>
                  </button>
                </div>

                <button
                  onClick={() => {
                    onApplyProfile(finalProfile);
                    onClose();
                  }}
                  className="duo-btn-green cursor-pointer rounded-xl px-5 py-2.5 text-sm font-black"
                >
                  应用专属音域
                </button>
              </div>
            </div>
          )
        )}
      </div>
    </div>
  );
};
