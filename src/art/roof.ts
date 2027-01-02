import { isOvercast, mains, mix, type Look } from '../scenery/look';
import type { Season } from '../scenery/calendar';
import {
  constellationsOf,
  SCOPE_RADIUS,
  starsAreOut,
  type Constellation,
  type ConstellationId,
} from '../stars/constellations';
import type { Point } from '../world/geometry';
import { BULBS_Y, OPEN_SKY, PARAPET, ROOF_FLOOR, ROOF_FURNITURE } from '../world/roof';
import { paintGarland } from './holidays';
import { box, INK, type Painter, type Px } from './room';
import { paintMoon, paintSkyBands, paintSun } from './sky';

const NIGHT_SKY = ['#2b2f6b', '#383d84', '#50509c', '#7566b0'];
const WOOD = { light: '#d39a6c', mid: '#a86f48', dark: '#7c4c38' };
const SNOW = '#f2f6ff';
const MOON: Point = { x: 290, y: 22 };

/** Two numbers that look random, always the same for the same `i`. */
const scatter = (i: number, w: number, h: number): Point => ({
  x: (i * 7919 + ((i * i) % 97) * 31) % w,
  y: (i * 4973 + ((i * i) % 89) * 17) % h,
});

export const roofSkyPainter = (look: Look): Painter => (px, w, h) => {
  paintSkyBands(px, look, NIGHT_SKY, w, h);
  if (!isOvercast(look)) paintMoon(px, look, NIGHT_SKY[0]!, MOON.x, MOON.y, 8);
  paintSun(px, look, w, h, 7);
};

/** Where a place on the map of the sky is seen from the terrace. */
const overRoof = ({ at }: Constellation, [x, y]: readonly [number, number]): Point => ({
  x: Math.round(at.x / 2 + x * 0.42),
  y: Math.round(10 + ((at.y - 95) / 130) * 24 + y * 0.34),
});

/** A line of single pixels, without its two ends. */
function dottedLine(px: Px, color: string, a: Point, b: Point, step = 1): void {
  const length = Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y));
  for (let i = step; i < length; i += step) {
    px(color, Math.round(a.x + ((b.x - a.x) * i) / length), Math.round(a.y + ((b.y - a.y) * i) / length), 1, 1);
  }
}

/** Drawn over the darkness of the night. What was found with the telescope is joined up. */
export const roofStarsPainter = (look: Look, has: (id: ConstellationId) => boolean): Painter => (px, w) => {
  if (!starsAreOut(look)) return;
  const shine = 1 - look.light;
  const star = (x: number, y: number, bright: number) => {
    if (y < 1 || y > OPEN_SKY - 2 || Math.hypot(x - MOON.x, y - MOON.y) < 12) return;
    px(`rgba(236, 240, 255, ${(bright * shine).toFixed(2)})`, x, y, 1, 1);
  };
  for (let i = 0; i < (look.blackout ? 260 : 90); i++) {
    const { x, y } = scatter(i + 1, w, OPEN_SKY);
    star(x, y, i % 7 === 0 ? 0.75 : 0.2 + (i % 4) * 0.08);
  }
  for (const constellation of constellationsOf(look.season)) {
    const stars = constellation.stars.map((at) => overRoof(constellation, at));
    if (has(constellation.id)) {
      for (const [a, b] of constellation.lines) dottedLine(px, `rgba(150, 190, 255, ${(0.42 * shine).toFixed(2)})`, stars[a]!, stars[b]!);
    }
    for (const { x, y } of stars) star(x, y, 1);
  }
};

