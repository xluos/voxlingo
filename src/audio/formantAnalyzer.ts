import type { FormantReading, FormantVowelId, VoiceType, VowelId } from '../types/vocal';

export interface VowelFormantTarget {
  id: FormantVowelId;
  label: string;
  chinese: string;
  f1: number;
  f2: number;
  f1Tol: number;
  f2Tol: number;
  color: string;
}

export const BASE_VOWEL_FORMANTS: Record<FormantVowelId, VowelFormantTarget> = {
  u: { id: 'u', label: 'u', chinese: '呜', f1: 340, f2: 780, f1Tol: 135, f2Tol: 290, color: '#CE82FF' },
  o: { id: 'o', label: 'o', chinese: '哦', f1: 500, f2: 920, f1Tol: 145, f2Tol: 290, color: '#FF9600' },
  a: { id: 'a', label: 'a', chinese: '啊', f1: 760, f2: 1260, f1Tol: 175, f2Tol: 320, color: '#FF4B4B' },
  e: { id: 'e', label: 'e', chinese: '诶', f1: 520, f2: 1920, f1Tol: 150, f2Tol: 340, color: '#58CC02' },
  i: { id: 'i', label: 'i', chinese: '衣', f1: 315, f2: 2280, f1Tol: 130, f2Tol: 360, color: '#1CB0F6' },
};

export function getVoiceFormantScale(voiceType: VoiceType): number {
  if (voiceType === 'male') return 0.92;
  if (voiceType === 'female') return 1.07;
  return 1.0;
}

export function getScaledVowelTargets(voiceType: VoiceType): Record<FormantVowelId, VowelFormantTarget> {
  const s = getVoiceFormantScale(voiceType);
  const out = {} as Record<FormantVowelId, VowelFormantTarget>;
  (Object.keys(BASE_VOWEL_FORMANTS) as FormantVowelId[]).forEach((key) => {
    const base = BASE_VOWEL_FORMANTS[key];
    out[key] = {
      ...base,
      f1: Math.round(base.f1 * s),
      f2: Math.round(base.f2 * s),
    };
  });
  return out;
}

/**
 * Real-time LPC (Linear Predictive Coding) Formant Estimator using Levinson-Durbin recursion.
 * Downsamples input to ~11-12kHz so a 12th-order all-pole model cleanly resolves F1 & F2.
 */
