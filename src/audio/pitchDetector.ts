import type { PitchReading, PitchStatus, VoiceType } from '../types/vocal';

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const BLACK_KEYS = new Set([1, 3, 6, 8, 10]);

const SOLFEGE_FROM_OFFSET: Record<number, { label: string; accidental: boolean }> = {
  0: { label: '1', accidental: false },
  1: { label: '#1 / b2', accidental: true },
  2: { label: '2', accidental: false },
  3: { label: 'b3', accidental: true },
  4: { label: '3', accidental: false },
  5: { label: '4', accidental: false },
  6: { label: '#4 / b5', accidental: true },
  7: { label: '5', accidental: false },
  8: { label: 'b6', accidental: true },
  9: { label: '6', accidental: false },
  10: { label: 'b7', accidental: true },
  11: { label: '7', accidental: false },
};

export function getBaseRootMidi(voiceType: VoiceType, customRootMidi?: number): number {
  if (typeof customRootMidi === 'number' && customRootMidi >= 40 && customRootMidi <= 67) {
    return customRootMidi;
  }
  if (voiceType === 'male') return 48; // C3
  if (voiceType === 'alto') return 55; // G3
  return 60; // C4 (female)
}

export function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function freqToMidi(freq: number): number {
  return 69 + 12 * Math.log2(freq / 440);
}

export function midiToNoteName(midi: number): string {
  const rounded = Math.round(midi);
  const note = NOTE_NAMES[((rounded % 12) + 12) % 12];
  const octave = Math.floor(rounded / 12) - 1;
  return `${note}${octave}`;
}

export function isMidiBlackKey(midi: number): boolean {
  const pc = ((Math.round(midi) % 12) + 12) % 12;
  return BLACK_KEYS.has(pc);
}

export function getSolfegeRelative(midi: number, rootMidi: number): { label: string; accidental: boolean } {
  const offset = (((Math.round(midi) - rootMidi) % 12) + 12) % 12;
  return SOLFEGE_FROM_OFFSET[offset] ?? { label: '1', accidental: false };
}

/**
 * McLeod Pitch Method (MPM) using Normalized Square Difference Function (NSDF).
 * Fast, accurate for human singing, resilient against octave errors.
 */
