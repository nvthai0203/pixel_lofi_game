import { describe, expect, it } from 'vitest';
import { SIGNS, write } from '../src/art/street';
import { GAME_HEIGHT } from '../src/config';
import { distance, overlaps, type Point } from '../src/world/geometry';
import { nearestInteractable } from '../src/world/interactable';
import { FEET, WalkMap } from '../src/world/path';
import {
  BUS_STOPS,
  BYSTANDERS,
  KERB_Y,
  PASSERSBY,
  PLOTS,
  PROPS,
  STREET_FLOOR,
  STREET_INTERACTABLES,
  STREET_SOLIDS,
  STREET_START,
  STREET_WIDTH,
} from '../src/world/street';
import { solidArea } from '../src/world/room';

const solids = [...STREET_SOLIDS, solidArea(PROPS.strayCat)];
const map = new WalkMap(STREET_FLOOR, solids);
const freeSpots: Point[] = [];
for (let x = STREET_FLOOR.x; x < STREET_FLOOR.x + STREET_FLOOR.w; x += 3) {
  for (let y = STREET_FLOOR.y; y < STREET_FLOOR.y + STREET_FLOOR.h; y += 3) {
    if (map.isFree({ x, y })) freeSpots.push({ x, y });
  }
}

describe('signs', () => {
  it.each(SIGNS.map((sign) => [sign.text, sign] as const))('%s is written inside its house', (_, sign) => {
    const dots: Point[] = [];
    const width = write((_color, x, y) => dots.push({ x, y }), sign.text, sign.color, sign.x, sign.y);
    const plot = Object.values(PLOTS).find((p) => sign.x >= p.x && sign.x < p.x + p.w)!;
    expect(dots.length).toBeGreaterThan(20);
    expect(sign.x + width).toBeLessThanOrEqual(plot.x + plot.w);
  });
});

describe('street layout', () => {
  it('has plots that fill the street without gaps', () => {
    let end = 0;
    for (const plot of Object.values(PLOTS)) {
      expect(plot.x).toBe(end);
      end += plot.w;
    }
    expect(end).toBe(STREET_WIDTH);
  });

  it('keeps the player on the pavement', () => {
    expect(STREET_FLOOR.y + STREET_FLOOR.h).toBeLessThanOrEqual(KERB_Y);
    expect(KERB_Y).toBeLessThan(GAME_HEIGHT);
  });

  it('starts the player on free ground', () => {
    expect(map.isFree(STREET_START)).toBe(true);
  });

  it.each(STREET_INTERACTABLES.map((i) => [i.id, i] as const))('%s can be reached and used', (_, item) => {
    expect(map.isFree(item.anchor)).toBe(true);
    expect(map.findPath(STREET_START, item.anchor).at(-1)).toEqual(item.anchor);
    expect(nearestInteractable(item.anchor, STREET_INTERACTABLES)).toBe(item);
  });

  it('leads home from every free spot', () => {
    const lost = freeSpots.filter((p) => map.findPath(p, STREET_START).at(-1) !== STREET_START);
    expect(lost).toEqual([]);
  });

  it('has bus stops at opposite ends of the walk to the office', () => {
    const { homeStop, officeStop } = BUS_STOPS;
    const door = (id: string) => STREET_INTERACTABLES.find((i) => i.id === id)!.anchor;
    expect(distance(homeStop.at, door('home'))).toBeLessThan(60);
    expect(distance(officeStop.at, door('office'))).toBeLessThan(60);
  });

  it.each(PASSERSBY.map(({ y }) => y))('has nothing in the way of passers-by at y=%i', (y) => {
    const lane = { x: 0, y: y + FEET.y, w: STREET_WIDTH, h: FEET.h };
    expect(solids.filter((solid) => overlaps(solid, lane))).toEqual([]);
  });

  it('has nobody who meets their double', () => {
    const walking = new Set(PASSERSBY.map(({ look }) => `passerby-${look}`));
    expect(walking.size).toBe(PASSERSBY.length);
    for (const { texture, at } of BYSTANDERS) {
      expect(walking.has(texture), texture).toBe(false);
      const near = BYSTANDERS.filter((other) => other.texture === texture && Math.abs(other.at.x - at.x) < 320);
      expect(near.length, texture).toBe(1);
    }
  });
});
