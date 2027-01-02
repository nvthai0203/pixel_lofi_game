import { paintFishingCrate } from './fish';
import { GAME_HEIGHT } from '../config';
import type { Season } from '../scenery/calendar';
import {
  BOOKS_DOOR,
  DOOR_STEPS,
  HOME_DOOR,
  KERB_Y,
  LAMP_POSTS,
  MAILBOX,
  OFFICE_DOOR,
  PAVEMENT_Y,
  PHO_DOOR,
  PLOTS,
  STATION_DOOR,
  STREET_WIDTH,
  type PropId,
} from '../world/street';
import { fade, farSnow, mains, mix, mixRgb, scaleRgb, type Look, type Rgb } from '../scenery/look';
import { paintFirLights, paintGarland, paintParkFir } from './holidays';
import { LANTERN_COLORS, silkLantern } from './lanterns';
import { box, INK, unlitLamp, windowColor, type Painter, type Px } from './room';
import { paintMoon, paintSkyBands, paintStars, paintSun } from './sky';

const NIGHT_AMBIENT = [0.56, 0.53, 0.8] as const;
const NIGHT_SKY = ['#363b7c', '#454a92', '#5b58a4', '#7a68b2'];

/** General brightness of the street. */
export const streetAmbient = (look: Look): Rgb => mixRgb(scaleRgb(NIGHT_AMBIENT, look.blackout ? 0.66 : 1), look.outdoor, look.light);
/** Narrower than the street, because it scrolls slower. */
export const SKYLINE_WIDTH = 480;

const WOOD = { light: '#c98f5f', mid: '#a86f48', dark: '#7c4c38' };
/** Top edge of every roof. The office goes on above the picture. */
const ROOFS = { station: 18, home: 4, cafe: 20, books: 8, pho: 14, grocery: 24 } as const satisfies Partial<Record<keyof typeof PLOTS, number>>;
const ROOF_IDS = Object.keys(ROOFS) as (keyof typeof ROOFS)[];

interface Leaves {
  dark: string;
  mid: string;
  light: string;
}
const TREES: Record<Season, Leaves> = {
  spring: { dark: '#a8567c', mid: '#ee94b4', light: '#ffd0de' },
  summer: { dark: '#254d47', mid: '#3f7a62', light: '#5fa777' },
  autumn: { dark: '#8a4630', mid: '#d67c3a', light: '#f4b95a' },
  winter: { dark: '#4f6484', mid: '#c3d2e8', light: '#ffffff' },
};
/** The yellow blossoms of the south, next to the pink ones of the north. */
const MAI: Leaves = { dark: '#9a7426', mid: '#eebb3a', light: '#ffe68a' };
const BUSHES: Record<Season, Leaves & { grass: string; blades: string }> = {
  spring: { dark: '#2f6650', mid: '#57a070', light: '#ffc4d8', grass: '#5aa673', blades: '#8fd08c' },
  summer: { dark: '#2f5d50', mid: '#3f7a62', light: '#3f7a62', grass: '#4b8f6c', blades: '#6fb07c' },
  autumn: { dark: '#5f5538', mid: '#96843f', light: '#d69a45', grass: '#8f8a4a', blades: '#c4a650' },
  winter: { dark: '#2f4d55', mid: '#dbe6f6', light: '#ffffff', grass: '#d5e0f2', blades: '#ffffff' },
};
const SNOW = { light: '#f2f6ff', shade: '#c6d2ea' };

const LIT = '#ffd98a';
const UNLIT = '#3b3a63';

/** Letters of the signs, 5 rows high. Accents are added above and below. */
const GLYPHS: Record<string, readonly string[]> = {
  A: ['.xx.', 'x..x', 'xxxx', 'x..x', 'x..x'],
  C: ['.xxx', 'x...', 'x...', 'x...', '.xxx'],
  E: ['xxxx', 'x...', 'xxx.', 'x...', 'xxxx'],
  G: ['.xxx', 'x...', 'x.xx', 'x..x', '.xxx'],
  H: ['x..x', 'x..x', 'xxxx', 'x..x', 'x..x'],
  Đ: ['.xxx.', '.x..x', 'xxx.x', '.x..x', '.xxx.'],
  M: ['x...x', 'xx.xx', 'x.x.x', 'x...x', 'x...x'],
  N: ['x..x', 'xx.x', 'x.xx', 'x..x', 'x..x'],
  O: ['.xx.', 'x..x', 'x..x', 'x..x', '.xx.'],
  P: ['xxx.', 'x..x', 'xxx.', 'x...', 'x...'],
  S: ['.xxx', 'x...', '.xx.', '...x', 'xxx.'],
  T: ['xxx', '.x.', '.x.', '.x.', '.x.'],
  U: ['x..x', 'x..x', 'x..x', 'x..x', '.xx.'],
  V: ['x...x', 'x...x', '.x.x.', '.x.x.', '..x..'],
  Y: ['x.x', 'x.x', '.x.', '.x.', '.x.'],
};
/** Pixels of each accent, relative to the top-left corner of its letter. */
const ACCENTS: Record<string, readonly (readonly [number, number])[]> = {
  '\u0300': [[1, -3], [2, -2]], // grave
  '\u0301': [[2, -3], [1, -2]], // acute
  '\u0302': [[1, -3], [2, -3], [0, -2], [3, -2]], // circumflex
  '\u0309': [[1, -4], [2, -4], [2, -3], [1, -2]], // hook above
  '\u031b': [[4, 0], [4, -1]], // horn
  '\u0323': [[1, 6], [2, 6]], // dot below
};
const SPACE = 3;

