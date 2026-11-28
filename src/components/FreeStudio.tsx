import React, { useState } from 'react';
import { AudioLines, Mic, MicOff, Music2, Sparkles, Volume2 } from 'lucide-react';
import { getBaseRootMidi, isMidiBlackKey, midiToNoteName } from '../audio/pitchDetector';
import { soundEngine } from '../audio/pianoSynth';
import { useVocalEngine } from '../audio/useVocalEngine';
import { VOWEL_GUIDES } from '../data/vocalData';
import type { SimMode, VoiceType, VowelId } from '../types/vocal';
import { FormantRadar } from './FormantRadar';
import { MiwuMascot } from './MiwuMascot';
import { PitchPianoRoll } from './PitchPianoRoll';
import { VocalTractAnimation } from './VocalTractAnimation';

interface FreeStudioProps {
  voiceType: VoiceType;
  customRootMidi?: number;
}

const CHROMATIC_KEYS = [
  { semi: 0, solf: '1', accidental: false },
  { semi: 1, solf: '#1', accidental: true },
  { semi: 2, solf: '2', accidental: false },
  { semi: 3, solf: 'b3', accidental: true },
  { semi: 4, solf: '3', accidental: false },
  { semi: 5, solf: '4', accidental: false },
  { semi: 6, solf: '#4', accidental: true },
  { semi: 7, solf: '5', accidental: false },
  { semi: 8, solf: 'b6', accidental: true },
  { semi: 9, solf: '6', accidental: false },
  { semi: 10, solf: 'b7', accidental: true },
  { semi: 11, solf: '7', accidental: false },
  { semi: 12, solf: 'i', accidental: false },
];

const VOWEL_BUTTONS: VowelId[] = ['u', 'o', 'a', 'e', 'i', 'hum', 'trill'];

