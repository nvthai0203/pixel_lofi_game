import { describe, expect, it } from 'vitest';
import { distance, fitZoom, withLength, type Point } from '../src/world/geometry';
import { findPath, isFree } from '../src/world/path';
import {
  BEHIND_CHAIR,
  FLOOR,
  INTERACTABLES,
  INTERACT_RANGE,
  nearestInteractable,
  PLAYER_START,
} from '../src/world/room';

const freeSpots: Point[] = [];
for (let x = FLOOR.x; x < FLOOR.x + FLOOR.w; x += 2) {
  for (let y = FLOOR.y; y < FLOOR.y + FLOOR.h; y += 2) {
    if (isFree({ x, y })) freeSpots.push({ x, y });
  }
}

describe('withLength', () => {
  it('makes diagonals as fast as straight lines', () => {
    expect(Math.hypot(...Object.values(withLength({ x: 1, y: 1 }, 60)))).toBeCloseTo(60);
  });

  it('keeps a zero vector at zero', () => {
    expect(withLength({ x: 0, y: 0 }, 60)).toEqual({ x: 0, y: 0 });
  });
});

describe('fitZoom', () => {
  const content = { w: 320, h: 180 };

  it('rounds down to whole device pixels', () => {
    expect(fitZoom({ w: 1280, h: 650 }, content, 1)).toBe(3);
    expect(fitZoom({ w: 390, h: 700 }, content, 3)).toBe(1);
    expect(fitZoom({ w: 430, h: 700 }, content, 3)).toBeCloseTo(4 / 3);
  });

  it('still fits when the box is smaller than the game', () => {
    expect(fitZoom({ w: 160, h: 700 }, content, 1)).toBe(0.5);
  });
});

describe('room layout', () => {
  it('starts the player on free floor', () => {
    expect(isFree(PLAYER_START)).toBe(true);
  });

  it.each(INTERACTABLES.map((i) => [i.id, i] as const))('%s can be reached', (_, item) => {
    const usable = freeSpots.filter((p) => nearestInteractable(p)?.id === item.id);
    expect(usable.length).toBeGreaterThan(20);
  });
});

describe('nearestInteractable', () => {
  it('returns nothing out of range', () => {
    expect(nearestInteractable({ x: 146, y: 170 })).toBeNull();
  });

  it('picks the closest one when several are in range', () => {
    const area = { x: 0, y: 0, w: 1, h: 1 };
    const items = [
      { id: 'lamp', anchor: { x: 10, y: 0 }, hitArea: area },
      { id: 'cat', anchor: { x: 4, y: 0 }, hitArea: area },
    ] as const;
    expect(distance({ x: 0, y: 0 }, items[0].anchor)).toBeLessThan(INTERACT_RANGE);
    expect(nearestInteractable({ x: 0, y: 0 }, items)?.id).toBe('cat');
  });
});

describe('findPath', () => {
  /** Places along the path, one per pixel, that the player would bump into. */
  const collisions = (from: Point, path: Point[]) => {
    const hits: Point[] = [];
    let at = from;
    for (const next of path) {
      const steps = Math.ceil(distance(at, next));
      for (let i = 1; i <= steps; i++) {
        const p = { x: at.x + ((next.x - at.x) * i) / steps, y: at.y + ((next.y - at.y) * i) / steps };
        if (!isFree(p, 0.5)) hits.push(p);
      }
      at = next;
    }
    return hits;
  };

  it('goes straight when nothing is in the way', () => {
    expect(findPath(PLAYER_START, { x: 146, y: 160 })).toEqual([{ x: 146, y: 160 }]);
  });

  it('walks around the bed without brushing against it', () => {
    const from = { x: 306, y: 90 };
    const path = findPath(from, BEHIND_CHAIR);
    expect(path.length).toBeGreaterThan(1);
    expect(path.at(-1)).toEqual(BEHIND_CHAIR);
    expect(collisions(from, path)).toEqual([]);
  });

  it('reaches the chair from every free spot', () => {
    const lost = freeSpots.filter((p) => findPath(p, BEHIND_CHAIR).at(-1) !== BEHIND_CHAIR);
    expect(lost).toEqual([]);
  });

  it('stops next to a blocked target', () => {
    const inBed = { x: 275, y: 110 };
    const end = findPath(PLAYER_START, inBed).at(-1)!;
    expect(isFree(end)).toBe(true);
    expect(distance(end, inBed)).toBeLessThan(40);
  });
});