/** Writes `text` with its letters standing between y and y + 5. Returns the width. */
export function write(px: Px, text: string, color: string, left: number, y: number): number {
  let x = left;
  let letter = left;
  for (const char of text.normalize('NFD')) {
    const accent = ACCENTS[char];
    const glyph = GLYPHS[char];
    if (accent) {
      for (const [dx, dy] of accent) px(color, letter + dx, y + dy, 1, 1);
    } else if (glyph) {
      glyph.forEach((row, dy) => [...row].forEach((dot, dx) => dot === 'x' && px(color, x + dx, y + dy, 1, 1)));
      letter = x;
      x += glyph[0]!.length + 1;
    } else if (char === ' ') {
      x += SPACE;
    } else {
      throw new Error(`The signs have no letter "${char}"`);
    }
  }
  return x - left - 1;
}

interface Sign {
  text: string;
  x: number;
  y: number;
  color: string;
}
export const SIGNS: readonly Sign[] = [
  { text: 'GA TÀU', x: 20, y: 43, color: '#ffd98a' },
  { text: 'CÀ PHÊ', x: 244, y: 43, color: '#ffe2a0' },
  { text: 'SÁCH', x: 351, y: 43, color: '#ff9fd0' },
  { text: 'PHỞ', x: 606, y: 43, color: '#ffcf7a' },
  { text: 'TẠP HÓA', x: 695, y: 43, color: '#9ff0d8' },
  { text: 'CÔNG TY', x: 813, y: 43, color: '#bfe0ff' },
];

export const streetSkyPainter = (look: Look): Painter => (px, w, h) => {
  paintSkyBands(px, look, NIGHT_SKY, w, h);
  paintStars(px, look, NIGHT_SKY, w, h, 46);
  paintSun(px, look, w, h, 7);
};

/** Two rows of towers and the moon. Drawn down to behind the houses. */
export const skylinePainter = (look: Look): Painter => (px, w, h) => {
  paintMoon(px, look, NIGHT_SKY[0]!, 400, 13, 6);

  const row = (color: string, lit: string, top: number, step: number, seed: number) => {
    for (let i = 0, x = -4; x < w; i++) {
      const tw = step + ((i * 7 + seed) % 9);
      const y = top + ((i * 13 + seed * 5) % 22);
      px(color, x, y, tw, h - y);
      if (look.season === 'winter') px(farSnow(look), x, y, tw, 1);
      if ((i + seed) % 4 === 0) px(color, x + Math.floor(tw / 2), y - 5, 1, 5);
      for (let r = 0; y + 3 + r * 5 < h; r++) {
        for (let c = 0; 2 + c * 4 < tw - 2; c++) {
          if ((r * 3 + c * 5 + i) % 7 < 2) px(lit, x + 2 + c * 4, y + 3 + r * 5, 1, 2);
        }
      }
      x += tw + (i % 3 === 0 ? 3 : 0);
    }
  };
  row(mix('#4a4a8c', look.far, look.light), windowColor('#8f86c4', look), 22, 18, 3);
  row(mix('#33356e', look.near, look.light), windowColor('#f2c46a', look), 36, 15, 1);
};

/** Wall of a house from `top` down to the pavement, with its roof edge. */
export function house(px: Px, x: number, w: number, top: number, wall: string, shade: string, roof: string): void {
  px(INK, x, top, w, PAVEMENT_Y - top);
  px(wall, x + 1, top, w - 2, PAVEMENT_Y - top);
  for (let i = x + 1; i < x + w - 8; i += 16) px(shade, i, top, 8, PAVEMENT_Y - top);
  px(INK, x - 1, top - 1, w + 2, 6);
  px(roof, x, top, w, 4);
}

/** Glass of a window upstairs, and the light along its top edge. */
function glass(look: Look, lit: boolean): readonly [fill: string, top: string] {
  const dim = [mix(UNLIT, '#86a6c8', look.light), mix('#54538a', '#c4dcec', look.light)] as const;
  if (!lit) return dim;
  // Somebody has lit a candle in there.
  const shine = look.blackout ? 0.3 * look.lamps : look.lamps;
  return [mix(dim[0], LIT, shine), mix(dim[1], '#ffe9b8', shine)];
}

export function upperWindow(px: Px, look: Look, x: number, y: number, w: number, h: number, lit: boolean): void {
  box(px, x, y, w, h, ...glass(look, lit));
  px(INK, x + Math.floor(w / 2), y + 1, 1, h - 2);
  px('#f4e4d0', x - 1, y + h, w + 2, 1);
}

export function awning(px: Px, x: number, y: number, w: number, color: string, stripe: string): void {
  px(INK, x - 1, y - 1, w + 2, 9);
  for (let i = 0; i < w; i += 6) {
    const part = Math.min(6, w - i);
    px((i / 6) % 2 ? stripe : color, x + i, y, part, 6);
    px((i / 6) % 2 ? stripe : color, x + i + 1, y + 6, Math.max(0, part - 2), 1);
  }
}

function signBoard(px: Px, x: number, w: number, color: string): void {
  box(px, x, 37, w, 14, color, '#5d5876');
}

/** Everything that stands still: houses, pavement and road. See-through where the sky shows. */
export const streetPainter = (look: Look): Painter => (px) => {
  paintGround(px, look);
  paintStation(px);
  paintHome(px, look);
  if (look.market) paintMarketGate(px, look);
  else paintAlley(px);
  paintCafe(px);
  paintBooks(px, look);
  paintPark(px, look);
  paintPho(px, look);
  paintGrocery(px);
  paintOffice(px, look);
  paintRiver(px, look);
  if (look.season === 'winter') paintSnow(px);
  else paintFallen(px, look);
};

