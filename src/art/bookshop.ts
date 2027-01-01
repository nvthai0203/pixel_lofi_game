import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import { BOOKS_FLOOR } from '../world/bookshop';
import { box, INK, rugPainter, type Painter, type Px } from './room';

export const BOOKS_AMBIENT = [0.6, 0.5, 0.62] as const;

const WOOD = { light: '#b07a52', mid: '#845340', dark: '#5c3a36' };
const SPINES = ['#c9605a', '#5f9a92', '#e0ab55', '#6f74b0', '#a35f88', '#d9c7a4', '#4f7a5c', '#b5794a'];

/** A row of books that stands on `bottom`. Every tenth lies or leans a little. */
function row(px: Px, x: number, bottom: number, w: number, height: number, seed: number): void {
  for (let at = 0, i = seed; at < w; i++) {
    const bw = 2 + ((i * 7) % 3);
    if (at + bw > w) break;
    const tall = height - ((i * 5) % 4);
    if (i % 9 !== 4) {
      const color = SPINES[(i * 3 + seed) % SPINES.length]!;
      px(color, x + at, bottom - tall, bw, tall);
      px('#fff4e0', x + at, bottom - tall + 2, bw, 1);
      px(INK, x + at + bw - 1, bottom - tall, 1, tall);
    }
    at += bw;
  }
}

export const paintBookshop: Painter = (px) => {
  const floor = BOOKS_FLOOR.y;
  px('#7a5f78', 0, 0, GAME_WIDTH, floor);
  for (let x = 4; x < GAME_WIDTH; x += 16) {
    for (let y = 6; y < floor - 12; y += 12) {
      px('#8b6f86', x + (y % 24 ? 0 : 8), y, 2, 3);
      px('#8b6f86', x - 1 + (y % 24 ? 0 : 8), y + 1, 4, 1);
    }
  }
  px(WOOD.light, 0, 0, GAME_WIDTH, 3);
  px(WOOD.dark, 0, 3, GAME_WIDTH, 1);
  px(WOOD.mid, 0, floor - 10, GAME_WIDTH, 9);
  px(WOOD.light, 0, floor - 11, GAME_WIDTH, 1);
  px(INK, 0, floor - 1, GAME_WIDTH, 1);

  // Floorboards laid in a zigzag
  px('#a5714f', 0, floor, GAME_WIDTH, GAME_HEIGHT - floor);
  for (let y = floor; y < GAME_HEIGHT; y += 8) {
    for (let x = ((y - floor) / 8) % 2 ? -12 : 0; x < GAME_WIDTH; x += 24) {
      px('#98664a', x, y, 12, 8);
      px('#7f5340', x, y, 12, 1);
      px('#7f5340', x, y, 1, 8);
    }
  }
  px('#6d4538', 0, floor, GAME_WIDTH, 2);

  // Wall clock and a small shelf behind the counter
  box(px, 281, 7, 20, 20, WOOD.mid, WOOD.light);
  box(px, 283, 9, 16, 16, '#fff4e0', '#ffffff');
  for (const [x, y] of [[290, 10], [290, 22], [284, 16], [296, 16]] as const) px(WOOD.dark, x, y, 2, 1);
  px(INK, 291, 12, 1, 6);
  px(INK, 291, 17, 4, 1);
  row(px, 270, 46, 42, 11, 3);
  px(WOOD.light, 268, 46, 46, 2);
  px(INK, 268, 48, 46, 1);
};

/** Reaches almost to the ceiling. The one with the ladder stands on the right. */
export const shelfPainter = (seed: number, ladder = false): Painter => (px, w, h) => {
  box(px, 0, 0, w, h, WOOD.mid, WOOD.light);
  px(WOOD.light, 0, 1, w, 2);
  for (let i = 0; i < 4; i++) {
    const top = 5 + i * 16;
    px('#3d2936', 3, top, w - 6, 14);
    row(px, 4, top + 14, w - 8, 12, seed + i * 11);
    px(WOOD.light, 3, top + 14, w - 6, 1);
  }
  px(WOOD.dark, 3, h - 7, w - 6, 4);
  if (!ladder) return;
  // It leans, so the top is a little further right.
  for (let y = 2; y < h; y++) {
    const x = Math.round(34 - y / 9);
    for (const rail of [x - 8, x + 4]) {
      px(INK, rail - 1, y, 4, 1);
      px('#e0ab78', rail, y, 2, 1);
    }
    if (y % 9 === 6) px('#e0ab78', x - 6, y, 10, 2);
  }
};

