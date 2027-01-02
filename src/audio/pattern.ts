import type { Chord, Groove, Track } from './tracks';

export const STEPS_PER_BAR = 16;
/** The melody repeats after this many bars, so it is recognisable as a tune. */
export const LOOP_BARS = 8;

export type SoundEvent =
  | { kind: 'kick' | 'snare' | 'hat'; velocity: number }
  | { kind: 'keys' | 'bass' | 'lead'; midi: number; velocity: number; steps: number };

/** Deterministic pseudo-random number in [0, 1) for a pair of integers. */
export function hash(seed: number, n: number): number {
  let h = Math.imul(seed ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(n + 1, 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 2 ** 32;
}

/** Everything that starts on a sixteenth-note step, counted from the track's start. */
export function eventsAt(track: Track, step: number): SoundEvent[] {
  const bar = Math.floor(step / STEPS_PER_BAR);
  const s = step % STEPS_PER_BAR;
  const chord = track.chords[bar % track.chords.length]!;
  const events = [...drumsAt(track.groove, bar, s), ...chordAt(track.groove, chord, s)];

  // Melody rests in every fourth bar to leave some air.
  if (s % 2 === 0 && bar % 4 !== 3) {
    const loopStep = step % (LOOP_BARS * STEPS_PER_BAR);
    if (hash(track.seed, loopStep) < 0.34) {
      const pick = Math.floor(hash(track.seed + 1, loopStep) * track.scale.length);
      events.push({ kind: 'lead', midi: track.scale[pick]!, velocity: 0.8, steps: 4 });
    }
  }
  return events;
}

/** The steps of the clave, on the rim of the snare. */
export const BOSSA_RIM: readonly number[] = [0, 3, 6, 10, 13];

function drumsAt(groove: Groove, bar: number, s: number): SoundEvent[] {
  const events: SoundEvent[] = [];
  const hit = (kind: 'kick' | 'snare' | 'hat', velocity: number) => events.push({ kind, velocity });
  switch (groove) {
    case 'steady':
      if (s === 0 || s === 10 || (s === 7 && bar % 2 === 1)) hit('kick', s === 0 ? 1 : 0.7);
      if (s === 4 || s === 12) hit('snare', 1);
      if (s % 2 === 0) hit('hat', s % 4 === 2 ? 1 : 0.55);
      break;
    case 'halftime':
      if (s === 0 || (s === 11 && bar % 2 === 1)) hit('kick', s === 0 ? 1 : 0.6);
      if (s === 8) hit('snare', 1);
      if (s % 4 === 0 || s === 14) hit('hat', s % 8 === 4 ? 1 : 0.6);
      break;
    case 'soft':
      if (s === 0) hit('kick', 0.45);
      if (s % 8 === 4) hit('hat', 0.6);
      break;
    case 'bossa':
      if (s === 0 || s === 8) hit('kick', s === 0 ? 0.7 : 0.55);
      if (s === 6 || s === 14) hit('kick', 0.35);
      if (BOSSA_RIM.includes(s)) hit('snare', 0.45);
      if (s % 2 === 0) hit('hat', 0.5);
      break;
    case 'pad':
      break;
  }
  return events;
}

function chordAt(groove: Groove, { bass, notes }: Chord, s: number): SoundEvent[] {
  if (groove === 'pad') {
    if (s !== 0) return [];
    return [
      { kind: 'bass', midi: bass, velocity: 0.9, steps: 15 },
      ...notes.map((midi) => ({ kind: 'keys' as const, midi, velocity: 1.2, steps: 17 })),
    ];
  }
  if (groove === 'soft') {
    const events: SoundEvent[] = [];
    if (s === 0) events.push({ kind: 'bass', midi: bass, velocity: 0.9, steps: 14 });
    // Up and back down again: 1 2 3 4 3 2.
    const order = [0, 1, 2, 3, 2, 1];
    if (s % 2 === 0 && s / 2 < order.length) {
      events.push({ kind: 'keys', midi: notes[order[s / 2]!]!, velocity: 1.3, steps: 10 });
    }
    return events;
  }
  const second = { steady: 9, halftime: 6, bossa: 6 }[groove];
  const events: SoundEvent[] = [];
  if (s === 0) events.push({ kind: 'bass', midi: bass, velocity: 1, steps: 7 });
  if (s === 10) events.push({ kind: 'bass', midi: bass, velocity: 0.7, steps: 5 });
  if (s === 0 || s === second) {
    for (const midi of notes) {
      events.push({ kind: 'keys', midi, velocity: s === 0 ? 1 : 0.55, steps: s === 0 ? 9 : 6 });
    }
  }
  return events;
}

/** Length of one step in seconds. */
export function stepSeconds(track: Track): number {
  return 60 / track.bpm / 4;
}

/** About this long is a track on the radio. */
const RADIO_SECONDS = 150;

/** Steps until the radio goes on to the next track, always at the end of a melody. */
export function radioSteps(track: Track): number {
  const loop = LOOP_BARS * STEPS_PER_BAR;
  return loop * Math.round(RADIO_SECONDS / (loop * stepSeconds(track)));
}

/** Off-beat steps are played late, which gives the relaxed lofi swing. */
export function swingDelay(track: Track, step: number): number {
  return step % 2 === 1 ? stepSeconds(track) * 0.28 : 0;
}

/** Ways to play the four notes of a chord one after the other, in eighths. Null is a rest. */
const PHRASES: readonly (readonly (number | null)[])[] = [
  [0, 1, 2, 3, 2, 1, 2, null],
  [0, 2, 1, 3, null, 2, 3, null],
  [3, 2, 1, 0, 1, null, 2, null],
  [0, null, 2, 3, 2, null, 1, null],
];
export const PHRASE_STEPS = 16;

/**
 * What the player plays on the piano from `first` on, a step of the track. It follows the
 * chords an octave higher, so that it fits while the track is playing too.
 */
export function pianoPhrase(track: Track, first: number, choice: number): { step: number; midi: number }[] {
  return PHRASES[choice % PHRASES.length]!.flatMap((note, i) => {
    if (note === null) return [];
    const step = first + i * 2;
    const chord = track.chords[Math.floor(step / STEPS_PER_BAR) % track.chords.length]!;
    return [{ step, midi: chord.notes[note]! + 12 }];
  });
}