function paintGround(px: Px, look: Look): void {
  px('#8d86a3', 0, PAVEMENT_Y, STREET_WIDTH, KERB_Y - PAVEMENT_Y);
  px('#6f6888', 0, PAVEMENT_Y, STREET_WIDTH, 2);
  for (let row = 0, y = PAVEMENT_Y + 2; y < KERB_Y; row++, y += 13) {
    px('#7c7594', 0, y + 12, STREET_WIDTH, 1);
    for (let x = (row % 2) * 13; x < STREET_WIDTH; x += 26) {
      px('#7c7594', x, y, 1, 12);
      if ((x * 3 + row * 7) % 5 === 0) px('#968fac', x + 1, y, 25, 12);
    }
  }
  px('#b7b0c8', 0, KERB_Y, STREET_WIDTH, 2);
  px('#5d5876', 0, KERB_Y + 2, STREET_WIDTH, 2);
  px('#4a4766', 0, KERB_Y + 4, STREET_WIDTH, GAME_HEIGHT - KERB_Y - 4);
  for (let x = 0; x < STREET_WIDTH; x += 23) px('#53506f', x, KERB_Y + 7 + ((x * 7) % 30), 9, 1);
  for (let x = 6; x < STREET_WIDTH; x += 32) px('#d8d2e4', x, 159, 16, 2);
  // Zebra crossing in front of the alley
  for (let y = KERB_Y + 6; y < GAME_HEIGHT; y += 7) px('#d8d2e4', 150, y, 34, 4);

  // Lights mirrored in the ground, which shines when it is wet
  const shine = mains(look) * (look.raining ? 0.42 : 0.14);
  const mirror = (x: number, w: number, rgb: string) => {
    for (let y = KERB_Y + 5; y < GAME_HEIGHT - 2; y += 3) {
      const t = (y - KERB_Y) / (GAME_HEIGHT - KERB_Y);
      const width = Math.max(2, Math.round(w * (1 - t * 0.6)));
      const wobble = [0, 1, -1, 2, 0, -2][y % 6]!;
      px(`rgba(${rgb}, ${(shine * (1 - t)).toFixed(2)})`, Math.round(x - width / 2 + wobble), y, width, 2);
    }
  };
  for (const lamp of LAMP_POSTS) mirror(lamp.x + 4, 9, '255, 217, 138');
  mirror(30, 44, '255, 210, 140');
  mirror(240, 54, '255, 190, 110');
  mirror(360, 44, '255, 140, 200');
  mirror(606, 50, '255, 170, 100');
  mirror(712, 58, '140, 240, 210');
  mirror(828, 66, '170, 210, 255');
}

/** A small old station with a clock in its gable. */
function paintStation(px: Px): void {
  const { x, w } = PLOTS.station;
  house(px, x, w, ROOFS.station, '#d3a860', '#caa058', '#8c4a48');
  for (let i = 0; i < 7; i++) {
    px(INK, x + 15 + i * 2, 14 - i * 2, 34 - i * 4, 3);
    px(i < 6 ? '#d3a860' : '#8c4a48', x + 16 + i * 2, 15 - i * 2, 32 - i * 4, 2);
  }
  box(px, x + 26, 7, 12, 12, '#fff4e0', '#ffffff');
  px(INK, x + 31, 9, 1, 5);
  px(INK, x + 31, 13, 4, 1);
  for (const at of [x + 8, x + 45]) {
    box(px, at, 25, 11, 9, '#f2c46a', '#ffe2a0');
    px('#8c4a48', at + 5, 26, 1, 7);
  }
  signBoard(px, x + 14, 36, '#5c2f42');
  // Door with a round arch, and the ticket window next to it
  const door = STATION_DOOR;
  box(px, door.x - 2, door.y - 2, door.w + 4, door.h + 2, '#f4e4d0', '#ffffff');
  box(px, door.x, door.y, door.w, door.h, '#6b3f4c', '#9a5c62');
  box(px, door.x + 3, door.y + 4, door.w - 6, 12, '#ffe2a0', '#fff6dc');
  px(INK, door.x + door.w / 2, door.y + 1, 1, door.h - 2);
  px('#f2c46a', door.x + 12, door.y + 19, 2, 3);
  box(px, x + 40, 56, 18, 14, '#ffe2a0', '#fff6dc');
  px('#4f6296', x + 46, 62, 6, 7);
  px('#f6c9a4', x + 47, 59, 4, 4);
  px('#22305c', x + 46, 58, 6, 2);
  box(px, x + 38, 70, 22, 3, '#a86f48', '#c98f5f');
  // Timetable
  box(px, x + 42, 75, 14, 8, '#2f3b46', '#5d5876');
  for (let i = 0; i < 2; i++) px('#ffcf7a', x + 44, 77 + i * 3, 9 - i * 3, 1);
}

function paintHome(px: Px, look: Look): void {
  const { x, w } = PLOTS.home;
  house(px, x, w, ROOFS.home, '#a98bb5', '#a183ae', '#7e5f8f');
  upperWindow(px, look, x + 8, 14, 16, 18, false);
  upperWindow(px, look, x + w - 24, 14, 16, 18, false);
  // The player's own window, with the curtains and the fairy lights of the room
  box(px, x + 36, 12, 40, 22, ...glass(look, true));
  px(INK, x + 55, 13, 2, 20);
  px('#d87d86', x + 37, 13, 5, 18);
  px('#d87d86', x + 70, 13, 5, 18);
  px('#f4e4d0', x + 34, 34, 44, 2);
  for (let i = 0; i < 3; i++) box(px, x + 40 + i * 12, 30, 8, 5, '#e0895f', '#5fa777');
  px('#7e5f8f', x + 1, 40, w - 2, 2);

  box(px, HOME_DOOR.x - 3, HOME_DOOR.y - 4, HOME_DOOR.w + 6, HOME_DOOR.h + 4, '#f4e4d0', '#ffffff');
  box(px, HOME_DOOR.x, HOME_DOOR.y, HOME_DOOR.w, HOME_DOOR.h, '#5f8f8a', '#8fc4b8');
  box(px, HOME_DOOR.x + 4, HOME_DOOR.y + 4, HOME_DOOR.w - 8, 11, LIT, '#ffe9b8');
  px('#4a736f', HOME_DOOR.x + 4, HOME_DOOR.y + 19, HOME_DOOR.w - 8, 9);
  px('#f2d49a', HOME_DOOR.x + HOME_DOOR.w - 4, HOME_DOOR.y + 17, 2, 2);
  // Letter boxes and pots next to the door
  for (let i = 0; i < 3; i++) box(px, x + 9 + i * 9, 53, 8, 7, '#8a7a9c', '#a595b5');
  box(px, MAILBOX.x, MAILBOX.y, MAILBOX.w, MAILBOX.h, '#d9483f', '#f0786a');
  px(INK, MAILBOX.x + 3, MAILBOX.y + 3, MAILBOX.w - 6, 2);
  px('#ffe9b8', MAILBOX.x + 5, MAILBOX.y + 7, MAILBOX.w - 10, 3);
  for (const at of [x + 80, x + 94]) {
    px('#2f5d50', at, 66, 10, 11);
    px('#5fa777', at + 1, 67, 8, 8);
    px('#86c98c', at + 2, 67, 5, 1);
    box(px, at + 1, 76, 8, 8, '#e0895f', '#f4ab7f');
  }
}

