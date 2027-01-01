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
  private readonly cells: number;
  private readonly freeCells: ReadonlySet<number>;

  constructor(floor: Rect, solids: readonly Rect[]) {
    this.floor = floor;
    this.solids = solids;
    this.cols = Math.floor(floor.w / CELL);
    this.cells = this.cols * Math.floor(floor.h / CELL);
    this.freeCells = new Set(
      Array.from({ length: this.cells }, (_, cell) => cell).filter((cell) =>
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
    const next = new Int32Array(this.cells).fill(-1);
    next[goal] = goal;
    const queue = [goal];
    for (const cell of queue) {
      if (cell === start) break;
      const col = cell % cols;
      const visit = (neighbour: number) => {
        // Outside the floor there is no -1 to find.
        if (next[neighbour] !== -1 || !this.freeCells.has(neighbour)) return;
        next[neighbour] = cell;
        queue.push(neighbour);
      };
      visit(cell - cols);
      visit(cell + cols);
      if (col > 0) visit(cell - 1);
      if (col < cols - 1) visit(cell + 1);
    }
    if (next[start] === -1) return [];

    const route = [this.pointOf(start)];
    for (let cell = start; cell !== goal; cell = next[cell]!) route.push(this.pointOf(next[cell]!));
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
    const col = Math.floor((p.x - this.floor.x) / CELL);
    const own = Math.floor((p.y - this.floor.y) / CELL) * this.cols + col;
    if (col >= 0 && col < this.cols && this.freeCells.has(own)) return own;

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

  /** Whether the player can walk straight from `a` to `b`. Standing too close to something at `a` is fine. */
  private clearLine(a: Point, b: Point): boolean {
    const steps = Math.ceil(distance(a, b));
    if (steps === 0) return true;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const first = { x: a.x + dx / steps, y: a.y + dy / steps };
    // The floor has no corners that stick in, so its edges only matter at both ends.
    if (!this.isFree(first, CLEARANCE) || !this.isFree(b, CLEARANCE)) return false;

    return !this.solids.some((solid) => {
      // Part of the line, from 0 to 1, where the feet overlap the solid sideways and in depth.
      const [fromX, toX] = span(first.x + FEET.x - CLEARANCE, b.x - first.x, FEET.w + 2 * CLEARANCE, solid.x, solid.w);
      const [fromY, toY] = span(first.y + FEET.y - CLEARANCE, b.y - first.y, FEET.h + 2 * CLEARANCE, solid.y, solid.h);
      return Math.max(0, fromX, fromY) < Math.min(1, toX, toY);
    });
  }
}

/** When something of length `size` that moves from `at` by `move` overlaps the stretch `start`..`start + length`. */
function span(at: number, move: number, size: number, start: number, length: number): [number, number] {
  const enter = start - size - at;
  const leave = start + length - at;
  if (move === 0) return enter < 0 && leave > 0 ? [-Infinity, Infinity] : [Infinity, -Infinity];
  return move > 0 ? [enter / move, leave / move] : [leave / move, enter / move];
}
