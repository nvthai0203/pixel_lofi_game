import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import type { Rect } from '../world/geometry';

/** Every pixel of the game becomes a square of `zoom` pixels, so nothing gets blurred. */
export interface PhotoFormat {
  /** Width of the part of the picture that is kept. Its height is always kept whole. */
  width: number;
  zoom: number;
}
export const PHOTO_FORMATS = {
  /** 3840 x 2160. */
  desktop: { width: GAME_WIDTH, zoom: 12 },
  /** 1079 x 2340, as tall as most phones. */
  phone: { width: 83, zoom: 13 },
} satisfies Record<string, PhotoFormat>;

/** The part to keep, with the player at `focusX` in the middle as far as the picture goes. */
export function photoArea({ width }: PhotoFormat, focusX: number): Rect {
  const x = Math.round(focusX - width / 2);
  return { x: Math.max(0, Math.min(GAME_WIDTH - width, x)), y: 0, w: width, h: GAME_HEIGHT };
}

/** "pixel-lofi-2027-01-31-0905.png" */
export function photoName(at: Date): string {
  const two = (n: number) => String(n).padStart(2, '0');
  const day = `${at.getFullYear()}-${two(at.getMonth() + 1)}-${two(at.getDate())}`;
  return `pixel-lofi-${day}-${two(at.getHours())}${two(at.getMinutes())}.png`;
}
