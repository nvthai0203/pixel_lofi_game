import type { Track } from './tracks';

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
  const events: SoundEvent[] = [];

  if (s === 0 || s === 10 || (s === 7 && bar % 2 === 1)) {
    events.push({ kind: 'kick', velocity: s === 0 ? 1 : 0.7 });
  }
  if (s === 4 || s === 12) events.push({ kind: 'snare', velocity: 1 });
  if (s % 2 === 0) events.push({ kind: 'hat', velocity: s % 4 === 2 ? 1 : 0.55 });

  if (s === 0) events.push({ kind: 'bass', midi: chord.bass, velocity: 1, steps: 7 });
  if (s === 10) events.push({ kind: 'bass', midi: chord.bass, velocity: 0.7, steps: 5 });

  if (s === 0 || s === 9) {
    for (const midi of chord.notes) {
      events.push({ kind: 'keys', midi, velocity: s === 0 ? 1 : 0.55, steps: s === 0 ? 9 : 6 });
    }
  }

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

/** Length of one step in seconds. */
export function stepSeconds(track: Track): number {
  return 60 / track.bpm / 4;
}

/** Off-beat steps are played late, which gives the relaxed lofi swing. */
export function swingDelay(track: Track, step: number): number {
  return step % 2 === 1 ? stepSeconds(track) * 0.28 : 0;
}
