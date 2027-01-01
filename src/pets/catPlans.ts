import { distance, type Point, type Rect } from '../world/geometry';
import type { WalkMap } from '../world/path';

/** What a cat at home does next: nap in its place, stroll around, chase the yarn or lie on the desk. */
export type CatPlan = 'sleep' | 'wander' | 'play' | 'desk';

export interface CatMood {
  /** Someone works at the desk, and this cat likes to be there. */
  company: boolean;
  /** There is something to play with. */
  toy: boolean;
  last: CatPlan;
}

/** Picks something else than last time. */
export function choosePlan({ company, toy, last }: CatMood, random = Math.random): CatPlan {
  const wishes: [CatPlan, number][] = [
    ['sleep', 4],
    ['wander', company ? 1 : 3],
    ['play', toy ? (company ? 1 : 3) : 0],
    ['desk', company ? 5 : 0],
  ];
  const open = wishes.filter(([plan, weight]) => plan !== last && weight > 0);
  let left = random() * open.reduce((sum, [, weight]) => sum + weight, 0);
  for (const [plan, weight] of open) {
    left -= weight;
    if (left < 0) return plan;
  }
  return 'sleep';
}

/** A cat that sits closer than this to other things would get in the way of using them. */
const ELBOW_ROOM = 34;

/** A place on the floor to stroll to, or null when none was found. */
export function strollSpot(map: WalkMap, floor: Rect, avoid: readonly Point[], random = Math.random): Point | null {
  for (let i = 0; i < 40; i++) {
    const spot = {
      x: Math.round(floor.x + random() * floor.w),
      y: Math.round(floor.y + random() * floor.h),
    };
    if (map.isFree(spot, 2) && avoid.every((p) => distance(p, spot) > ELBOW_ROOM)) return spot;
  }
  return null;
}

/** Where to roll the yarn: straight across free floor, neither too near nor too far. */
export function rollSpot(map: WalkMap, from: Point, random = Math.random): Point | null {
  for (let i = 0; i < 40; i++) {
    const angle = random() * 2 * Math.PI;
    const length = 28 + random() * 36;
    const to = {
      x: Math.round(from.x + Math.cos(angle) * length),
      y: Math.round(from.y + Math.sin(angle) * length),
    };
    if (map.isFree(to, 2) && map.findPath(from, to).length === 1) return to;
  }
  return null;
}