export function estimateFormantsLPC(
  buffer: Float32Array,
  sampleRate: number
): { f1: number; f2: number; valid: boolean } {
  const targetRate = 11025;
  const decimation = Math.max(1, Math.round(sampleRate / targetRate));
  const effRate = sampleRate / decimation;
  const len = Math.floor(buffer.length / decimation);

  if (len < 128) {
    return { f1: 0, f2: 0, valid: false };
  }

  // 1. Simple anti-aliasing box filter + downsample + pre-emphasis + Hamming window
  const sig = new Float32Array(len);
  let prev = 0;
  for (let i = 0; i < len; i++) {
    let acc = 0;
    const baseIdx = i * decimation;
    for (let k = 0; k < decimation; k++) {
      acc += buffer[baseIdx + k];
    }
    const sample = acc / decimation;
    // Pre-emphasis flattens glottal slope (-6dB/oct) so F2 stands out clearly
    const emph = sample - 0.96 * prev;
    prev = sample;
    // Hamming window
    const w = 0.54 - 0.46 * Math.cos((2 * Math.PI * i) / (len - 1));
    sig[i] = emph * w;
  }

  // 2. Autocorrelation R[0..order]
  const order = 12;
  const r = new Float64Array(order + 1);
  for (let lag = 0; lag <= order; lag++) {
    let sum = 0;
    const limit = len - lag;
    for (let i = 0; i < limit; i++) {
      sum += sig[i] * sig[i + lag];
    }
    r[lag] = sum;
  }

  if (r[0] < 1e-8) {
    return { f1: 0, f2: 0, valid: false };
  }

  // 3. Levinson-Durbin recursion to solve Toeplitz system
  const a = new Float64Array(order + 1);
  const aPrev = new Float64Array(order + 1);
  a[0] = 1;
  let err = r[0];

  for (let m = 1; m <= order; m++) {
    let lambda = 0;
    for (let j = 1; j < m; j++) {
      lambda += a[j] * r[m - j];
    }
    const k = -(r[m] + lambda) / (err + 1e-12);
    if (Math.abs(k) >= 0.999) break;

    for (let j = 1; j < m; j++) aPrev[j] = a[j];
    a[m] = k;
    for (let j = 1; j < m; j++) {
      a[j] = aPrev[j] + k * aPrev[m - j];
    }
    err *= 1 - k * k;
    if (err <= 1e-12) break;
  }

  // 4. Evaluate LPC spectral envelope 1 / |A(e^{jw})|^2 from 220Hz to 3000Hz in 22Hz steps
  const minHz = 220;
  const maxHz = 2900;
  const stepHz = 22;
  const numBins = Math.floor((maxHz - minHz) / stepHz) + 1;
  const spec = new Float32Array(numBins);

  for (let b = 0; b < numBins; b++) {
    const hz = minHz + b * stepHz;
    const w = (2 * Math.PI * hz) / effRate;
    let re = 1;
    let im = 0;
    for (let k = 1; k <= order; k++) {
      re += a[k] * Math.cos(k * w);
      im -= a[k] * Math.sin(k * w);
    }
    const magSq = re * re + im * im;
    spec[b] = magSq > 1e-12 ? -Math.log(magSq) : 0; // log magnitude envelope
  }

  // 5. Pick prominent local peaks
  const peaks: { hz: number; mag: number }[] = [];
  for (let b = 1; b < numBins - 1; b++) {
    if (spec[b] > spec[b - 1] && spec[b] > spec[b + 1]) {
      // Parabolic peak interpolation
      const y0 = spec[b - 1];
      const y1 = spec[b];
      const y2 = spec[b + 1];
      const denom = 2 * (2 * y1 - y0 - y2);
      const delta = Math.abs(denom) > 1e-9 ? (y2 - y0) / denom : 0;
      const hz = minHz + (b + Math.max(-0.5, Math.min(0.5, delta))) * stepHz;
      peaks.push({ hz, mag: y1 });
    }
  }

  // Filter physiologically valid F1 (240..980Hz) and F2 (620..2750Hz) with F2 - F1 >= 240Hz
  const f1Candidates = peaks.filter((p) => p.hz >= 240 && p.hz <= 980);
  if (f1Candidates.length === 0) {
    return { f1: 0, f2: 0, valid: false };
  }

  // Sort F1 candidates by prominence, preferring lower frequencies if close
  f1Candidates.sort((p1, p2) => p2.mag - p1.mag);
  const f1Peak = f1Candidates[0];

  const f2Candidates = peaks.filter(
    (p) => p.hz >= Math.max(620, f1Peak.hz + 240) && p.hz <= 2750
  );
  if (f2Candidates.length === 0) {
    return { f1: f1Peak.hz, f2: 0, valid: false };
  }

  f2Candidates.sort((p1, p2) => p2.mag - p1.mag);
  const f2Peak = f2Candidates[0];

  return {
    f1: Math.round(f1Peak.hz),
    f2: Math.round(f2Peak.hz),
    valid: true,
  };
}