/** Desk with a green lamp, an open book and the player's laptop. */
export const paintReadingDesk: Painter = (px, w, h) => {
  for (const x of [3, w - 8]) box(px, x, 23, 5, h - 23, WOOD.dark, WOOD.mid);
  px(WOOD.dark, 4, 30, w - 8, 3);
  box(px, 0, 17, w, 9, WOOD.light, '#d39a6c');
  px(WOOD.mid, 1, 23, w - 2, 2);
  // Lamp
  px('#e0ab55', 15, 7, 2, 11);
  px(INK, 11, 18, 10, 2);
  px('#e0ab55', 12, 18, 8, 1);
  box(px, 7, 1, 18, 7, '#4f9a6c', '#8fd6a0');
  px('#fff1b8', 9, 7, 14, 1);
  // Laptop
  box(px, 27, 4, 20, 14, '#4a4560', '#54538a');
  px('#22304f', 29, 6, 16, 10);
  ['#8be0d0', '#ffcf7a', '#ff9fb0', '#8be0d0'].forEach((color, i) => px(color, 31, 7 + i * 2, 5 + ((i * 5) % 8), 1));
  px(INK, 26, 18, 22, 2);
  px('#4a4560', 27, 18, 20, 1);
  // Open book and a pile of closed ones
  px(INK, 51, 17, 12, 4);
  px('#fff4e0', 52, 17, 5, 3);
  px('#fff4e0', 58, 17, 4, 3);
  px('#c9ab9f', 53, 18, 3, 1);
  ['#c9605a', '#5f9a92', '#e0ab55'].forEach((color, i) => box(px, 64 + (i % 2), 14 - i * 3, 9 - (i % 2), 4, color, color));
};

export const paintWoodenChair: Painter = (px, w, h) => {
  for (const x of [2, w - 4]) px(INK, x, 8, 2, h - 8);
  box(px, 0, 0, w, 9, WOOD.light, '#d39a6c');
  px(WOOD.dark, 2, 4, w - 4, 1);
  px(WOOD.dark, 2, 6, w - 4, 1);
};

export const paintBookCounter: Painter = (px, w, h) => {
  box(px, 0, 14, w, h - 14, WOOD.mid, WOOD.light);
  for (const x of [5, 27]) box(px, x, 21, 18, h - 26, WOOD.dark, WOOD.mid);
  box(px, 0, 10, w, 6, '#d39a6c', '#f0c08c');
  // Old till, and a pile of books to be wrapped
  box(px, 4, 0, 15, 11, '#b9863f', '#f2c46a');
  px('#fff4e0', 6, 2, 11, 3);
  for (let i = 0; i < 3; i++) px(INK, 7 + i * 4, 7, 2, 2);
  ['#6f74b0', '#c9605a', '#d9c7a4'].forEach((color, i) => box(px, 31 + i, 7 - i * 3, 14 - i * 2, 4, color, color));
};

export const paintArmchair: Painter = (px, w, h) => {
  px(INK, 3, h - 3, 4, 3);
  px(INK, w - 7, h - 3, 4, 3);
  box(px, 4, 0, w - 8, h - 8, '#4f7a6c', '#7fb09a');
  for (const [x, y] of [[12, 5], [w - 14, 5], [w / 2 - 1, 9]] as const) px('#3a5f56', x, y, 2, 2);
  box(px, 7, h - 15, w - 14, 9, '#6a9a86', '#a5d0b8');
  for (const x of [0, w - 9]) box(px, x, 11, 9, h - 13, '#5a8a78', '#8fc0a8');
};

export const paintFloorLamp: Painter = (px, w, h) => {
  px(INK, w / 2 - 1, 13, 3, h - 15);
  px('#e0ab55', w / 2, 13, 1, h - 15);
  box(px, 2, h - 4, w - 4, 4, '#b9863f', '#f2c46a');
  px(INK, 3, 0, w - 6, 1);
  px(INK, 0, 12, w, 2);
  for (let y = 1; y < 13; y++) {
    const inset = Math.max(0, Math.round(3 - y / 4));
    px(INK, inset, y, w - inset * 2, 1);
    px(y < 4 ? '#ffe9b8' : '#f2c46a', inset + 1, y, w - inset * 2 - 2, 1);
  }
};

/** Table with the new books, covers up. */
export const paintNewBooks: Painter = (px, w, h) => {
  for (const x of [3, w - 7]) box(px, x, 14, 4, h - 14, WOOD.dark, WOOD.mid);
  box(px, 0, 6, w, 12, WOOD.light, '#d39a6c');
  px(WOOD.mid, 1, 15, w - 2, 2);
  for (let i = 0; i < 5; i++) {
    const color = SPINES[(i * 3 + 1) % SPINES.length]!;
    box(px, 3 + i * 10, 7, 8, 7, color, color);
    px('#fff4e0', 5 + i * 10, 9, 4, 1);
  }
  // One on a stand
  box(px, w / 2 - 6, 0, 11, 8, '#a35f88', '#d98ab4');
  px('#ffe2a0', w / 2 - 3, 3, 5, 2);
};

export const paintBooksRug = rugPainter({ edge: '#4a2f4a', main: '#a3566a', line: '#f0c98a', inner: '#8c4a60' });