export const FreeStudio: React.FC<FreeStudioProps> = ({ voiceType, customRootMidi }) => {
  const rootMidi = getBaseRootMidi(voiceType, customRootMidi);
  const [selectedSemi, setSelectedSemi] = useState<number>(3); // Default b3 so user immediately sees accidental support!
  const [selectedVowel, setSelectedVowel] = useState<VowelId>('u');
  const [simMode, setSimMode] = useState<SimMode>('off');

  const targetMidi = rootMidi + selectedSemi;
  const activeKey = CHROMATIC_KEYS.find((k) => k.semi === selectedSemi) ?? CHROMATIC_KEYS[0];

  const { isListening, micError, frame, historyRef, startMic, stopMic } = useVocalEngine({
    voiceType,
    customRootMidi,
    targetMidi,
    targetVowel: selectedVowel,
    toleranceCents: 25,
    simMode,
  });

  return (
    <div className="mx-auto max-w-[980px] space-y-4 pb-16">
      {/* Studio Header Card */}
      <div className="duo-card bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="rounded-full bg-[#F3E5FF] px-2.5 py-0.5 text-xs font-black text-[#A568CC]">
              自由魔镜 · 实时纠偏
            </span>
            <h1 className="mt-1 text-xl font-black text-[#3C3C3C]">
              点任意白键 / 黑键变音，实时对照音高与口型共振峰
            </h1>
          </div>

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
                <span>开启麦克风</span>
              </button>
            ) : (
              <button
                onClick={stopMic}
                className="duo-btn-orange inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-sm font-black"
              >
                <MicOff className="h-4 w-4" />
                <span>停止收音</span>
              </button>
            )}

            <button
              onClick={() => soundEngine.playVowelDemo(targetMidi, selectedVowel, voiceType, 1.3)}
              className="duo-btn-blue inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-black"
            >
              <Volume2 className="h-4 w-4" />
              <span>听示范 ({midiToNoteName(targetMidi)})</span>
            </button>
          </div>
        </div>

        {/* Interactive Chromatic Keyboard Strip (White + Black Accidental Keys!) */}
        <div className="mt-4">
          <p className="mb-1.5 flex items-center gap-1.5 text-xs font-extrabold text-[#777777]">
            <Music2 className="h-3.5 w-3.5 text-[#A568CC]" />
            <span>
              选择目标音（<span className="text-[#8C42C2]">紫色 = 变音/黑键</span>，点击即刻发声）：
            </span>
          </p>
          <div className="flex flex-wrap gap-1.5">
            {CHROMATIC_KEYS.map((k) => {
              const m = rootMidi + k.semi;
              const isSelected = k.semi === selectedSemi;
              const isBlack = k.accidental || isMidiBlackKey(m);
              return (
                <button
                  key={k.semi}
                  onClick={() => {
                    setSelectedSemi(k.semi);
                    soundEngine.playVowelDemo(m, selectedVowel, voiceType, 0.9);
                  }}
                  className={`flex min-w-[54px] cursor-pointer flex-col items-center rounded-xl border-2 px-2.5 py-1.5 text-xs font-black transition-all active:translate-y-0.5 ${
                    isSelected
                      ? k.accidental
                        ? 'border-[#A568CC] bg-[#CE82FF] text-white shadow-xs'
                        : 'border-[#58A700] bg-[#58CC02] text-white shadow-xs'
                      : isBlack
                      ? 'border-[#3C3C3C] bg-[#4B4B4B] text-[#E9C9FF] hover:bg-[#333333]'
                      : 'border-[#E5E5E5] bg-white text-[#3C3C3C] hover:bg-[#F7F7F7]'
                  }`}
                >
                  <span>{k.solf}</span>
                  <span className="text-[10px] opacity-80">{midiToNoteName(m)}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Target Vowel Selector + Simulator Pills */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#F0F0F0] pt-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[#777777]">
              <AudioLines className="h-3.5 w-3.5 text-[#1899D6]" />
              <span>目标母音：</span>
            </span>
            {VOWEL_BUTTONS.map((v) => (
              <button
                key={v}
                onClick={() => {
                  setSelectedVowel(v);
                  soundEngine.playVowelDemo(targetMidi, v, voiceType, 0.9);
                }}
                className={`cursor-pointer rounded-xl px-3 py-1 text-xs font-black transition ${
                  selectedVowel === v
                    ? 'text-white shadow-xs'
                    : 'border border-[#E5E5E5] bg-white text-[#555555] hover:bg-[#F5F5F5]'
                }`}
                style={
                  selectedVowel === v ? { backgroundColor: VOWEL_GUIDES[v].color } : undefined
                }
              >
                {VOWEL_GUIDES[v].name}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1">
            <Sparkles className="h-3.5 w-3.5 text-[#CE82FF]" />
            <span className="text-[11px] font-extrabold text-[#888888]">模拟测试：</span>
            {(
              [
                { id: 'off', label: '关' },
                { id: 'perfect', label: '精准' },
                { id: 'flat', label: '偏低' },
                { id: 'sharp', label: '偏高' },
                { id: 'wrong-vowel', label: '口型错' },
                { id: 'off-pitch', label: '跑调' },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                onClick={() => {
                  if (m.id !== 'off' && isListening) stopMic();
                  setSimMode(m.id);
                }}
                className={`cursor-pointer rounded-lg px-2 py-1 text-[11px] font-extrabold ${
                  simMode === m.id
                    ? 'bg-[#CE82FF] text-white'
                    : 'bg-[#F2F2F2] text-[#666666] hover:bg-[#E5E5E5]'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {micError && (
        <div className="rounded-xl border-2 border-[#FF9B9B] bg-[#FFF2F2] px-4 py-2 text-xs font-bold text-[#EA2B2B]">
          {micError}
        </div>
      )}

      {/* Top Piano Roll */}
      <PitchPianoRoll
        pitch={frame.pitch}
        historyRef={historyRef}
        rootMidi={rootMidi}
        targetMidi={targetMidi}
        targetLabel={`${activeKey.solf} (${midiToNoteName(targetMidi)})`}
        targetIsAccidental={activeKey.accidental}
        toleranceCents={25}
        height={235}
      />

      {/* Coach Feedback */}
      <MiwuMascot
        mood={frame.diagnosis.mood}
        tag={frame.diagnosis.tag}
        message={frame.diagnosis.tip}
        size="sm"
      />

      {/* Bottom Synchronized Animations */}
      <div className="grid gap-4 md:grid-cols-2">
        <VocalTractAnimation vowel={selectedVowel} frame={frame} />
        <FormantRadar
          formant={frame.formant}
          targetVowel={selectedVowel}
          voiceType={voiceType}
        />
      </div>
    </div>
  );
};
