import { contains, distance, overlaps, type Point, type Rect } from './geometry';

/** The part of the player that collides, relative to the point between the feet. */
export const FEET: Rect = { x: -5, y: -5, w: 10, h: 5 };

const CELL = 4;
/** Paths keep this far from furniture, so the player doesn't catch on corners. */
const CLEARANCE = 1;

/** Knows where the player can walk on a floor with solid things standing on it. */
export class WalkMap {
  private readonly floor: Rect;
  private readonly solids: readonly Rect[];
  private readonly cols: number;
  private readonly freeCells: ReadonlySet<number>;

  constructor(floor: Rect, solids: readonly Rect[]) {
    this.floor = floor;
    this.solids = solids;
    this.cols = Math.floor(floor.w / CELL);
    const cells = this.cols * Math.floor(floor.h / CELL);
    this.freeCells = new Set(
      Array.from({ length: cells }, (_, cell) => cell).filter((cell) =>
        this.isFree(this.pointOf(cell), CLEARANCE),
      ),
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
    const { floor } = this;
    return (
      contains(floor, feet) &&
      feet.x + feet.w <= floor.x + floor.w &&
      feet.y + feet.h <= floor.y + floor.h &&
      !this.solids.some((solid) => overlaps(solid, feet))
    );
  }

  nearestFree(p: Point): Point {
    return this.pointOf(this.nearestCell(p));
  }

  /**
   * Points to walk through to get from `from` to `to` around the furniture. Ends as close
   * as possible when `to` itself is blocked.
   */
  findPath(from: Point, to: Point): Point[] {
    if (this.clearLine(from, to)) return [to];

    // Breadth-first search backwards from the goal, so each cell knows its next step.
    const { cols } = this;
    const start = this.nearestCell(from);
    const goal = this.nearestCell(to);
    const next = new Map<number, number>([[goal, goal]]);
    const queue = [goal];
    for (const cell of queue) {
      if (cell === start) break;
      const col = cell % cols;
      const neighbours = [cell - cols, cell + cols];
      if (col > 0) neighbours.push(cell - 1);
      if (col < cols - 1) neighbours.push(cell + 1);
      for (const neighbour of neighbours) {
        if (!this.freeCells.has(neighbour) || next.has(neighbour)) continue;
        next.set(neighbour, cell);
        queue.push(neighbour);
      }
    }
    if (!next.has(start)) return [];

    const route = [this.pointOf(start)];
    for (let cell = start; cell !== goal; cell = next.get(cell)!) route.push(this.pointOf(next.get(cell)!));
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

  private pointOf(cell: number): Point {
    return {
      x: this.floor.x + (cell % this.cols) * CELL + CELL / 2,
      y: this.floor.y + Math.floor(cell / this.cols) * CELL + CELL / 2,
    };
  }

  private nearestCell(p: Point): number {
    let best = 0;
    let bestDistance = Infinity;
    for (const cell of this.freeCells) {
      const d = distance(this.pointOf(cell), p);
      if (d < bestDistance) {
        best = cell;
        bestDistance = d;
      }
    }
    return best;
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