export function evaluateFormants(
  f1: number,
  f2: number,
  valid: boolean,
  targetVowel: VowelId,
  voiceType: VoiceType
): FormantReading {
  if (!valid || f1 <= 0 || f2 <= 0) {
    return {
      f1: 0,
      f2: 0,
      detectedVowel: null,
      targetMatch: 0,
      mouthFeedback: '开口发声后，这里会实时显示你的口腔共振峰与口型落点',
      f1Hint: 'ok',
      f2Hint: 'ok',
      valid: false,
    };
  }

  const targets = getScaledVowelTargets(voiceType);
  // Classify nearest vowel
  let bestVowel: FormantVowelId = 'u';
  let bestDist = Infinity;

  (Object.keys(targets) as FormantVowelId[]).forEach((v) => {
    const t = targets[v];
    const d1 = (f1 - t.f1) / t.f1Tol;
    const d2 = (f2 - t.f2) / t.f2Tol;
    const dist = Math.sqrt(d1 * d1 + d2 * d2);
    if (dist < bestDist) {
      bestDist = dist;
      bestVowel = v;
    }
  });

  // Map non-pure vowels (hum/trill/fry) to u-like closed vocal tract reference
  const effectiveTarget: FormantVowelId =
    targetVowel === 'u' ||
    targetVowel === 'o' ||
    targetVowel === 'a' ||
    targetVowel === 'e' ||
    targetVowel === 'i'
      ? targetVowel
      : 'u';

  const t = targets[effectiveTarget];
  const df1 = f1 - t.f1;
  const df2 = f2 - t.f2;
  const normDist = Math.sqrt((df1 / t.f1Tol) ** 2 + (df2 / t.f2Tol) ** 2);
  const targetMatch = Math.max(0, Math.min(100, Math.round(100 * Math.exp(-0.42 * normDist * normDist))));

  let f1Hint: FormantReading['f1Hint'] = 'ok';
  let f2Hint: FormantReading['f2Hint'] = 'ok';
  if (df1 < -t.f1Tol * 0.65) f1Hint = 'open-more';
  else if (df1 > t.f1Tol * 0.65) f1Hint = 'close-more';

  if (df2 > t.f2Tol * 0.65) f2Hint = 'round-back';
  else if (df2 < -t.f2Tol * 0.65) f2Hint = 'bright-front';

  let mouthFeedback = `口型非常标准！你的「${t.chinese}」通透圆润`;
  if (targetMatch < 68) {
    if (effectiveTarget === 'u') {
      if (f2Hint === 'round-back') {
        mouthFeedback = '嘴唇再微微收圆一点（像含粗吸管），不要横着扁唱！';
      } else if (f1Hint === 'open-more') {
        mouthFeedback = '口腔内部有点闷，后槽牙悄悄打开，像含着半口温水！';
      } else if (f1Hint === 'close-more') {
        mouthFeedback = '嘴巴张得偏大，像唱成了『哦』，把双唇轻轻聚拢成小竖圆～';
      } else {
        mouthFeedback = '轻轻把声音往前眉心送，舌尖放松贴住下门牙！';
      }
    } else if (effectiveTarget === 'a') {
      if (f1Hint === 'open-more') {
        mouthFeedback = '下巴再自然垂直松开一点，像“竖着咬一口苹果”！';
      } else if (f2Hint === 'round-back') {
        mouthFeedback = '声音有点偏扁白，嘴角别往两边死咧，保持竖椭圆口型～';
      } else {
        mouthFeedback = '把声音送向前上方，不要往喉咙深处吞！';
      }
    } else if (effectiveTarget === 'i') {
      if (f2Hint === 'bright-front') {
        mouthFeedback = '舌面中前部微微抬高，声音更集中到鼻梁眉心！';
      } else if (f1Hint === 'close-more') {
        mouthFeedback = '下巴微微收一点，留出清脆集中通道，但别咬紧牙齿！';
      } else {
        mouthFeedback = '嘴角微笑带一点点竖立空间，防止挤卡！';
      }
    } else if (effectiveTarget === 'o') {
      if (f2Hint === 'round-back') {
        mouthFeedback = '双唇再圆润立起一点，保留饱满圆筒空间！';
      } else if (f1Hint === 'open-more') {
        mouthFeedback = '口腔内部再打开一点，避免变成闷暗的『呜』～';
      } else {
        mouthFeedback = '软腭像半打哈欠一样抬起，让『哦』更立体！';
      }
    } else {
      // e
      if (f2Hint === 'bright-front') {
        mouthFeedback = '舌面前部稍往前亮一点，声音别压在喉咙后面～';
      } else {
        mouthFeedback = '保持口型小巧竖立，带一点点微笑高位置！';
      }
    }
  }

  return {
    f1,
    f2,
    detectedVowel: bestVowel,
    targetMatch,
    mouthFeedback,
    f1Hint,
    f2Hint,
    valid: true,
  };
}
