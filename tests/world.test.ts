import { describe, expect, it } from 'vitest';
import { contains, distance, fitZoom, withLength, type Point } from '../src/world/geometry';
import {
  FLOOR,
  FURNITURE,
  FURNITURE_IDS,
  INTERACTABLES,
  INTERACT_RANGE,
  nearestInteractable,
  PLAYER_START,
  solidArea,
} from '../src/world/room';

const isWalkable = (p: Point) =>
  contains(FLOOR, p) && !FURNITURE_IDS.some((id) => contains(solidArea(FURNITURE[id]), p));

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
    expect(isWalkable(PLAYER_START)).toBe(true);
  });

  it.each(INTERACTABLES.map((i) => [i.id, i] as const))('%s can be reached', (_, item) => {
    const spots: Point[] = [];
    for (let x = FLOOR.x; x < FLOOR.x + FLOOR.w; x += 2) {
      for (let y = FLOOR.y; y < FLOOR.y + FLOOR.h; y += 2) spots.push({ x, y });
    }
    const usable = spots.filter((p) => isWalkable(p) && nearestInteractable(p)?.id === item.id);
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
