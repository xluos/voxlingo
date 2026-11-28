import React from 'react';
import { Lightbulb, Target } from 'lucide-react';
import { getScaledVowelTargets } from '../audio/formantAnalyzer';
import type { FormantReading, FormantVowelId, VoiceType, VowelId } from '../types/vocal';

interface FormantRadarProps {
  formant: FormantReading;
  targetVowel: VowelId;
  voiceType: VoiceType;
}

/**
 * Beginner-friendly 2D Formant (F1-F2) Mouth/Vowel Radar.
 * Follows acoustic vowel chart conventions (inverted axes):
 * - Top = Low F1 (closed mouth: i, u), Bottom = High F1 (open jaw: a)
 * - Left = High F2 (front bright tongue: i, e), Right = Low F2 (rounded back: u, o)
 */
export const FormantRadar: React.FC<FormantRadarProps> = ({
  formant,
  targetVowel,
  voiceType,
}) => {
  const targets = getScaledVowelTargets(voiceType);
  const activeTarget: FormantVowelId =
    targetVowel === 'u' ||
    targetVowel === 'o' ||
    targetVowel === 'a' ||
    targetVowel === 'e' ||
    targetVowel === 'i'
      ? targetVowel
      : 'u';

  // Plot range
  const f1Min = 220;
  const f1Max = 960;
  const f2Min = 560;
  const f2Max = 2650;

  const w = 280;
  const h = 190;
  const padX = 28;
  const padY = 22;

  const mapX = (f2: number) => {
    const clamped = Math.max(f2Min, Math.min(f2Max, f2));
    // High F2 on left (front), Low F2 on right (back rounded u)
    const ratio = (f2Max - clamped) / (f2Max - f2Min);
    return padX + ratio * (w - padX * 2);
  };

  const mapY = (f1: number) => {
    const clamped = Math.max(f1Min, Math.min(f1Max, f1));
    // Low F1 at top, High F1 at bottom (open jaw)
    const ratio = (clamped - f1Min) / (f1Max - f1Min);
    return padY + ratio * (h - padY * 2);
  };

  const userX = formant.valid ? mapX(formant.f2) : -50;
  const userY = formant.valid ? mapY(formant.f1) : -50;

  return (
    <div className="duo-card flex flex-col bg-white p-4">
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-[#F3E5FF] text-[#8C42C2]">
            <Target className="h-4 w-4 stroke-[2.6]" />
          </span>
          <div>
            <h3 className="text-sm font-black text-[#3C3C3C]">
              共振峰口型雷达 (F1 / F2)
            </h3>
            <p className="text-[11px] font-bold text-[#888888]">
              听声辨口型：把圆点唱进目标母音圈里
            </p>
          </div>
        </div>
        <div
          className={`rounded-full px-3 py-1 text-xs font-extrabold ${
            !formant.valid
              ? 'bg-[#F5F5F5] text-[#888888]'
              : formant.targetMatch >= 70
              ? 'bg-[#D7FFB8] text-[#58A700]'
              : 'bg-[#FFF0D6] text-[#E58700]'
          }`}
        >
          {formant.valid ? `口型匹配 ${formant.targetMatch}%` : '等待声音'}
        </div>
      </div>

      {/* 2D Vowel Map SVG */}
      <div className="relative mx-auto w-full max-w-[320px] rounded-2xl border-2 border-[#F0F0F0] bg-[#FAFAFA] p-1">
        <svg viewBox={`0 0 ${w} ${h}`} className="h-[178px] w-full select-none">
          {/* Soft guide grid */}
          <line
            x1={w / 2}
            y1={padY}
            x2={w / 2}
            y2={h - padY}
            stroke="#E8E8E8"
            strokeDasharray="4 4"
          />
          <line
            x1={padX}
            y1={h / 2}
            x2={w - padX}
            y2={h / 2}
            stroke="#E8E8E8"
            strokeDasharray="4 4"
          />

          {/* Plain-Chinese beginner axis hints */}
          <text x={w / 2} y={13} textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#999">
            ↑ 口腔收小 (低 F1)
          </text>
          <text x={w / 2} y={h - 6} textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#999">
            ↓ 下巴打开 (高 F1)
          </text>
          <text x={8} y={h / 2} fontSize="9" fontWeight="800" fill="#1CB0F6">
            扁亮
          </text>
          <text x={w - 30} y={h / 2} fontSize="9" fontWeight="800" fill="#CE82FF">
            圆唇
          </text>

          {/* 5 Vowel Target Islands */}
          {(Object.keys(targets) as FormantVowelId[]).map((key) => {
            const t = targets[key];
            const cx = mapX(t.f2);
            const cy = mapY(t.f1);
            const isTarget = key === activeTarget;

            return (
              <g key={key}>
                {isTarget && (
                  <circle
                    cx={cx}
                    cy={cy}
                    r="27"
                    fill={t.color}
                    opacity="0.18"
                    className="animate-pulse"
                  />
                )}
                <circle
                  cx={cx}
                  cy={cy}
                  r={isTarget ? 21 : 15}
                  fill={isTarget ? `${t.color}28` : '#FFFFFF'}
                  stroke={t.color}
                  strokeWidth={isTarget ? 3 : 2}
                  strokeDasharray={isTarget ? undefined : '3 3'}
                />
                <text
                  x={cx}
                  y={cy - 1}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize={isTarget ? '12.5' : '11'}
                  fontWeight="900"
                  fill={isTarget ? '#3C3C3C' : '#777777'}
                >
                  {t.chinese}
                </text>
                <text
                  x={cx}
                  y={cy + 11}
                  textAnchor="middle"
                  fontSize="8.5"
                  fontWeight="800"
                  fill={t.color}
                >
                  {t.label}
                </text>
              </g>
            );
          })}

          {/* Guide arrow from live voice dot to target vowel if far */}
          {formant.valid && formant.targetMatch < 72 && (
            <line
              x1={userX}
              y1={userY}
              x2={mapX(targets[activeTarget].f2)}
              y2={mapY(targets[activeTarget].f1)}
              stroke="#FF9600"
              strokeWidth="2"
              strokeDasharray="4 3"
              opacity="0.7"
            />
          )}

          {/* Live User Voice Dot */}
          {formant.valid && (
            <g
              className="transition-all duration-100"
              transform={`translate(${userX}, ${userY})`}
            >
              <circle
                r="11"
                fill={formant.targetMatch >= 70 ? '#58CC02' : '#FF9600'}
                opacity="0.28"
              />
              <circle
                r="6.5"
                fill={formant.targetMatch >= 70 ? '#58CC02' : '#FF9600'}
                stroke="#FFFFFF"
                strokeWidth="2.5"
              />
            </g>
          )}
        </svg>
      </div>

      {/* Live Numeric & Plain Feedback Strip */}
      <div className="mt-2.5 flex flex-col gap-1.5">
        <div className="flex items-center justify-between rounded-xl bg-[#F7F7F7] px-3 py-1.5 text-[11px] font-extrabold text-[#666666]">
          <span>F1 (开合): {formant.valid ? `${Math.round(formant.f1)} Hz` : '--'}</span>
          <span>F2 (舌/唇): {formant.valid ? `${Math.round(formant.f2)} Hz` : '--'}</span>
          <span className="text-[#A568CC]">
            识别: {formant.detectedVowel ? targets[formant.detectedVowel].chinese : '--'}
          </span>
        </div>
        <p className="flex items-start gap-2 rounded-xl border border-[#F0E6FF] bg-[#FAF5FF] px-3 py-2 text-xs font-bold leading-snug text-[#5B327A]">
          <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#A568CC]" />
          <span>{formant.mouthFeedback}</span>
        </p>
      </div>
    </div>
  );
};
