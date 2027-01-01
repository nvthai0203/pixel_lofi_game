import { describe, expect, it } from 'vitest';
import type { Point } from '../src/world/geometry';
import {
  BEHIND_CAFE_CHAIR,
  CAFE_ENTRANCE,
  CAFE_FLOOR,
  CAFE_INTERACTABLES,
  CAFE_SOLIDS,
} from '../src/world/cafe';
import { nearestInteractable } from '../src/world/interactable';
import { WalkMap } from '../src/world/path';

const map = new WalkMap(CAFE_FLOOR, CAFE_SOLIDS);
const freeSpots: Point[] = [];
for (let x = CAFE_FLOOR.x; x < CAFE_FLOOR.x + CAFE_FLOOR.w; x += 2) {
  for (let y = CAFE_FLOOR.y; y < CAFE_FLOOR.y + CAFE_FLOOR.h; y += 2) {
    if (map.isFree({ x, y })) freeSpots.push({ x, y });
  }
}

describe('café layout', () => {
  it.each(CAFE_INTERACTABLES.map((i) => [i.id, i] as const))('%s can be reached and used', (_, item) => {
    expect(map.isFree(item.anchor)).toBe(true);
    expect(map.findPath(CAFE_ENTRANCE, item.anchor).at(-1)).toEqual(item.anchor);
    expect(nearestInteractable(item.anchor, CAFE_INTERACTABLES)).toBe(item);
  });

  it.each([
    ['the table', BEHIND_CAFE_CHAIR],
    ['the door', CAFE_ENTRANCE],
  ])('leads to %s from every free spot', (_, goal) => {
    const lost = freeSpots.filter((p) => map.findPath(p, goal).at(-1) !== goal);
    expect(lost).toEqual([]);
  });
});
