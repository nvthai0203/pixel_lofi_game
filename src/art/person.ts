import type { Worn } from '../outfit/Outfit';
import { PLAYER_FRAMES, PLAYER_SIZE, POSES, SPRITE_COLORS, type PixelMap, type PlayerRow } from './sprites';

export type Recolor = Readonly<Record<string, string>>;

export const PERSON_ROWS = Object.keys(PLAYER_FRAMES) as PlayerRow[];
export const PERSON_SHEET = { w: PLAYER_SIZE.w * POSES.length, h: PLAYER_SIZE.h * PERSON_ROWS.length };

export function drawMap(
  ctx: CanvasRenderingContext2D,
  map: PixelMap,
  left: number,
  top: number,
  colors: Recolor = SPRITE_COLORS,
): void {
  map.forEach((row, y) => {
    [...row].forEach((char, x) => {
      const color = colors[char];
      if (!color) return;
      ctx.fillStyle = color;
      ctx.fillRect(left + x, top + y, 1, 1);
    });
  });
}

/** Cat ears on the band of the headphones, over the top rows of the head. */
const EARS = {
  front: ['.opo......opo...', '.oppo....oppo...'],
  side: ['.....opo........', '....opppo.......'],
};

/** One sheet: a row per PlayerRow, a column per pose. */
export function drawPerson(ctx: CanvasRenderingContext2D, recolor: Recolor = {}, ears = false): void {
  const { w, h } = PLAYER_SIZE;
  const colors = { ...SPRITE_COLORS, ...recolor };
  PERSON_ROWS.forEach((name, row) => {
    PLAYER_FRAMES[name].forEach((map, col) => {
      drawMap(ctx, map, col * w, row * h, colors);
      if (!ears) return;
      // On a bench the head is lower in the picture.
      const head = map.findIndex((line) => /[^.]/.test(line));
      drawMap(ctx, name === 'side' ? EARS.side : EARS.front, col * w, row * h + head, colors);
    });
  });
}

export function drawPlayer(ctx: CanvasRenderingContext2D, { hair, shirt, headphones }: Worn): void {
  const recolor = {
    h: hair.color,
    H: hair.second,
    m: shirt.color,
    n: shirt.second,
    p: headphones.color,
  };
  ctx.clearRect(0, 0, PERSON_SHEET.w, PERSON_SHEET.h);
  drawPerson(ctx, recolor, headphones.ears);
}
