import type { Look } from '../scenery/look';
import { LANE_Y, BOTTLES, BOTTLE_TOP, MARKET_FURNITURE, MARKET_WIDTH } from '../world/market';
import { DECORATION_PAINTERS } from './decorations';
import { paintGarland } from './holidays';
import { LANTERN_COLORS, silkLantern } from './lanterns';
import { box, INK, type Painter, type Px } from './room';
import { paintSkyBands, paintStars } from './sky';
import { awning, house, upperWindow, write } from './street';

const NIGHT_SKY = ['#2f3474', '#3f4389', '#58539f', '#7a68b2'];
const WOOD = { light: '#d39a6c', mid: '#a86f48', dark: '#7c4c38' };

/** Draws with everything moved by `dx`, `dy`. */
const moved =
  (px: Px, dx: number, dy: number): Px =>
  (color, x, y, w, h) =>
    px(color, x + dx, y + dy, w, h);

/** Backs of the houses along the lane: left edge, width, roof, wall, its shade, and the colour of the roof. */
const HOUSES = [
  [0, 86, 30, '#9a7fb0', '#9277a8', '#6a5578'],
  [86, 74, 20, '#b98a78', '#b08270', '#7c4c38'],
  [160, 98, 34, '#7f93b0', '#788ba8', '#4f6080'],
  [258, 84, 24, '#a8788c', '#9f7084', '#70485c'],
  [342, 100, 36, '#8f9a7c', '#879275', '#5d6650'],
  [442, 72, 22, '#a98ab8', '#a082b0', '#6a5578'],
  [514, 86, 32, '#b58a6a', '#ac8262', '#7c4c38'],
] as const;

/** Sky, houses and ground. */
export const marketPainter = (look: Look): Painter => (px, w, h) => {
  paintSkyBands(px, look, NIGHT_SKY, w, 48);
  paintStars(px, look, NIGHT_SKY, w, 30, 60);

  HOUSES.forEach(([x, hw, top, wall, shade, roof], i) => {
    house(px, x, hw, top, wall, shade, roof);
    for (let n = 0; n * 30 + 26 < hw; n++) upperWindow(px, look, x + 10 + n * 30, top + 9, 14, 13, (n + i) % 3 !== 1);
    if (look.season === 'winter') px('#f2f6ff', x, top - 1, hw, 2);
  });
  if (look.holiday) paintGarland(px, look.holiday, 0, 62, w);

  // Paving stones
  px('#8c7488', 0, LANE_Y, w, h - LANE_Y);
  px('#5f4d68', 0, LANE_Y, w, 2);
  for (let row = 0, y = LANE_Y + 2; y < h; row++, y += 12) {
    for (let col = 0; col * 20 < w + 20; col++) {
      const shade = ['#957c8f', '#8a7286', '#9d8496'][(row * 5 + col * 3 + ((row * col) % 4)) % 3]!;
      px(shade, col * 20 - (row % 2) * 10, y, 19, 11);
    }
    px('#75607a', 0, y + 11, w, 1);
  }
  if (look.raining) {
    // Puddles that mirror the lanterns
    for (let i = 0; i < 12; i++) {
      const [x, y] = [(i * 97 + 30) % (w - 40), 104 + ((i * 41) % 66)];
      px('#6f6f9c', x, y, 18 + (i % 3) * 6, 2);
      px('#6f6f9c', x + 4, y - 1, 12 + (i % 3) * 4, 4);
      px(i % 2 ? '#ffb38c' : '#ffd98a', x + 8, y, 5, 1);
    }
  }
  if (look.season === 'winter') {
    for (let x = 0; x < w; x += 21) px('#dfe7f6', x, LANE_Y, 11 + (x % 8), 2 + (x % 3));
  }
};

const SPAN = 100;
const stringY = (x: number) => 5 + Math.round(11 * Math.sin(((x % SPAN) / SPAN) * Math.PI));

