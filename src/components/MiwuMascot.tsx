import React from 'react';
import type { VocalFrame } from '../types/vocal';

interface MiwuMascotProps {
  mood?: VocalFrame['diagnosis']['mood'];
  message?: string;
  tag?: string;
  size?: 'sm' | 'md' | 'lg';
}

export const MiwuMascot: React.FC<MiwuMascotProps> = ({
  mood = 'happy',
  message,
  tag,
  size = 'md',
}) => {
  const dim = size === 'sm' ? 60 : size === 'lg' ? 104 : 78;

  const badgeColors: Record<NonNullable<MiwuMascotProps['mood']>, string> = {
    happy: 'bg-[#D7FFB8] text-[#58A700] border-[#89E219]',
    listening: 'bg-[#DDF4FF] text-[#1899D6] border-[#84D8FF]',
    encouraging: 'bg-[#FFF0D6] text-[#E58700] border-[#FFC800]',
    celebrating: 'bg-[#D7FFB8] text-[#58A700] border-[#58CC02]',
    alert: 'bg-[#FFDFE0] text-[#EA2B2B] border-[#FF9B9B]',
  };

  return (
    <div className="flex items-center gap-3.5">
      <div
        className={`relative shrink-0 select-none ${
          mood === 'celebrating' ? 'animate-bounce-gentle' : 'animate-float-slow'
        }`}
        style={{ width: dim, height: dim }}
      >
        <svg viewBox="0 0 120 120" className="h-full w-full drop-shadow-sm">
          {/* Music note accent when celebrating or listening */}
          {(mood === 'celebrating' || mood === 'listening') && (
            <g className="animate-pulse">
              <path
                d="M96 26 L96 12 L108 10 L108 22"
                stroke="#CE82FF"
                strokeWidth="3.5"
                strokeLinecap="round"
                fill="none"
              />
              <circle cx="93" cy="27" r="4.5" fill="#CE82FF" />
              <circle cx="105" cy="23" r="4.5" fill="#1CB0F6" />
            </g>
          )}

          {/* Body shadow */}
          <ellipse cx="60" cy="109" rx="30" ry="6" fill="#E5E5E5" />

          {/* Main owl/songbird plump green body */}
          <path
            d="M24 64 C24 30, 40 16, 60 16 C80 16, 96 30, 96 64 C96 92, 82 106, 60 106 C38 106, 24 92, 24 64 Z"
            fill="#58CC02"
          />
          {/* Ear tufts */}
          <path d="M32 30 L24 14 L44 22 Z" fill="#58CC02" />
          <path d="M88 30 L96 14 L76 22 Z" fill="#58CC02" />

          {/* Belly lighter feather patch */}
          <ellipse cx="60" cy="84" rx="22" ry="16" fill="#89E219" />
          <path
            d="M49 82 Q54 88 59 82 M61 82 Q66 88 71 82"
            stroke="#58CC02"
            strokeWidth="2.5"
            strokeLinecap="round"
            fill="none"
          />

          {/* Wings */}
          <path
            d={
              mood === 'celebrating'
                ? 'M25 60 C10 46, 10 34, 24 44'
                : 'M25 58 C14 66, 14 82, 28 84'
            }
            fill="#46A302"
          />
          <path
            d={
              mood === 'celebrating'
                ? 'M95 60 C110 46, 110 34, 96 44'
                : 'M95 58 C106 66, 106 82, 92 84'
            }
            fill="#46A302"
          />

          {/* Big expressive Duolingo-like eyes */}
          <circle cx="44" cy="52" r="15" fill="#FFFFFF" />
          <circle cx="76" cy="52" r="15" fill="#FFFFFF" />

          {mood === 'celebrating' ? (
            <>
              <path
                d="M36 53 Q44 43 52 53"
                stroke="#3C3C3C"
                strokeWidth="4"
                strokeLinecap="round"
                fill="none"
              />
              <path
                d="M68 53 Q76 43 84 53"
                stroke="#3C3C3C"
                strokeWidth="4"
                strokeLinecap="round"
                fill="none"
              />
            </>
          ) : (
            <>
              <circle cx="46" cy="52" r="7.5" fill="#2B2B2B" />
              <circle cx="74" cy="52" r="7.5" fill="#2B2B2B" />
              <circle cx="48.5" cy="49" r="2.8" fill="#FFFFFF" />
              <circle cx="76.5" cy="49" r="2.8" fill="#FFFFFF" />
            </>
          )}

          {/* Rosy cheeks */}
          <ellipse cx="31" cy="64" rx="5.5" ry="3.2" fill="#FF9B9B" opacity="0.65" />
          <ellipse cx="89" cy="64" rx="5.5" ry="3.2" fill="#FF9B9B" opacity="0.65" />

          {/* Singing beak (round O when listening/celebrating, cheerful smile otherwise) */}
          {mood === 'listening' || mood === 'celebrating' ? (
            <g>
              <ellipse cx="60" cy="66" rx="7.5" ry="8.5" fill="#FF9600" />
              <ellipse cx="60" cy="67" rx="4.2" ry="5" fill="#EA2B2B" />
            </g>
          ) : (
            <path d="M52 62 Q60 73 68 62 Q60 58 52 62 Z" fill="#FF9600" />
          )}

          {/* Little headphones headband for vocal coach charm */}
          <path
            d="M21 54 C21 20, 99 20, 99 54"
            stroke="#1CB0F6"
            strokeWidth="4.5"
            fill="none"
            strokeLinecap="round"
          />
          <rect x="15" y="47" width="9" height="17" rx="4.5" fill="#1CB0F6" />
          <rect x="96" y="47" width="9" height="17" rx="4.5" fill="#1CB0F6" />
        </svg>
      </div>

      {message && (
        <div className="relative flex-1 rounded-2xl border-2 border-[#E5E5E5] bg-white px-4 py-3 shadow-xs">
          {/* Speech bubble tail */}
          <div className="absolute -left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 rotate-45 border-b-2 border-l-2 border-[#E5E5E5] bg-white" />
          {tag && (
            <span
              className={`mb-1 inline-block rounded-full border px-2.5 py-0.5 text-xs font-extrabold tracking-wide ${badgeColors[mood]}`}
            >
              {tag}
            </span>
          )}
          <p className="text-sm font-bold leading-snug text-[#4B4B4B]">{message}</p>
        </div>
      )}
    </div>
  );
};
