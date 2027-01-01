import { describe, expect, it } from 'vitest';
import { eventsAt, LOOP_BARS, STEPS_PER_BAR, stepSeconds, swingDelay } from '../src/audio/pattern';
import { TRACKS } from '../src/audio/tracks';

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

  it('puts the snare on beats two and four', () => {
    const snares = loop.flatMap((events, step) => (events.some((e) => e.kind === 'snare') ? [step] : []));
    expect(snares.slice(0, 2)).toEqual([4, 12]);
    expect(snares).toHaveLength(LOOP_BARS * 2);
  });

  it('never swings a step past the next one', () => {
    expect(swingDelay(track, 0)).toBe(0);
    expect(swingDelay(track, 1)).toBeGreaterThan(0);
    expect(swingDelay(track, 1)).toBeLessThan(stepSeconds(track));
  });
});
