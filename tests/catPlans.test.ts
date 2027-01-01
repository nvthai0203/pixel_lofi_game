import { describe, expect, it } from 'vitest';
import { choosePlan, rollSpot, strollSpot, type CatMood } from '../src/pets/catPlans';
import { distance } from '../src/world/geometry';
import { WalkMap } from '../src/world/path';
import { CAT_BED, FLOOR, INTERACTABLES, ROOM_SOLIDS } from '../src/world/room';

const map = new WalkMap(FLOOR, ROOM_SOLIDS);
const ROLLS = Array.from({ length: 200 }, (_, i) => i / 200);
const plansFor = (mood: CatMood) => new Set(ROLLS.map((roll) => choosePlan(mood, () => roll)));

/** The same numbers in every run. */
function dice(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 48271) % 2147483647;
    return state / 2147483647;
  };
}

describe('choosePlan', () => {
  it('never does the same twice in a row', () => {
    for (const last of ['sleep', 'wander', 'play', 'desk'] as const) {
      expect(plansFor({ company: true, toy: true, last })).not.toContain(last);
    }
  });

  it('only lies on the desk while someone works there', () => {
    expect(plansFor({ company: false, toy: true, last: 'wander' })).toEqual(new Set(['sleep', 'play']));
    expect(plansFor({ company: true, toy: false, last: 'wander' })).toEqual(new Set(['sleep', 'desk']));
  });

  it('plays only when there is yarn', () => {
    expect(plansFor({ company: false, toy: false, last: 'sleep' })).toEqual(new Set(['wander']));
  });
});

describe('strollSpot', () => {
  it('stays on free floor, out of the way of everything else', () => {
    const anchors = INTERACTABLES.filter((i) => i.id !== 'cat').map((i) => i.anchor);
    const random = dice(7);
    for (let i = 0; i < 200; i++) {
      const spot = strollSpot(map, FLOOR, anchors, random)!;
      expect(map.isFree(spot)).toBe(true);
      expect(Math.min(...anchors.map((a) => distance(a, spot)))).toBeGreaterThan(30);
    }
  });

  it('gives up when there is no room', () => {
    expect(strollSpot(new WalkMap(FLOOR, [FLOOR]), FLOOR, [])).toBeNull();
  });
});

describe('rollSpot', () => {
  it('rolls straight across free floor', () => {
    const random = dice(11);
    let at = CAT_BED.at;
    for (let i = 0; i < 200; i++) {
      const to = rollSpot(map, at, random)!;
      expect(map.isFree(to)).toBe(true);
      expect(distance(at, to)).toBeLessThan(66);
      at = to;
    }
  });
});
