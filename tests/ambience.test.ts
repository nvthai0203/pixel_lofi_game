import { describe, expect, it } from 'vitest';
import { RENDERERS, SAMPLE_RATE } from '../src/audio/Ambience';
import { hash } from '../src/audio/pattern';
import { bookshopSounds, cafeSounds, nearness, officeSounds, phoSounds, roomSounds, SOUNDS, streetSounds } from '../src/audio/soundscape';
import { lookAt, type Surroundings } from '../src/scenery/look';

const CLEAR: Surroundings = { season: 'summer', holiday: null, raining: false, snowing: false };
const DAY = lookAt(12, CLEAR);
const NIGHT = lookAt(0, CLEAR);
const RAIN = lookAt(12, { ...CLEAR, raining: true });

describe('the sounds themselves', () => {
  it.each(SOUNDS)('%s is soft, never clips and loops without a click', (sound) => {
    let n = 0;
    const channels = RENDERERS[sound](SAMPLE_RATE, () => hash(SOUNDS.indexOf(sound) + 1, n++));
    for (const data of channels) {
      let peak = 0;
      let energy = 0;
      let step = 0;
      for (let i = 0; i < data.length; i++) {
        peak = Math.max(peak, Math.abs(data[i]!));
        energy += data[i]! ** 2;
        if (i) step = Math.max(step, Math.abs(data[i]! - data[i - 1]!));
      }
      const rms = Math.sqrt(energy / data.length);
      expect(peak).toBeLessThan(0.5);
      expect(rms).toBeGreaterThan(0.0005);
      expect(rms).toBeLessThan(0.05);
      // From the end back to the start is no bigger step than elsewhere.
      expect(Math.abs(data[0]! - data.at(-1)!)).toBeLessThanOrEqual(step);
    }
  });
});

describe('what is heard', () => {
  it('has birds by day and crickets by night, and neither in the rain', () => {
    expect(roomSounds(DAY, false)).toMatchObject({ crickets: 0 });
    expect(roomSounds(DAY, false).birds).toBeGreaterThan(0);
    expect(roomSounds(NIGHT, false)).toMatchObject({ birds: 0 });
    expect(roomSounds(NIGHT, false).crickets).toBeGreaterThan(0);
    expect(roomSounds(RAIN, false)).toEqual({ fire: 0 });
  });

  it('has a fire only with a fireplace', () => {
    expect(roomSounds(RAIN, true).fire).toBe(1);
  });

  it('gets quieter with the distance', () => {
    expect([0, 50, -50, 100, 300].map((d) => nearness(d, 100))).toEqual([1, 0.5, 0.5, 0, 0]);
  });

  it('follows the player along the street', () => {
    const spots = { park: { x: 500, reach: 200 }, river: { x: 1000, reach: 200 }, cafe: { x: 240, reach: 100 } };
    const at = (x: number, engines: number[] = []) => streetSounds(DAY, x, spots, engines);
    expect(at(1000)).toMatchObject({ river: 1, murmur: 0, engine: 0 });
    expect(at(500)).toMatchObject({ river: 0, birds: 1 });
    expect(at(240).murmur).toBeGreaterThan(0);
    expect(at(500, [2000, 500]).engine).toBe(1);
    for (const level of Object.values({ ...at(500, [500]), ...cafeSounds(), ...officeSounds(), ...bookshopSounds(), ...phoSounds() })) {
      expect(level).toBeLessThanOrEqual(1);
    }
  });
});
