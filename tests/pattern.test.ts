import { describe, expect, it } from 'vitest';
import { BOSSA_RIM, eventsAt, LOOP_BARS, PHRASE_STEPS, pianoPhrase, STEPS_PER_BAR, stepSeconds, swingDelay } from '../src/audio/pattern';
import { TRACKS as FIRST_TRACKS, type Track } from '../src/audio/tracks';
import { TAPES } from '../src/tapes/tapeKinds';

const TRACKS: readonly Track[] = [...FIRST_TRACKS, ...TAPES.map(({ track }) => track)];

const loopSteps = LOOP_BARS * STEPS_PER_BAR;

describe.each(TRACKS.map((t) => [t.title, t] as const))('track %s', (_, track) => {
  const loop = Array.from({ length: loopSteps }, (_, step) => eventsAt(track, step));

  it('repeats exactly after one loop', () => {
    expect(loop.map((_, step) => eventsAt(track, step + loopSteps))).toEqual(loop);
  });

  it('has a melody that leaves room to breathe', () => {
    const notes = loop.flat().filter((e) => e.kind === 'lead');
    expect(notes.length).toBeGreaterThan(8);
    expect(notes.length).toBeLessThan(loopSteps / 4);
  });

  it('has the snare hits of its groove', () => {
    const perBar = { steady: [4, 12], halftime: [8], soft: [], bossa: BOSSA_RIM, pad: [] }[track.groove];
    const snares = loop.flatMap((events, step) => (events.some((e) => e.kind === 'snare') ? [step] : []));
    expect(snares).toEqual(
      Array.from({ length: LOOP_BARS }, (_, bar) => perBar.map((s) => bar * STEPS_PER_BAR + s)).flat(),
    );
  });

  it('plays every note of every chord, above its bass', () => {
    for (const [bar, { bass, notes }] of track.chords.entries()) {
      const events = loop.slice(bar * STEPS_PER_BAR, (bar + 1) * STEPS_PER_BAR).flat();
      const played = new Set(events.flatMap((e) => (e.kind === 'keys' ? [e.midi] : [])));
      expect([...played].sort((a, b) => a - b)).toEqual([...notes]);
      expect(bass).toBeLessThan(Math.min(...notes));
    }
  });

  it.each([0, 1, 2, 3])('goes with phrase %i on the piano', (choice) => {
    // Starts in the middle of a bar, so the chord changes on the way.
    const phrase = pianoPhrase(track, 26, choice);
    expect(phrase.length).toBeGreaterThan(4);
    for (const { step, midi } of phrase) {
      const chord = track.chords[Math.floor(step / STEPS_PER_BAR) % track.chords.length]!;
      expect(chord.notes).toContain(midi - 12);
      expect(step).toBeGreaterThanOrEqual(26);
      expect(step).toBeLessThan(26 + PHRASE_STEPS);
    }
  });

  it('never swings a step past the next one', () => {
    expect(swingDelay(track, 0)).toBe(0);
    expect(swingDelay(track, 1)).toBeGreaterThan(0);
    expect(swingDelay(track, 1)).toBeLessThan(stepSeconds(track));
  });
});

it('has a different title and melody for every track', () => {
  const melody = (i: number) =>
    JSON.stringify(Array.from({ length: loopSteps }, (_, s) => eventsAt(TRACKS[i]!, s).filter((e) => e.kind === 'lead')));
  expect(new Set(TRACKS.map((t) => t.title)).size).toBe(TRACKS.length);
  expect(new Set(TRACKS.map((_, i) => melody(i))).size).toBe(TRACKS.length);
});