export function detectPitchMPM(
  buffer: Float32Array,
  sampleRate: number,
  minFreq = 75,
  maxFreq = 1050
): { frequency: number; clarity: number; rms: number } {
  const n = buffer.length;
  let sumSq = 0;
  for (let i = 0; i < n; i++) {
    sumSq += buffer[i] * buffer[i];
  }
  const rms = Math.sqrt(sumSq / n);
  if (rms < 0.012) {
    return { frequency: 0, clarity: 0, rms };
  }

  // Remove DC offset
  let mean = 0;
  for (let i = 0; i < n; i++) mean += buffer[i];
  mean /= n;

  const x = new Float32Array(n);
  for (let i = 0; i < n; i++) x[i] = buffer[i] - mean;

  const minTau = Math.max(2, Math.floor(sampleRate / maxFreq));
  const maxTau = Math.min(Math.floor(n / 2), Math.ceil(sampleRate / minFreq));

  if (maxTau <= minTau + 2) {
    return { frequency: 0, clarity: 0, rms };
  }

  // Compute NSDF for tau in [minTau, maxTau]
  const nsdf = new Float32Array(maxTau + 1);
  // Precompute prefix sums of squares for O(1) denominator updates
  const sqPrefix = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) {
    sqPrefix[i + 1] = sqPrefix[i] + x[i] * x[i];
  }

  for (let tau = minTau; tau <= maxTau; tau++) {
    const limit = n - tau;
    let acf = 0;
    for (let i = 0; i < limit; i++) {
      acf += x[i] * x[i + tau];
    }
    const m = sqPrefix[limit] + (sqPrefix[n] - sqPrefix[tau]);
    nsdf[tau] = m > 1e-10 ? (2 * acf) / m : 0;
  }

  // Key maxima picking (MPM peak selector)
  const keyMaxima: { tau: number; val: number }[] = [];
  let inPositive = false;
  let maxTauLocal = minTau;
  let maxValLocal = -1;

  for (let tau = minTau; tau <= maxTau; tau++) {
    const val = nsdf[tau];
    if (val > 0) {
      if (!inPositive) {
        inPositive = true;
        maxTauLocal = tau;
        maxValLocal = val;
      } else if (val > maxValLocal) {
        maxValLocal = val;
        maxTauLocal = tau;
      }
    } else if (inPositive) {
      keyMaxima.push({ tau: maxTauLocal, val: maxValLocal });
      inPositive = false;
    }
  }
  if (inPositive) {
    keyMaxima.push({ tau: maxTauLocal, val: maxValLocal });
  }

  if (keyMaxima.length === 0) {
    return { frequency: 0, clarity: 0, rms };
  }

  let globalMax = 0;
  for (const p of keyMaxima) {
    if (p.val > globalMax) globalMax = p.val;
  }

  if (globalMax < 0.58) {
    return { frequency: 0, clarity: globalMax, rms };
  }

  // Pick the first key maximum above 0.85 * globalMax to avoid sub-harmonic octave drops
  const threshold = 0.85 * globalMax;
  let bestPeak = keyMaxima[0];
  for (const p of keyMaxima) {
    if (p.val >= threshold) {
      bestPeak = p;
      break;
    }
  }

  // Parabolic interpolation around bestPeak.tau for sub-sample precision
  let refinedTau = bestPeak.tau;
  if (bestPeak.tau > minTau && bestPeak.tau < maxTau) {
    const y0 = nsdf[bestPeak.tau - 1];
    const y1 = nsdf[bestPeak.tau];
    const y2 = nsdf[bestPeak.tau + 1];
    const denom = 2 * (2 * y1 - y0 - y2);
    if (Math.abs(denom) > 1e-9) {
      const delta = (y2 - y0) / denom;
      if (Math.abs(delta) < 1) {
        refinedTau = bestPeak.tau + delta;
      }
    }
  }

  const frequency = sampleRate / refinedTau;
  if (frequency < minFreq || frequency > maxFreq || !Number.isFinite(frequency)) {
    return { frequency: 0, clarity: 0, rms };
  }

  return { frequency, clarity: bestPeak.val, rms };
}

export function buildPitchReading(
  frequency: number,
  clarity: number,
  rms: number,
  rootMidi: number,
  targetMidi: number | null,
  toleranceCents = 28
): PitchReading {
  const now = performance.now();
  if (frequency <= 0 || clarity < 0.58) {
    return {
      frequency: 0,
      midi: 0,
      nearestMidi: 0,
      noteName: '--',
      solfege: '--',
      isAccidental: false,
      centsFromNearest: 0,
      centsFromTarget: null,
      clarity,
      rms,
      status: 'silent',
      timestamp: now,
    };
  }

  const midi = freqToMidi(frequency);
  const nearestMidi = Math.round(midi);
  const centsFromNearest = Math.round((midi - nearestMidi) * 100);
  const solf = getSolfegeRelative(nearestMidi, rootMidi);

  let centsFromTarget: number | null = null;
  let status: PitchStatus = 'on-pitch';

  if (targetMidi !== null) {
    centsFromTarget = Math.round((midi - targetMidi) * 100);
    const absCents = Math.abs(centsFromTarget);
    if (absCents <= toleranceCents) {
      status = 'on-pitch';
    } else if (absCents > 65) {
      status = 'off-pitch';
    } else if (centsFromTarget < 0) {
      status = 'flat';
    } else {
      status = 'sharp';
    }
  } else {
    const absCents = Math.abs(centsFromNearest);
    if (absCents <= toleranceCents) status = 'on-pitch';
    else status = centsFromNearest < 0 ? 'flat' : 'sharp';
  }

  return {
    frequency,
    midi,
    nearestMidi,
    noteName: midiToNoteName(nearestMidi),
    solfege: solf.label,
    isAccidental: solf.accidental || isMidiBlackKey(nearestMidi),
    centsFromNearest,
    centsFromTarget,
    clarity,
    rms,
    status,
    timestamp: now,
  };
}