function paintAlley(px: Px): void {
  const { x, w } = PLOTS.alley;
  px('#3a3560', x, 46, w, PAVEMENT_Y - 46);
  px('#2f2b52', x, 46, w, 2);
  for (let y = 52; y < PAVEMENT_Y; y += 6) px('#443f6c', x + ((y / 6) % 2) * 6, y, 10, 1);
  // Washing line across the gap
  px(INK, x, 22, w, 1);
  px('#d87d86', x + 3, 23, 6, 8);
  px('#8fc0dc', x + 11, 23, 4, 10);
  px('#f4ead8', x + 17, 23, 5, 7);
  box(px, x + 5, 68, 13, 16, '#5f8f8a', '#8fc4b8');
}

/** The lane from the street, lit up while the market is open. */
function paintMarketGate(px: Px, look: Look): void {
  const { x, w } = PLOTS.alley;
  const bottom = PAVEMENT_Y;
  const glow = mix('#8a5a78', '#e88f5a', look.lamps);
  px('#5a3a5c', x, 40, w, bottom - 40);
  px(glow, x + 3, 52, w - 6, bottom - 52);
  px('#ffcf8a', x + 6, 60, w - 12, bottom - 60);
  // Stalls and people, far away
  px('#c9485a', x + 3, 58, 6, 4);
  px('#5fb09a', x + w - 9, 60, 6, 4);
  for (const [dx, color] of [[7, '#6a4a6c'], [11, '#4f5a86'], [15, '#8a4a5a']] as const) {
    px(color, x + dx, 70 + (dx % 4), 3, 7);
    px('#3a2740', x + dx, 68 + (dx % 4), 3, 3);
  }
  for (let y = 78; y < bottom; y += 3) px('#a8707a', x + 3, y, w - 6, 1);
  // Gate
  for (const side of [x, x + w - 3]) {
    px(INK, side, 40, 3, bottom - 40);
    px('#c9485a', side + 1, 40, 1, bottom - 40);
  }
  box(px, x - 1, 26, w + 2, 25, '#a8324a', '#e8665a');
}

function paintMarketGateGlow(px: Px, x: number): void {
  write(px, 'CHỢ', '#ffe08a', x + 4, 32);
  write(px, 'ĐÊM', '#ffe08a', x + 4, 44);
  for (const side of [x - 4, x + 20]) silkLantern(px, side, 51, 7, LANTERN_COLORS[0]);
}

function paintCafe(px: Px): void {
  const { x, w } = PLOTS.cafe;
  house(px, x, w, ROOFS.cafe, '#b07a5c', '#a87254', '#7c4c38');
  // Plants on the roof terrace
  for (let i = 0; i < 6; i++) {
    px('#2f5d50', x + 8 + i * 17, 12 + (i % 2) * 2, 11, 8);
    px('#5fa777', x + 9 + i * 17, 13 + (i % 2) * 2, 8, 4);
  }
  signBoard(px, x + 32, 48, '#3f2c3c');
  awning(px, x + 6, 52, 58, '#e07a72', '#f4ead8');
  box(px, x + 8, 60, 54, 20, '#ffcf8a', '#ffe2b0');
  px(INK, x + 26, 61, 1, 18);
  px(INK, x + 44, 61, 1, 18);
  // Guests behind the glass
  for (const at of [x + 14, x + 33, x + 51]) {
    px('#9a5f48', at, 69, 5, 4);
    px('#8c4f44', at - 1, 73, 7, 6);
  }
  box(px, x + 68, 52, 22, 32, WOOD.dark, WOOD.mid);
  box(px, x + 72, 56, 14, 16, '#ffcf8a', '#ffe2b0');
  px('#f2d49a', x + 86, 72, 2, 3);
  // Blackboard with the menu
  box(px, x + 94, 58, 13, 18, '#2f3b46', WOOD.light);
  for (let i = 0; i < 4; i++) px('#d5f1f2', x + 96, 62 + i * 3, 5 + ((i * 3) % 5), 1);
}

function paintBooks(px: Px, look: Look): void {
  const { x, w } = PLOTS.books;
  house(px, x, w, ROOFS.books, '#6f7fb0', '#6877a8', '#454a7c');
  upperWindow(px, look, x + 10, 17, 18, 14, true);
  upperWindow(px, look, x + 39, 17, 18, 14, false);
  upperWindow(px, look, x + 68, 17, 18, 14, true);
  signBoard(px, x + 30, 36, '#3a2c50');
  awning(px, x + 6, 52, w - 36, '#8c7aa8', '#c4b4dc');
  box(px, x + 8, 60, 58, 20, '#f7d9a8', '#ffe9c4');
  const books = ['#e07a72', '#6fa8a0', '#f2c46a', '#7f83bf', '#b06a94'];
  for (let i = 0; i < 17; i++) {
    const tall = 8 + ((i * 5) % 5);
    px(books[(i * 3) % books.length]!, x + 11 + i * 3, 79 - tall, 2 + (i % 2), tall);
  }
  box(px, BOOKS_DOOR.x, BOOKS_DOOR.y, BOOKS_DOOR.w, BOOKS_DOOR.h, '#454a7c', '#6b7db0');
  box(px, BOOKS_DOOR.x + 4, BOOKS_DOOR.y + 4, 12, 15, '#f7d9a8', '#ffe9c4');
  px('#f2c46a', BOOKS_DOOR.x + 15, BOOKS_DOOR.y + 21, 2, 3);
}

