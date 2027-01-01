import { GAME_HEIGHT } from '../config';
import { HOME_DOOR, KERB_Y, LAMP_POSTS, OFFICE_DOOR, PAVEMENT_Y, PLOTS, STREET_WIDTH, type PropId } from '../world/street';
import { fade, mix, mixRgb, type Look, type Rgb } from '../scenery/look';
import { box, INK, windowColor, type Painter, type Px } from './room';
import { paintMoon, paintSkyBands, paintStars, paintSun } from './sky';

const NIGHT_AMBIENT = [0.56, 0.53, 0.8] as const;
const NIGHT_SKY = ['#363b7c', '#454a92', '#5b58a4', '#7a68b2'];

/** General brightness of the street. */
export const streetAmbient = (look: Look): Rgb => mixRgb(NIGHT_AMBIENT, look.outdoor, look.light);
/** Narrower than the street, because it scrolls slower. */
export const SKYLINE_WIDTH = 480;

const WOOD = { light: '#c98f5f', mid: '#a86f48', dark: '#7c4c38' };
const LIT = '#ffd98a';
const UNLIT = '#3b3a63';

/** Letters of the signs, 5 rows high. Accents are added above and below. */
const GLYPHS: Record<string, readonly string[]> = {
  A: ['.xx.', 'x..x', 'xxxx', 'x..x', 'x..x'],
  C: ['.xxx', 'x...', 'x...', 'x...', '.xxx'],
  E: ['xxxx', 'x...', 'xxx.', 'x...', 'xxxx'],
  G: ['.xxx', 'x...', 'x.xx', 'x..x', '.xxx'],
  H: ['x..x', 'x..x', 'xxxx', 'x..x', 'x..x'],
  M: ['x...x', 'xx.xx', 'x.x.x', 'x...x', 'x...x'],
  N: ['x..x', 'xx.x', 'x.xx', 'x..x', 'x..x'],
  O: ['.xx.', 'x..x', 'x..x', 'x..x', '.xx.'],
  P: ['xxx.', 'x..x', 'xxx.', 'x...', 'x...'],
  S: ['.xxx', 'x...', '.xx.', '...x', 'xxx.'],
  T: ['xxx', '.x.', '.x.', '.x.', '.x.'],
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
function house(px: Px, x: number, w: number, top: number, wall: string, shade: string, roof: string): void {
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
  return [mix(dim[0], LIT, look.lamps), mix(dim[1], '#ffe9b8', look.lamps)];
}

function upperWindow(px: Px, look: Look, x: number, y: number, w: number, h: number, lit: boolean): void {
  box(px, x, y, w, h, ...glass(look, lit));
  px(INK, x + Math.floor(w / 2), y + 1, 1, h - 2);
  px('#f4e4d0', x - 1, y + h, w + 2, 1);
}

function awning(px: Px, x: number, y: number, w: number, color: string, stripe: string): void {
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
  paintGarage(px, look);
  paintHome(px, look);
  paintAlley(px);
  paintCafe(px);
  paintBooks(px, look);
  paintPark(px);
  paintPho(px, look);
  paintGrocery(px);
  paintOffice(px, look);
  paintRiver(px, look);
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
  const shine = look.lamps * (look.raining ? 0.42 : 0.14);
  const mirror = (x: number, w: number, rgb: string) => {
    for (let y = KERB_Y + 5; y < GAME_HEIGHT - 2; y += 3) {
      const t = (y - KERB_Y) / (GAME_HEIGHT - KERB_Y);
      const width = Math.max(2, Math.round(w * (1 - t * 0.6)));
      const wobble = [0, 1, -1, 2, 0, -2][y % 6]!;
      px(`rgba(${rgb}, ${(shine * (1 - t)).toFixed(2)})`, Math.round(x - width / 2 + wobble), y, width, 2);
    }
  };
  for (const lamp of LAMP_POSTS) mirror(lamp.x + 4, 9, '255, 217, 138');
  mirror(240, 54, '255, 190, 110');
  mirror(360, 44, '255, 140, 200');
  mirror(606, 50, '255, 170, 100');
  mirror(712, 58, '140, 240, 210');
  mirror(828, 66, '170, 210, 255');
}

function paintGarage(px: Px, look: Look): void {
  const { x, w } = PLOTS.garage;
  house(px, x, w, 16, '#8c6a78', '#84626f', '#5f4a63');
  upperWindow(px, look, x + 10, 24, 14, 11, false);
  upperWindow(px, look, x + 38, 24, 14, 11, true);
  // Rolled-down shutter
  box(px, x + 8, 44, w - 16, 40, '#7a7fa0', '#989dbb');
  for (let y = 47; y < 82; y += 4) px('#666a8c', x + 9, y, w - 18, 1);
  px('#4a4766', x + w / 2 - 3, 79, 6, 2);
}

function paintHome(px: Px, look: Look): void {
  const { x, w } = PLOTS.home;
  house(px, x, w, 4, '#a98bb5', '#a183ae', '#7e5f8f');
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
  for (let i = 0; i < 4; i++) box(px, x + 12 + (i % 2) * 11, 54 + Math.floor(i / 2) * 8, 10, 7, '#c9704c', '#e0895f');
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

function paintCafe(px: Px): void {
  const { x, w } = PLOTS.cafe;
  house(px, x, w, 20, '#b07a5c', '#a87254', '#7c4c38');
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
  house(px, x, w, 8, '#6f7fb0', '#6877a8', '#454a7c');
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
  box(px, x + 70, 52, 20, 32, '#454a7c', '#6b7db0');
  box(px, x + 74, 56, 12, 15, '#f7d9a8', '#ffe9c4');
}

function paintPark(px: Px): void {
  const { x, w } = PLOTS.park;
  // Bushes and grass in front of the city
  px('#2f5d50', x, 62, w, 22);
  for (let i = 0; i < 13; i++) {
    px('#2f5d50', x + i * 12 - 1, 58 + (i % 3) * 2, 11, 8);
    px('#3f7a62', x + i * 12 + 1, 60 + (i % 3) * 2, 6, 3);
  }
  px('#4b8f6c', x, 76, w, 8);
  for (let i = 0; i < 24; i++) px('#6fb07c', x + 3 + ((i * 29) % (w - 6)), 77 + (i % 3) * 2, 2, 1);
  const tree = (cx: number, top: number) => {
    px(INK, cx - 3, top + 30, 6, 80 - top - 30);
    px(WOOD.dark, cx - 2, top + 30, 4, 79 - top - 30);
    for (const [dx, dy, tw, th] of [
      [-12, 0, 24, 14],
      [-19, 9, 38, 18],
      [-14, 24, 28, 10],
    ] as const) {
      px('#254d47', cx + dx, top + dy, tw, th);
    }
    for (const [dx, dy, tw, th] of [
      [-10, 2, 18, 9],
      [-17, 11, 28, 11],
      [-11, 25, 18, 5],
    ] as const) {
      px('#3f7a62', cx + dx, top + dy, tw, th);
    }
    px('#5fa777', cx - 8, top + 3, 9, 3);
    px('#5fa777', cx - 14, top + 12, 11, 3);
    px('#5fa777', cx + 2, top + 15, 6, 2);
  };
  tree(x + 24, 18);
  tree(x + 122, 12);
  for (let i = 4; i < w; i += 8) px('#4a4560', x + i, 74, 1, 10);
  px('#4a4560', x, 75, w, 1);
  px('#4a4560', x, 81, w, 1);
}

function paintPho(px: Px, look: Look): void {
  const { x, w } = PLOTS.pho;
  house(px, x, w, 14, '#c9a06a', '#c09660', '#8f5f48');
  upperWindow(px, look, x + 12, 21, 20, 13, true);
  upperWindow(px, look, x + 42, 21, 20, 13, true);
  upperWindow(px, look, x + 72, 21, 20, 13, false);
  signBoard(px, x + 34, 36, '#8c2f3c');
  // Open front with a bright dining room
  box(px, x + 6, 54, w - 12, 30, '#f2b87a', '#ffd9a0');
  px('#d99a62', x + 7, 74, w - 14, 9);
  px('#fff4e0', x + 70, 59, 20, 9);
  for (let i = 0; i < 3; i++) px('#8c4f44', x + 72, 61 + i * 2, 12 + ((i * 5) % 6), 1);
  for (const at of [x + 14, x + 86]) {
    px('#cf5a4a', at, 54, 6, 7);
    px('#ffb37a', at + 1, 55, 4, 5);
    px('#f2c46a', at + 2, 61, 2, 3);
  }
}

function paintGrocery(px: Px): void {
  const { x, w } = PLOTS.grocery;
  house(px, x, w, 24, '#5f8f8a', '#578580', '#3f5f66');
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
    for (let y = 58; y < 74; y += 3) px(fade(color, look.lamps), x + at + ((y * 5) % 3), y, 3, 1);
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
export const paintStreetGlow: Painter = (px) => {
  for (const { text, x, y, color } of SIGNS) write(px, text, color, x, y);
  // Strings of bulbs over the roof terrace
  const { x, w } = PLOTS.cafe;
  for (let i = 0; i < w; i++) {
    const y = 4 + Math.round(4 * Math.sin(((i % 56) / 56) * Math.PI));
    if (i % 8 === 4) px(['#ffd98a', '#ff9f8c', '#9fe0d0'][Math.floor(i / 8) % 3]!, x + i, y, 2, 2);
  }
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
  phoTable: (px, w, h) => {
    // The low plastic stools of every phở place
    for (const x of [0, w - 8]) {
      box(px, x, 7, 8, 3, '#e07a72', '#ff9f8c');
      px('#b25f5a', x + 1, 10, 2, h - 10);
      px('#b25f5a', x + 5, 10, 2, h - 10);
    }
    px(INK, 9, 5, 2, h - 5);
    px(INK, w - 11, 5, 2, h - 5);
    box(px, 6, 3, w - 12, 4, '#6fa8c0', '#a9d4e0');
    box(px, 10, 0, 6, 4, '#ffffff', '#f2c46a');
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
  px(mix('#dbe6ee', '#ffe9b8', look.lamps), 1, 4, w - 2, 7);
  px(mix('#b4c4d6', '#ffd070', look.lamps), 1, 9, w - 2, 2);
  px(INK, mid, 4, 1, 7);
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
