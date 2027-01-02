import { describe, expect, it } from 'vitest';
import * as books from '../src/world/bookshop';
import * as cafe from '../src/world/cafe';
import type { Point, Rect } from '../src/world/geometry';
import { nearestInteractable, type Interactable } from '../src/world/interactable';
import * as market from '../src/world/market';
import * as office from '../src/world/office';
import * as pho from '../src/world/phoShop';
import * as roof from '../src/world/roof';
import * as train from '../src/world/train';
import { WalkMap } from '../src/world/path';

interface Interior {
  floor: Rect;
  solids: readonly Rect[];
  entrance: Point;
  behindChairs: readonly Point[];
  interactables: readonly Interactable<string>[];
}
const INTERIORS: Record<string, Interior> = {
  café: {
    floor: cafe.CAFE_FLOOR,
    solids: cafe.CAFE_SOLIDS,
    entrance: cafe.CAFE_ENTRANCE,
    behindChairs: [cafe.BEHIND_CAFE_CHAIR, cafe.BEHIND_CAFE_BACK_CHAIR],
    interactables: cafe.CAFE_INTERACTABLES,
  },
  bookshop: {
    floor: books.BOOKS_FLOOR,
    solids: books.BOOKS_SOLIDS,
    entrance: books.BOOKS_ENTRANCE,
    behindChairs: [books.BEHIND_BOOKS_CHAIR],
    interactables: books.BOOKS_INTERACTABLES,
  },
  'phở place': {
    floor: pho.PHO_FLOOR,
    solids: pho.PHO_SOLIDS,
    entrance: pho.PHO_ENTRANCE,
    behindChairs: [pho.BEHIND_PHO_STOOL],
    interactables: pho.PHO_INTERACTABLES,
  },
  office: {
    floor: office.OFFICE_FLOOR,
    solids: office.OFFICE_SOLIDS,
    entrance: office.OFFICE_ENTRANCE,
    behindChairs: [office.BEHIND_OFFICE_CHAIR, office.BEHIND_QUIET_CHAIR],
    interactables: office.OFFICE_INTERACTABLES,
  },
  train: {
    floor: train.TRAIN_FLOOR,
    solids: train.TRAIN_SOLIDS,
    entrance: train.TRAIN_ENTRANCE,
    behindChairs: [train.BEHIND_TRAIN_CHAIR],
    interactables: train.TRAIN_INTERACTABLES,
  },
  market: {
    floor: market.MARKET_FLOOR,
    solids: market.MARKET_SOLIDS,
    entrance: market.MARKET_ENTRANCE,
    behindChairs: [market.BEHIND_MARKET_STOOL],
    interactables: market.MARKET_INTERACTABLES,
  },
  roof: {
    floor: roof.ROOF_FLOOR,
    solids: roof.ROOF_SOLIDS,
    entrance: roof.ROOF_ENTRANCE,
    behindChairs: [roof.BEHIND_ROOF_CHAIR],
    interactables: roof.ROOF_INTERACTABLES,
  },
};

describe.each(Object.entries(INTERIORS))('%s layout', (_, { floor, solids, entrance, behindChairs, interactables }) => {
  const map = new WalkMap(floor, solids);
  const freeSpots: Point[] = [];
  for (let x = floor.x; x < floor.x + floor.w; x += 2) {
    for (let y = floor.y; y < floor.y + floor.h; y += 2) {
      if (map.isFree({ x, y })) freeSpots.push({ x, y });
    }
  }

  it.each(interactables.map((i) => [i.id, i] as const))('%s can be reached and used', (_, item) => {
    expect(map.isFree(item.anchor)).toBe(true);
    expect(map.findPath(entrance, item.anchor).at(-1)).toEqual(item.anchor);
    expect(nearestInteractable(item.anchor, interactables)).toBe(item);
  });

  it.each([
    ...behindChairs.map((at, i) => [`table ${i}`, at] as const),
    ['the door', entrance] as const,
  ])('leads to %s from every free spot', (_, goal) => {
    const lost = freeSpots.filter((p) => map.findPath(p, goal).at(-1) !== goal);
    expect(lost).toEqual([]);
  });
});

describe('whiteboard', () => {
  it('has room for every sticky note', () => {
    const { x, y, w, h } = office.WHITEBOARD;
    for (const spot of office.NOTE_SPOTS) {
      expect(spot.x).toBeGreaterThan(x);
      expect(spot.x + 6).toBeLessThan(x + w);
      expect(spot.y + 5).toBeLessThan(y + h);
    }
  });
});

describe.each([
  ['café', new WalkMap(cafe.CAFE_FLOOR, cafe.CAFE_SOLIDS), cafe.CAFE_WANDERERS],
  ['office', new WalkMap(office.OFFICE_FLOOR, office.OFFICE_SOLIDS), office.OFFICE_WANDERERS],
  ['train', new WalkMap(train.TRAIN_FLOOR, train.TRAIN_SOLIDS), train.TRAIN_WANDERERS],
] as const)('people who walk about in the %s', (_, map, wanderers) => {
  it.each(wanderers.map((who) => [who.texture, who] as const))('%s gets from each stop to the next', (_, { stops }) => {
    stops.forEach(({ at }, i) => {
      const next = stops[(i + 1) % stops.length]!.at;
      expect(map.isFree(at, 1), `${at.x},${at.y}`).toBe(true);
      expect(map.findPath(at, next).at(-1)).toEqual(next);
    });
  });
});
