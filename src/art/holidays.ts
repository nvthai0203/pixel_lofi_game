import type { Holiday } from '../scenery/calendar';
import { box, INK, type Painter, type Px } from './room';

const BULBS = ['#ffd35a', '#ff6f6f', '#7fd6ff', '#ff9fd0'];
const GOLD = '#ffd35a';

/** A fir from `top` down to `bottom`, as wide as `width` at its foot. */
function fir(px: Px, cx: number, top: number, bottom: number, width: number, snowy: boolean): void {
  const height = bottom - top;
  const tier = height / 4;
  for (let y = 0; y < height; y++) {
    // Each tier starts narrower than the one above it ended.
    const inTier = (y % tier) / tier;
    const reach = (Math.floor(y / tier) * 0.72 + inTier * 1.3 + 0.25) / 3.7;
    const half = Math.max(1, Math.round((width / 2) * reach));
    px('#1f4a40', cx - half, top + y, half * 2, 1);
    if (half > 2) px('#2f7358', cx - half + 1, top + y, Math.ceil(half * 1.1), 1);
    if (snowy && inTier > 0.8) px('#eef4ff', cx - half, top + y, Math.ceil(half * 0.8), 1);
  }
}

/** Calls `hang` for places spread over the fir. */
function baubles(cx: number, top: number, bottom: number, width: number, hang: (i: number, x: number, y: number) => void): void {
  let i = 0;
  for (let y = top + 9; y < bottom - 2; y += 6) {
    const half = ((width / 2) * (y - top)) / (bottom - top) - 3;
    for (let x = -half + ((i * 3) % 5); x <= half; x += 7) hang(i++, Math.round(cx + x), y);
  }
}

function star(px: Px, cx: number, y: number): void {
  px(GOLD, cx - 1, y, 2, 6);
  px(GOLD, cx - 3, y + 2, 6, 2);
  px('#fff6cf', cx - 1, y + 2, 2, 2);
}

/** Stands in the room: a fir with presents, or a peach tree in its pot. */
export const holidayPlantPainter = (holiday: Holiday): Painter => (px, w, h) => {
  const mid = w / 2;
  if (holiday === 'christmas') {
    px('#7c4c38', mid - 2, h - 9, 4, 8);
    fir(px, mid, 5, h - 7, w, false);
    baubles(mid, 5, h - 7, w, (i, x, y) => px(BULBS[i % BULBS.length]!, x, y, 2, 2));
    star(px, mid, 0);
    box(px, 1, h - 9, 9, 9, '#d8585a', '#f08a7a');
    px(GOLD, 5, h - 8, 1, 7);
    box(px, w - 9, h - 7, 9, 7, '#5f8fc4', '#9cc4ea');
    px('#ffffff', w - 5, h - 6, 1, 5);
    return;
  }
  // Branches, then blossoms and a few red envelopes
  px(INK, mid - 1, 14, 3, h - 26);
  for (const [x, y, bw] of [[4, 20, 10], [15, 15, 9], [6, 29, 8], [15, 26, 9]] as const) px(INK, x, y, bw, 2);
  for (const [x, y] of [[4, 15], [22, 11], [12, 3], [17, 7], [6, 25], [23, 22]] as const) px(INK, x, y, 1, 6);
  for (let i = 0; i < 46; i++) {
    const angle = i * 2.4;
    const r = Math.sqrt(i / 46);
    const x = Math.round(mid - 1 + Math.cos(angle) * r * 12);
    const y = Math.round(17 + Math.sin(angle) * r * 16);
    px(i % 3 ? '#f28fb0' : '#ffc4d6', x, y, 2, 2);
  }
  for (const [x, y] of [[5, 22], [20, 17], [11, 29]] as const) {
    px('#c93a3a', x, y, 3, 5);
    px(GOLD, x + 1, y + 2, 1, 1);
  }
  box(px, 5, h - 14, w - 10, 4, '#3f74a8', '#8fc0dc');
  box(px, 6, h - 11, w - 12, 11, '#f4ead8', '#ffffff');
  px('#3f74a8', 9, h - 7, w - 18, 2);
};

/** Hangs on the wall of the room: a wreath, or a pair of scrolls with good wishes. */
export const holidayWallPainter = (holiday: Holiday): Painter => (px, w, h) => {
  if (holiday === 'christmas') {
    for (let y = 0; y < w; y++) {
      for (let x = 0; x < w; x++) {
        const r = Math.hypot(x + 0.5 - w / 2, y + 0.5 - w / 2);
        if (r < w / 2 && r > w / 4) px((x * 5 + y * 3) % 7 < 3 ? '#2f7358' : '#1f4a40', x, y, 1, 1);
      }
    }
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2 + 0.3;
      px(i % 2 ? '#ff6f6f' : GOLD, Math.round(w / 2 - 1 + Math.cos(angle) * w * 0.37), Math.round(w / 2 - 1 + Math.sin(angle) * w * 0.37), 2, 2);
    }
    px('#d8585a', w / 2 - 5, w - 5, 4, 4);
    px('#d8585a', w / 2 + 1, w - 5, 4, 4);
    px('#f08a7a', w / 2 - 1, w - 4, 2, 3);
    px('#d8585a', w / 2 - 3, w - 1, 2, 5);
    px('#d8585a', w / 2 + 1, w - 1, 2, 5);
    return;
  }
  for (const x of [0, w - 9]) {
    box(px, x, 0, 9, h - 3, '#c93a3a', '#e8665a');
    px(GOLD, x, 0, 9, 1);
    px(GOLD, x, h - 4, 9, 1);
    // Something like brush strokes
    for (let i = 0; i < 4; i++) {
      const y = 4 + i * 6;
      px(GOLD, x + 3, y, 3, 1);
      px(GOLD, x + 4, y + 1, 1, 2);
      px(GOLD, x + (i % 2 ? 2 : 3), y + 3, 4, 1);
    }
  }
};

/** The big fir in the park. Its lights belong to `paintFirLights`. */
export const PARK_FIR = { top: 12, bottom: 74, width: 46 };
export function paintParkFir(px: Px, cx: number): void {
  px('#7c4c38', cx - 3, PARK_FIR.bottom, 6, 8);
  fir(px, cx, PARK_FIR.top, PARK_FIR.bottom, PARK_FIR.width, true);
}
export function paintFirLights(px: Px, cx: number): void {
  const { top, bottom, width } = PARK_FIR;
  baubles(cx, top, bottom, width, (i, x, y) => px(BULBS[i % BULBS.length]!, x, y, 2, 2));
  star(px, cx, top - 6);
}

/** Along the edge of a roof: coloured bulbs, or red lanterns. */
export function paintGarland(px: Px, holiday: Holiday, x: number, y: number, w: number): void {
  if (holiday === 'christmas') {
    for (let i = 3; i < w - 3; i += 6) px(BULBS[((x + i) / 6) % BULBS.length | 0]!, x + i, y + (i % 4 ? 1 : 0), 2, 2);
    return;
  }
  for (let i = 8; i < w - 8; i += 19) {
    px(GOLD, x + i + 2, y, 2, 1);
    px('#e8483f', x + i + 1, y + 1, 4, 6);
    px('#e8483f', x + i, y + 2, 6, 4);
    px('#ff8f6a', x + i + 1, y + 2, 1, 4);
    px(GOLD, x + i + 2, y + 7, 2, 3);
  }
}
