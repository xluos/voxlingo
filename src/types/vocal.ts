export type VoiceType = 'female' | 'male' | 'alto';

export interface VoiceRangeProfile {
  minMidi: number;
  maxMidi: number;
  comfortableMidi: number;
  customRootMidi: number;
  recommendedVoiceType: VoiceType;
}

export type VowelId = 'u' | 'o' | 'a' | 'e' | 'i' | 'hum' | 'trill' | 'fry';

export type FormantVowelId = 'u' | 'o' | 'a' | 'e' | 'i';

export type PitchStatus = 'silent' | 'on-pitch' | 'flat' | 'sharp' | 'off-pitch';

export type SimMode = 'off' | 'perfect' | 'flat' | 'sharp' | 'wrong-vowel' | 'off-pitch';

export interface PitchReading {
  frequency: number;
  midi: number;
  nearestMidi: number;
  noteName: string;
  solfege: string;
  isAccidental: boolean;
  centsFromNearest: number;
  centsFromTarget: number | null;
  clarity: number;
  rms: number;
  status: PitchStatus;
  timestamp: number;
}

export interface FormantReading {
  f1: number;
  f2: number;
  detectedVowel: FormantVowelId | null;
  targetMatch: number; // 0..100
  mouthFeedback: string;
  f1Hint: 'ok' | 'open-more' | 'close-more';
  f2Hint: 'ok' | 'round-back' | 'bright-front';
  valid: boolean;
}

export interface VocalFrame {
  pitch: PitchReading;
  formant: FormantReading;
  stability: number; // 0..100 breath/pitch steadiness
  diagnosis: {
    tag: string;
    tip: string;
    focusArea: 'none' | 'soft-palate' | 'larynx' | 'lips' | 'tongue' | 'diaphragm' | 'mask';
    mood: 'happy' | 'listening' | 'encouraging' | 'celebrating' | 'alert';
  };
}

export interface TargetNoteSpec {
  /** Semitone offset relative to user's base MIDI root (e.g. 0 = 1, 3 = b3, 4 = 3, 7 = 5) */
  semitone: number;
  /** Display label like "1 (Do)" or "b3 (降Mi)" */
  solfegeLabel: string;
  /** Whether this note is a chromatic / black-key / accidental emphasis note */
  isAccidental?: boolean;
  /** Target syllable / vowel */
  vowel: VowelId;
  /** Display lyric prompt like "呜" / "嘛-呜" */
  syllable: string;
  /** Required hold duration in seconds to complete the note */
  holdSeconds: number;
  /** Optional coach hint for this specific note */
  hint?: string;
}

export interface LessonStep {
  id: string;
  type: 'intro' | 'sustain' | 'sequence';
  title: string;
  subtitle: string;
  vowel: VowelId;
  /** For intro cards */
  keyPoints?: { label: string; desc: string }[];
  /** For sustain or sequence singing challenges */
  notes?: TargetNoteSpec[];
  /** Require formant match to fill charge (for vowel lessons) */
  checkFormant?: boolean;
  /** Tolerance in cents (generous for beginners) */
  toleranceCents?: number;
}

export type LessonIconId =
  | 'note-wave'
  | 'breath-trill'
  | 'vowel-u'
  | 'vowel-morph'
  | 'black-key'
  | 'chromatic-steps'
  | 'projection'
  | 'blues-crown';

export interface LessonDef {
  id: string;
  unitId: string;
  title: string;
  subtitle: string;
  icon: LessonIconId;
  xp: number;
  focusTag: string;
  vowel: VowelId;
  steps: LessonStep[];
}

export interface UnitDef {
  id: string;
  number: number;
  title: string;
  description: string;
  color: string;
  borderColor: string;
  badgeBg: string;
  lessons: LessonDef[];
}

export interface VowelGuideInfo {
  id: VowelId;
  name: string;
  phonetic: string;
  badge: string;
  color: string;
  lipsDesc: string;
  innerMouthDesc: string;
  tongueDesc: string;
  softPalateDesc: string;
  larynxDesc: string;
  commonMistake: string;
  proTip: string;
  sampleF1?: number;
  sampleF2?: number;
  /** Normalized visual parameters 0..1 for the SVG Vocal Tract */
  tract: {
    jawOpen: number;      // 0 closed -> 1 wide open
    lipRound: number;     // 0 spread -> 1 rounded pucker
    tongueFront: number;  // 0 back -> 1 front
    tongueHigh: number;   // 0 low -> 1 high arch
    softPalateLift: number; // 0 lowered (nasal) -> 1 high dome
    larynxPos: number;    // 0 low stable -> 1 high tense
    maskFocus: number;    // 0 chest -> 1 bright mask focus
    isLipTrill?: boolean;
    isClosedMouth?: boolean;
  };
}
