import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import { FAN_X, PHO_FLOOR, PHO_TUBES, TUBE_WIDTH } from '../world/phoShop';
import { box, INK, type Painter, type Px } from './room';
import { write } from './street';

export const PHO_AMBIENT = [0.66, 0.58, 0.64] as const;

const STEEL = { light: '#e8ecf5', mid: '#aab2c8', dark: '#747c9a' };
const WOOD = { light: '#c98f5f', mid: '#a86f48', dark: '#7c4c38' };

export const paintPhoShop: Painter = (px) => {
  const floor = PHO_FLOOR.y;
  // Yellow wall above green tiles
  px('#e6c684', 0, 0, GAME_WIDTH, 46);
  for (let i = 0; i < 24; i++) px('#dcb974', (i * 53) % GAME_WIDTH, 6 + ((i * 17) % 36), 9, 1);
  px('#c9a05f', 0, 0, GAME_WIDTH, 2);
  px('#6a9f8e', 0, 46, GAME_WIDTH, floor - 46);
  for (let y = 46, line = 0; y < floor - 1; y += 7, line++) {
    for (let x = line % 2 ? -7 : 0; x < GAME_WIDTH; x += 14) {
      px('#7fb5a2', x, y, 13, 6);
      px('#a5d0bf', x, y, 13, 1);
    }
  }
  px('#5f8f80', 0, 45, GAME_WIDTH, 1);
  px(INK, 0, floor - 1, GAME_WIDTH, 1);

  // Old patterned cement tiles
  for (let y = floor, line = 0; y < GAME_HEIGHT; y += 16, line++) {
    for (let x = 0, col = 0; x < GAME_WIDTH; x += 16, col++) {
      px((line + col) % 2 ? '#d9b797' : '#cda687', x, y, 16, 16);
      px('#b0705c', x + 7, y + 4, 2, 8);
      px('#b0705c', x + 4, y + 7, 8, 2);
      px('#6f9a92', x, y, 2, 2);
      px('#6f9a92', x + 14, y + 14, 2, 2);
    }
  }
  px('#9a705c', 0, floor, GAME_WIDTH, 2);

  for (const x of PHO_TUBES) {
    px(STEEL.dark, x - 2, 2, TUBE_WIDTH + 4, 2);
    px('#fffbe0', x, 4, TUBE_WIDTH, 2);
  }
  px(INK, FAN_X, 0, 2, 7);

  // Sign, prices and a calendar with pages to tear off
  box(px, 222, 12, 32, 22, '#a8323c', '#d8585a');
  write(px, 'PHỞ', '#ffe2a0', 231, 21);
  box(px, 262, 10, 44, 26, '#fff4e0', '#ffffff');
  for (let i = 0; i < 5; i++) {
    px('#8c4f44', 266, 14 + i * 4, 14 + ((i * 7) % 11), 1);
    px('#c93a3a', 294, 14 + i * 4, 8, 1);
  }
  box(px, 184, 14, 16, 22, '#ffffff', '#ffffff');
  px('#c93a3a', 185, 15, 14, 5);
  px('#c93a3a', 189, 23, 2, 7);
  px('#c93a3a', 193, 23, 2, 7);
};

/** Blades of the fan, in one of two positions. */
export const fanPainter = (turned: boolean): Painter => (px, w, h) => {
  const mid = w / 2;
  const reach = turned ? w / 4 : mid;
  px('#8f5f48', mid - reach, 2, reach * 2, 2);
  px('#c98f5f', mid - reach, 2, reach * 2, 1);
  if (turned) px('#8f5f48', mid - 5, 1, 10, h - 2);
  box(px, mid - 4, 0, 8, h, '#b9863f', '#f2c46a');
};

const bowl = (px: Px, x: number, y: number) => {
  px(INK, x, y, 12, 2);
  px('#f0d9a0', x + 1, y, 10, 1);
  px('#5fa777', x + 3, y, 2, 1);
  px('#c9605a', x + 7, y, 2, 1);
  px(INK, x + 1, y + 2, 10, 3);
  px('#ffffff', x + 2, y + 1, 8, 3);
  px('#5f8fc4', x + 2, y + 2, 8, 1);
};
/** Chopsticks, spoons, lime and chilli, as on every table. */
const condiments = (px: Px, x: number, y: number) => {
  px(WOOD.dark, x + 1, y - 5, 1, 5);
  px(WOOD.light, x + 3, y - 6, 1, 6);
  box(px, x, y - 1, 6, 6, '#c9605a', '#ff9f8c');
  box(px, x + 7, y, 5, 5, '#fff4e0', '#ffffff');
  px('#86c98c', x + 8, y, 2, 1);
};

