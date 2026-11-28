import React, { useEffect, useRef } from 'react';
import {
  getSolfegeRelative,
  isMidiBlackKey,
  midiToNoteName,
} from '../audio/pitchDetector';
import type { PitchReading } from '../types/vocal';

interface PitchHistoryPoint {
  time: number;
  midi: number;
  status: PitchReading['status'];
}

interface PitchPianoRollProps {
  pitch: PitchReading;
  historyRef: React.MutableRefObject<PitchHistoryPoint[]>;
  rootMidi: number;
  targetMidi: number | null;
  targetLabel?: string;
  targetIsAccidental?: boolean;
  toleranceCents?: number;
  height?: number;
}

export const PitchPianoRoll: React.FC<PitchPianoRollProps> = ({
  pitch,
  historyRef,
  rootMidi,
  targetMidi,
  targetLabel,
  targetIsAccidental = false,
  toleranceCents = 28,
  height = 240,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const propsRef = useRef({
    pitch,
    rootMidi,
    targetMidi,
    targetLabel,
    targetIsAccidental,
    toleranceCents,
  });
  propsRef.current = {
    pitch,
    rootMidi,
    targetMidi,
    targetLabel,
    targetIsAccidental,
    toleranceCents,
  };

  useEffect(() => {
    let rafId = 0;

    const render = () => {
      const canvas = canvasRef.current;
      if (canvas) {
        const dpr = window.devicePixelRatio || 1;
        const rect = canvas.getBoundingClientRect();
        if (canvas.width !== Math.round(rect.width * dpr) || canvas.height !== Math.round(rect.height * dpr)) {
          canvas.width = Math.round(rect.width * dpr);
          canvas.height = Math.round(rect.height * dpr);
        }
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.save();
          ctx.scale(dpr, dpr);
          const w = rect.width;
          const h = rect.height;
          const {
            pitch: curPitch,
            rootMidi: rMidi,
            targetMidi: tMidi,
            targetLabel: tLabel,
            targetIsAccidental: tAcc,
            toleranceCents: tol,
          } = propsRef.current;

          const gutterW = 74;
          const plotW = w - gutterW;

          // Center MIDI range nicely around targetMidi or rootMidi + 4
          const centerMidi = tMidi !== null ? tMidi : rMidi + 4;
          const minMidi = centerMidi - 6.5;
          const maxMidi = centerMidi + 6.5;
          const span = maxMidi - minMidi;

          const midiToY = (m: number) => h - ((m - minMidi) / span) * h;

          // 1. Background
          ctx.fillStyle = '#FAFAFA';
          ctx.fillRect(0, 0, w, h);

          // 2. Horizontal semitone bands & left piano gutter
          const firstKey = Math.floor(minMidi);
          const lastKey = Math.ceil(maxMidi);
          const rowH = h / span;

          for (let m = firstKey; m <= lastKey; m++) {
            const yCenter = midiToY(m);
            const yTop = yCenter - rowH / 2;
            const black = isMidiBlackKey(m);
            const solf = getSolfegeRelative(m, rMidi);
            const isTargetRow = tMidi !== null && m === tMidi;

            // Plot row shading
            if (isTargetRow) {
              ctx.fillStyle = tAcc ? 'rgba(206, 130, 255, 0.14)' : 'rgba(88, 204, 2, 0.11)';
              ctx.fillRect(gutterW, yTop, plotW, rowH);
            } else if (black) {
              ctx.fillStyle = 'rgba(229, 229, 229, 0.36)';
              ctx.fillRect(gutterW, yTop, plotW, rowH);
            }

            // Subtle row divider
            ctx.strokeStyle = '#ECECEC';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(gutterW, yCenter);
            ctx.lineTo(w, yCenter);
            ctx.stroke();

            // Left piano key
            ctx.fillStyle = isTargetRow
              ? tAcc
                ? '#CE82FF'
                : '#58CC02'
              : black
              ? '#4B4B4B'
              : '#FFFFFF';
            ctx.fillRect(0, yTop + 0.5, gutterW - 2, rowH - 1);

            ctx.strokeStyle = '#E0E0E0';
            ctx.strokeRect(0, yTop + 0.5, gutterW - 2, rowH - 1);

            // Key text (Note + Solfege)
            ctx.fillStyle = isTargetRow || black ? '#FFFFFF' : '#555555';
            ctx.font = `800 ${Math.min(11, Math.max(9, rowH * 0.52))}px Nunito, sans-serif`;
            ctx.textBaseline = 'middle';
            const noteStr = midiToNoteName(m);
            ctx.fillText(`${noteStr}`, 6, yCenter);
            ctx.fillStyle = isTargetRow ? '#FFF9C4' : black ? '#D4B2FF' : '#999999';
            ctx.font = `800 ${Math.min(10, Math.max(8, rowH * 0.48))}px Nunito, sans-serif`;
            ctx.fillText(solf.label, 38, yCenter);
          }

          // 3. Target green tolerance band
          if (tMidi !== null) {
            const tolSemis = tol / 100;
            const yUpper = midiToY(tMidi + tolSemis);
            const yLower = midiToY(tMidi - tolSemis);
            const yMid = midiToY(tMidi);

            ctx.fillStyle = tAcc ? 'rgba(206, 130, 255, 0.24)' : 'rgba(88, 204, 2, 0.22)';
            ctx.fillRect(gutterW, yUpper, plotW, yLower - yUpper);

            // Dashed center line
            ctx.save();
            ctx.strokeStyle = tAcc ? '#A568CC' : '#58CC02';
            ctx.lineWidth = 2.5;
            ctx.setLineDash([7, 5]);
            ctx.beginPath();
            ctx.moveTo(gutterW, yMid);
            ctx.lineTo(w, yMid);
            ctx.stroke();
            ctx.restore();

            // Target floating pill at right
            const pillText = tLabel
              ? `${tAcc ? '变音 ' : '目标 '}${tLabel}`
              : `目标 ${midiToNoteName(tMidi)}`;
            ctx.font = '800 12px Nunito, sans-serif';
            const tw = ctx.measureText(pillText).width + 18;
            const px = w - tw - 10;
            const py = Math.max(14, Math.min(h - 14, yMid)) - 12;

            ctx.fillStyle = tAcc ? '#CE82FF' : '#58CC02';
            ctx.beginPath();
            ctx.roundRect(px, py, tw, 24, 12);
            ctx.fill();

            ctx.fillStyle = '#FFFFFF';
            ctx.textBaseline = 'middle';
            ctx.fillText(pillText, px + 9, py + 12.5);
          }

          // 4. Vertical "now" playhead line at 78% of plot
          const nowX = gutterW + plotW * 0.78;
          ctx.strokeStyle = '#D9D9D9';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(nowX, 0);
          ctx.lineTo(nowX, h);
          ctx.stroke();

          // 5. Draw live flowing pitch ribbon from history
          const now = performance.now();
          const windowMs = 4200; // 4.2s visible history to the left of nowX
          const pts = historyRef.current;

          const statusColor = (s: PitchReading['status']) => {
            if (s === 'on-pitch') return '#58CC02';
            if (s === 'flat') return '#1CB0F6';
            if (s === 'sharp') return '#FF9600';
            if (s === 'off-pitch') return '#FF4B4B';
            return '#AFAFAF';
          };

          for (let i = 1; i < pts.length; i++) {
            const p0 = pts[i - 1];
            const p1 = pts[i];
            if (p0.midi < 0 || p1.midi < 0) continue;
            if (p1.time - p0.time > 140) continue; // gap
            if (Math.abs(p1.midi - p0.midi) > 4) continue; // jump break

            const x0 = nowX - ((now - p0.time) / windowMs) * (nowX - gutterW);
            const x1 = nowX - ((now - p1.time) / windowMs) * (nowX - gutterW);
            if (x1 < gutterW) continue;

            const y0 = midiToY(p0.midi);
            const y1 = midiToY(p1.midi);

            ctx.strokeStyle = statusColor(p1.status);
            ctx.lineWidth = 5;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(Math.max(gutterW, x0), y0);
            ctx.lineTo(x1, y1);
            ctx.stroke();
          }

          // 6. Active voice cursor dot at nowX
          if (curPitch.status !== 'silent' && curPitch.midi > 0) {
            const cy = Math.max(10, Math.min(h - 10, midiToY(curPitch.midi)));
            const col = statusColor(curPitch.status);

            // Outer glow
            ctx.fillStyle = `${col}33`;
            ctx.beginPath();
            ctx.arc(nowX, cy, 14, 0, Math.PI * 2);
            ctx.fill();

            // Crisp white ring + colored core
            ctx.fillStyle = '#FFFFFF';
            ctx.beginPath();
            ctx.arc(nowX, cy, 8.5, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = col;
            ctx.beginPath();
            ctx.arc(nowX, cy, 6, 0, Math.PI * 2);
            ctx.fill();

            // Direction helper arrow if flat/sharp/off-pitch
            if (tMidi !== null && curPitch.status !== 'on-pitch') {
              const goUp = curPitch.midi < tMidi;
              ctx.fillStyle = col;
              ctx.font = '900 13px Nunito, sans-serif';
              ctx.textBaseline = 'middle';
              ctx.fillText(goUp ? '↑ 往上托' : '↓ 放松降', nowX + 12, cy);
            }
          }

          ctx.restore();
        }
      }
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [historyRef]);

  // Cents gauge position (-50..+50 -> 0%..100%)
  const activeCents =
    pitch.status === 'silent'
      ? 0
      : pitch.centsFromTarget !== null
      ? Math.max(-50, Math.min(50, pitch.centsFromTarget))
      : Math.max(-50, Math.min(50, pitch.centsFromNearest));
  const pointerPct = ((activeCents + 50) / 100) * 100;

  const statusBadge = (() => {
    if (pitch.status === 'silent')
      return { text: '待发声', cls: 'bg-[#F0F0F0] text-[#777777]' };
    if (pitch.status === 'on-pitch')
      return { text: '精准绿区', cls: 'bg-[#D7FFB8] text-[#468A00]' };
    if (pitch.status === 'flat')
      return {
        text: `偏低 ${Math.abs(pitch.centsFromTarget ?? pitch.centsFromNearest)} 音分`,
        cls: 'bg-[#DDF4FF] text-[#147DB3]',
      };
    if (pitch.status === 'sharp')
      return {
        text: `偏高 +${Math.abs(pitch.centsFromTarget ?? pitch.centsFromNearest)} 音分`,
        cls: 'bg-[#FFF0D6] text-[#C26B00]',
      };
    return {
      text: `跑调 (${pitch.noteName} · ${pitch.solfege})`,
      cls: 'bg-[#FFDFE0] text-[#EA2B2B]',
    };
  })();

  return (
    <div className="duo-card overflow-hidden">
      {/* Compact Top Tuner Meter */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#EFEFEF] bg-white px-4 py-2.5">
        <div className="flex items-center gap-2.5">
          <span className="text-xs font-extrabold uppercase tracking-wider text-[#AFAFAF]">
            实时音高
          </span>
          <span className="rounded-xl bg-[#F7F7F7] px-2.5 py-0.5 text-base font-black text-[#3C3C3C]">
            {pitch.noteName}{' '}
            <span className="text-xs font-bold text-[#777777]">({pitch.solfege})</span>
          </span>
          {pitch.isAccidental && pitch.status !== 'silent' && (
            <span className="rounded-full bg-[#F3E5FF] px-2 py-0.5 text-xs font-extrabold text-[#A568CC]">
              黑键变音
            </span>
          )}
        </div>

        {/* Visual Cents Scale Bar */}
        <div className="flex flex-1 items-center justify-center gap-2 px-2 min-w-[180px] max-w-[300px]">
          <span className="text-[11px] font-extrabold text-[#1CB0F6]">偏低</span>
          <div className="relative h-3.5 flex-1 overflow-hidden rounded-full bg-[#EFEFEF]">
            {/* Green center sweet spot */}
            <div
              className="absolute top-0 h-full bg-[#D7FFB8]"
              style={{ left: '25%', width: '50%' }}
            />
            <div className="absolute left-1/2 top-0 h-full w-0.5 -translate-x-1/2 bg-[#58CC02]" />
            {/* Moving indicator needle */}
            {pitch.status !== 'silent' && (
              <div
                className={`absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow transition-all duration-75 ${
                  pitch.status === 'on-pitch'
                    ? 'bg-[#58CC02]'
                    : pitch.status === 'flat'
                    ? 'bg-[#1CB0F6]'
                    : pitch.status === 'sharp'
                    ? 'bg-[#FF9600]'
                    : 'bg-[#FF4B4B]'
                }`}
                style={{ left: `${pointerPct}%` }}
              />
            )}
          </div>
          <span className="text-[11px] font-extrabold text-[#FF9600]">偏高</span>
        </div>

        <span className={`rounded-full px-3 py-1 text-xs font-extrabold ${statusBadge.cls}`}>
          {statusBadge.text}
        </span>
      </div>

      {/* Main 60fps Piano Roll Canvas */}
      <div className="relative w-full" style={{ height }}>
        <canvas ref={canvasRef} className="block h-full w-full" />
      </div>
    </div>
  );
};
