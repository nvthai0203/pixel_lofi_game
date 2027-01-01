import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import { CAFE_FLOOR, CAFE_LAMPS } from '../world/cafe';
import { fade, farSnow, mix, type Look } from '../scenery/look';
import { box, INK, rugPainter, windowColor, type Painter } from './room';
import { write } from './street';

export const CAFE_AMBIENT = [0.64, 0.54, 0.62] as const;

const WOOD = { light: '#b97f58', mid: '#8f5a42', dark: '#663f36' };

export const paintCafe: Painter = (px) => {
  const floor = CAFE_FLOOR.y;
  // Green wall above wooden panels
  px('#86a892', 0, 0, GAME_WIDTH, 50);
  for (let x = 0; x < GAME_WIDTH; x += 20) px('#7fa08b', x, 0, 10, 50);
  px('#5f7f70', 0, 0, GAME_WIDTH, 3);
  px(WOOD.mid, 0, 50, GAME_WIDTH, floor - 50);
  px(WOOD.light, 0, 49, GAME_WIDTH, 2);
  for (let x = 8; x < GAME_WIDTH; x += 16) px(WOOD.dark, x, 53, 1, floor - 55);
  px(INK, 0, floor - 1, GAME_WIDTH, 1);

  // Checkered tiles
  for (let y = floor, row = 0; y < GAME_HEIGHT; y += 14, row++) {
    for (let x = 0, col = 0; x < GAME_WIDTH; x += 20, col++) {
      px((row + col) % 2 ? '#c99f80' : '#b88b6e', x, y, 20, 14);
    }
  }
  px('#8a6350', 0, floor, GAME_WIDTH, 2);

  // Blackboard with the menu
  box(px, 24, 9, 62, 30, '#2f3b46', '#3d4c58');
  px(WOOD.light, 24, 8, 62, 1);
  px(WOOD.light, 24, 38, 62, 2);
  write(px, 'CÀ PHÊ', '#ffe2a0', 41, 16);
  for (let i = 0; i < 4; i++) {
    px('#d5f1f2', 30, 25 + i * 3, 14 + ((i * 7) % 11), 1);
    px('#f2c46a', 72, 25 + i * 3, 7, 1);
  }

  // Neon cup and two small pictures over the sofa
  box(px, 266, 14, 30, 26, '#3a2c50', '#4d3c68');
  px('#ff9fd0', 273, 23, 13, 1);
  px('#ff9fd0', 273, 23, 1, 8);
  px('#ff9fd0', 285, 23, 1, 8);
  px('#ff9fd0', 274, 31, 11, 1);
  px('#ff9fd0', 276, 32, 7, 1);
  px('#ff9fd0', 286, 25, 3, 1);
  px('#ff9fd0', 288, 26, 1, 2);
  px('#ff9fd0', 286, 28, 3, 1);
  px('#9ff0d8', 276, 18, 1, 3);
  px('#9ff0d8', 279, 17, 1, 3);
  px('#9ff0d8', 282, 18, 1, 3);

  for (const x of CAFE_LAMPS) {
    px(INK, x, 0, 1, 9);
    px(INK, x - 6, 9, 13, 6);
    px(INK, x - 4, 7, 9, 3);
    px('#e0895f', x - 5, 10, 11, 4);
    px('#e0895f', x - 3, 8, 7, 2);
    px('#ffe9b8', x - 4, 14, 9, 2);
  }
};

/** The other side of the street, out of focus behind the wet glass. */
export const cafeViewPainter = (look: Look): Painter => (px, w, h) => {
  px(mix('#2f3470', look.sky[1], look.light), 0, 0, w, h);
  const houses = [
    [0, 12, 26, '#473f6d', '#c9a08c'],
    [26, 5, 31, '#3a3f78', '#9fb0c9'],
    [57, 15, 24, '#55406a', '#d3ae9c'],
    [81, 8, 37, '#38467a', '#a3bfb8'],
  ] as const;
  houses.forEach(([x, top, hw, night, day], i) => {
    // Takes on some of the colour of the sky, as things far away do.
    px(mix(night, mix(day, look.sky[2], 0.3), look.light), x, top, hw, h - top);
    if (look.season === 'winter') px(farSnow(look), x, top, hw, 2);
    for (let y = top + 4; y < h - 14; y += 8) {
      for (let wx = x + 4; wx < x + hw - 4; wx += 8) {
        px((wx + y * 3 + i) % 5 < 2 ? windowColor('#f2c46a', look) : mix('#2b2d5c', look.near, look.light), wx, y, 4, 5);
      }
    }
  });
  px(mix('#2b2a52', mix(look.near, '#8d86a3', 0.6), look.light), 0, h - 8, w, 8);
  if (look.season === 'winter') px(farSnow(look), 0, h - 8, w, 2);
  // Blurred lights of shops and lamps, and their reflections
  [
    [12, '#ffb37a'],
    [34, '#ff9fd0'],
    [69, '#ffd98a'],
    [98, '#9ff0d8'],
  ].forEach(([x, color]) => {
    px(fade(color as string, look.lamps), Number(x), h - 15, 7, 5);
    px(fade(color as string, look.lamps), Number(x) + 1, h - 16, 5, 7);
    px(fade(color as string, look.lamps), Number(x) + 2, h - 6, 3, 1);
    px(fade(color as string, look.lamps), Number(x) + 1, h - 3, 5, 1);
  });
};