/** Wall, tiles and the roofs of the neighbours. */
export const roofPainter = (look: Look): Painter => (px, w, h) => {
  const winter = look.season === 'winter';
  // Roofs next door, with what stands on roofs here: tanks, aerials and plants
  const near = mix('#2c2f63', mix(look.near, '#5b5a8c', 0.4), look.light);
  const nearLight = mix('#3b3f7c', mix(look.near, '#ffffff', 0.15), look.light);
  for (const [x, y, bw] of [[0, 78, 34], [44, 74, 40], [92, 80, 30], [190, 77, 36], [236, 72, 44]] as const) {
    px(near, x, y, bw, PARAPET.y - y);
    px(winter ? mix('#7f8bc0', SNOW, look.light) : nearLight, x, y, bw, 1);
  }
  px(near, 52, 66, 12, 8);
  px(nearLight, 52, 66, 12, 1);
  for (const [x, y] of [[74, 62], [200, 64], [272, 58]] as const) {
    px(near, x, y, 1, 18);
    for (const [dy, half] of [[1, 4], [4, 3], [7, 2]] as const) px(near, x - half, y + dy, half * 2 + 1, 1);
  }

  // The wall around the terrace
  const { y, h: wallHeight } = PARAPET;
  px(INK, 0, y - 1, w, wallHeight + 1);
  px('#c98f86', 0, y + 4, w, wallHeight - 5);
  for (let row = 0; row < 3; row++) {
    px('#a96f70', 0, y + 7 + row * 4, w, 1);
    for (let x = (row % 2) * 6; x < w; x += 12) px('#a96f70', x, y + 4 + row * 4, 1, 3);
  }
  px('#f0dcc8', 0, y, w, 4);
  px('#c9ab9f', 0, y + 3, w, 1);

  // Tiles
  const top = ROOF_FLOOR.y;
  px('#b98a78', 0, top, w, h - top);
  for (let row = 0, ty = top; ty < h; row++, ty += 12) {
    for (let col = 0; col * 16 < w; col++) {
      const shade = ['#c0917e', '#b78775', '#c69a86'][(row * 5 + col * 3 + ((row * col) % 4)) % 3]!;
      px(shade, col * 16, ty, 15, 11);
    }
    px('#99695f', 0, ty + 11, w, 1);
  }
  px('#8c5f58', 0, top, w, 2);
  if (winter) {
    px(SNOW, 0, y - 2, w, 3);
    for (let x = 0; x < w; x += 9) px(SNOW, x, y + 1, 4 + (x % 4), 1 + (x % 2));
    for (let x = 0; x < w; x += 23) px('#dfe7f6', x, top, 12 + (x % 9), 2 + (x % 3));
    for (let i = 0; i < 14; i++) {
      const at = scatter(i + 3, w, h - top - 6);
      px('#dfe7f6', at.x, top + 4 + at.y, 5 + (i % 6), 1);
      px('#dfe7f6', at.x + 1, top + 3 + at.y, 3 + (i % 4), 1);
    }
  }

  if (look.holiday) paintGarland(px, look.holiday, 0, y + 5, w);

  // Posts and wire of the string of bulbs
  for (const x of [2, w - 4]) px(INK, x, BULBS_Y - 2, 2, y - BULBS_Y + 2);
  for (let x = 3; x < w - 3; x++) px('#2f2748', x, bulbY(x), 1, 1);
};

const SPAN = 79;
const bulbY = (x: number) => BULBS_Y + Math.round(7 * Math.sin(((x % SPAN) / SPAN) * Math.PI));

/** Bulbs, drawn over the darkness. The last ones are behind the tank. */
export const roofGlowPainter = (look: Look): Painter => (px) => {
  for (let x = 9; x < ROOF_FURNITURE.tank.x; x += 10) {
    const color = ['#ffd98a', '#ffb38c', '#ffe9b8'][Math.floor(x / 10) % 3]!;
    px(mix(look.blackout ? '#4b4f78' : '#cdbfae', color, mains(look)), x, bulbY(x) + 1, 2, 3);
  }
};

export const paintHatch: Painter = (px, w, h) => {
  px(INK, 0, 0, w, h);
  px('#f2c46a', 2, 2, w - 4, h - 4);
  px('#d99a52', 2, 2, w - 4, 3);
  // Top of the ladder
  px(WOOD.dark, 9, 0, 2, h - 2);
  px(WOOD.dark, w - 11, 0, 2, h - 2);
  for (let y = 4; y < h - 2; y += 4) px(WOOD.mid, 9, y, w - 18, 2);
  px(WOOD.light, 0, h - 3, w, 2);
  px(INK, 0, h - 1, w, 1);
};

