import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Headphones,
  Heart,
  Mic,
  MicOff,
  Music,
  RotateCcw,
  Sparkles,
  Target,
  Trophy,
  Volume2,
  X,
  Zap,
} from 'lucide-react';
import { getBaseRootMidi, midiToNoteName } from '../audio/pitchDetector';
import { soundEngine } from '../audio/pianoSynth';
import { useVocalEngine } from '../audio/useVocalEngine';
import { VOWEL_GUIDES } from '../data/vocalData';
import type { LessonDef, SimMode, VoiceType } from '../types/vocal';
import { FormantRadar } from './FormantRadar';
import { MiwuMascot } from './MiwuMascot';
import { PitchPianoRoll } from './PitchPianoRoll';
import { VocalTractAnimation } from './VocalTractAnimation';

interface LessonPlayerProps {
  lesson: LessonDef;
  voiceType: VoiceType;
  customRootMidi?: number;
  onExit: () => void;
  onComplete: (lessonId: string, xp: number) => void;
}

export const LessonPlayer: React.FC<LessonPlayerProps> = ({
  lesson,
  voiceType,
  customRootMidi,
  onExit,
  onComplete,
}) => {
  const [stepIdx, setStepIdx] = useState(0);
  const [noteIdx, setNoteIdx] = useState(0);
  const [holdProgress, setHoldProgress] = useState(0); // 0..100 for current note
  const [stepPassed, setStepPassed] = useState(false);
  const [lessonFinished, setLessonFinished] = useState(false);
  const [simMode, setSimMode] = useState<SimMode>('off');
  const [formantSamples, setFormantSamples] = useState<number[]>([]);
  const [stabilitySamples, setStabilitySamples] = useState<number[]>([]);

  const step = lesson.steps[stepIdx];
  const rootMidi = getBaseRootMidi(voiceType, customRootMidi);
  const activeNote = step.notes?.[noteIdx] ?? null;
  const targetMidi = activeNote ? rootMidi + activeNote.semitone : null;
  const activeVowel = activeNote?.vowel ?? step.vowel;
  const toleranceCents = step.toleranceCents ?? 30;

  const { isListening, micError, frame, historyRef, startMic, stopMic, clearHistory } =
    useVocalEngine({
      voiceType,
      customRootMidi,
      targetMidi,
      targetVowel: activeVowel,
      toleranceCents,
      simMode,
    });

  // Track elapsed hold time smoothly
  const lastTickRef = useRef<number>(performance.now());
  const progressRef = useRef<number>(0);

  useEffect(() => {
    progressRef.current = 0;
    setHoldProgress(0);
    setNoteIdx(0);
    setStepPassed(false);
    clearHistory();
    lastTickRef.current = performance.now();
  }, [stepIdx, clearHistory]);

  // Charge progress bar when user hits target pitch (and formant if enabled!)
  useEffect(() => {
    if (step.type === 'intro' || stepPassed || lessonFinished || !activeNote) return;

    const now = performance.now();
    const dt = Math.min(0.12, Math.max(0.01, (now - lastTickRef.current) / 1000));
    lastTickRef.current = now;

    const pitchOk = frame.pitch.status === 'on-pitch';
    const formantOk =
      !step.checkFormant || !frame.formant.valid || frame.formant.targetMatch >= 55;

    if (pitchOk && formantOk) {
      const rate = 100 / Math.max(0.8, activeNote.holdSeconds);
      progressRef.current = Math.min(100, progressRef.current + dt * rate);
      setHoldProgress(Math.round(progressRef.current));

      if (frame.formant.valid) {
        setFormantSamples((prev) =>
          prev.length > 60 ? [...prev.slice(-59), frame.formant.targetMatch] : [...prev, frame.formant.targetMatch]
        );
      }
      if (frame.stability > 0) {
        setStabilitySamples((prev) =>
          prev.length > 60 ? [...prev.slice(-59), frame.stability] : [...prev, frame.stability]
        );
      }

      if (progressRef.current >= 100) {
        soundEngine.playSuccessChime();
        const totalNotes = step.notes?.length ?? 1;
        if (noteIdx + 1 < totalNotes) {
          progressRef.current = 0;
          setHoldProgress(0);
          setNoteIdx((n) => n + 1);
          // Play next note's prompt gently if not using open mic feedback issue
          const nextSpec = step.notes?.[noteIdx + 1];
          if (nextSpec) {
            soundEngine.playPianoNote(rootMidi + nextSpec.semitone, 0.75, 0.2);
          }
        } else {
          setStepPassed(true);
        }
      }
    } else if (progressRef.current > 0) {
      // Gentle decay so beginners aren't harshly reset on a tiny breath flicker
      progressRef.current = Math.max(0, progressRef.current - dt * 16);
      setHoldProgress(Math.round(progressRef.current));
    }
  }, [frame, step, activeNote, noteIdx, stepPassed, lessonFinished, rootMidi]);

  const progressPct = useMemo(() => {
    const base = (stepIdx / lesson.steps.length) * 100;
    const stepContribution = (1 / lesson.steps.length) * 100;
    if (lessonFinished) return 100;
    if (stepPassed || step.type === 'intro') return Math.round(base + stepContribution * 0.5);
    const totalNotes = step.notes?.length ?? 1;
    const noteFrac = (noteIdx + holdProgress / 100) / totalNotes;
    return Math.round(base + stepContribution * noteFrac);
  }, [stepIdx, lesson.steps.length, lessonFinished, stepPassed, step, noteIdx, holdProgress]);

  const handleNextStep = () => {
    soundEngine.playPop();
    if (stepIdx + 1 < lesson.steps.length) {
      setStepIdx((s) => s + 1);
    } else {
      stopMic();
      setSimMode('off');
      soundEngine.playFanfare();
      setLessonFinished(true);
      onComplete(lesson.id, lesson.xp);
    }
  };

  const handlePlayCurrentDemo = () => {
    const m = targetMidi ?? rootMidi;
    soundEngine.playVowelDemo(m, activeVowel, voiceType, 1.3);
  };

  const handlePlaySequence = () => {
    if (!step.notes || step.notes.length === 0) return;
    const midis = step.notes.map((n) => rootMidi + n.semitone);
    soundEngine.playSequencePreview(midis, 550);
  };

  const avgFormant =
    formantSamples.length > 0
      ? Math.round(formantSamples.reduce((a, b) => a + b, 0) / formantSamples.length)
      : 88;
  const avgStability =
    stabilitySamples.length > 0
      ? Math.round(stabilitySamples.reduce((a, b) => a + b, 0) / stabilitySamples.length)
      : 84;

  // Lesson Complete Celebration Screen
  if (lessonFinished) {
    return (
      <div className="mx-auto flex min-h-[82vh] max-w-[640px] flex-col items-center justify-center px-4 py-10 text-center">
        <div className="mb-4 flex h-24 w-24 items-center justify-center rounded-full bg-[#FFF5CC] shadow-sm">
          <Trophy className="h-12 w-12 text-[#FFC800]" />
        </div>
        <MiwuMascot mood="celebrating" size="lg" />
        <h1 className="mt-4 text-3xl font-black text-[#58CC02]">太厉害了！通关完成！</h1>
        <p className="mt-1 text-base font-bold text-[#777777]">
          你完成了《{lesson.title}》，耳朵和口腔肌肉又进步了一大截！
        </p>

        {/* Duolingo-style 3 Stat Cards */}
        <div className="mt-7 grid w-full grid-cols-3 gap-3">
          <div className="rounded-2xl border-2 border-[#FFC800] bg-[#FFFBEB] p-3">
            <span className="text-xs font-black text-[#E5B400]">获得经验</span>
            <p className="mt-1 text-2xl font-black text-[#E58700]">+{lesson.xp} XP</p>
          </div>
          <div className="rounded-2xl border-2 border-[#CE82FF] bg-[#FAF5FF] p-3">
            <span className="text-xs font-black text-[#A568CC]">共振峰口型</span>
            <p className="mt-1 text-2xl font-black text-[#8C42C2]">{avgFormant}%</p>
          </div>
          <div className="rounded-2xl border-2 border-[#58CC02] bg-[#F3FFE8] p-3">
            <span className="text-xs font-black text-[#58A700]">气息稳度</span>
            <p className="mt-1 text-2xl font-black text-[#58A700]">{avgStability}%</p>
          </div>
        </div>

        <div className="duo-card mt-6 w-full p-4 text-left">
          <h3 className="flex items-center gap-1.5 text-sm font-black text-[#3C3C3C]">
            <Award className="h-4 w-4 text-[#58CC02]" />
            <span>咪呜课后小复盘</span>
          </h3>
          <p className="mt-1 text-sm font-bold text-[#555555]">
            {VOWEL_GUIDES[lesson.vowel].proTip}
          </p>
        </div>

        <button
          onClick={onExit}
          className="duo-btn-green mt-8 w-full max-w-xs cursor-pointer rounded-2xl py-3.5 text-base font-black tracking-wide"
        >
          返回学习路径
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-[1040px] flex-col px-4 pb-28 pt-4">
      {/* Top Duolingo Progress Header */}
      <header className="mb-5 flex items-center gap-4">
        <button
          onClick={() => {
            stopMic();
            onExit();
          }}
          className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl text-[#AFAFAF] transition hover:bg-[#F2F2F2] hover:text-[#4B4B4B]"
          aria-label="退出练习"
        >
          <X className="h-6 w-6 stroke-[2.8]" />
        </button>

        {/* Chunky Glossy Progress Bar */}
        <div className="relative h-4 flex-1 overflow-hidden rounded-full bg-[#E5E5E5]">
          <div
            className="relative h-full rounded-full bg-[#58CC02] transition-all duration-300"
            style={{ width: `${Math.max(6, progressPct)}%` }}
          >
            <div className="absolute left-2 right-2 top-1 h-1.5 rounded-full bg-white/30" />
          </div>
        </div>

        <div className="flex items-center gap-1.5 rounded-xl bg-[#FFF0F0] px-3 py-1.5 text-sm font-black text-[#FF4B4B]">
          <Heart className="h-4 w-4 fill-[#FF4B4B]" />
          <span>新手护盾</span>
        </div>
      </header>

      {/* Step Title */}
      <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
        <div>
          <span className="text-xs font-black uppercase tracking-wider text-[#1CB0F6]">
            {lesson.title} · 第 {stepIdx + 1}/{lesson.steps.length} 步
          </span>
          <h1 className="text-xl font-black text-[#3C3C3C] sm:text-2xl">{step.title}</h1>
          <p className="text-sm font-bold text-[#777777]">{step.subtitle}</p>
        </div>

        {/* Audio Reference Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handlePlayCurrentDemo}
            className="duo-btn-blue inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-black"
          >
            <Volume2 className="h-4 w-4" />
            <span>听「{VOWEL_GUIDES[activeVowel].name}」标准示范</span>
          </button>
          {step.notes && step.notes.length > 1 && (
            <button
              onClick={handlePlaySequence}
              className="duo-btn-white inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-black"
            >
              <Music className="h-4 w-4 text-[#CE82FF]" />
              <span>听整条音阶</span>
            </button>
          )}
        </div>
      </div>

      {/* INTRO STEP LAYOUT */}
      {step.type === 'intro' ? (
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="flex flex-col gap-4">
            <MiwuMascot
              mood="happy"
              tag="发声小秘籍"
              message={VOWEL_GUIDES[step.vowel].proTip}
            />
            <div className="space-y-3">
              {step.keyPoints?.map((kp, i) => (
                <div key={i} className="duo-card flex items-start gap-3 p-4">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#D7FFB8] text-sm font-black text-[#58A700]">
                    {i + 1}
                  </span>
                  <div>
                    <h3 className="text-sm font-black text-[#3C3C3C]">{kp.label}</h3>
                    <p className="mt-0.5 text-sm font-semibold text-[#666666]">{kp.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <VocalTractAnimation vowel={step.vowel} />
        </div>
      ) : (
        /* INTERACTIVE SINGING STEP LAYOUT (Top Pitch Roll + Bottom Dual Animations) */
        <div className="space-y-4">
          {/* Note Sequence Stepper + Live Charge Bar */}
          {step.notes && (
            <div className="duo-card flex flex-wrap items-center justify-between gap-3 bg-white px-4 py-3">
              <div className="flex flex-wrap items-center gap-2">
                {step.notes.map((n, idx) => {
                  const done = idx < noteIdx || stepPassed;
                  const active = idx === noteIdx && !stepPassed;
                  const noteName = midiToNoteName(rootMidi + n.semitone);

                  return (
                    <button
                      key={idx}
                      onClick={() =>
                        soundEngine.playVowelDemo(rootMidi + n.semitone, n.vowel, voiceType, 1.0)
                      }
                      className={`flex cursor-pointer items-center gap-1.5 rounded-xl border-2 px-3 py-1.5 text-xs font-black transition-all ${
                        done
                          ? 'border-[#58CC02] bg-[#D7FFB8] text-[#58A700]'
                          : active
                          ? n.isAccidental
                            ? 'scale-105 border-[#CE82FF] bg-[#F3E5FF] text-[#8C42C2] shadow-xs'
                            : 'scale-105 border-[#1CB0F6] bg-[#DDF4FF] text-[#1899D6] shadow-xs'
                          : 'border-[#E5E5E5] bg-[#FAFAFA] text-[#888888]'
                      }`}
                    >
                      {done && <CheckCircle2 className="h-3.5 w-3.5" />}
                      {n.isAccidental && !done && <Zap className="h-3.5 w-3.5 fill-current" />}
                      <span>
                        {n.solfegeLabel} · {n.syllable}
                      </span>
                      <span className="opacity-65">({noteName})</span>
                    </button>
                  );
                })}
              </div>

              {/* Hold Charge Progress Pill */}
              <div className="flex items-center gap-2 min-w-[170px]">
                <span className="text-xs font-black text-[#58A700]">充能</span>
                <div className="h-3.5 flex-1 overflow-hidden rounded-full bg-[#EFEFEF]">
                  <div
                    className="h-full rounded-full bg-[#58CC02] transition-all duration-100"
                    style={{ width: `${stepPassed ? 100 : holdProgress}%` }}
                  />
                </div>
                <span className="w-9 text-right text-xs font-black text-[#3C3C3C]">
                  {stepPassed ? '100%' : `${holdProgress}%`}
                </span>
              </div>
            </div>
          )}

          {/* Specific hint banner for current accidental / vowel note */}
          {activeNote?.hint && !stepPassed && (
            <div
              className={`flex items-center gap-2 rounded-2xl border-2 px-4 py-2 text-xs font-extrabold ${
                activeNote.isAccidental
                  ? 'border-[#CE82FF] bg-[#FAF5FF] text-[#7D32B8]'
                  : 'border-[#84D8FF] bg-[#F0FAFF] text-[#147DB3]'
              }`}
            >
              {activeNote.isAccidental ? (
                <Zap className="h-4 w-4 shrink-0 fill-current text-[#A568CC]" />
              ) : (
                <Target className="h-4 w-4 shrink-0 text-[#1899D6]" />
              )}
              <span>本音要点：{activeNote.hint}</span>
            </div>
          )}

          {/* Mic + Built-in Demo Simulator Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-[#EFEFEF] bg-[#FAFAFA] px-4 py-2.5">
            <div className="flex flex-wrap items-center gap-2">
              {!isListening ? (
                <button
                  onClick={() => {
                    setSimMode('off');
                    void startMic();
                  }}
                  className="duo-btn-green inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-sm font-black"
                >
                  <Mic className="h-4 w-4" />
                  <span>开启麦克风开始唱</span>
                </button>
              ) : (
                <button
                  onClick={stopMic}
                  className="duo-btn-orange inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-sm font-black"
                >
                  <MicOff className="h-4 w-4" />
                  <span>暂停收音</span>
                </button>
              )}

              <button
                onClick={() => {
                  progressRef.current = 0;
                  setHoldProgress(0);
                  clearHistory();
                }}
                className="duo-btn-white inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-extrabold"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>重来本音</span>
              </button>
            </div>

            {/* Handy Simulator Controls for testing animations or mic-less exploration */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#888888]">
                <Sparkles className="h-3.5 w-3.5 text-[#CE82FF]" />
                无麦模拟体验：
              </span>
              {(
                [
                  { id: 'off', label: '关' },
                  { id: 'perfect', label: '精准' },
                  { id: 'flat', label: '偏低' },
                  { id: 'sharp', label: '偏高' },
                  { id: 'wrong-vowel', label: '口型扁' },
                  { id: 'off-pitch', label: '跑调' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  onClick={() => {
                    if (m.id !== 'off' && isListening) stopMic();
                    setSimMode(m.id);
                  }}
                  className={`cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-extrabold transition ${
                    simMode === m.id
                      ? 'bg-[#CE82FF] text-white'
                      : 'border border-[#E5E5E5] bg-white text-[#666666] hover:bg-[#F2F2F2]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {micError && (
            <div className="rounded-xl border-2 border-[#FF9B9B] bg-[#FFF2F2] px-4 py-2 text-xs font-bold text-[#EA2B2B]">
              {micError}
            </div>
          )}

          {/* TOP HALF: Real-time Pitch Piano Roll */}
          <PitchPianoRoll
            pitch={frame.pitch}
            historyRef={historyRef}
            rootMidi={rootMidi}
            targetMidi={targetMidi}
            targetLabel={activeNote?.solfegeLabel}
            targetIsAccidental={activeNote?.isAccidental}
            toleranceCents={toleranceCents}
            height={228}
          />

          {/* Live Miwu Coach Diagnosis Bubble */}
          <MiwuMascot
            mood={stepPassed ? 'celebrating' : frame.diagnosis.mood}
            tag={stepPassed ? '完美通关本步！' : frame.diagnosis.tag}
            message={
              stepPassed
                ? '音高和声音位置都稳稳拿捏啦！点击右下角绿色按钮进入下一步～'
                : frame.diagnosis.tip
            }
            size="sm"
          />

          {/* BOTTOM HALF: Synchronized Vocal Tract Anatomy Animation + Live Formant Radar */}
          <div className="grid gap-4 md:grid-cols-2">
            <VocalTractAnimation vowel={activeVowel} frame={frame} compact />
            <FormantRadar formant={frame.formant} targetVowel={activeVowel} voiceType={voiceType} />
          </div>
        </div>
      )}

      {/* Duolingo Fixed Bottom Action / Feedback Drawer */}
      <div
        className={`fixed bottom-0 left-0 right-0 z-30 border-t-2 px-4 py-4 transition-colors ${
          stepPassed
            ? 'border-[#A5ED6E] bg-[#D7FFB8]'
            : 'border-[#E5E5E5] bg-white'
        }`}
      >
        <div className="mx-auto flex max-w-[1040px] items-center justify-between gap-4">
          {step.type === 'intro' ? (
            <>
              <div className="flex items-center gap-2 text-sm font-extrabold text-[#777777]">
                <Headphones className="h-4 w-4 shrink-0 text-[#1899D6]" />
                <span>建议戴上耳机练习，避免伴奏声串入麦克风哦！</span>
              </div>
              <button
                onClick={handleNextStep}
                className="duo-btn-green cursor-pointer rounded-2xl px-8 py-3 text-base font-black"
              >
                我懂了，开始唱！
              </button>
            </>
          ) : stepPassed ? (
            <>
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-[#58CC02] shadow-xs">
                  <CheckCircle2 className="h-7 w-7 stroke-[2.8]" />
                </div>
                <div>
                  <p className="text-lg font-black text-[#58A700]">太棒了！音准完美命中！</p>
                  <p className="text-xs font-bold text-[#46A302]">
                    肌肉记忆正在形成，继续下一关吧！
                  </p>
                </div>
              </div>
              <button
                onClick={handleNextStep}
                className="duo-btn-green cursor-pointer rounded-2xl px-8 py-3 text-base font-black"
              >
                {stepIdx + 1 < lesson.steps.length ? '继续下一步' : '领取 XP 奖励'}
              </button>
            </>
          ) : (
            <>
              <div className="text-xs font-bold text-[#888888] sm:text-sm">
                保持音高落在绿区（共振峰任务需同时对准口型圈），充能满 100% 自动过关！
              </div>
              <button
                onClick={() => setStepPassed(true)}
                className="duo-btn-white shrink-0 cursor-pointer rounded-2xl px-5 py-2.5 text-xs font-black text-[#777777]"
              >
                先跳过本步
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
