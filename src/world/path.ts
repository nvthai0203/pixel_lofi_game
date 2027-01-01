import { contains, distance, overlaps, type Point, type Rect } from './geometry';
import { FLOOR, FURNITURE, FURNITURE_IDS, solidArea } from './room';

/** The part of the player that collides, relative to the point between the feet. */
export const FEET: Rect = { x: -5, y: -5, w: 10, h: 5 };

const CELL = 4;
/** Paths keep this far from furniture, so the player doesn't catch on corners. */
const CLEARANCE = 1;
const COLS = Math.floor(FLOOR.w / CELL);
const ROWS = Math.floor(FLOOR.h / CELL);
const FURNITURE_AREAS = FURNITURE_IDS.map((id) => solidArea(FURNITURE[id]));

const pointOf = (cell: number): Point => ({
  x: FLOOR.x + (cell % COLS) * CELL + CELL / 2,
  y: FLOOR.y + Math.floor(cell / COLS) * CELL + CELL / 2,
});

/** Knows where the player can walk, given what else stands in the room besides the furniture. */
export class WalkMap {
  private readonly solids: readonly Rect[];
  private readonly freeCells: readonly number[];

  constructor(extraSolids: readonly Rect[] = []) {
    this.solids = [...FURNITURE_AREAS, ...extraSolids];
    this.freeCells = Array.from({ length: COLS * ROWS }, (_, cell) => cell).filter((cell) =>
      this.isFree(pointOf(cell), CLEARANCE),
    );
  }

  /** Whether the player fits at this point, `margin` away from everything solid. */
  isFree(p: Point, margin = 0): boolean {
    const feet = {
      x: p.x + FEET.x - margin,
      y: p.y + FEET.y - margin,
      w: FEET.w + 2 * margin,
      h: FEET.h + 2 * margin,
    };
    return (
      contains(FLOOR, feet) &&
      feet.x + feet.w <= FLOOR.x + FLOOR.w &&
      feet.y + feet.h <= FLOOR.y + FLOOR.h &&
      !this.solids.some((solid) => overlaps(solid, feet))
    );
  }

  nearestFree(p: Point): Point {
    return pointOf(this.nearestCell(p));
  }

  /**
   * Points to walk through to get from `from` to `to` around the furniture. Ends as close
   * as possible when `to` itself is blocked.
   */
  findPath(from: Point, to: Point): Point[] {
    if (this.clearLine(from, to)) return [to];

    // Breadth-first search backwards from the goal, so each cell knows its next step.
    const start = this.nearestCell(from);
    const goal = this.nearestCell(to);
    const free = new Set(this.freeCells);
    const next = new Map<number, number>([[goal, goal]]);
    const queue = [goal];
    for (const cell of queue) {
      if (cell === start) break;
      const col = cell % COLS;
      const neighbours = [cell - COLS, cell + COLS];
      if (col > 0) neighbours.push(cell - 1);
      if (col < COLS - 1) neighbours.push(cell + 1);
      for (const neighbour of neighbours) {
        if (!free.has(neighbour) || next.has(neighbour)) continue;
        next.set(neighbour, cell);
        queue.push(neighbour);
      }
    }
    if (!next.has(start)) return [];

    const route = [pointOf(start)];
    for (let cell = start; cell !== goal; cell = next.get(cell)!) route.push(pointOf(next.get(cell)!));
    if (this.isFree(to)) route.push(to);

    // Cut corners: from each point, go straight to the farthest one in plain sight.
    const path: Point[] = [];
    let at = from;
    for (let i = 0; i < route.length; i++) {
      let far = route.length - 1;
      while (far > i && !this.clearLine(at, route[far]!)) far--;
      at = route[far]!;
      path.push(at);
      i = far;
    }
    return path;
  }

  private nearestCell(p: Point): number {
    return this.freeCells.reduce((best, cell) =>
      distance(pointOf(cell), p) < distance(pointOf(best), p) ? cell : best,
    );
  }

  private clearLine(a: Point, b: Point): boolean {
    const steps = Math.ceil(distance(a, b));
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      if (!this.isFree({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }, CLEARANCE)) return false;
    }
    return true;
  }
}