/** Strings of lanterns across the lane, drawn over the darkness. */
export const paintMarketGlow: Painter = (px, w) => {
  for (let x = 0; x < w; x++) px('#2f2748', x, stringY(x), 1, 1);
  for (let x = 6, i = 0; x < w - 8; x += 17, i++) silkLantern(px, x, stringY(x + 4) + 1, 9, LANTERN_COLORS[i % 5]!);
};

/** Posts, awning and counter of a stall. What is for sale goes into the open part, y 10 to 38. */
function stall(px: Px, w: number, h: number, cloth: string, stripe: string, front: string, text: string, toTheRight = false): void {
  for (const x of [1, w - 4]) {
    px(INK, x, 6, 3, 34);
    px(WOOD.mid, x + 1, 6, 1, 34);
  }
  awning(px, 1, 1, w - 2, cloth, stripe);
  px(INK, 1, 0, w - 2, 1);
  box(px, 0, 38, w, h - 38, front, WOOD.light);
  px(WOOD.light, 1, 39, w - 2, 2);
  px(INK, 0, 41, w, 1);
  // The name on a board, where nobody stands in front of it
  const width = write(() => {}, text, '', 0, 0);
  const left = toTheRight ? w - width - 8 : Math.round((w - width) / 2);
  box(px, left - 4, 43, width + 8, 14, '#3a2740', '#5d4563');
  write(px, text, '#ffe08a', left, 49);
  px(INK, 2, h - 1, w - 4, 1);
}

export const paintSweetsStall: Painter = (px, w, h) => {
  stall(px, w, h, '#5fb09a', '#fff4e0', '#8f5a72', 'CHÈ');
  // Jars of beans, jelly and coconut milk
  const jars = ['#8a3f4a', '#f2c46a', '#5fa777', '#f7f0e4', '#c05a7a'];
  jars.forEach((color, i) => {
    const x = 5 + i * 8;
    box(px, x, 27, 7, 11, '#dfeef2', '#ffffff');
    px(color, x + 1, 30, 5, 7);
    px('#ffffff', x + 1, 29, 1, 7);
    px(INK, x + 1, 26, 5, 1);
  });
  // Glasses, ready to be filled
  for (const x of [57, 62]) {
    px('#dfeef2', x, 33, 4, 5);
    px('#c05a7a', x, 35, 4, 2);
  }
};

export const paintGrill: Painter = (px, w, h) => {
  stall(px, w, h, '#e88f4a', '#ffe9c0', '#7c5a4a', 'NƯỚNG');
  // Charcoal under the wire, with rice paper on top
  box(px, 26, 31, 31, 8, '#4a4250', '#7f7688');
  for (let x = 28; x < 55; x += 3) px(x % 2 ? '#ff8a3a' : '#ffc04a', x, 35, 2, 2);
  px('#c8c2d0', 26, 31, 31, 1);
  for (const x of [28, 42]) {
    px('#e0a860', x, 28, 13, 3);
    px('#ffe2a0', x + 1, 27, 11, 2);
    for (const [dx, color] of [[2, '#ff8a4a'], [5, '#6fb07c'], [8, '#ff8a4a']] as const) px(color, x + dx, 27, 2, 1);
  }
  // Eggs
  for (const x of [5, 9]) px('#fff4e0', x, 35, 3, 3);
};

export const paintTossBooth: Painter = (px, w, h) => {
  const { x: left, y: top } = MARKET_FURNITURE.toss;
  stall(px, w, h, '#d873a8', '#fff4e0', '#6a5a9c', 'NÉM VÒNG', true);
  // Prizes on a shelf
  box(px, 5, 10, 64, 17, '#4f4478', '#6a5a9c');
  const prizes = [['teddy', 12, 13], ['bunny', 10, 16], ['duck', 13, 11], ['shark', 26, 10]] as const;
  let x = 6;
  for (const [id, pw, ph] of prizes) {
    DECORATION_PAINTERS[id](moved(px, x, 27 - ph), pw, ph);
    x += pw;
  }
  for (const [i, middle] of BOTTLES.entries()) {
    const [bx, by] = [middle - left, BOTTLE_TOP - top];
    const color = ['#5fa777', '#4f8fc0', '#c9805a'][i % 3]!;
    px(INK, bx - 1, by, 4, 4);
    px(color, bx, by + 1, 2, 3);
    px(INK, bx - 2, by + 4, 6, 8);
    px(color, bx - 1, by + 4, 4, 8);
    px('#ffffff', bx - 1, by + 5, 1, 5);
  }
};

