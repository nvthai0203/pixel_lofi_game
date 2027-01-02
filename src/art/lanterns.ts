import { INK, type Px } from './room';

export const LANTERN_COLORS = [
  ['#e8574a', '#ff9a7a'],
  ['#f2b134', '#ffe08a'],
  ['#4fa79c', '#9fe8d8'],
  ['#d873a8', '#ffb6d8'],
  ['#6f8fe0', '#b4caff'],
] as const;

/** Round silk lantern, `w` wide, hanging from y. */
export function silkLantern(px: Px, x: number, y: number, w: number, [color, light]: readonly [string, string]): void {
  const mid = x + Math.floor(w / 2);
  px(INK, mid, y, 1, 2);
  px('#ffd35a', mid - 1, y + 2, 3, 1);
  px(color, x + 1, y + 3, w - 2, 6);
  px(color, x, y + 4, w, 4);
  px(light, x + 2, y + 3, 2, 6);
  px(light, mid, y + 4, 1, 4);
  px('#ffd35a', mid - 1, y + 9, 3, 1);
  px('#e8574a', mid, y + 10, 1, 3);
}
