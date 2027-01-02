import { NEIGHBOURS, type NeighbourId } from '../neighbours/people';
import type { HostId } from '../radio/script';
import { drawMap } from './person';
import { INK, type Painter } from './room';
import {
  ATTENDANT_COLORS,
  BARISTA_COLORS,
  BOOKSELLER_COLORS,
  COLLEAGUE_COLORS,
  COOK_COLORS,
  MUSICIAN_COLORS,
  PLAYER_FRAMES,
  POSES,
  SPRITE_COLORS,
} from './sprites';

const COLORS: Record<NeighbourId, Record<string, string>> = {
  linh: BARISTA_COLORS,
  tu: COOK_COLORS,
  sau: BOOKSELLER_COLORS,
  trang: COLLEAGUE_COLORS[2]!,
  khoa: MUSICIAN_COLORS,
  hanh: ATTENDANT_COLORS,
};

export const PORTRAIT = { w: 16, h: 16 };

/** Nobody meets them, so only their faces are known. They keep the headphones on. */
const HOST_COLORS: Record<HostId, Record<string, string>> = {
  nang: { h: '#8a5636', H: '#b0774c', p: '#e8574a', m: '#f2c46a', n: '#d9a548' },
  may: { h: '#3b3f6e', H: '#5d66a0', p: '#f4b6b0', m: '#8f7fc4', n: '#7466a8' },
};

/** Head and shoulders, or only the outline of someone the player has not met. */
export function drawPortrait(ctx: CanvasRenderingContext2D, id: NeighbourId, known = true): void {
  drawFace(ctx, COLORS[id], known);
}

export const drawHost = (ctx: CanvasRenderingContext2D, id: HostId): void => drawFace(ctx, HOST_COLORS[id], true);

function drawFace(ctx: CanvasRenderingContext2D, recolor: Record<string, string>, known: boolean): void {
  const map = PLAYER_FRAMES.down[POSES.indexOf('idle')]!;
  const top = map.findIndex((line) => /[^.]/.test(line));
  const colors = { ...SPRITE_COLORS, ...recolor };
  const shade = Object.fromEntries(Object.keys(colors).map((key) => [key, '#3a2f52']));
  ctx.clearRect(0, 0, PORTRAIT.w, PORTRAIT.h);
  drawMap(ctx, map.slice(top, top + PORTRAIT.h - 1), 0, 1, known ? colors : shade);
}

/** Photos on two strings, one for each friend. */
export const photosPainter = (friends: readonly NeighbourId[]): Painter => (px, w) => {
  const backs = ['#f2c46a', '#9fd8c8', '#f4b6b0', '#b4caff', '#ffd98a', '#c9b4e8'];
  NEIGHBOURS.forEach(({ id }, i) => {
    const [x, y] = [1 + (i % 2) * 13, 1 + Math.floor(i / 2) * 13 + (i % 2)];
    if (i % 2 === 0) px('#5f4d68', 0, y, w, 1);
    if (!friends.includes(id)) return;
    const { h: hair, m: shirt } = COLORS[id];
    px(INK, x - 1, y, 12, 12);
    px('#fff8ea', x, y + 1, 10, 10);
    px(backs[i]!, x + 1, y + 2, 8, 7);
    px(hair!, x + 3, y + 3, 4, 2);
    px('#f6c9a4', x + 3, y + 5, 4, 2);
    px(shirt!, x + 2, y + 7, 6, 2);
    px('#e8574a', x + 4, y - 1, 2, 2);
  });
};