/** 0..n-1, the same for the same `i` but without a pattern that the eye can find. */
export function scatter(i: number, n: number): number {
  let bits = Math.imul(i + 1, 0x9e3779b1);
  bits = Math.imul(bits ^ (bits >>> 15), 0x85ebca6b);
  return ((bits ^ (bits >>> 13)) >>> 0) % n;
}

/** In the middle of the park, behind the bench. */
const FIR_X = PLOTS.park.x + 74;

/** Petals or leaves on the ground around the park. */
function paintFallen(px: Px, { season, holiday }: Look): void {
  if (season === 'summer') return;
  const { x, w } = PLOTS.park;
  for (let i = 0; i < 90; i++) {
    const left = i % 2 === 0;
    const { mid, light } = !left && holiday === 'tet' ? MAI : TREES[season];
    // Most of them right under the trees.
    const reach = i % 3 ? 60 : w;
    const at = x + (left ? 24 : 122) + scatter(i, reach) - reach / 2;
    px(i % 3 ? mid : light, at, PAVEMENT_Y + 1 + scatter(i + 200, 50), 2, 1);
  }
}

/** On everything that lies flat. The road is cleared. */
function paintSnow(px: Px): void {
  for (const id of ROOF_IDS) {
    const { x, w } = PLOTS[id];
    const top = ROOFS[id];
    px(SNOW.shade, x - 1, top - 1, w + 2, 2);
    px(SNOW.light, x - 1, top - 3, w + 2, 3);
    for (let i = 0; i < w - 4; i += 6) px(SNOW.light, x + i, top, 3 + (i % 4), 1 + ((i * 5) % 3));
  }
  const { station, cafe, books, pho, grocery, office, river, park } = PLOTS;
  for (const [x, y, w] of [
    [station.x + 14, 35, 36],
    [cafe.x + 5, 50, 60],
    [books.x + 5, 50, books.w - 34],
    [cafe.x + 31, 35, 50],
    [books.x + 29, 35, 38],
    [pho.x + 33, 35, 38],
    [grocery.x + 21, 35, 54],
    [office.x + 45, 35, 46],
    [OFFICE_DOOR.x - 6, 50, OFFICE_DOOR.w + 12],
    [river.x, 66, river.w],
    [park.x, 73, park.w],
  ] as const) {
    px(SNOW.light, x, y, w, 2);
  }
  // Swept against the houses, but not in front of the doors
  const doors = [HOME_DOOR.x + 10, grocery.x + 78, ...Object.values(DOOR_STEPS).map((step) => step.x)];
  for (let x = 0; x < STREET_WIDTH; x += 4) {
    if (doors.some((door) => Math.abs(x - door) < 16)) continue;
    const h = 2 + ((x * 7) % 5 > 2 ? 1 : 0) + ((x * 3) % 11 > 7 ? 1 : 0);
    px(SNOW.shade, x, PAVEMENT_Y, 4, 2);
    px(SNOW.light, x, PAVEMENT_Y + 1 - h, 4, h);
  }
  // Thin patches on the pavement, and a ridge along the kerb
  for (let i = 0; i < 170; i++) {
    const x = scatter(i, STREET_WIDTH);
    const y = PAVEMENT_Y + 5 + scatter(i + 300, 44);
    const w = 7 + scatter(i + 600, 16);
    px(SNOW.shade, x, y, w, 2);
    px(SNOW.light, x + 2, y - 1, w - 4, 2);
  }
  for (let x = 0; x < STREET_WIDTH; x += 5) {
    if (x > 146 && x < 186) continue;
    px(SNOW.shade, x, KERB_Y + 2, 5, 1);
    px(SNOW.light, x, KERB_Y - ((x * 3) % 7 > 3 ? 1 : 0), 5, 3);
  }
}

function paintPark(px: Px, look: Look): void {
  const { x, w } = PLOTS.park;
  const bushes = BUSHES[look.season];
  // Bushes and grass in front of the city
  px(bushes.dark, x, 62, w, 22);
  for (let i = 0; i < 13; i++) {
    px(bushes.dark, x + i * 12 - 1, 58 + (i % 3) * 2, 11, 8);
    px(bushes.mid, x + i * 12 + 1, 60 + (i % 3) * 2, 6, 3);
    px(bushes.light, x + i * 12 + 2 + (i % 2) * 2, 60 + (i % 3) * 2, 2, 1);
  }
  px(bushes.grass, x, 76, w, 8);
  for (let i = 0; i < 24; i++) px(bushes.blades, x + 3 + ((i * 29) % (w - 6)), 77 + (i % 3) * 2, 2, 1);
  const tree = (cx: number, top: number, leaves: Leaves) => {
    px(INK, cx - 3, top + 30, 6, 80 - top - 30);
    px(WOOD.dark, cx - 2, top + 30, 4, 79 - top - 30);
    for (const [dx, dy, tw, th] of [
      [-12, 0, 24, 14],
      [-19, 9, 38, 18],
      [-14, 24, 28, 10],
    ] as const) {
      px(leaves.dark, cx + dx, top + dy, tw, th);
    }
    for (const [dx, dy, tw, th] of [
      [-10, 2, 18, 9],
      [-17, 11, 28, 11],
      [-11, 25, 18, 5],
    ] as const) {
      px(leaves.mid, cx + dx, top + dy, tw, th);
    }
    px(leaves.light, cx - 8, top + 3, 9, 3);
    px(leaves.light, cx - 14, top + 12, 11, 3);
    px(leaves.light, cx + 2, top + 15, 6, 2);
    // Blossoms and coloured leaves are not as even as green ones.
    if (look.season === 'summer') return;
    for (let i = 0; i < 26; i++) {
      const color = [leaves.light, leaves.dark, leaves.mid][i % 3]!;
      px(color, cx - 16 + scatter(i, 30), top + 11 + scatter(i + 50, 14), 2, 1);
    }
  };
  tree(x + 24, 18, TREES[look.season]);
  tree(x + 122, 12, look.holiday === 'tet' ? MAI : TREES[look.season]);
  if (look.holiday === 'christmas') paintParkFir(px, FIR_X);
  for (let i = 4; i < w; i += 8) px('#4a4560', x + i, 74, 1, 10);
  px('#4a4560', x, 75, w, 1);
  px('#4a4560', x, 81, w, 1);
}

