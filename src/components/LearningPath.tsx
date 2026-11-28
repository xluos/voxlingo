import React from 'react';
import { AudioLines, Check, Mic, Play, Sparkles, Star } from 'lucide-react';
import { midiToNoteName } from '../audio/pitchDetector';
import { CURRICULUM_UNITS } from '../data/vocalData';
import type { LessonDef, VoiceRangeProfile, VoiceType } from '../types/vocal';
import { MiwuMascot } from './MiwuMascot';
import { LessonNodeIcon } from './VoxIcons';

interface LearningPathProps {
  completedLessonIds: string[];
  voiceType: VoiceType;
  voiceProfile?: VoiceRangeProfile;
  onChangeVoiceType: (v: VoiceType) => void;
  onOpenRangeTest: () => void;
  onStartLesson: (lesson: LessonDef) => void;
}

const STEP_OFFSETS = [0, -56, 48, -36, 52, 0];

export const LearningPath: React.FC<LearningPathProps> = ({
  completedLessonIds,
  voiceType,
  voiceProfile,
  onChangeVoiceType,
  onOpenRangeTest,
  onStartLesson,
}) => {
  // Find first uncompleted lesson to mark as current active jumping node
  const allLessons = CURRICULUM_UNITS.flatMap((u) => u.lessons);
  const nextActiveLessonId =
    allLessons.find((l) => !completedLessonIds.includes(l.id))?.id ?? allLessons[0].id;

  return (
    <div className="mx-auto max-w-[660px] pb-20">
      {/* Welcome & Voice Range Quick Tuner Banner */}
      <div className="duo-card mb-6 bg-white p-4 sm:p-5">
        <MiwuMascot
          mood="happy"
          tag="零基础专属路径"
          message="欢迎来到音语！先选一下你的声部，我会把所有练声曲和共振峰目标自动调到你最轻松的音域～"
          size="sm"
        />
        <div className="mt-4 flex flex-col gap-3 border-t border-[#F0F0F0] pt-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#555555]">
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#DDF4FF] text-[#147DB3]">
                <Mic className="h-3.5 w-3.5 stroke-[2.5]" />
              </span>
              <span>我的声音偏向</span>
              {voiceProfile && (
                <span className="ml-1 rounded-full bg-[#D7FFB8] px-2.5 py-0.5 text-[11px] font-black text-[#468A00]">
                  已实测 {midiToNoteName(voiceProfile.minMidi)}–{midiToNoteName(voiceProfile.maxMidi)} · 起步 {midiToNoteName(voiceProfile.customRootMidi)}
                </span>
              )}
            </span>

            <button
              onClick={onOpenRangeTest}
              className="duo-btn-green inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-black"
            >
              <AudioLines className="h-3.5 w-3.5 stroke-[2.6]" />
              <span>{voiceProfile ? '重新测音域' : '30秒测一测我的音域'}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'female', label: '女声 / 偏高 (C4 起步)' },
                { id: 'alto', label: '中音 / 通用 (G3 起步)' },
                { id: 'male', label: '男声 / 偏低 (C3 起步)' },
              ] as const
            ).map((opt) => {
              const active = voiceType === opt.id && !voiceProfile;
              return (
                <button
                  key={opt.id}
                  onClick={() => onChangeVoiceType(opt.id)}
                  className={`cursor-pointer rounded-xl px-3 py-1.5 text-xs font-extrabold transition-all ${
                    active
                      ? 'duo-btn-blue'
                      : voiceType === opt.id
                      ? 'border-2 border-[#84D8FF] bg-[#F2FAFF] text-[#147DB3]'
                      : 'border-2 border-[#E5E5E5] bg-white text-[#555555] hover:bg-[#F7F7F7]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Duolingo Winding Unit Map */}
      <div className="space-y-8">
        {CURRICULUM_UNITS.map((unit) => {
          const unitDoneCount = unit.lessons.filter((l) =>
            completedLessonIds.includes(l.id)
          ).length;

          return (
            <section key={unit.id} className="relative">
              {/* Unit Header Banner */}
              <div
                className="mb-8 rounded-2xl p-5 text-white shadow-xs"
                style={{
                  backgroundColor: unit.color,
                  borderBottom: `5px solid ${unit.borderColor}`,
                }}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="mb-1 inline-flex items-center gap-1.5 rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-black uppercase tracking-wider">
                      <span>第 {unit.number} 单元</span>
                      <span>·</span>
                      <span>
                        {unitDoneCount}/{unit.lessons.length} 已完成
                      </span>
                    </div>
                    <h2 className="text-xl font-black tracking-tight">{unit.title}</h2>
                    <p className="mt-1 text-sm font-bold text-white/90">{unit.description}</p>
                  </div>
                  <div className="hidden rounded-2xl bg-white/20 px-3 py-2 text-center sm:block">
                    <Sparkles className="mx-auto h-5 w-5 text-white" />
                    <span className="mt-0.5 block text-[11px] font-black">闯关</span>
                  </div>
                </div>
              </div>

              {/* Winding Circular Stepping Stones */}
              <div className="relative flex flex-col items-center gap-7 py-2">
                {unit.lessons.map((lesson, idx) => {
                  const isCompleted = completedLessonIds.includes(lesson.id);
                  const isCurrent = lesson.id === nextActiveLessonId;
                  const offsetX = STEP_OFFSETS[idx % STEP_OFFSETS.length];

                  return (
                    <div
                      key={lesson.id}
                      className="relative flex flex-col items-center"
                      style={{ transform: `translateX(${offsetX}px)` }}
                    >
                      {/* Floating "Start!" Tooltip for Next Active Lesson */}
                      {isCurrent && (
                        <div className="animate-bounce-gentle mb-2.5 rounded-xl border-2 border-[#E5E5E5] bg-white px-3.5 py-1.5 text-xs font-black tracking-wide text-[#58CC02] shadow-sm">
                          开始练习！
                        </div>
                      )}

                      <div className="group relative flex items-center gap-4">
                        {/* Pulsing active ring */}
                        {isCurrent && (
                          <span
                            className="animate-pulse-ring pointer-events-none absolute -inset-2.5 rounded-full border-4"
                            style={{ borderColor: unit.color }}
                          />
                        )}

                        {/* 3D Tactile Round Node */}
                        <button
                          onClick={() => onStartLesson(lesson)}
                          className="relative flex h-20 w-20 cursor-pointer items-center justify-center rounded-full text-white transition-transform duration-100 hover:scale-105 active:translate-y-1"
                          style={{
                            backgroundColor: isCompleted ? '#FFC800' : unit.color,
                            borderBottom: `7px solid ${
                              isCompleted ? '#E5B400' : unit.borderColor
                            }`,
                            boxShadow: '0 4px 0 rgba(0,0,0,0.06)',
                          }}
                          aria-label={lesson.title}
                        >
                          <LessonNodeIcon icon={lesson.icon} completed={isCompleted} />
                          {isCompleted && (
                            <span className="absolute -right-1 -top-1 flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-[#58CC02] text-white shadow">
                              <Check className="h-4 w-4 stroke-[3.5]" />
                            </span>
                          )}
                        </button>

                        {/* Lesson Info Card */}
                        <button
                          onClick={() => onStartLesson(lesson)}
                          className="duo-card max-w-[240px] cursor-pointer px-4 py-2.5 text-left transition-all hover:border-[#1CB0F6] sm:max-w-[290px]"
                        >
                          <div className="mb-1 flex items-center gap-1.5">
                            <span
                              className="rounded-full px-2 py-0.5 text-[10px] font-black"
                              style={{
                                backgroundColor: unit.badgeBg,
                                color: unit.borderColor,
                              }}
                            >
                              {lesson.focusTag}
                            </span>
                            <span className="inline-flex items-center gap-0.5 text-[11px] font-black text-[#E5B400]">
                              <Star className="h-3 w-3 fill-[#FFC800] text-[#FFC800]" />+
                              {lesson.xp} XP
                            </span>
                          </div>
                          <h3 className="text-sm font-black text-[#3C3C3C] group-hover:text-[#1899D6]">
                            {lesson.title}
                          </h3>
                          <p className="mt-0.5 text-xs font-semibold text-[#777777]">
                            {lesson.subtitle}
                          </p>
                          <div className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-black text-[#58CC02]">
                            <Play className="h-3 w-3 fill-current" />
                            <span>{isCompleted ? '再练一遍巩固' : '进入闯关'}</span>
                          </div>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
};