export const paintRoofTable: Painter = (px, w, h) => {
  const top = 20;
  for (const x of [3, w - 6]) px(INK, x, top, 3, h - top);
  px(WOOD.dark, 5, top + 9, w - 10, 2);
  box(px, 0, top, w, 7, WOOD.mid, WOOD.light);
  // Laptop
  box(px, 21, 6, 22, 14, '#39324f', '#5d5876');
  px('#9fe0d0', 24, 9, 9, 1);
  px('#ffd98a', 24, 12, 13, 1);
  px('#ff9f8c', 24, 15, 7, 1);
  px('#cfd3e6', 20, 20, 24, 2);
  // Oil lamp
  px(INK, 50, 4, 9, 1);
  px(INK, 51, 5, 7, 12);
  px('#ffe9a8', 52, 6, 5, 9);
  px('#ffb347', 53, 9, 3, 5);
  px('#c9605a', 50, 15, 9, 4);
  // A pot of herbs
  px('#5fae6c', 7, 10, 8, 5);
  px('#3f7a62', 9, 8, 4, 4);
  box(px, 7, 14, 8, 6, '#c9704c', '#e0895f');
};

export const parasolPainter = ({ season }: Look): Painter => (px, w, h) => {
  const mid = w / 2;
  px(INK, mid - 1, 4, 3, h - 4);
  px('#f4ead8', mid, 4, 1, h - 4);
  const height = 18;
  for (let y = 0; y < height; y++) {
    const half = Math.round((mid - 1) * Math.sin(((y + 1) / height) * (Math.PI / 2)));
    px(INK, mid - half - 1, y, half * 2 + 2, 1);
    for (let i = 0; i < 6; i++) {
      const from = Math.round(-half + (i * half) / 3);
      const to = Math.round(-half + ((i + 1) * half) / 3);
      px(i % 2 ? '#fff4e0' : '#4f9a94', mid + from, y, to - from, 1);
    }
  }
  for (let x = 2; x < w - 2; x += 14) {
    px(INK, x - 1, height, 12, 4);
    px((x / 14) % 2 < 1 ? '#4f9a94' : '#fff4e0', x, height, 10, 3);
  }
  px(INK, 0, height, w, 1);
  if (season === 'winter') px(SNOW, mid - 20, 1, 40, 2);
};

/** Styrofoam boxes with vegetables, as on every roof. */
export const plantersPainter = ({ season }: Look): Painter => (px, w, h) => {
  const leaves = season === 'winter' ? ['#55795f', '#7c9a78'] : ['#3f8a58', '#6fc077'];
  for (const [i, x] of [0, 30].entries()) {
    box(px, x, h - 13, 28, 13, '#eef1f6', '#ffffff');
    px('#c3cad9', x + 2, h - 5, 24, 1);
    px('#6b4636', x + 2, h - 13, 24, 2);
    for (let n = 0; n < 6; n++) {
      const lx = x + 3 + n * 4;
      const tall = i === 0 ? 4 + ((n * 3) % 4) : 9 + ((n * 5) % 6);
      px(leaves[0]!, lx + 1, h - 13 - tall, 1, tall);
      px(leaves[n % 2]!, lx, h - 13 - tall, 3, 2);
      px(leaves[(n + 1) % 2]!, lx - 1, h - 11 - tall + 2, 2, 2);
      px(leaves[1]!, lx + 2, h - 11 - tall + 3, 2, 2);
      // Chillies and tomatoes
      if (i === 1 && season !== 'winter') px(n % 2 ? '#e8483f' : '#ff8a4a', lx + 1, h - 8 - tall + 2, 2, 2);
    }
  }
  px(INK, 0, h - 1, w, 1);
};

/** Deck chair, seen from its foot. */
export const paintLounger: Painter = (px, w, h) => {
  px(INK, 2, 6, 2, h - 6);
  px(INK, w - 4, 6, 2, h - 6);
  box(px, 3, 0, w - 6, h - 12, '#f7ead2', '#ffffff');
  for (let x = 6; x < w - 7; x += 6) px('#e88f7a', x, 2, 3, h - 15);
  box(px, 6, 1, w - 12, 7, '#4f9a94', '#8fd0c4');
  box(px, 1, h - 14, w - 2, 9, '#f7ead2', '#ffffff');
  for (let x = 4; x < w - 5; x += 6) px('#e88f7a', x, h - 12, 3, 6);
  px(WOOD.mid, 0, h - 16, 3, 12);
  px(WOOD.mid, w - 3, h - 16, 3, 12);
  px(INK, 1, h - 4, 2, 4);
  px(INK, w - 3, h - 4, 2, 4);
};

