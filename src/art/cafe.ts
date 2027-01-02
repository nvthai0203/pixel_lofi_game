import { GAME_HEIGHT } from '../config';
import { CAFE_BACK_ROOM, CAFE_FLOOR, CAFE_LAMPS, CAFE_WIDTH } from '../world/cafe';
import { fade, farSnow, mains, mix, type Look } from '../scenery/look';
import { box, INK, rugPainter, windowColor, type Painter } from './room';
import { write } from './street';

export const CAFE_AMBIENT = [0.64, 0.54, 0.62] as const;

const WOOD = { light: '#b97f58', mid: '#8f5a42', dark: '#663f36' };

/** Brick walls, floorboards and fairy lights. */
const paintBackRoom: Painter = (px) => {
  const left = CAFE_BACK_ROOM;
  const width = CAFE_WIDTH - left;
  const floor = CAFE_FLOOR.y;
  px('#8f5a50', left, 0, width, floor);
  for (let y = 0, row = 0; y < floor - 6; y += 5, row++) {
    for (let x = left - (row % 2) * 6, col = 0; x < CAFE_WIDTH; x += 12, col++) {
      const from = Math.max(left, x);
      px(['#b5766a', '#ad6f64', '#bd7f70'][(row * 5 + col * 3) % 3]!, from, y, x + 11 - from, 4);
    }
  }
  px(WOOD.mid, left, floor - 7, width, 6);
  px(WOOD.light, left, floor - 8, width, 1);
  px(INK, left, floor - 1, width, 1);

  for (let y = floor, row = 0; y < GAME_HEIGHT; y += 9, row++) {
    px(['#a8714f', '#a16a49', '#ae7856'][row % 3]!, left, y, width, 9);
    px('#85543c', left, y + 8, width, 1);
    for (let x = left + ((row * 37) % 56); x < CAFE_WIDTH; x += 56) px('#85543c', x, y, 1, 8);
  }
  px('#734735', left, floor, width, 2);

  // Between the rooms: a post at the wall and a strip on the floor
  box(px, left - 5, 0, 10, floor + 2, WOOD.mid, WOOD.light);
  px(WOOD.light, left - 4, 1, 2, floor);
  px(WOOD.dark, left - 2, floor + 2, 4, GAME_HEIGHT - floor);
  px(WOOD.light, left - 2, floor + 2, 1, GAME_HEIGHT - floor);

  // Neon sign over the piano
  box(px, 518, 12, 40, 20, '#3a2c50', '#4d3c68');
  write(px, 'NHẠC', '#9ff0d8', 523, 19);
  for (const [x, y, w, h] of [
    [547, 17, 6, 2],
    [547, 17, 1, 9],
    [552, 17, 1, 8],
    [545, 25, 3, 2],
    [550, 24, 3, 2],
  ] as const) {
    px('#ff9fd0', x, y, w, h);
  }

  // Fairy lights from the post to the far wall
  const bulbs = ['#ffd98a', '#ffb37a', '#ffe9b8'];
  for (let x = left + 5; x < CAFE_WIDTH; x++) {
    const along = ((x - left - 5) % 46) / 46;
    const y = 2 + Math.round(4 * Math.sin(along * Math.PI));
    px('#4d3440', x, y, 1, 1);
    if ((x - left) % 9 === 4) px(bulbs[Math.floor((x - left) / 9) % 3]!, x - 1, y + 1, 2, 2);
  }
};

export const paintCafe: Painter = (px, w, h) => {
  const floor = CAFE_FLOOR.y;
  // Green wall above wooden panels
  px('#86a892', 0, 0, CAFE_BACK_ROOM, 50);
  for (let x = 0; x < CAFE_BACK_ROOM; x += 20) px('#7fa08b', x, 0, Math.min(10, CAFE_BACK_ROOM - x), 50);
  px('#5f7f70', 0, 0, CAFE_BACK_ROOM, 3);
  px(WOOD.mid, 0, 50, CAFE_BACK_ROOM, floor - 50);
  px(WOOD.light, 0, 49, CAFE_BACK_ROOM, 2);
  for (let x = 8; x < CAFE_BACK_ROOM; x += 16) px(WOOD.dark, x, 53, 1, floor - 55);
  px(INK, 0, floor - 1, CAFE_BACK_ROOM, 1);

  // Checkered tiles
  for (let y = floor, row = 0; y < GAME_HEIGHT; y += 14, row++) {
    for (let x = 0, col = 0; x < CAFE_BACK_ROOM; x += 20, col++) {
      px((row + col) % 2 ? '#c99f80' : '#b88b6e', x, y, Math.min(20, CAFE_BACK_ROOM - x), 14);
    }
  }
  px('#8a6350', 0, floor, CAFE_BACK_ROOM, 2);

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

  paintBackRoom(px, w, h);
  for (const x of CAFE_LAMPS) {
    px(INK, x, 0, 1, 9);
    px(INK, x - 6, 9, 13, 6);
    px(INK, x - 4, 7, 9, 3);
    px('#e0895f', x - 5, 10, 11, 4);
    px('#e0895f', x - 3, 8, 7, 2);
    px('#ffe9b8', x - 4, 14, 9, 2);
  }
};