/** Wooden frame. The glass stays transparent. */
export const windowPainter = (panes: number): Painter => (px, w, h) => {
  const bar = (x: number, y: number, bw: number, bh: number) => px(WOOD.light, x, y, bw, bh);
  px(INK, 0, 0, w, 1);
  px(INK, 0, 0, 1, h);
  px(INK, w - 1, 0, 1, h);
  bar(1, 1, w - 2, 2);
  bar(1, 1, 2, h - 4);
  bar(w - 3, 1, 2, h - 4);
  for (let i = 1; i < panes; i++) bar(Math.round((w * i) / panes) - 1, 1, 2, h - 4);
  px(INK, 0, h - 6, w, 6);
  px(WOOD.light, 0, h - 5, w, 3);
  px(WOOD.mid, 0, h - 2, w, 1);
};

export const paintCafeRug = rugPainter({ edge: '#3f5d58', main: '#7fb0a0', line: '#f3e3bd', inner: '#6a9a8c' });

/** What stands on the counter reaches up to the top; the worktop itself is at y 20. */
export const paintCounter: Painter = (px, w, h) => {
  box(px, 0, 24, w, h - 24, WOOD.mid, WOOD.light);
  for (let x = 10; x < w - 4; x += 12) px(WOOD.dark, x, 29, 1, h - 33);
  px(WOOD.dark, 1, h - 4, w - 2, 3);
  box(px, 0, 19, w, 6, '#f4e4d0', '#ffffff');
  px('#c9ab9f', 1, 23, w - 2, 1);
  // Espresso machine
  box(px, 6, 4, 28, 16, '#b9b4c6', '#e8e3f2');
  px('#cf5a4a', 7, 6, 26, 3);
  px(INK, 10, 10, 20, 7);
  px('#8d86a3', 13, 10, 3, 3);
  px('#8d86a3', 23, 10, 3, 3);
  px('#ffffff', 13, 14, 4, 3);
  px('#ffffff', 23, 14, 4, 3);
  // Stacked cups on top
  for (const x of [9, 15, 21]) px('#fff4e0', x, 1, 4, 3);
  // Cakes under glass
  box(px, 64, 6, 34, 14, '#d5f1f2', '#ffffff');
  px('#9fc4cc', 65, 12, 32, 1);
  for (const [x, y, color] of [
    [67, 9, '#e8a07a'],
    [75, 9, '#d87d86'],
    [83, 9, '#f2c46a'],
    [90, 9, '#8c4f44'],
    [69, 16, '#f2c46a'],
    [78, 16, '#8c4f44'],
    [87, 16, '#e8a07a'],
  ] as const) {
    px(color, x, y, 5, 3);
    px('#fff4e0', x, y, 5, 1);
  }
};

/** Long table under the window, with the laptops of the guest and the player. */
export const paintBar: Painter = (px, w, h) => {
  for (const x of [3, w - 7]) box(px, x, 22, 4, h - 22, WOOD.dark, WOOD.dark);
  px(WOOD.dark, 4, 30, w - 8, 2);
  box(px, 0, 15, w, 9, WOOD.light, '#d9a87a');
  px(WOOD.mid, 1, 21, w - 2, 2);
  const laptop = (x: number, body: string, screen: string, lines: readonly string[]) => {
    box(px, x, 2, 20, 14, body, body);
    px(screen, x + 2, 4, 16, 10);
    lines.forEach((color, i) => px(color, x + 4, 5 + i * 2, 5 + ((i * 5) % 8), 1));
    px(INK, x - 1, 16, 22, 2);
    px(body, x, 16, 20, 1);
  };
  laptop(14, '#d8dcec', '#f7d9a8', ['#8c4f44', '#8c4f44', '#8c4f44', '#8c4f44']);
  laptop(44, '#4a4560', '#22304f', ['#8be0d0', '#ffcf7a', '#ff9fb0', '#8be0d0']);
  // The guest's mug and a small plant at the free seat
  box(px, 4, 12, 6, 6, '#e88f7a', '#ffb39c');
  px('#5fa777', 88, 6, 7, 6);
  px('#86c98c', 89, 6, 4, 1);
  box(px, 88, 11, 7, 6, '#f4ead8', '#ffffff');
};

export const paintSofa: Painter = (px, w, h) => {
  px(INK, 3, h - 3, 4, 3);
  px(INK, w - 7, h - 3, 4, 3);
  box(px, 3, 0, w - 6, h - 8, '#b25f72', '#d87d86');
  px('#97495f', w / 2, 3, 1, h - 16);
  box(px, 6, h - 15, w - 12, 9, '#d87d86', '#f4aeb0');
  px('#b25f72', w / 2, h - 14, 1, 7);
  for (const x of [0, w - 8]) box(px, x, 8, 8, h - 10, '#c66c7c', '#f4aeb0');
  box(px, 9, 11, 10, 9, '#f2c46a', '#ffe2a0');
};