/** One ring of the game. */
export const RING_SIZE = { w: 9, h: 5 };
export const paintRing: Painter = (px, w, h) => {
  px('#ffe27a', 2, 0, w - 4, 1);
  px('#ffe27a', 0, 1, 2, h - 2);
  px('#ffe27a', w - 2, 1, 2, h - 2);
  px('#e8963a', 2, h - 1, w - 4, 1);
};

export const paintLanternStall: Painter = (px, w, h) => {
  stall(px, w, h, '#c9485a', '#ffe08a', '#8a4a4a', 'ĐÈN');
  px(INK, 3, 10, w - 6, 1);
  for (const [i, x] of [6, 17, 48, 59].entries()) silkLantern(px, x, 11, 9, LANTERN_COLORS[i]!);
  for (const [i, x] of [6, 17, 48, 59].entries()) silkLantern(px, x + 1, 25, 7, LANTERN_COLORS[(i + 2) % 5]!);
};

/** Low plastic table with a laptop and a glass of tea. */
export const paintMarketTable: Painter = (px, w, h) => {
  const top = 14;
  for (const x of [3, w - 6]) px(INK, x, top, 3, h - top);
  box(px, 0, top, w, 7, '#4f86c6', '#8fbcf0');
  px('#3a6aa6', 3, top + 7, w - 6, 3);
  box(px, 14, 0, 22, 14, '#39324f', '#5d5876');
  px('#9fe0d0', 17, 3, 9, 1);
  px('#ffd98a', 17, 6, 13, 1);
  px('#ff9f8c', 17, 9, 7, 1);
  px('#cfd3e6', 13, top, 24, 2);
  px('#dfeef2', 5, 8, 5, 7);
  px('#c98f5a', 5, 10, 5, 5);
};

/** Microphone, loudspeaker, a carpet and a hat for coins. 46 wide. */
export const STAGE_SIZE = { w: 46, h: 40 };
export const paintStage: Painter = (px, w, h) => {
  box(px, 2, h - 15, w - 4, 13, '#a8485a', '#d8707a');
  for (let x = 4; x < w - 4; x += 4) px('#ffd98a', x, h - 4, 2, 1);
  box(px, w - 12, h - 29, 12, 17, '#39324f', '#5d5876');
  px('#8d86a3', w - 9, h - 26, 6, 5);
  px('#8d86a3', w - 8, h - 19, 4, 4);
  px('#7fe0a0', w - 3, h - 27, 1, 1);
  px(INK, 7, 9, 1, h - 20);
  px(INK, 4, h - 11, 7, 1);
  px(INK, 7, 9, 5, 1);
  px('#c8c2d0', 11, 7, 3, 4);
};

/** Held across the knees. */
export const GUITAR_SIZE = { w: 22, h: 9 };
export const paintHeldGuitar: Painter = (px) => {
  px(INK, 0, 1, 11, 8);
  px('#d98a4a', 1, 2, 9, 6);
  px('#f2b070', 1, 2, 9, 1);
  px(INK, 5, 4, 3, 3);
  px(INK, 10, 2, 10, 3);
  px('#8a5a3c', 10, 3, 9, 1);
  px(INK, 18, 0, 4, 4);
  px('#c98f5f', 19, 1, 2, 2);
};

export const paintHat: Painter = (px, w, h) => {
  px(INK, 0, h - 3, w, 3);
  px(INK, 2, 0, w - 4, h);
  px('#6a5a86', 3, 1, w - 6, h - 2);
  px('#ffd35a', 4, 1, 2, 1);
  px('#ffd35a', 7, 1, 1, 1);
};

export const MARKET_SIZE = { w: MARKET_WIDTH, h: 180 };
