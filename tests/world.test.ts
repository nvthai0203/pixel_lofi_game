import { describe, expect, it } from 'vitest';
import { PLAYER_SIZE } from '../src/art/sprites';
import { distance, fitView, fitZoom, withLength, type Point } from '../src/world/geometry';
import { blockedArea, DECORATIONS } from '../src/world/decorations';
import { WalkMap } from '../src/world/path';
import { INTERACT_RANGE, nearestInteractable } from '../src/world/interactable';
import {
  BEHIND_CHAIR,
  CAT_BED,
  DESK_PERCH,
  FLOOR,
  HOLIDAY_PLANT,
  GIFT,
  INTERACTABLES,
  PLAYER_START,
  ROOM_ENTRANCE,
  ROOM_SOLIDS,
  SILL_BED,
  solidArea,
} from '../src/world/room';

const freeSpotsOn = (map: WalkMap): Point[] => {
  const spots: Point[] = [];
  for (let x = FLOOR.x; x < FLOOR.x + FLOOR.w; x += 2) {
    for (let y = FLOOR.y; y < FLOOR.y + FLOOR.h; y += 2) {
      if (map.isFree({ x, y })) spots.push({ x, y });
    }
  }
  return spots;
};
const walkMap = new WalkMap(FLOOR, ROOM_SOLIDS);
const freeSpots = freeSpotsOn(walkMap);
const allDecorations = new WalkMap(FLOOR, [
  ...ROOM_SOLIDS,
  ...DECORATIONS.flatMap((d) => blockedArea(d) ?? []),
  solidArea(HOLIDAY_PLANT),
]);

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

describe('fitView', () => {
  const content = { w: 320, h: 180 };

  it('shows everything where that is large enough', () => {
    expect(fitView({ w: 1020, h: 610 }, content, 1)).toEqual({ width: 320, zoom: 3 });
    expect(fitView({ w: 844, h: 300 }, content, 3)).toEqual({ width: 320, zoom: 5 / 3 });
    expect(fitView({ w: 375, h: 210 }, content, 2)).toEqual({ width: 320, zoom: 1 });
  });

  it('shows a part on an upright phone, and fills its width', () => {
    expect(fitView({ w: 390, h: 363 }, content, 3)).toEqual({ width: 195, zoom: 2 });
    expect(fitView({ w: 390, h: 340 }, content, 3)).toEqual({ width: 234, zoom: 5 / 3 });
  });

  it('never shows less than what is needed to see ahead', () => {
    expect(fitView({ w: 390, h: 2000 }, content, 3)).toEqual({ width: 195, zoom: 2 });
  });
});

describe('room layout', () => {
  it('starts the player on free floor', () => {
    expect(walkMap.isFree(PLAYER_START)).toBe(true);
    expect(walkMap.isFree(ROOM_ENTRANCE)).toBe(true);
  });

  it.each(INTERACTABLES.map((i) => [i.id, i] as const))('%s can be reached', (_, item) => {
    const usable = freeSpots.filter((p) => nearestInteractable(p, INTERACTABLES)?.id === item.id);
    expect(usable.length).toBeGreaterThan(20);
  });

  it('a gift at the door can be picked up and is not in the way', () => {
    const withGift = [GIFT, ...INTERACTABLES];
    const usable = (id: string) => freeSpots.filter((p) => nearestInteractable(p, withGift)?.id === id).length;
    for (const { id } of withGift) expect(usable(id), id).toBeGreaterThan(20);
    expect(nearestInteractable(GIFT.anchor, withGift)?.id).toBe('gift');
    expect(nearestInteractable(ROOM_ENTRANCE, withGift)?.id).toBe('door');
  });
});

describe('nearestInteractable', () => {
  it('returns nothing out of range', () => {
    expect(nearestInteractable({ x: 146, y: 170 }, INTERACTABLES)).toBeNull();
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
        if (!walkMap.isFree(p, 0.5)) hits.push(p);
      }
      at = next;
    }
    return hits;
  };

  it('goes straight when nothing is in the way', () => {
    expect(walkMap.findPath(PLAYER_START, { x: 146, y: 160 })).toEqual([{ x: 146, y: 160 }]);
  });

  it('walks around the bed without brushing against it', () => {
    const from = { x: 306, y: 90 };
    const path = walkMap.findPath(from, BEHIND_CHAIR);
    expect(path.length).toBeGreaterThan(1);
    expect(path.at(-1)).toEqual(BEHIND_CHAIR);
    expect(collisions(from, path)).toEqual([]);
  });

  it('reaches the chair from every free spot', () => {
    const lost = freeSpots.filter((p) => walkMap.findPath(p, BEHIND_CHAIR).at(-1) !== BEHIND_CHAIR);
    expect(lost).toEqual([]);
  });

  it('stops next to a blocked target', () => {
    const inBed = { x: 275, y: 110 };
    const end = walkMap.findPath(PLAYER_START, inBed).at(-1)!;
    expect(walkMap.isFree(end)).toBe(true);
    expect(distance(end, inBed)).toBeLessThan(40);
  });
});

describe('with every decoration in the room', () => {
  it('still starts the player on free floor', () => {
    expect(allDecorations.isFree(PLAYER_START)).toBe(true);
    expect(allDecorations.isFree(ROOM_ENTRANCE)).toBe(true);
  });

  it('still reaches the chair from every free spot', () => {
    const lost = freeSpotsOn(allDecorations).filter(
      (p) => allDecorations.findPath(p, BEHIND_CHAIR).at(-1) !== BEHIND_CHAIR,
    );
    expect(lost).toEqual([]);
  });

  it('lets the cats get to their places', () => {
    for (const { below } of [CAT_BED, DESK_PERCH, SILL_BED]) {
      expect(allDecorations.findPath(ROOM_ENTRANCE, below).at(-1)).toBe(below);
    }
  });

  it('never hides the player completely behind a decoration', () => {
    const { h: playerHeight, w: playerWidth } = PLAYER_SIZE;
    const hidden = freeSpotsOn(allDecorations).filter((p) =>
      DECORATIONS.some(
        (d) =>
          d.footprint &&
          p.y < d.y + d.h &&
          p.y - playerHeight >= d.y &&
          p.x - playerWidth / 2 >= d.x &&
          p.x + playerWidth / 2 <= d.x + d.w,
      ),
    );
    expect(hidden).toEqual([]);
  });

  it('moves a player out of something that appeared on top of them', () => {
    const area = blockedArea(DECORATIONS.find((d) => d.id === 'aquarium')!)!;
    const inside = { x: area.x + area.w / 2, y: area.y + 4 };
    expect(walkMap.isFree(inside)).toBe(true);
    expect(allDecorations.isFree(inside)).toBe(false);
    expect(allDecorations.isFree(allDecorations.nearestFree(inside))).toBe(true);
  });
});
