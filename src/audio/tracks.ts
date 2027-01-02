/** Notes are MIDI numbers: 60 is middle C, +1 is one semitone. */
export interface Chord {
  bass: number;
  notes: readonly number[];
}

/**
 * steady: the classic lofi beat. halftime: the same drums at half the pace.
 * soft: hardly any drums, chords played one note at a time. bossa: a light rim pattern from Brazil.
 * pad: no drums, long chords.
 */
export type Groove = 'steady' | 'halftime' | 'soft' | 'bossa' | 'pad';

/** What plays the melody. */
export type LeadSound = 'keys' | 'flute' | 'bell';

export interface Track {
  title: string;
  groove: Groove;
  /** 'keys' if it is left out. */
  lead?: LeadSound;
  bpm: number;
  /** One chord per bar, looped. */
  chords: readonly Chord[];
  /** Notes the improvised melody may pick from. */
  scale: readonly number[];
  /** Different seeds give different melodies over the same chords. */
  seed: number;
}

/** Always there. More are on the cassettes, see src/tapes. */
export const TRACKS: readonly Track[] = [
  {
    title: 'Mưa đêm',
    groove: 'steady',
    bpm: 72,
    chords: [
      { bass: 38, notes: [53, 57, 60, 64] }, // Dm9
      { bass: 43, notes: [53, 57, 59, 64] }, // G13
      { bass: 36, notes: [52, 55, 59, 62] }, // Cmaj9
      { bass: 45, notes: [55, 59, 60, 64] }, // Am9
    ],
    scale: [69, 72, 74, 76, 79, 81],
    seed: 11,
  },
  {
    title: 'Phố khuya',
    groove: 'steady',
    bpm: 82,
    chords: [
      { bass: 41, notes: [57, 60, 64, 67] }, // Fmaj9
      { bass: 40, notes: [55, 59, 62, 66] }, // Em9
      { bass: 45, notes: [55, 59, 60, 64] }, // Am9
      { bass: 45, notes: [55, 60, 62, 64] }, // Am11
    ],
    scale: [67, 69, 71, 74, 76, 79],
    seed: 29,
  },
  {
    title: 'Cà phê sáng',
    groove: 'steady',
    bpm: 76,
    chords: [
      { bass: 46, notes: [57, 60, 62, 65] }, // Bbmaj9
      { bass: 45, notes: [55, 60, 64, 67] }, // Am7
      { bass: 43, notes: [53, 57, 58, 62] }, // Gm9
      { bass: 41, notes: [55, 57, 60, 64] }, // Fmaj9
    ],
    scale: [65, 67, 69, 72, 74, 77],
    seed: 47,
  },
  {
    title: 'Thư viện vắng',
    groove: 'halftime',
    bpm: 74,
    chords: [
      { bass: 44, notes: [60, 63, 67, 70] }, // Abmaj9
      { bass: 43, notes: [53, 58, 62, 65] }, // Gm7
      { bass: 41, notes: [56, 60, 63, 67] }, // Fm9
      { bass: 46, notes: [56, 60, 62, 67] }, // Bb13
    ],
    scale: [70, 72, 75, 77, 79, 82],
    seed: 61,
  },
  {
    title: 'Chuyến tàu cuối',
    groove: 'steady',
    bpm: 88,
    chords: [
      { bass: 43, notes: [54, 59, 62, 66] }, // Gmaj7
      { bass: 42, notes: [52, 57, 61, 64] }, // F#m7
      { bass: 40, notes: [55, 59, 62, 66] }, // Em9
      { bass: 45, notes: [55, 59, 61, 66] }, // A13
    ],
    scale: [69, 71, 74, 76, 78, 81],
    seed: 83,
  },
  {
    title: 'Ngủ quên',
    groove: 'soft',
    bpm: 64,
    chords: [
      { bass: 41, notes: [57, 60, 64, 67] }, // Fmaj9
      { bass: 36, notes: [55, 59, 62, 64] }, // Cmaj9
      { bass: 38, notes: [53, 57, 60, 64] }, // Dm9
      { bass: 43, notes: [53, 57, 60, 62] }, // G9sus4
    ],
    scale: [67, 69, 72, 74, 76, 79],
    seed: 97,
  },
];