/** The houses and lights repeat after this many pixels. */
const STREET_PART = 142;

/** The other side of the street, out of focus behind the wet glass. */
export const cafeViewPainter = (look: Look): Painter => (px, w, h) => {
  px(mix('#2f3470', look.sky[1], look.light), 0, 0, w, h);
  const houses = [
    [0, 12, 26, '#473f6d', '#c9a08c'],
    [26, 5, 31, '#3a3f78', '#9fb0c9'],
    [57, 15, 24, '#55406a', '#d3ae9c'],
    [81, 8, 37, '#38467a', '#a3bfb8'],
    [118, 14, 24, '#4b3f72', '#c4b3c9'],
  ] as const;
  const street = Array.from({ length: Math.ceil(w / STREET_PART) }, (_, part) =>
    houses.map(([x, top, hw, ...colors]) => [x + part * STREET_PART, Math.max(3, top + ((part * 5) % 7) - part), hw, ...colors] as const),
  ).flat();
  street.forEach(([x, top, hw, night, day], i) => {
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
  ].forEach(([at, color]) => {
    const lit = fade(color as string, mains(look));
    for (let x = Number(at); x < w; x += STREET_PART) {
      px(lit, x, h - 15, 7, 5);
      px(lit, x + 1, h - 16, 5, 7);
      px(lit, x + 2, h - 6, 3, 1);
      px(lit, x + 1, h - 3, 5, 1);
    }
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

/** Long table under the window, with the player's laptop in the middle and a guest at one side. */
export const barPainter = (guest: 'laptop' | 'sketchbook'): Painter => (px, w, h) => {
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
  laptop(44, '#4a4560', '#22304f', ['#8be0d0', '#ffcf7a', '#ff9fb0', '#8be0d0']);
  const pot = (x: number) => {
    px('#5fa777', x, 6, 7, 6);
    px('#86c98c', x + 1, 6, 4, 1);
    box(px, x, 11, 7, 6, '#f4ead8', '#ffffff');
  };
  if (guest === 'laptop') {
    laptop(14, '#d8dcec', '#f7d9a8', ['#8c4f44', '#8c4f44', '#8c4f44', '#8c4f44']);
    box(px, 4, 12, 6, 6, '#e88f7a', '#ffb39c');
    pot(88);
  } else {
    pot(8);
    // A drawing of the street on a small easel, and a jar of pencils
    box(px, 75, 1, 20, 16, '#f4ead8', '#ffffff');
    px('#a9c4ff', 77, 3, 16, 5);
    px('#d87d86', 78, 7, 5, 6);
    px('#5f8f8a', 84, 5, 4, 8);
    px('#f2c46a', 89, 8, 3, 5);
    px('#8c4f44', 77, 13, 16, 1);
    for (const [x, color] of [
      [99, '#e07a72'],
      [101, '#f2c46a'],
      [103, '#6fa8a0'],
    ] as const) {
      px(color, x, 8, 1, 5);
    }
    box(px, 98, 11, 7, 6, '#8fc0dc', '#d5f1ff');
  }
};

interface SofaColors {
  back: string;
  seam: string;
  seat: string;
  light: string;
  arm: string;
  cushion: string;
}
const sofaPainter = ({ back, seam, seat, light, arm, cushion }: SofaColors): Painter => (px, w, h) => {
  px(INK, 3, h - 3, 4, 3);
  px(INK, w - 7, h - 3, 4, 3);
  box(px, 3, 0, w - 6, h - 8, back, seat);
  px(seam, w / 2, 3, 1, h - 16);
  box(px, 6, h - 15, w - 12, 9, seat, light);
  px(back, w / 2, h - 14, 1, 7);
  for (const x of [0, w - 8]) box(px, x, 8, 8, h - 10, arm, light);
  box(px, 9, 11, 10, 9, cushion, '#ffe2a0');
};
export const paintSofa = sofaPainter({ back: '#b25f72', seam: '#97495f', seat: '#d87d86', light: '#f4aeb0', arm: '#c66c7c', cushion: '#f2c46a' });
/** The one at the office. */
export const paintBlueSofa = sofaPainter({ back: '#4f6f9c', seam: '#3d5880', seat: '#6f94c4', light: '#a9c4de', arm: '#5f82b0', cushion: '#f2b46a' });

/** Board games, books and mugs for everyone. */
export const paintGameShelf: Painter = (px, w, h) => {
  box(px, 0, 0, w, h, WOOD.dark, WOOD.light);
  const rows = ['#e07a72', '#6fa8a0', '#f2c46a', '#8f86c4', '#8fc0dc', '#f4ead8'];
  for (let row = 0; row < 3; row++) {
    const y = 3 + row * 14;
    px('#4d2f30', 2, y, w - 4, 12);
    if (row === 1) {
      // Books
      for (let x = 3, i = 0; x < w - 5; x += 3, i++) px(rows[(i * 5 + 1) % 6]!, x, y + 3 + (i % 3), 2, 9 - (i % 3));
    } else {
      // Boxes of games, one on top of the other
      for (let i = 0; i < 3; i++) {
        px(rows[(i + row) % 6]!, 4 + (i % 2), y + 2 + i * 3, 13, 3);
        px('#fff4e0', 6 + (i % 2), y + 3 + i * 3, 5, 1);
      }
      for (const x of [20, 24]) box(px, x, y + 7, 5, 5, rows[(x + row) % 6]!, '#ffffff');
    }
    px(WOOD.mid, 1, y + 12, w - 2, 2);
  }
};

/** Upright piano with sheet music and two candles. */
export const paintPiano: Painter = (px, w, h) => {
  const wood = { light: '#8a5a68', mid: '#643f52', dark: '#4a2d40' };
  box(px, 0, 0, w, h - 2, wood.mid, wood.light);
  px(wood.light, 0, 1, w, 2);
  px(INK, 0, 3, w, 1);
  for (const x of [4, w - 20]) px(wood.dark, x, 7, 16, 13);
  px('#fff4e0', w / 2 - 8, 8, 16, 12);
  px('#d9cfc4', w / 2, 8, 1, 12);
  for (const y of [11, 14, 17]) {
    px('#8c7f8a', w / 2 - 6, y, 5, 1);
    px('#8c7f8a', w / 2 + 2, y, 5, 1);
  }
  for (const x of [8, w - 11]) {
    px('#fff4e0', x, 9, 3, 7);
    px('#ffcf7a', x + 1, 6, 1, 3);
    px('#f2c46a', x - 1, 16, 5, 1);
  }
  // Keyboard
  box(px, 0, 22, w, 11, wood.mid, wood.light);
  px('#fffaf0', 3, 24, w - 6, 6);
  for (let x = 6, i = 0; x < w - 4; x += 3, i++) {
    px('#c9bfc4', x, 24, 1, 6);
    if (i % 7 !== 2 && i % 7 !== 6) px(INK, x - 1, 24, 2, 3);
  }
  px(wood.dark, 3, 35, w - 6, h - 40);
  for (const x of [1, w - 6]) box(px, x, 32, 5, h - 32, wood.mid, wood.light);
  for (const x of [w / 2 - 4, w / 2 + 2]) px('#f2c46a', x, h - 5, 3, 2);
};

export const paintPianoStool: Painter = (px, w, h) => {
  for (const x of [2, w - 4]) px(INK, x, 5, 2, h - 5);
  box(px, 0, 0, w, 6, '#b25f72', '#d87d86');
};

/** Two cups, a cake to share and a game of cards. */
export const paintFriendsTable: Painter = (px, w, h) => {
  for (const x of [4, w - 7]) box(px, x, 9, 3, h - 9, WOOD.dark, WOOD.dark);
  box(px, 0, 5, w, 8, WOOD.light, '#d9a87a');
  px(WOOD.mid, 1, 10, w - 2, 2);
  box(px, 6, 2, 5, 6, '#f4ead8', '#ffffff');
  box(px, w - 11, 2, 5, 6, '#e88f7a', '#ffb39c');
  px('#ffffff', w / 2 - 7, 7, 14, 2);
  px('#8c4f44', w / 2 - 4, 3, 8, 4);
  px('#fff4e0', w / 2 - 4, 2, 8, 2);
  px('#ee5f52', w / 2 - 1, 1, 2, 2);
};

/** A small tree in a big pot, hung with lights. */
export const paintCafeTree: Painter = (px, w, h) => {
  const [dark, mid, light] = ['#2f5d50', '#4f9470', '#7cc28a'];
  px(INK, w / 2 - 3, 28, 6, h - 40);
  px('#8f5a42', w / 2 - 2, 28, 4, h - 40);
  const crown = [
    [10, 0, 20, 12],
    [3, 7, 34, 15],
    [0, 15, 40, 13],
    [6, 26, 28, 7],
  ] as const;
  for (const [x, y, cw, ch] of crown) px(dark, x, y, cw, ch);
  for (const [x, y, cw, ch] of crown) px(mid, x + 1, y + 1, cw - 2, ch - 2);
  for (const [x, y] of [[13, 2], [22, 5], [6, 10], [17, 11], [29, 11], [4, 18], [13, 19], [24, 18], [32, 21], [10, 27], [21, 27]] as const) {
    px(light, x, y, 5, 2);
    px(dark, x + 1, y + 4, 5, 1);
  }
  for (const [x, y] of [[11, 7], [24, 3], [5, 15], [19, 16], [33, 16], [10, 24], [27, 25], [18, 30]] as const) px('#ffe27a', x, y, 2, 2);
  box(px, w / 2 - 11, h - 16, 22, 5, '#f4ead8', '#ffffff');
  box(px, w / 2 - 9, h - 12, 18, 12, '#d9c8b4', '#f4ead8');
  px('#7fb0a0', w / 2 - 8, h - 8, 16, 2);
};