function paintPho(px: Px, look: Look): void {
  const { x, w } = PLOTS.pho;
  house(px, x, w, ROOFS.pho, '#c9a06a', '#c09660', '#8f5f48');
  upperWindow(px, look, x + 12, 21, 20, 13, true);
  upperWindow(px, look, x + 42, 21, 20, 13, true);
  upperWindow(px, look, x + 72, 21, 20, 13, false);
  signBoard(px, x + 34, 36, '#8c2f3c');
  // Open front with a bright dining room
  box(px, x + 6, 54, w - 12, 30, '#f2b87a', '#ffd9a0');
  px('#d99a62', x + 7, 74, w - 14, 9);
  // Glass door
  box(px, PHO_DOOR.x, PHO_DOOR.y, PHO_DOOR.w, PHO_DOOR.h, '#8c4f44', '#b5794a');
  box(px, PHO_DOOR.x + 4, PHO_DOOR.y + 4, 12, 18, '#ffe9b8', '#ffffff');
  px('#f2c46a', PHO_DOOR.x + 15, PHO_DOOR.y + 24, 2, 3);
  for (const at of [x + 10, x + 62]) {
    px('#cf5a4a', at, 54, 6, 7);
    px('#ffb37a', at + 1, 55, 4, 5);
    px('#f2c46a', at + 2, 61, 2, 3);
  }
}

function paintGrocery(px: Px): void {
  const { x, w } = PLOTS.grocery;
  house(px, x, w, ROOFS.grocery, '#5f8f8a', '#578580', '#3f5f66');
  // Water tank on the roof
  px(INK, x + 62, 9, 18, 13);
  px('#9aa3c0', x + 63, 10, 16, 11);
  px('#c4cbe0', x + 64, 10, 4, 11);
  px(INK, x + 64, 21, 2, 3);
  px(INK, x + 76, 21, 2, 3);
  signBoard(px, x + 22, 52, '#22494a');
  box(px, x + 5, 54, 58, 26, '#d5f5e8', '#ffffff');
  const goods = ['#e07a72', '#f2c46a', '#6fa8a0', '#8fc0dc', '#e8a07a'];
  for (let row = 0; row < 3; row++) {
    px('#8fa9a8', x + 7, 62 + row * 7, 54, 1);
    for (let i = 0; i < 13; i++) px(goods[(i * 2 + row) % goods.length]!, x + 8 + i * 4, 58 + row * 7, 3, 4);
  }
  box(px, x + 67, 54, 22, 30, '#d5f5e8', '#ffffff');
  px(INK, x + 78, 55, 1, 28);
  px('#8fa9a8', x + 75, 68, 2, 5);
  px('#8fa9a8', x + 80, 68, 2, 5);
  // Crates of fruit under the window
  for (let i = 0; i < 3; i++) {
    px(['#f0a050', '#e07a72', '#86c98c'][i]!, x + 9 + i * 18, 77, 13, 3);
    box(px, x + 7 + i * 18, 79, 17, 7, WOOD.mid, WOOD.light);
  }
}

/** Glass tower that goes on above the picture. */
function paintOffice(px: Px, look: Look): void {
  const { x, w } = PLOTS.office;
  px(INK, x, 0, w, PAVEMENT_Y);
  px('#5a76a6', x + 1, 0, w - 2, PAVEMENT_Y);
  for (let row = 0; row < 4; row++) {
    for (let i = 0; i < 9; i++) {
      const lit = (i * 3 + row * 5) % 7 < 3;
      const [fill, top] = glass(look, lit);
      px(fill, x + 6 + i * 14, 1 + row * 9, 12, 6);
      px(top, x + 6 + i * 14, 1 + row * 9, 12, 1);
    }
  }
  signBoard(px, x + 46, 44, '#22305c');
  // Bright lobby behind glass, with a front desk on each side of the door
  box(px, x + 6, 54, w - 12, 30, '#cfe2f2', '#ffffff');
  px('#a9bfd6', x + 7, 78, w - 14, 5);
  for (const at of [x + 14, x + w - 36]) {
    px('#4f6296', at + 9, 65, 5, 5);
    box(px, at, 70, 22, 10, WOOD.mid, WOOD.light);
  }
  for (const at of [x + 41, x + w - 42]) px('#8fa3bd', at, 55, 1, 28);
  const door = OFFICE_DOOR;
  box(px, door.x, door.y, door.w, door.h, '#e9f6ff', '#ffffff');
  px(INK, door.x + door.w / 2, door.y + 1, 1, door.h - 2);
  px('#8fa3bd', door.x + 10, 68, 1, 7);
  px('#8fa3bd', door.x + 16, 68, 1, 7);
  box(px, door.x - 6, 51, door.w + 12, 4, '#22305c', '#5a76a6');
  for (const at of [door.x - 13, door.x + door.w + 3]) {
    px('#2f5d50', at, 66, 10, 11);
    px('#5fa777', at + 1, 67, 8, 8);
    px('#86c98c', at + 2, 67, 5, 1);
    box(px, at + 1, 76, 8, 8, '#d8dcec', '#ffffff');
  }
}