/** With a slice of watermelon. */
export const paintSideTable: Painter = (px, w, h) => {
  px(INK, 3, 10, 2, h - 10);
  px(INK, w - 5, 10, 2, h - 10);
  box(px, 0, 7, w, 4, WOOD.mid, WOOD.light);
  px('#ffffff', 2, 6, 12, 1);
  px('#e8483f', 4, 2, 8, 2);
  px('#e8483f', 3, 3, 10, 2);
  px('#3f8a58', 3, 5, 10, 1);
  for (const x of [5, 8, 10]) px(INK, x, 3, 1, 1);
};

/** The steel water tank that every house here has on its roof. */
export const paintTank: Painter = (px, w, h) => {
  const stand = h - 22;
  for (const x of [3, w / 2 - 1, w - 6]) px(INK, x, stand, 3, 22);
  px('#5d5876', 3, stand + 10, w - 6, 2);
  px(INK, 2, 3, w - 4, stand);
  px(INK, 6, 0, w - 12, 4);
  px('#b7bfd4', 7, 1, w - 14, 3);
  px('#aab3cb', 3, 4, w - 6, stand - 2);
  px('#e9eef8', 7, 4, 4, stand - 2);
  px('#cdd5e6', 11, 4, 5, stand - 2);
  px('#838cab', w - 9, 4, 6, stand - 2);
  for (const y of [12, 22, 32]) px('#838cab', 3, y, w - 6, 1);
  px(INK, 1, stand, w - 2, 3);
  // Pipe down through the roof
  px('#7f88a6', w - 4, stand + 3, 2, 19);
};

/** Moves in the wind, and is taken in when it rains or snows. */
export const laundryPainter = (look: Look, gust: boolean): Painter => (px, w, h) => {
  for (const x of [0, w - 3]) {
    px(INK, x, 0, 3, h);
    px('#8b7f9c', x + 1, 1, 1, h - 1);
  }
  const rope = (x: number) => 3 + Math.round(3 * Math.sin((x / w) * Math.PI));
  for (let x = 2; x < w - 2; x++) px('#e9dfd0', x, rope(x), 1, 1);
  const pegs = [[8, 10], [24, 20], [50, 10], [64, 8]] as const;
  if (look.raining || look.snowing) {
    for (const [x] of pegs) px('#e88f7a', x, rope(x) - 1, 1, 3);
    return;
  }
  const blow = (row: number, long: number) => (gust ? Math.round((row / long) * 2) : 0);
  const cloth = (x: number, cw: number, long: number, color: string, shade: string, stripes = false) => {
    const top = rope(x + cw / 2) + 1;
    for (let row = 0; row < long; row++) {
      const left = x + blow(row, long);
      px(INK, left - 1, top + row, cw + 2, 1);
      px(stripes && row % 6 < 2 ? shade : color, left, top + row, cw, 1);
      px(shade, left + cw - 2, top + row, 1, 1);
    }
    px(INK, x + blow(long, long), top + long, cw, 1);
    px('#e88f7a', x + 1, top - 2, 1, 3);
    px('#e88f7a', x + cw - 2, top - 2, 1, 3);
  };
  const sleeves = (x: number, cw: number, color: string) => {
    const top = rope(x + cw / 2) + 1;
    for (const side of [x - 4, x + cw]) {
      px(INK, side - 1, top, 6, 7);
      px(color, side, top + 1, 4, 5);
    }
  };
  sleeves(10, 9, '#f2b134');
  cloth(10, 9, 15, '#f2b134', '#d8902a');
  cloth(25, 20, 25, '#dfe9f7', '#a9bfe0', true);
  sleeves(53, 8, '#7fb0c9');
  cloth(53, 8, 14, '#7fb0c9', '#5b8aa8');
  for (const [i, x] of [67, 71].entries()) cloth(x, 2, 6 + i, '#ff9f8c', '#d87d86');
};

/** A shooting star that flies down to the left. */
export const METEOR_SIZE = { w: 26, h: 11 };
export const paintMeteor: Painter = (px, w, h) => {
  for (let i = 0; i < w; i++) {
    px(`rgba(255, 250, 220, ${(1 - i / w).toFixed(2)})`, i, h - 1 - Math.floor((i * h) / w), 1, 1);
  }
  px('#ffffff', 0, h - 2, 2, 2);
};