/** Long steel table under the window, with the player's laptop and the guest's bowl. */
export const paintPhoTable: Painter = (px, w, h) => {
  for (const x of [3, w - 7]) box(px, x, 22, 4, h - 22, STEEL.mid, STEEL.light);
  px(STEEL.dark, 4, 31, w - 8, 2);
  box(px, 0, 14, w, 10, STEEL.mid, STEEL.light);
  px(STEEL.light, 2, 16, w - 4, 2);
  px(STEEL.dark, 1, 21, w - 2, 2);
  bowl(px, 20, 11);
  condiments(px, 42, 12);
  box(px, 70, 2, 20, 14, '#4a4560', '#54538a');
  px('#22304f', 72, 4, 16, 10);
  ['#8be0d0', '#ffcf7a', '#ff9fb0', '#8be0d0'].forEach((color, i) => px(color, 74, 5 + i * 2, 5 + ((i * 5) % 8), 1));
  px(INK, 69, 16, 22, 2);
  px('#4a4560', 70, 16, 20, 1);
};

/** Low plastic stool. The top third is free: it has no back. */
export const paintStool: Painter = (px, w, h) => {
  px('#b2454a', 2, 8, 2, h - 8);
  px('#b2454a', w - 4, 8, 2, h - 8);
  px('#8c3440', 5, 9, w - 10, 2);
  box(px, 0, 4, w, 5, '#e0605f', '#ff9f8c');
};

export const paintFridge: Painter = (px, w, h) => {
  px(INK, 2, h - 2, 5, 2);
  px(INK, w - 7, h - 2, 5, 2);
  box(px, 0, 0, w, h - 2, '#4f8fc4', '#8fc8ec');
  px('#ffffff', 4, 3, w - 8, 4);
  box(px, 3, 9, w - 6, 40, '#dff6fb', '#ffffff');
  const drinks = ['#d99a3f', '#5fa777', '#e07a72', '#8fc0dc'];
  for (let line = 0; line < 4; line++) {
    px('#9fb8c4', 4, 20 + line * 9, w - 8, 1);
    for (let i = 0; i < 5; i++) {
      const color = drinks[(line + (line > 1 ? i : 0)) % drinks.length]!;
      px(color, 5 + i * 4, 14 + line * 9, 3, 6);
      px('#ffffff', 6 + i * 4, 12 + line * 9, 1, 2);
    }
  }
  px(STEEL.dark, w - 5, 26, 1, 8);
};

/** Two big pots on the fire, and a glass case with noodles, meat and herbs. The worktop is at y 22. */
export const paintKitchen: Painter = (px, w, h) => {
  box(px, 0, 26, w, h - 26, STEEL.mid, STEEL.light);
  for (let x = 30; x < w; x += 26) px(STEEL.dark, x, 31, 1, h - 35);
  px(STEEL.dark, 1, h - 4, w - 2, 3);
  // Fire behind a grate
  box(px, 4, 32, 22, 12, '#3d2936', '#5c3a36');
  for (let i = 0; i < 5; i++) {
    px('#ff9a4a', 6 + i * 4, 37 - (i % 2) * 2, 3, 6 + (i % 2) * 2);
    px('#ffe27a', 7 + i * 4, 40, 1, 3);
  }
  box(px, 0, 21, w, 6, STEEL.light, '#ffffff');
  const pot = (x: number, y: number, pw: number) => {
    box(px, x, y, pw, 23 - y, STEEL.mid, STEEL.light);
    px('#ffffff', x + 2, y + 3, 2, 17 - y);
    px(STEEL.dark, x + pw - 3, y + 2, 2, 19 - y);
    px('#d99a5a', x + 1, y + 1, pw - 2, 2);
    px(INK, x - 2, y + 6, 2, 4);
    px(INK, x + pw, y + 6, 2, 4);
  };
  pot(7, 2, 24);
  pot(35, 7, 16);
  // Glass case, far enough to the right that the cook can be seen
  box(px, 76, 5, 30, 17, '#d5f1f2', '#ffffff');
  px('#8fb0bc', 77, 13, 28, 1);
  px('#fff8ea', 79, 8, 8, 5);
  px('#e3d9c4', 80, 10, 6, 1);
  px('#c9605a', 89, 9, 6, 4);
  px('#f0b0a0', 90, 10, 4, 1);
  px('#a8634a', 97, 9, 6, 4);
  for (let i = 0; i < 4; i++) px(i % 2 ? '#5fa777' : '#3f7a62', 79 + i * 4, 15 + (i % 2), 4, 6 - (i % 2));
  for (let i = 0; i < 2; i++) px('#c93a3a', 97 + i * 4, 17, 2, 4);
};

export const paintSmallTable: Painter = (px, w, h) => {
  px(INK, 5, 10, 2, h - 10);
  px(INK, w - 7, 10, 2, h - 10);
  box(px, 0, 5, w, 7, '#6fa8c0', '#a9d4e0');
  bowl(px, 2, 3);
  condiments(px, w - 14, 6);
};
