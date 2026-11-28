import React from 'react';
import type { LessonIconId } from '../types/vocal';

interface BrandLogoMarkProps {
  size?: number;
}

/** Custom Duolingo-inspired crisp vector owl logo mark harmonized for #58CC02 green badge */
export const BrandLogoMark: React.FC<BrandLogoMarkProps> = ({ size = 40 }) => (
  <div
    className="flex shrink-0 items-center justify-center rounded-2xl bg-[#58CC02] border-b-4 border-[#46A302] shadow-xs"
    style={{ width: size, height: size }}
  >
    <svg
      viewBox="0 0 40 40"
      width={Math.round(size * 0.78)}
      height={Math.round(size * 0.78)}
      className="select-none"
      aria-hidden="true"
    >
      {/* Subtle tonal ear tufts */}
      <path d="M9 14 L7 6 L16 10 Z" fill="#89E219" />
      <path d="M31 14 L33 6 L24 10 Z" fill="#89E219" />
      {/* Soft face silhouette */}
      <circle cx="20" cy="21" r="13.5" fill="#74DA16" />
      {/* Big bright white eyes */}
      <circle cx="14.5" cy="19.5" r="5.3" fill="#FFFFFF" />
      <circle cx="25.5" cy="19.5" r="5.3" fill="#FFFFFF" />
      {/* Crisp dark pupils */}
      <circle cx="15.3" cy="19.5" r="2.6" fill="#2B2B2B" />
      <circle cx="24.7" cy="19.5" r="2.6" fill="#2B2B2B" />
      {/* Eye catchlights */}
      <circle cx="16.2" cy="18.4" r="1" fill="#FFFFFF" />
      <circle cx="25.6" cy="18.4" r="1" fill="#FFFFFF" />
      {/* Warm harmonious amber beak */}
      <path d="M17.2 24.5 Q20 29.2 22.8 24.5 Q20 22.8 17.2 24.5 Z" fill="#FFC800" />
    </svg>
  </div>
);

interface LessonNodeIconProps {
  icon: LessonIconId;
  completed?: boolean;
}

/**
 * Custom bold Duolingo-style vector icons designed specifically for saturated 3D lesson nodes.
 * Uses crisp white foregrounds + subtle tonal opacity layers + gentle bottom shadow for harmony on
 * green (#58CC02), purple (#CE82FF), sky (#1CB0F6), orange (#FF9600), and gold (#FFC800).
 */