/** All of the night sky, as seen through the telescope. */
export const scopeSkyPainter = (season: Season): Painter => (px, w, h) => {
  const bands = ['#0e1034', '#12143d', '#171a47', '#1b1d4f', '#201f55'];
  bands.forEach((color, i) => px(color, 0, Math.floor((i * h) / bands.length), w, Math.ceil(h / bands.length)));
  // The Milky Way, denser towards its middle
  for (let i = 0; i < 1500; i++) {
    const { x, y: seed } = scatter(i + 11, w, 1000);
    const off = ((seed / 1000) * 2 - 1) ** 3 * 62;
    const y = Math.round(h * 0.78 - x * 0.32 + off);
    if (y < 0 || y >= h) continue;
    px(i % 9 === 0 ? 'rgba(200, 190, 255, 0.55)' : 'rgba(140, 130, 220, 0.3)', x, y, i % 5 === 0 ? 2 : 1, 1);
  }
  for (let i = 0; i < 420; i++) {
    const { x, y } = scatter(i + 5, w, h);
    px(['rgba(200, 212, 255, 0.55)', 'rgba(255, 226, 190, 0.5)', 'rgba(170, 180, 240, 0.4)'][i % 3]!, x, y, 1, 1);
  }
  for (const { at, stars } of constellationsOf(season)) {
    for (const [i, [x, y]] of stars.entries()) {
      const [cx, cy] = [at.x + x, at.y + y];
      const color = ['#ffffff', '#dfe8ff', '#fff0d0'][i % 3]!;
      px('rgba(190, 205, 255, 0.35)', cx - 1, cy, 4, 2);
      px('rgba(190, 205, 255, 0.35)', cx, cy - 1, 2, 4);
      px(color, cx, cy, 2, 2);
    }
  }
};

/** Joins the stars of one constellation on the map of the sky. */
export function paintConstellationLines(px: Px, { at, stars, lines }: Constellation): void {
  const place = ([x, y]: readonly [number, number]) => ({ x: at.x + x, y: at.y + y });
  for (const [a, b] of lines) dottedLine(px, 'rgba(140, 200, 255, 0.85)', place(stars[a]!), place(stars[b]!));
}

/** Everything around the round picture in the telescope. */
export const paintScopeFrame: Painter = (px, w, h) => {
  const [cx, cy] = [w / 2, h / 2];
  for (let y = 0; y < h; y++) {
    const half = (r: number) => (Math.abs(y + 0.5 - cy) < r ? Math.round(Math.sqrt(r * r - (y + 0.5 - cy) ** 2)) : 0);
    const [hole, ring, edge] = [half(SCOPE_RADIUS), half(SCOPE_RADIUS + 3), half(SCOPE_RADIUS + 5)];
    px('#0d0a18', 0, y, cx - edge, 1);
    px('#0d0a18', cx + edge, y, cx - edge, 1);
    for (const [from, to, color] of [[ring, edge, '#3a3152'], [hole, ring, '#1d1730']] as const) {
      px(color, cx - to, y, to - from, 1);
      px(color, cx + from, y, to - from, 1);
    }
  }
  const mark = 'rgba(160, 180, 230, 0.35)';
  for (const d of [-26, 20]) {
    px(mark, cx + d, cy, 7, 1);
    px(mark, cx, cy + d, 1, 7);
  }
};

/** For the book: with its lines once it was found, otherwise only the stars to look for. */
export const STAR_ICON = { w: 64, h: 46 };
export const starIconPainter = ({ stars, lines }: Constellation, found: boolean): Painter => (px, w, h) => {
  px('#171a47', 0, 0, w, h);
  const [xs, ys] = [stars.map(([x]) => x), stars.map(([, y]) => y)];
  const middle = (all: number[]) => Math.round((Math.min(...all) + Math.max(...all)) / 2);
  const [mx, my] = [middle(xs), middle(ys)];
  const place = ([x, y]: readonly [number, number]) => ({ x: w / 2 + x - mx, y: h / 2 + y - my });
  if (found) for (const [a, b] of lines) dottedLine(px, '#7fb4e8', place(stars[a]!), place(stars[b]!));
  for (const star of stars) {
    const { x, y } = place(star);
    px(found ? '#ffffff' : '#9aa3d8', x, y, 2, 2);
  }
};

