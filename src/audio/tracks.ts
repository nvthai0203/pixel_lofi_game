/** Notes are MIDI numbers: 60 is middle C, +1 is one semitone. */
export interface Chord {
  bass: number;
  notes: readonly number[];
}

export interface Track {
  title: string;
  bpm: number;
  /** One chord per bar, looped. */
  chords: readonly Chord[];
  /** Notes the improvised melody may pick from. */
  scale: readonly number[];
  /** Different seeds give different melodies over the same chords. */
  seed: number;
}

export const TRACKS: readonly Track[] = [
  {
    title: 'Mưa đêm',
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
];