function paintRiver(px: Px, look: Look): void {
  const { x, w } = PLOTS.river;
  const water = (night: string, day: string) => mix(night, day, look.light);
  px(water('#2c3168', mix(look.sky[1], '#2f6f9f', 0.35)), x, 56, w, PAVEMENT_Y - 56);
  px(water('#4a5294', look.sky[3]), x, 56, w, 1);
  // Waves, city lights and the moon or the sunset on the water
  for (let i = 0; i < 46; i++) {
    const y = 58 + ((i * 7) % 20);
    const color = i % 3 ? water('#3d4585', look.sky[1]) : water('#56609f', look.sky[2]);
    px(color, x + ((i * 53) % (w - 12)), y, 5 + (i % 4) * 2, 1);
  }
  for (const [at, color] of [
    [22, '#f2c46a'],
    [58, '#f2c46a'],
    [131, '#ff9f8c'],
    [176, '#f2c46a'],
  ] as const) {
    for (let y = 58; y < 74; y += 3) px(fade(color, mains(look)), x + at + ((y * 5) % 3), y, 3, 1);
  }
  const shimmer = look.light > 0.5 ? fade(look.sunColor, look.sunshine) : fade('#fff0c4', 1 - look.light);
  for (let y = 58; y < 78; y += 2) px(shimmer, x + 98 + ((y * 3) % 5), y, 9 - Math.floor((y - 58) / 4), 1);
  // Railing
  px('#8d86a3', x, 82, w, 2);
  for (let i = 2; i < w; i += 12) px('#6a6488', x + i, 69, 2, 14);
  px('#b7b0c8', x, 68, w, 2);
  px('#6a6488', x, 75, w, 1);
}

/** What shines by itself, so the darkness of the night is not applied to it. */
export const streetGlowPainter = (look: Look): Painter => (px) => {
  for (const { text, x, y, color } of SIGNS) write(px, text, look.blackout ? mix(color, '#2b2a52', 0.72) : color, x, y);
  // Strings of bulbs over the roof terrace
  const { x, w } = PLOTS.cafe;
  for (let i = 0; i < w; i++) {
    const y = 4 + Math.round(4 * Math.sin(((i % 56) / 56) * Math.PI));
    if (i % 8 === 4) px(look.blackout ? '#4b4f78' : ['#ffd98a', '#ff9f8c', '#9fe0d0'][Math.floor(i / 8) % 3]!, x + i, y, 2, 2);
  }
  if (look.market) paintMarketGateGlow(px, PLOTS.alley.x);
  const { holiday } = look;
  if (!holiday || look.blackout) return;
  for (const id of ROOF_IDS) paintGarland(px, holiday, PLOTS[id].x, ROOFS[id] + 3, PLOTS[id].w);
  if (holiday === 'christmas') paintFirLights(px, FIR_X);
};

export const PROP_PAINTERS: Record<Exclude<PropId, 'strayCat'>, Painter> = {
  cafeTable: (px, w, h) => {
    box(px, 0, 8, 6, h - 8, '#5f8f8a', '#8fc4b8');
    box(px, w - 6, 8, 6, h - 8, '#5f8f8a', '#8fc4b8');
    px(INK, w / 2 - 1, 8, 2, h - 8);
    box(px, 5, 5, w - 10, 4, '#f4ead8', '#ffffff');
    box(px, 10, 1, 5, 5, '#e88f7a', '#ffb39c');
  },
  parkBench: paintBench,
  riverBench: paintBench,
  fishingCrate: paintFishingCrate,
  phoCart: (px, w, h) => {
    // Roof on two posts, glass case, pot, wheels
    px(INK, 2, 6, 2, 24);
    px(INK, w - 4, 6, 2, 24);
    awning(px, 1, 1, w - 2, '#e07a72', '#ffe2a0');
    box(px, 23, 13, 18, 14, '#d5f1f2', '#ffffff');
    px('#e8a07a', 26, 16, 3, 6);
    px('#d87d86', 31, 16, 3, 5);
    px('#86c98c', 25, 23, 13, 3);
    box(px, 6, 18, 14, 9, '#9aa3c0', '#d8dcec');
    px(INK, 5, 20, 16, 1);
    box(px, 0, 26, w, 11, WOOD.mid, WOOD.light);
    px('#f4ead8', 4, 30, w - 8, 3);
    for (const x of [5, w - 14]) {
      px(INK, x, h - 8, 9, 8);
      px('#9aa3c0', x + 2, h - 6, 5, 4);
      px(INK, x + 4, h - 5, 1, 2);
    }
  },
};

function paintBench(px: Px, w: number, h: number): void {
  px(INK, 2, 8, 3, h - 8);
  px(INK, w - 5, 8, 3, h - 8);
  box(px, 0, 0, w, 4, WOOD.mid, WOOD.light);
  box(px, 0, 4, w, 4, WOOD.mid, WOOD.light);
  box(px, 0, 9, w, 5, WOOD.light, '#e0ab78');
}

export const lampPostPainter = (look: Look): Painter => (px, w, h) => {
  const mid = Math.floor(w / 2);
  px(INK, mid - 1, 12, 3, h - 12);
  px('#6a5c86', mid, 12, 1, h - 14);
  px(INK, mid - 3, h - 4, 7, 4);
  px(INK, mid - 1, 0, 3, 2);
  px(INK, 0, 2, w, 11);
  px(mix(unlitLamp(look), '#ffe9b8', mains(look)), 1, 4, w - 2, 7);
  px(mix(unlitLamp(look), '#ffd070', mains(look)), 1, 9, w - 2, 2);
  px(INK, mid, 4, 1, 7);
  if (look.season === 'winter') px(SNOW.light, 0, 1, w, 2);
  if (look.holiday === 'tet') {
    box(px, 1, 17, 7, 10, '#c93a3a', '#e8665a');
    px('#ffd35a', mid, 20, 1, 4);
    px('#ffd35a', mid - 1, 21, 3, 2);
  } else if (look.holiday === 'christmas') {
    for (let i = 0; i < 5; i++) px(i % 2 ? '#f2f6ff' : '#d8585a', mid - 1, 15 + i * 4, 3, 4);
  }
};

