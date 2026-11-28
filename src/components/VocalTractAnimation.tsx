import React from 'react';
import { ArrowDown, ArrowUp, CircleDot, Eye, Smile, Sparkles, Wind } from 'lucide-react';
import { VOWEL_GUIDES } from '../data/vocalData';
import type { VocalFrame, VowelId } from '../types/vocal';

interface VocalTractAnimationProps {
  vowel: VowelId;
  frame?: VocalFrame;
  compact?: boolean;
}

export const VocalTractAnimation: React.FC<VocalTractAnimationProps> = ({
  vowel,
  frame,
  compact = false,
}) => {
  const guide = VOWEL_GUIDES[vowel];
  const base = guide.tract;

  const pitchStatus = frame?.pitch.status ?? 'silent';
  const rms = frame?.pitch.rms ?? 0;
  const isSinging = pitchStatus !== 'silent';
  const focus = frame?.diagnosis.focusArea ?? 'none';

  // Live reactive perturbation: show user what's happening in their throat/mouth!
  const larynxPos =
    pitchStatus === 'sharp'
      ? Math.min(0.95, base.larynxPos + 0.42)
      : pitchStatus === 'flat'
      ? Math.max(0.1, base.larynxPos - 0.1)
      : base.larynxPos;

  const softPalateLift =
    pitchStatus === 'flat' ? Math.max(0.28, base.softPalateLift - 0.35) : base.softPalateLift;

  const jawOpen =
    frame?.formant.valid && frame.formant.f1Hint === 'open-more'
      ? Math.max(0.18, base.jawOpen - 0.2)
      : base.jawOpen;

  // Derived SVG coordinates for smooth morphing
  // Head profile faces RIGHT (lips around x=208, back of head around x=60)
  const jawDropY = 128 + jawOpen * 26; // lower lip & jaw vertical drop
  const lipProtrudeX = 204 + base.lipRound * 12; // pucker forward for 'u'
  const upperLipY = 114 - (1 - base.lipRound) * 4;
  const lowerLipY = base.isClosedMouth ? upperLipY + 4 : jawDropY;

  // Tongue cubic curve control point (front-back & high-low)
  const tongueArchX = 116 + base.tongueFront * 54;
  const tongueArchY = 138 - base.tongueHigh * 36;

  // Soft palate dome curve (higher Y = lower palate; lower Y = lifted dome!)
  const palateApexY = 98 - softPalateLift * 20;

  // Larynx vertical y (higher Y = low relaxed; lower Y = tense raised!)
  const larynxY = 198 - larynxPos * 26;

  const mouthMismatch =
    pitchStatus === 'on-pitch' &&
    Boolean(frame?.formant.valid) &&
    (frame?.formant.targetMatch ?? 100) < 65 &&
    ['u', 'o', 'a', 'e', 'i'].includes(vowel);

  // Resonance beam intensity & color
  const beamColor =
    mouthMismatch
      ? '#FF9600'
      : pitchStatus === 'on-pitch'
      ? '#58CC02'
      : pitchStatus === 'flat'
      ? '#1CB0F6'
      : pitchStatus === 'sharp' || pitchStatus === 'off-pitch'
      ? '#FF9600'
      : guide.color;

  const breathLevel = isSinging ? Math.min(1, Math.max(0.25, rms * 5.2)) : 0.35;

  return (
    <div className="duo-card flex flex-col overflow-hidden bg-white p-4">
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            className="inline-flex h-7 w-7 items-center justify-center rounded-xl text-sm font-black text-white"
            style={{ backgroundColor: guide.color }}
          >
            {guide.phonetic.replace(/[[\]]/g, '')}
          </span>
          <div>
            <h3 className="text-sm font-black text-[#3C3C3C]">
              发声器官与声音发射动画 · {guide.name}
            </h3>
            <p className="text-[11px] font-bold text-[#888888]">{guide.badge}</p>
          </div>
        </div>
        <span
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
            mouthMismatch
              ? 'bg-[#FFF0D6] text-[#C26B00]'
              : pitchStatus === 'on-pitch'
              ? 'bg-[#D7FFB8] text-[#468A00]'
              : pitchStatus === 'flat'
              ? 'bg-[#DDF4FF] text-[#147DB3]'
              : pitchStatus === 'sharp'
              ? 'bg-[#FFF0D6] text-[#C26B00]'
              : 'bg-[#F5F5F5] text-[#666666]'
          }`}
        >
          {mouthMismatch ? (
            <>
              <Smile className="h-3 w-3 stroke-[2.5]" />
              <span>微调口型/唇形</span>
            </>
          ) : pitchStatus === 'on-pitch' ? (
            <>
              <Sparkles className="h-3 w-3 stroke-[2.5]" />
              <span>面罩聚焦中</span>
            </>
          ) : pitchStatus === 'flat' ? (
            <>
              <ArrowUp className="h-3 w-3 stroke-[2.8]" />
              <span>抬高软腭 + 托气</span>
            </>
          ) : pitchStatus === 'sharp' ? (
            <>
              <ArrowDown className="h-3 w-3 stroke-[2.8]" />
              <span>放松下巴 + 降喉结</span>
            </>
          ) : (
            <>
              <Eye className="h-3 w-3 stroke-[2.4]" />
              <span>标准姿态示范</span>
            </>
          )}
        </span>
      </div>

      {/* Main Sagittal Cross-Section SVG */}
      <div className="relative mx-auto w-full max-w-[330px]">
        <svg
          viewBox="0 0 280 236"
          className={`w-full ${compact ? 'h-[185px]' : 'h-[215px]'} select-none`}
        >
          <defs>
            <radialGradient id="maskGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={beamColor} stopOpacity="0.65" />
              <stop offset="100%" stopColor={beamColor} stopOpacity="0" />
            </radialGradient>
            <linearGradient id="skinGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FFE8D6" />
              <stop offset="100%" stopColor="#FFD3B5" />
            </linearGradient>
          </defs>

          {/* Soft background circle */}
          <circle cx="132" cy="116" r="104" fill="#F9FAFB" />

          {/* Stylized Head & Neck Silhouette (facing right) */}
          <path
            d={`
              M 76 226
              L 76 178
              C 52 162, 46 124, 52 86
              C 58 42, 92 20, 140 22
              C 178 24, 198 44, 202 70
              L 216 94
              C 220 100, 214 106, 204 107
              L ${lipProtrudeX} ${upperLipY}
              L ${lipProtrudeX - 6} ${upperLipY + 6}
              L ${lipProtrudeX - 8} ${lowerLipY - 4}
              L ${lipProtrudeX} ${lowerLipY}
              C 202 ${lowerLipY + 20}, 196 ${lowerLipY + 34}, 178 ${lowerLipY + 38}
              L 148 ${lowerLipY + 42}
              L 148 226
              Z
            `}
            fill="url(#skinGrad)"
            stroke="#E2B295"
            strokeWidth="2.5"
            strokeLinejoin="round"
            className="transition-all duration-300"
          />

          {/* Cute eye */}
          <circle cx="176" cy="70" r="4.2" fill="#3C3C3C" />
          <circle cx="177.5" cy="68.5" r="1.4" fill="#FFFFFF" />
          <path
            d="M168 61 Q176 57 184 61"
            stroke="#8B624A"
            strokeWidth="2.2"
            strokeLinecap="round"
            fill="none"
          />

          {/* Nasal Cavity & Mask Resonance Chamber */}
          <path
            d="M 118 68 C 142 54, 178 58, 196 86 C 176 92, 146 88, 120 82 Z"
            fill="#FFD6E0"
            stroke="#F4A5B8"
            strokeWidth="1.5"
            opacity="0.9"
          />

          {/* Mask Resonance Glow Spot (眉心 & 鼻梁焦点) */}
          <circle
            cx="192"
            cy="78"
            r={isSinging ? 22 + base.maskFocus * 10 : 18}
            fill="url(#maskGlow)"
            className={isSinging ? 'animate-pulse' : ''}
          />

          {/* Oral & Pharyngeal Cavity (dark warm coral interior so tongue/palate pop!) */}
          <path
            d={`
              M 98 224
              L 98 112
              C 98 86, 120 76, 148 80
              Q 176 82, ${lipProtrudeX - 6} ${upperLipY + 3}
              L ${lipProtrudeX - 6} ${lowerLipY - 3}
              Q 174 ${lowerLipY + 12}, 134 ${lowerLipY + 10}
              L 132 224
              Z
            `}
            fill="#7D3244"
            className="transition-all duration-300"
          />

          {/* Hard Palate (fixed roof) */}
          <path
            d={`M 148 82 Q 174 84, ${lipProtrudeX - 8} ${upperLipY + 2}`}
            stroke="#FFB5C5"
            strokeWidth="5"
            strokeLinecap="round"
            fill="none"
          />

          {/* Soft Palate (animated dome! Highlights when flat or focused) */}
          <path
            d={`M 106 102 Q 126 ${palateApexY}, 150 82`}
            stroke={focus === 'soft-palate' ? '#1CB0F6' : '#FF8FA3'}
            strokeWidth="7"
            strokeLinecap="round"
            fill="none"
            className="transition-all duration-300"
          />
          {focus === 'soft-palate' && (
            <text x="114" y={palateApexY - 8} fill="#1899D6" fontSize="10" fontWeight="900">
              ↑ 抬软腭
            </text>
          )}

          {/* Upper & Lower Front Teeth */}
          <rect
            x={lipProtrudeX - 16}
            y={upperLipY + 1}
            width="5"
            height="8"
            rx="2"
            fill="#FFFFFF"
          />
          <rect
            x={lipProtrudeX - 17}
            y={lowerLipY - 9}
            width="5"
            height="8"
            rx="2"
            fill="#FFFFFF"
          />

          {/* Animated Tongue Muscle */}
          <path
            d={`
              M 122 178
              C 106 164, ${tongueArchX - 18} ${tongueArchY}, ${tongueArchX} ${tongueArchY}
              C ${tongueArchX + 24} ${tongueArchY}, ${lipProtrudeX - 20} ${lowerLipY - 12}, ${lipProtrudeX - 16} ${lowerLipY - 5}
              L ${lipProtrudeX - 16} ${lowerLipY + 3}
              Q 154 ${lowerLipY + 10}, 126 186
              Z
            `}
            fill={focus === 'tongue' ? '#FF9600' : '#FF6B8B'}
            stroke="#E04F70"
            strokeWidth="1.5"
            className="transition-all duration-300"
          />

          {/* Lip Trill Vibration Waves */}
          {base.isLipTrill && (
            <g stroke="#1CB0F6" strokeWidth="2.5" fill="none" strokeLinecap="round">
              <path d={`M ${lipProtrudeX + 8} ${upperLipY} Q ${lipProtrudeX + 16} ${(upperLipY + lowerLipY) / 2} ${lipProtrudeX + 8} ${lowerLipY}`} className="animate-pulse" />
              <path d={`M ${lipProtrudeX + 16} ${upperLipY - 4} Q ${lipProtrudeX + 26} ${(upperLipY + lowerLipY) / 2} ${lipProtrudeX + 16} ${lowerLipY + 4}`} opacity="0.6" />
            </g>
          )}

          {/* Larynx / Vocal Folds Box */}
          <g className="transition-all duration-300" transform={`translate(0, ${larynxY - 190})`}>
            {/* Safe green zone band */}
            <rect
              x="95"
              y="184"
              width="40"
              height="16"
              rx="6"
              fill={pitchStatus === 'sharp' ? '#FF9600' : '#58CC02'}
              opacity="0.28"
            />
            {/* Vocal fold vibrating bar */}
            <rect
              x="100"
              y="188"
              width="30"
              height="8"
              rx="4"
              fill={pitchStatus === 'sharp' ? '#FF4B4B' : '#58CC02'}
            />
          </g>

          {/* Animated Sound Projection / Resonance Light Beam (声音发射抛物线!) */}
          <path
            d={`
              M 115 ${larynxY}
              C 106 146, 112 96, 146 86
              C 172 78, 188 78, ${base.isClosedMouth ? 210 : lipProtrudeX + 34} ${
              base.isClosedMouth ? 88 : (upperLipY + lowerLipY) / 2 - 4
            }
            `}
            fill="none"
            stroke={beamColor}
            strokeWidth={isSinging ? 4.5 : 3}
            strokeLinecap="round"
            strokeDasharray="8 8"
            className="animate-beam-flow transition-all duration-300"
            opacity={isSinging ? 0.95 : 0.6}
          />

          {/* Radiating sound arcs outside mouth/mask */}
          {isSinging && (
            <g stroke={beamColor} strokeWidth="2.5" fill="none" strokeLinecap="round" opacity="0.8">
              <path d="M 232 96 Q 244 114 232 132" />
              <path d="M 244 88 Q 260 114 244 140" opacity="0.55" />
            </g>
          )}

          {/* Clean Beginner Labels with Leader Lines */}
          <g fontSize="10" fontWeight="800" fill="#555555">
            {/* Mask Focus */}
            <line x1="196" y1="74" x2="226" y2="48" stroke="#CE82FF" strokeWidth="1.5" />
            <rect x="208" y="32" width="66" height="19" rx="9" fill="#F3E5FF" />
            <text x="241" y="45" textAnchor="middle" fill="#8C42C2">
              面罩焦点
            </text>

            {/* Soft Palate */}
            <line x1="126" y1={palateApexY} x2="62" y2="54" stroke="#FF8FA3" strokeWidth="1.5" />
            <rect x="4" y="42" width="62" height="19" rx="9" fill="#FFF0F3" />
            <text x="35" y="55" textAnchor="middle" fill="#D6336C">
              软腭抬起
            </text>

            {/* Lips */}
            <rect x="218" y="142" width="56" height="19" rx="9" fill="#F2F2F2" />
            <text x="246" y="155" textAnchor="middle" fill="#4B4B4B">
              {base.lipRound > 0.7 ? '竖圆唇形' : base.jawOpen > 0.75 ? '下巴松落' : '自然唇形'}
            </text>

            {/* Larynx */}
            <line x1="98" y1={larynxY} x2="62" y2="196" stroke={pitchStatus === 'sharp' ? '#FF4B4B' : '#58CC02'} strokeWidth="1.5" />
            <rect
              x="4"
              y="186"
              width="66"
              height="19"
              rx="9"
              fill={pitchStatus === 'sharp' ? '#FFDFE0' : '#D7FFB8'}
            />
            <text
              x="37"
              y="199"
              textAnchor="middle"
              fill={pitchStatus === 'sharp' ? '#EA2B2B' : '#58A700'}
            >
              {pitchStatus === 'sharp' ? '喉结偏高!' : '喉位稳低'}
            </text>
          </g>
        </svg>
      </div>

      {/* Bottom Diaphragm / Breath Support Meter */}
      <div className="mt-1 rounded-2xl bg-[#F7F7F7] px-3 py-2">
        <div className="mb-1 flex items-center justify-between text-[11px] font-extrabold">
          <span className="inline-flex items-center gap-1.5 text-[#555555]">
            <Wind className="h-3.5 w-3.5 text-[#1899D6]" />
            <span>腹式气息托底</span>
          </span>
          <span className="text-[#1899D6]">
            {isSinging
              ? `稳定度 ${frame?.stability ?? 0}%`
              : '吸气时腰腹微撑，匀速送气'}
          </span>
        </div>
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#E5E5E5]">
          <div
            className="h-full rounded-full transition-all duration-150"
            style={{
              width: `${Math.round(breathLevel * 100)}%`,
              backgroundColor:
                pitchStatus === 'flat'
                  ? '#1CB0F6'
                  : pitchStatus === 'on-pitch'
                  ? '#58CC02'
                  : '#FF9600',
            }}
          />
        </div>
      </div>

      {/* Concise beginner micro-tips */}
      {!compact && (
        <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
          <div className="rounded-xl border border-[#EFEFEF] bg-[#FAFAFA] p-2.5">
            <span className="inline-flex items-center gap-1 font-black text-[#8C42C2]">
              <Smile className="h-3.5 w-3.5" />
              外部口型：
            </span>
            <span className="font-semibold text-[#555555]">{guide.lipsDesc}</span>
          </div>
          <div className="rounded-xl border border-[#EFEFEF] bg-[#FAFAFA] p-2.5">
            <span className="inline-flex items-center gap-1 font-black text-[#1899D6]">
              <CircleDot className="h-3.5 w-3.5" />
              口腔内部：
            </span>
            <span className="font-semibold text-[#555555]">{guide.innerMouthDesc}</span>
          </div>
        </div>
      )}
    </div>
  );
};
