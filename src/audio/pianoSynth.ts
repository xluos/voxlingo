import type { FormantVowelId, VoiceType, VowelId } from '../types/vocal';
import { getScaledVowelTargets } from './formantAnalyzer';
import { midiToFreq } from './pitchDetector';

class SoundEngine {
  private ctx: AudioContext | null = null;

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  /** Warm electric-piano style reference tone */
  playPianoNote(midi: number, duration = 1.0, volume = 0.28): void {
    const ctx = this.ensureContext();
    const now = ctx.currentTime;
    const freq = midiToFreq(midi);

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, now);
    masterGain.gain.linearRampToValueAtTime(volume, now + 0.018);
    masterGain.gain.exponentialRampToValueAtTime(volume * 0.48, now + duration * 0.45);
    masterGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(4200, freq * 6), now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(900, freq * 2.2), now + duration);

    masterGain.connect(filter);
    filter.connect(ctx.destination);

    // Rich harmonic blend
    const partials: { mult: number; gain: number; type: OscillatorType }[] = [
      { mult: 1, gain: 0.72, type: 'triangle' },
      { mult: 2, gain: 0.22, type: 'sine' },
      { mult: 3, gain: 0.08, type: 'sine' },
    ];

    partials.forEach((p) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = p.type;
      osc.frequency.setValueAtTime(freq * p.mult, now);
      g.gain.setValueAtTime(p.gain, now);
      osc.connect(g);
      g.connect(masterGain);
      osc.start(now);
      osc.stop(now + duration + 0.05);
    });
  }

  /** Synthesize a clear human-like formant vowel reference (e.g. "呜 u", "啊 a") at exact pitch */
  playVowelDemo(midi: number, vowel: VowelId, voiceType: VoiceType, duration = 1.25): void {
    const ctx = this.ensureContext();
    const now = ctx.currentTime;
    const freq = midiToFreq(midi);

    const targets = getScaledVowelTargets(voiceType);
    const vKey: FormantVowelId =
      vowel === 'u' || vowel === 'o' || vowel === 'a' || vowel === 'e' || vowel === 'i' ? vowel : 'u';
    const f1 = targets[vKey].f1;
    const f2 = targets[vKey].f2;
    const f3 = Math.round(f2 * 1.28 + 380);

    // Glottal source (sawtooth with gentle natural vibrato)
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, now);

    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.setValueAtTime(5.2, now);
    lfoGain.gain.setValueAtTime(freq * 0.008, now);
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    const amp = ctx.createGain();
    amp.gain.setValueAtTime(0.0001, now);
    amp.gain.linearRampToValueAtTime(0.24, now + 0.09);
    amp.gain.setValueAtTime(0.22, now + duration - 0.18);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    // 3 parallel vocal-tract formant bandpass filters
    const formants = [
      { freq: f1, q: 6.5, gain: 1.0 },
      { freq: f2, q: 8.0, gain: vowel === 'hum' ? 0.25 : 0.65 },
      { freq: Math.min(3400, f3), q: 10.0, gain: 0.25 },
    ];

    const out = ctx.createGain();
    out.gain.setValueAtTime(0.85, now);
    out.connect(amp);
    amp.connect(ctx.destination);

    formants.forEach((fm) => {
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(fm.freq, now);
      bp.Q.setValueAtTime(fm.q, now);

      const fg = ctx.createGain();
      fg.gain.setValueAtTime(fm.gain, now);

      osc.connect(bp);
      bp.connect(fg);
      fg.connect(out);
    });

    osc.start(now);
    lfo.start(now);
    osc.stop(now + duration + 0.05);
    lfo.stop(now + duration + 0.05);

    // Subtle piano root chime underneath so pitch is unmistakably clear
    this.playPianoNote(midi, duration * 0.75, 0.12);
  }

  /** Play a short sequence of target notes as a preview */
  playSequencePreview(midis: number[], intervalMs = 520): void {
    midis.forEach((m, idx) => {
      window.setTimeout(() => {
        this.playPianoNote(m, (intervalMs / 1000) * 1.15, 0.24);
      }, idx * intervalMs);
    });
  }

  /** Duolingo-style cheerful success chime! */
  playSuccessChime(): void {
    const ctx = this.ensureContext();
    const now = ctx.currentTime;
    const notes = [659.25, 880.0]; // E5 -> A5
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.095;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.22, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.36);
    });
  }

  /** Lesson completion fanfare */
  playFanfare(): void {
    const ctx = this.ensureContext();
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 E5 G5 C6
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.11;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.24, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.58);
    });
  }

  /** Gentle click pop */
  playPop(): void {
    const ctx = this.ensureContext();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(680, now + 0.06);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.08);
  }
}

export const soundEngine = new SoundEngine();