/** Blue sign with a bus on it. */
export const paintBusSign: Painter = (px, w, h) => {
  const mid = Math.floor(w / 2);
  px(INK, mid - 1, 12, 3, h - 12);
  px('#9aa3c0', mid, 12, 1, h - 14);
  px(INK, mid - 3, h - 4, 7, 4);
  box(px, 0, 0, w, 14, '#3f74c9', '#7fa8ec');
  px('#ffffff', 3, 4, 7, 6);
  px('#3f74c9', 4, 5, 5, 2);
  px('#ffffff', 4, 10, 1, 1);
  px('#ffffff', 8, 10, 1, 1);
  // Timetable
  box(px, mid - 3, 18, 7, 9, '#f4ead8', '#ffffff');
  px('#8d86a3', mid - 1, 21, 3, 1);
  px('#8d86a3', mid - 1, 23, 3, 1);
};

export const BUS_SIZE = { w: 104, h: 48 };
const BUS_WINDOWS = [6, 21, 36, 62, 77] as const;
/** Faces right. What shines is drawn by paintBusLights. */
export const paintBus: Painter = (px, w, h) => {
  px(INK, 2, 0, w - 5, h - 5);
  px(INK, 0, 3, w, h - 9);
  px('#4f9a78', 1, 3, w - 2, h - 10);
  px('#f4ead8', 3, 1, w - 7, 4);
  px('#3c7d61', 1, h - 14, w - 2, 7);
  px('#f4ead8', 1, 26, w - 2, 3);
  px('#7cc29c', 1, 29, w - 2, 1);
  for (const x of BUS_WINDOWS) px(INK, x - 1, 7, 15, 16);
  px(INK, w - 13, 7, 12, 19);
  // Door
  px(INK, 50, 7, 12, h - 15);
  px('#3c7d61', 51, 24, 10, h - 33);
  px(INK, w - 4, h - 16, 4, 4);
  px('#cf5a4a', 0, h - 16, 2, 5);
  for (const x of [14, w - 32]) {
    px('#2f5d50', x - 2, h - 15, 20, 8);
    px(INK, x + 2, h - 13, 12, 13);
    px(INK, x, h - 11, 16, 9);
    px('#5d5876', x + 4, h - 10, 8, 7);
    px('#b7b0c8', x + 6, h - 8, 4, 3);
  }
};

/** Bright windows with passengers, and the lamps. */
export const paintBusLights: Painter = (px, w, h) => {
  BUS_WINDOWS.forEach((x, i) => {
    px('#ffdf9c', x, 8, 13, 14);
    px('#fff0c8', x, 8, 13, 2);
    if (i === 1 || i === 4) return;
    px('#7a4f4a', x + 4, 12, 5, 5);
    px(['#6f8fb8', '', '#b06a94', '#5f8f8a'][i]!, x + 3, 17, 7, 5);
  });
  px('#ffdf9c', 51, 8, 4, 15);
  px('#ffdf9c', 57, 8, 4, 15);
  px('#bfe0ff', w - 12, 8, 10, 17);
  px('#e4f4ff', w - 12, 8, 4, 8);
  px('#fff4c8', w - 3, h - 15, 2, 2);
};

export const UMBRELLA_SIZE = { w: 28, h: 32 };
export const umbrellaPainter =
  (color: string, light: string): Painter =>
  (px, w, h) => {
    // Canopy, row by row, then the pole that ends in the hand
    [2, 10, 16, 20, 24, 26, 28, 28].forEach((row, y) => {
      px(INK, (w - row) / 2, y, row, 1);
      if (row > 2) px(color, (w - row) / 2 + 1, y, row - 2, 1);
      if (row > 10) px(light, (w - row) / 2 + 3, y, Math.floor(row / 4), 1);
    });
    for (let x = 0; x < w; x += 7) px(INK, x, 8, 7, 1);
    for (let x = 2; x < w; x += 7) px(color, x, 8, 3, 1);
    px(INK, 20, 8, 1, h - 8);
    px('#d9cfe4', 21, 8, 1, h - 10);
  };

export const MOTORBIKE_SIZE = { w: 36, h: 32 };
/** Faces right, with a rider in a raincoat. */
export const paintMotorbike: Painter = (px, _w, h) => {
  for (const x of [1, 24]) {
    px(INK, x + 2, h - 10, 6, 10);
    px(INK, x + 1, h - 9, 8, 8);
    px(INK, x, h - 8, 10, 6);
    px('#9aa3c0', x + 3, h - 7, 4, 4);
    px('#5d5876', x + 4, h - 6, 2, 2);
  }
  // Body, seat and front shield
  px(INK, 4, h - 15, 22, 7);
  px('#cf5a4a', 5, h - 14, 20, 5);
  px('#f08a6a', 5, h - 14, 20, 1);
  px(INK, 25, h - 19, 5, 13);
  px('#cf5a4a', 26, h - 18, 3, 11);
  px(INK, 27, h - 21, 5, 4);
  px('#ffe9b8', 30, h - 20, 2, 2);
  // Rider: cape, then helmet
  px(INK, 8, h - 25, 14, 15);
  px('#8fc0dc', 9, h - 24, 12, 13);
  px('#b9dcec', 9, h - 24, 3, 12);
  px(INK, 20, h - 21, 8, 4);
  px('#8fc0dc', 20, h - 20, 7, 2);
  px(INK, 10, h - 32, 11, 9);
  px('#f2c46a', 11, h - 31, 9, 4);
  px('#f6c9a4', 14, h - 27, 6, 3);
  px(INK, 18, h - 27, 1, 2);
};

export const HEADLIGHT_SIZE = { w: 44, h: 22 };
/** A dithered cone that gets wider and weaker. */
export const paintHeadlight: Painter = (px, w, h) => {
  for (let x = 0; x < w; x++) {
    const top = 2 + Math.floor(x / 9);
    const bottom = Math.min(h, 5 + Math.floor(x * 0.4));
    const alpha = (0.5 * (1 - x / w)).toFixed(2);
    for (let y = top; y < bottom; y++) {
      if ((x + y) % 2 === 0) px(`rgba(255, 225, 160, ${alpha})`, x, y, 1, 1);
    }
  }
};
