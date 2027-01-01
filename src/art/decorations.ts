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
};