export const LessonNodeIcon: React.FC<LessonNodeIconProps> = ({ icon, completed = false }) => {
  const shadowCls = completed
    ? 'drop-shadow-[0_2px_0_rgba(176,128,0,0.45)]'
    : 'drop-shadow-[0_2px_0_rgba(0,0,0,0.16)]';

  switch (icon) {
    case 'note-wave':
      return (
        <svg viewBox="0 0 40 40" className={`h-9 w-9 ${shadowCls}`} fill="none" aria-hidden="true">
          <path
            d="M17 27.5V12.2C17 11.4 17.6 10.7 18.4 10.5L28.8 8.3C29.9 8.1 31 8.9 31 10.1V23.5"
            stroke="#FFFFFF"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <ellipse cx="13.5" cy="27.5" rx="4.5" ry="3.5" fill="#FFFFFF" />
          <ellipse cx="27.5" cy="23.5" rx="4.5" ry="3.5" fill="#FFFFFF" />
          <path
            d="M7.5 14.5C9.5 12.2 12 11 14 11"
            stroke="#FFFFFF"
            strokeOpacity="0.65"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'breath-trill':
      return (
        <svg viewBox="0 0 40 40" className={`h-9 w-9 ${shadowCls}`} fill="none" aria-hidden="true">
          <path
            d="M7 16H24.5C27.5 16 29.5 14 29.5 11.5C29.5 9.2 27.7 7.5 25.5 7.5C23.5 7.5 22 8.9 21.8 10.5"
            stroke="#FFFFFF"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <path
            d="M6 22.5H30.5C33 22.5 34.8 24.3 34.8 26.6C34.8 28.9 33 30.7 30.5 30.7C28.6 30.7 27.2 29.5 26.8 28"
            stroke="#FFFFFF"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <path
            d="M10 29H20.5"
            stroke="#FFFFFF"
            strokeOpacity="0.7"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'vowel-u':
      return (
        <svg viewBox="0 0 40 40" className={`h-9 w-9 ${shadowCls}`} fill="none" aria-hidden="true">
          {/* Concentric rounded mouth/resonance rings */}
          <ellipse
            cx="20"
            cy="20"
            rx="12.5"
            ry="13.5"
            stroke="#FFFFFF"
            strokeOpacity="0.45"
            strokeWidth="2.6"
          />
          <ellipse
            cx="20"
            cy="20"
            rx="8.2"
            ry="9.5"
            stroke="#FFFFFF"
            strokeWidth="3.2"
            fill="#FFFFFF"
            fillOpacity="0.18"
          />
          <ellipse cx="20" cy="20" rx="3.4" ry="4.4" fill="#FFFFFF" />
        </svg>
      );

    case 'vowel-morph':
      return (
        <svg viewBox="0 0 40 40" className={`h-9 w-9 ${shadowCls}`} fill="none" aria-hidden="true">
          <rect x="6" y="16" width="4" height="8" rx="2" fill="#FFFFFF" fillOpacity="0.7" />
          <rect x="12.5" y="11" width="4" height="18" rx="2" fill="#FFFFFF" />
          <rect x="19" y="7.5" width="4" height="25" rx="2" fill="#FFFFFF" />
          <rect x="25.5" y="12.5" width="4" height="15" rx="2" fill="#FFFFFF" />
          <rect x="32" y="16.5" width="4" height="7" rx="2" fill="#FFFFFF" fillOpacity="0.7" />
        </svg>
      );

    case 'black-key':
      return (
        <svg viewBox="0 0 40 40" className={`h-9 w-9 ${shadowCls}`} fill="none" aria-hidden="true">
          {/* Crisp white piano body */}
          <rect
            x="6.5"
            y="8.5"
            width="27"
            height="23"
            rx="4.5"
            fill="#FFFFFF"
            fillOpacity="0.22"
            stroke="#FFFFFF"
            strokeWidth="2.8"
          />
          {/* White key dividers */}
          <line x1="15.5" y1="21" x2="15.5" y2="30.5" stroke="#FFFFFF" strokeWidth="2.2" />
          <line x1="24.5" y1="21" x2="24.5" y2="30.5" stroke="#FFFFFF" strokeWidth="2.2" />
          {/* Two highlighted accidental black keys in solid white */}
          <rect x="12.2" y="9" width="6.2" height="12.5" rx="2" fill="#FFFFFF" />
          <rect x="21.6" y="9" width="6.2" height="12.5" rx="2" fill="#FFFFFF" />
        </svg>
      );

    case 'chromatic-steps':
      return (
        <svg viewBox="0 0 40 40" className={`h-9 w-9 ${shadowCls}`} fill="none" aria-hidden="true">
          <rect x="7" y="25" width="5.5" height="7.5" rx="2.2" fill="#FFFFFF" fillOpacity="0.65" />
          <rect x="14.2" y="20" width="5.5" height="12.5" rx="2.2" fill="#FFFFFF" fillOpacity="0.82" />
          <rect x="21.4" y="14.5" width="5.5" height="18" rx="2.2" fill="#FFFFFF" />
          <rect x="28.6" y="8.5" width="5.5" height="24" rx="2.2" fill="#FFFFFF" />
        </svg>
      );

    case 'projection':
      return (
        <svg viewBox="0 0 40 40" className={`h-9 w-9 ${shadowCls}`} fill="none" aria-hidden="true">
          <path
            d="M8 29C10.5 18 17.5 12 29.5 11.5"
            stroke="#FFFFFF"
            strokeWidth="3.4"
            strokeLinecap="round"
          />
          <path
            d="M23.5 7.5L31 11.5L24.5 17.2"
            stroke="#FFFFFF"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="9.5" cy="29" r="3.4" fill="#FFFFFF" fillOpacity="0.8" />
          <path
            d="M15.5 29C17.5 23.5 21.5 20.5 27.5 20"
            stroke="#FFFFFF"
            strokeOpacity="0.55"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeDasharray="3 4"
          />
        </svg>
      );

    case 'blues-crown':
    default:
      return (
        <svg viewBox="0 0 40 40" className={`h-9 w-9 ${shadowCls}`} fill="none" aria-hidden="true">
          <path
            d="M8.5 27.5L6.5 14L14.5 19.5L20 10.5L25.5 19.5L33.5 14L31.5 27.5C31.3 28.9 30.1 30 28.6 30H11.4C9.9 30 8.7 28.9 8.5 27.5Z"
            fill="#FFFFFF"
            fillOpacity="0.25"
            stroke="#FFFFFF"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <circle cx="20" cy="22.5" r="2.6" fill="#FFFFFF" />
        </svg>
      );
  }
};
