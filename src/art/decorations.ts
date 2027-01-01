import type { DecorationId } from '../world/decorations';
import { box, INK, rugPainter, type Painter } from './room';

/** The kitten is missing here: it reuses the cat's pixel map in other colours. */
export const DECORATION_PAINTERS: Record<Exclude<DecorationId, 'kitten'>, Painter> = {
  cactus: (px, w, h) => {
    px('#2f5d50', 3, 0, 4, 9);
    px('#5fa777', 4, 1, 2, 8);
    px('#2f5d50', 0, 3, 2, 4);
    px('#5fa777', 1, 3, 1, 3);
    px('#2f5d50', 1, 6, 3, 1);
    px('#2f5d50', 8, 2, 2, 4);
    px('#5fa777', 8, 2, 1, 3);
    px('#2f5d50', 6, 5, 3, 1);
    px('#ff9fb0', 4, 0, 2, 1);
    box(px, 1, h - 5, w - 2, 5, '#e0895f', '#f4ab7f');
  },
  painting: (px, w, h) => {
    box(px, 0, 0, w, h, '#c98f5f', '#e0ab78');
    px('#8fc0dc', 3, 3, w - 6, h - 6);
    px('#f9dcae', 3, 10, w - 6, 4);
    px('#fff4e0', 22, 5, 4, 4);
    // Two mountains with snow on top, then a meadow.
    for (let i = 0; i < 9; i++) px(i < 3 ? '#fff4e0' : '#6f7fb0', 11 - i, 6 + i, 1 + i * 2, 1);
    for (let i = 0; i < 6; i++) px(i < 2 ? '#fff4e0' : '#54659a', 21 - i, 9 + i, 1 + i * 2, 1);
    px('#6aa57a', 3, 15, w - 6, h - 18);
    px('#86c98c', 3, 15, w - 6, 1);
  },
  blueRug: rugPainter({ edge: '#3f5878', main: '#7fa9c9', line: '#f1ead2', inner: '#6590b4' }),
  lantern: (px, w, h) => {
    px(INK, w / 2 - 1, 0, 1, 9);
    px(INK, 5, 9, w - 10, 2);
    px(INK, 1, 13, w - 2, 9);
    px(INK, 2, 11, w - 4, 13);
    px('#f07a5c', 2, 13, w - 4, 9);
    px('#f07a5c', 3, 12, w - 6, 11);
    px('#ffb37a', 5, 12, w - 10, 11);
    px('#ffe2a0', 7, 14, 2, 7);
    px('#cf5a4a', 2, 15, w - 4, 1);
    px('#cf5a4a', 2, 19, w - 4, 1);
    px(INK, 5, 24, w - 10, 1);
    px('#f2c46a', w / 2 - 1, 25, 2, h - 25);
  },
  guitar: (px, w, h) => {
    // Head and neck
    px(INK, 4, 0, 6, 6);
    px('#7c4c38', 5, 1, 4, 4);
    px('#f2d49a', 3, 1, 1, 1);
    px('#f2d49a', 10, 1, 1, 1);
    px('#f2d49a', 3, 4, 1, 1);
    px('#f2d49a', 10, 4, 1, 1);
    px(INK, 5, 6, 4, 12);
    px('#8f5f48', 6, 5, 2, 13);
    // Body: a small round above a bigger one
    px(INK, 2, 17, 10, 8);
    px(INK, 1, 24, 12, h - 25);
    px(INK, 0, 26, w, h - 29);
    px('#e29a4f', 3, 18, 8, 7);
    px('#e29a4f', 2, 25, 10, h - 27);
    px('#e29a4f', 1, 27, 12, h - 31);
    px('#f6bd74', 3, 18, 1, 6);
    px('#f6bd74', 2, 26, 1, h - 30);
    px(INK, 5, 22, 4, 4);
    px('#7c4c38', 4, h - 7, 6, 1);
    px('#f4ead8', 6, 7, 1, h - 14);
  },
  aquarium: (px, w, h) => {
    // Cabinet
    box(px, 1, 19, w - 2, h - 19, '#a86f48', '#c98f5f');
    px('#7c4c38', w / 2, 21, 1, h - 23);
    px('#f2d49a', w / 2 - 3, 24, 1, 3);
    px('#f2d49a', w / 2 + 3, 24, 1, 3);
    // Tank
    box(px, 0, 0, w, 20, '#4fa3c4', '#d5f1f2');
    px('#6cc0d6', 1, 3, w - 2, 5);
    px('#ecd3a0', 1, 16, w - 2, 3);
    px('#c9a873', 6, 17, 3, 1);
    px('#c9a873', 21, 18, 4, 1);
    for (const [x, top] of [
      [4, 8],
      [6, 11],
      [27, 7],
      [29, 10],
    ] as const) {
      px('#3f8f6a', x, top, 1, 16 - top);
    }
    px('#8c7aa8', 14, 13, 6, 3);
    px('#a594c2', 15, 12, 4, 2);
    px('#d5f1f2', 2, 4, 1, 7);
  },
  yarn: (px) => {
    px(INK, 2, 0, 5, 9);
    px(INK, 1, 1, 7, 7);
    px(INK, 0, 2, 9, 5);
    px('#d9667f', 2, 1, 5, 7);
    px('#d9667f', 1, 2, 7, 5);
    // Threads, and the loose end
    for (let i = 0; i < 3; i++) {
      px('#ff9fb0', 2 + i, 4 - i, 1, 1);
      px('#ff9fb0', 4 + i, 5 - i, 1, 1);
      px('#a8405f', 3 + i, 7 - i, 1, 1);
    }
    px('#d9667f', 8, 8, 2, 1);
    px('#d9667f', 10, 7, 1, 1);
  },
  clock: (px, w, h) => {
    px(INK, 4, 0, w - 8, h);
    px(INK, 0, 4, w, h - 8);
    px(INK, 2, 2, w - 4, h - 4);
    px('#c98f5f', 4, 1, w - 8, h - 2);
    px('#c98f5f', 1, 4, w - 2, h - 8);
    px('#c98f5f', 3, 3, w - 6, h - 6);
    px('#fff4e0', 5, 3, w - 10, h - 6);
    px('#fff4e0', 3, 5, w - 6, h - 10);
    px('#fff4e0', 4, 4, w - 8, h - 8);
    for (const [x, y] of [
      [7, 3],
      [7, 11],
      [3, 7],
      [11, 7],
    ] as const) {
      px('#cf5a4a', x, y, 1, 1);
    }
    px(INK, 7, 4, 1, 4);
    px(INK, 7, 7, 3, 1);
  },
  vine: (px) => {
    box(px, 6, 3, 10, 9, '#f4ead8', '#ffffff');
    px('#d8c4b0', 7, 9, 8, 2);
    // Strands over both sides of the shelf
    const strand = (x: number, length: number) => {
      for (let i = 0; i < length; i++) {
        px(i % 3 === 2 ? '#3f8f6a' : '#5fa777', x + (i % 2), 4 + i * 2, 3, 2);
        if (i % 3 === 0) px('#9be0a8', x + (i % 2), 4 + i * 2, 1, 1);
      }
    };
    strand(1, 12);
    strand(4, 6);
    strand(14, 8);
    strand(18, 10);
    px('#3f8f6a', 4, 1, 14, 4);
    px('#5fa777', 5, 0, 11, 3);
    px('#9be0a8', 7, 0, 3, 1);
    px('#9be0a8', 12, 1, 3, 1);
  },
  moonLamp: (px, w, h) => {
    px(INK, w / 2 - 1, 0, 1, 4);
    // A crescent: rows of a disc with a smaller disc cut out
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < w; x++) {
        const inside = Math.hypot(x - 8, y - 7.5) < 7.8 && Math.hypot(x - 12, y - 5.5) >= 6;
        if (inside) px(Math.hypot(x - 8, y - 7.5) > 6.4 ? '#e8b65a' : '#ffe9a8', x, y + 3, 1, 1);
      }
    }
    px('#ffe9a8', 13, 8, 1, 3);
    px('#ffe9a8', 12, 9, 3, 1);
    px('#e8b65a', 7, h - 1, 3, 1);
  },
  armchair: (px, w, h) => {
    px(INK, 3, h - 3, 4, 3);
    px(INK, w - 7, h - 3, 4, 3);
    box(px, 4, 0, w - 8, h - 8, '#4f8f8a', '#8fc4b8');
    for (const x of [11, 17, 23]) px('#3b6f6c', x, 7, 1, 1);
    box(px, 6, h - 16, w - 12, 10, '#6fb0a6', '#a8dccf');
    for (const x of [0, w - 8]) box(px, x, 11, 8, h - 13, '#5a9d96', '#a8dccf');
    box(px, 12, 9, 10, 9, '#f2a06a', '#ffc79a');
  },
  telescope: (px, _w, h) => {
    // Tripod
    for (let i = 0; i < 18; i++) {
      px(INK, 11 - Math.floor(i / 2.4), h - 18 + i, 2, 1);
      px(INK, 12 + Math.floor(i / 2.4), h - 18 + i, 2, 1);
    }
    px(INK, 11, h - 18, 3, 14);
    // Tube, pointing up at the window
    for (let i = 0; i < 18; i++) {
      const y = 3 + Math.floor(i * 0.9);
      px(INK, i, y, 2, 8);
      px(i < 4 ? '#f2c46a' : '#e8eef8', i, y + 1, 1, 6);
      px(i < 4 ? '#c9953f' : '#9aa3c0', i, y + 5, 1, 2);
    }
    px(INK, 18, 20, 4, 6);
    px('#5d5876', 18, 21, 3, 3);
  },
  fireplace: (px, w, h) => {
    box(px, 0, 0, w, 5, '#f4e4d0', '#ffffff');
    box(px, 2, 4, w - 4, h - 4, '#b5705a', '#d08c72');
    for (let row = 0, y = 7; y < h - 2; row++, y += 4) {
      px('#96584a', 3, y, w - 6, 1);
      for (let x = 5 + (row % 2) * 4; x < w - 4; x += 8) px('#96584a', x, y - 3, 1, 3);
    }
    box(px, 9, 9, w - 18, h - 9, '#3d2230', '#3d2230');
    // Logs and flames
    px('#7c4c38', 12, h - 5, w - 24, 3);
    px('#a86f48', 12, h - 5, w - 24, 1);
    for (const [x, tall] of [
      [13, 6],
      [17, 10],
      [22, 8],
      [26, 5],
    ] as const) {
      px('#f07a4a', x, h - 5 - tall, 3, tall);
      px('#ffcf6a', x + 1, h - 3 - tall, 2, tall - 2);
    }
    px('#fff4c8', 19, h - 9, 2, 4);
  },
};
