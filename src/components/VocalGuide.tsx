import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowUpCircle,
  CircleDot,
  ShieldCheck,
  Smile,
  Sparkles,
  Volume2,
  Waves,
} from 'lucide-react';
import { getBaseRootMidi } from '../audio/pitchDetector';
import { soundEngine } from '../audio/pianoSynth';
import { VOWEL_GUIDES } from '../data/vocalData';
import type { VoiceType, VowelId } from '../types/vocal';
import { VocalTractAnimation } from './VocalTractAnimation';

interface VocalGuideProps {
  voiceType: VoiceType;
  customRootMidi?: number;
}

const GUIDE_ORDER: VowelId[] = ['u', 'o', 'a', 'e', 'i', 'hum', 'trill', 'fry'];

export const VocalGuide: React.FC<VocalGuideProps> = ({ voiceType, customRootMidi }) => {
  const [selected, setSelected] = useState<VowelId>('u');
  const info = VOWEL_GUIDES[selected];
  const rootMidi = getBaseRootMidi(voiceType, customRootMidi);

  return (
    <div className="mx-auto max-w-[960px] space-y-5 pb-16">
      <div className="duo-card bg-white p-5">
        <span className="rounded-full bg-[#DDF4FF] px-3 py-0.5 text-xs font-black text-[#1899D6]">
          发声图鉴 · 新手必看
        </span>
        <h1 className="mt-1.5 text-2xl font-black text-[#3C3C3C]">
          口型、软腭、喉位与声音发射动作百科
        </h1>
        <p className="mt-1 text-sm font-bold text-[#777777]">
          点选任意母音或开嗓发声法，右侧剖面图会实时变形演示，点击喇叭就能听合成人声示范！
        </p>

        {/* Pill selector */}
        <div className="mt-4 flex flex-wrap gap-2">
          {GUIDE_ORDER.map((id) => {
            const g = VOWEL_GUIDES[id];
            const active = id === selected;
            return (
              <button
                key={id}
                onClick={() => {
                  setSelected(id);
                  soundEngine.playVowelDemo(rootMidi + 2, id, voiceType, 1.1);
                }}
                className={`cursor-pointer rounded-2xl border-2 px-4 py-2 text-sm font-black transition-all active:translate-y-0.5 ${
                  active
                    ? 'border-transparent text-white shadow-sm'
                    : 'border-[#E5E5E5] bg-white text-[#4B4B4B] hover:bg-[#F7F7F7]'
                }`}
                style={active ? { backgroundColor: g.color } : undefined}
              >
                {g.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Interactive Detail Split */}
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="space-y-3">
          <VocalTractAnimation vowel={selected} />

          <button
            onClick={() => soundEngine.playVowelDemo(rootMidi + 2, selected, voiceType, 1.4)}
            className="duo-btn-blue flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-black"
          >
            <Volume2 className="h-5 w-5" />
            <span>听一遍「{info.name}」标准共振峰声音示范</span>
          </button>
        </div>

        <div className="space-y-3">
          <div className="duo-card bg-white p-5 space-y-3.5">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-black text-[#3C3C3C]">
                {info.name} <span className="text-sm font-bold text-[#999999]">{info.phonetic}</span>
              </h2>
              {info.sampleF1 && info.sampleF2 && (
                <span className="rounded-full bg-[#F3E5FF] px-3 py-1 text-xs font-extrabold text-[#8C42C2]">
                  参考共振峰 F1≈{info.sampleF1}Hz · F2≈{info.sampleF2}Hz
                </span>
              )}
            </div>

            <div className="grid gap-2.5 text-sm">
              <div className="rounded-xl border border-[#F0E6FF] bg-[#FAF5FF]/60 p-3">
                <p className="inline-flex items-center gap-1.5 text-xs font-black text-[#8C42C2]">
                  <Smile className="h-3.5 w-3.5" />
                  <span>外部口型</span>
                </p>
                <p className="mt-0.5 font-bold text-[#4B4B4B]">{info.lipsDesc}</p>
              </div>
              <div className="rounded-xl border border-[#DDF4FF] bg-[#F2FAFF]/70 p-3">
                <p className="inline-flex items-center gap-1.5 text-xs font-black text-[#147DB3]">
                  <CircleDot className="h-3.5 w-3.5" />
                  <span>口腔内部空间</span>
                </p>
                <p className="mt-0.5 font-bold text-[#4B4B4B]">{info.innerMouthDesc}</p>
              </div>
              <div className="rounded-xl border border-[#FFE0E8] bg-[#FFF5F7]/70 p-3">
                <p className="inline-flex items-center gap-1.5 text-xs font-black text-[#D6336C]">
                  <Waves className="h-3.5 w-3.5" />
                  <span>舌头位置</span>
                </p>
                <p className="mt-0.5 font-bold text-[#4B4B4B]">{info.tongueDesc}</p>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-xl border border-[#FFE5BA] bg-[#FFF9F0] p-3">
                  <p className="inline-flex items-center gap-1.5 text-xs font-black text-[#C26B00]">
                    <ArrowUpCircle className="h-3.5 w-3.5" />
                    <span>软腭状态</span>
                  </p>
                  <p className="mt-0.5 text-xs font-bold text-[#4B4B4B]">{info.softPalateDesc}</p>
                </div>
                <div className="rounded-xl border border-[#C6F29E] bg-[#F4FFE9] p-3">
                  <p className="inline-flex items-center gap-1.5 text-xs font-black text-[#468A00]">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    <span>喉结位置</span>
                  </p>
                  <p className="mt-0.5 text-xs font-bold text-[#4B4B4B]">{info.larynxDesc}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border-2 border-[#FFDFE0] bg-[#FFF6F6] p-4">
            <div className="flex items-center gap-1.5 text-xs font-black text-[#EA2B2B]">
              <AlertTriangle className="h-4 w-4" />
              <span>新手最常踩的坑</span>
            </div>
            <p className="mt-1 text-sm font-bold text-[#6E2A2A]">{info.commonMistake}</p>
          </div>

          <div className="rounded-2xl border-2 border-[#B7F287] bg-[#F3FFE8] p-4">
            <div className="flex items-center gap-1.5 text-xs font-black text-[#58A700]">
              <Sparkles className="h-4 w-4" />
              <span>声乐老师私藏秘籍</span>
            </div>
            <p className="mt-1 text-sm font-bold text-[#3D6E0A]">{info.proTip}</p>
          </div>
        </div>
      </div>
    </div>
  );
};
