export interface Point {
  x: number;
  y: number;
}

export interface Rect extends Point {
  w: number;
  h: number;
}

export function contains(rect: Rect, p: Point): boolean {
  return p.x >= rect.x && p.x < rect.x + rect.w && p.y >= rect.y && p.y < rect.y + rect.h;
}

export function overlaps(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

export function distance(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/** Scales a direction to `length`, so diagonals are not faster than straight lines. */
export function withLength(dir: Point, length: number): Point {
  const current = Math.hypot(dir.x, dir.y);
  if (current === 0) return { x: 0, y: 0 };
  return { x: (dir.x / current) * length, y: (dir.y / current) * length };
}

/**
 * Largest zoom that fits `content` in `box` while mapping every game pixel to a
 * whole number of device pixels, which keeps pixel art evenly sized.
 */
export function fitZoom(
  box: { w: number; h: number },
  content: { w: number; h: number },
  devicePixelRatio: number,
): number {
  const raw = Math.min(box.w / content.w, box.h / content.h);
  const devicePixels = Math.floor(raw * devicePixelRatio);
  return devicePixels >= 1 ? devicePixels / devicePixelRatio : raw;
}
