import { GAME_HEIGHT } from '../config';
import {
  CEILING_PANELS,
  GLASS_ROOM,
  OFFICE_FLOOR,
  OFFICE_NEW_PART,
  OFFICE_WIDTH,
  PANEL_WIDTH,
  TV,
  WHITEBOARD,
} from '../world/office';
import { farSnow, mix, type Look } from '../scenery/look';
import { box, INK, windowColor, type Painter } from './room';
import { paintMoon, paintSkyBands, paintStars, paintSun, paintWindowClouds } from './sky';
import { write } from './street';

export const OFFICE_AMBIENT = [0.7, 0.69, 0.78] as const;
export const NOTE_COLORS: readonly string[] = ['#ffd98a', '#ff9fb0', '#9ff0d8', '#a9c4ff'];

/** Floorboards from here to the far wall. */
const WOODEN_FROM = 440;

const METAL = { light: '#d8dcec', mid: '#9aa3c0', dark: '#666a8c' };

export const paintOffice: Painter = (px) => {
  const floor = OFFICE_FLOOR.y;
  px('#c3c8da', 0, 0, OFFICE_WIDTH, floor);
  for (let x = 0; x < OFFICE_WIDTH; x += 40) px('#b6bcd1', x, 0, 1, floor);
  px(METAL.dark, 0, 0, OFFICE_WIDTH, 4);
  for (const x of CEILING_PANELS) px('#f4fbff', x, 0, PANEL_WIDTH, 3);
  // The newer part has a warmer wall
  px('#9fc2bf', OFFICE_NEW_PART, 4, OFFICE_WIDTH - OFFICE_NEW_PART, floor - 4);
  for (let x = OFFICE_NEW_PART + 20; x < OFFICE_WIDTH; x += 40) px('#94b7b5', x, 4, 1, floor - 4);
  px('#8f97b6', 0, floor - 5, OFFICE_WIDTH, 4);
  px(INK, 0, floor - 1, OFFICE_WIDTH, 1);

  // Carpet tiles
  for (let y = floor, row = 0; y < GAME_HEIGHT; y += 17, row++) {
    for (let x = 0, col = 0; x < OFFICE_WIDTH; x += 24, col++) {
      px((row + col) % 2 ? '#7886a8' : '#71809f', x, y, 24, 17);
      for (let i = 0; i < 4; i++) px('#8290b2', x + ((i * 11 + row * 5) % 22), y + 2 + i * 4, 2, 1);
    }
  }
  px('#56617f', 0, floor, OFFICE_WIDTH, 2);

  // Wooden floor around the kitchen and the table tennis, and a softer carpet behind the glass
  for (let y = floor + 2, row = 0; y < GAME_HEIGHT; y += 9, row++) {
    px(['#c9a27e', '#c39b76', '#cfa985'][row % 3]!, WOODEN_FROM, y, OFFICE_WIDTH - WOODEN_FROM, 9);
    px('#a98260', WOODEN_FROM, y + 8, OFFICE_WIDTH - WOODEN_FROM, 1);
    for (let x = WOODEN_FROM + ((row * 37) % 60); x < OFFICE_WIDTH; x += 60) px('#a98260', x, y, 1, 8);
  }
  px(METAL.dark, WOODEN_FROM - 1, floor, 2, GAME_HEIGHT - floor);
  px('#a98a9c', GLASS_ROOM.x, floor, GLASS_ROOM.w, 44);
  px('#8f7286', GLASS_ROOM.x, floor, GLASS_ROOM.w, 2);

  // Pillar where the old wall was
  box(px, OFFICE_NEW_PART - 6, 4, 9, floor - 2, '#dfe3ee', '#ffffff');
  px('#b6bcd1', OFFICE_NEW_PART, 5, 2, floor - 4);

  // Screen in the meeting room: the numbers go up
  box(px, TV.x, TV.y, TV.w, TV.h, '#22304f', '#3d3a55');
  [5, 8, 7, 11, 13].forEach((bar, i) => px(i === 4 ? '#ffcf7a' : '#8be0d0', TV.x + 6 + i * 6, TV.y + 20 - bar, 4, bar));
  px('#54538a', TV.x + 4, TV.y + 20, TV.w - 8, 1);

  // Kitchen: wall cupboards, and a clock
  for (const x of [450, 471]) {
    box(px, x, 10, 21, 20, '#f4f6fb', '#ffffff');
    px(METAL.mid, x + 16, 21, 1, 5);
  }
  for (const [x, y, w, h] of [[499, 12, 9, 13], [497, 14, 13, 9], [498, 13, 11, 11]] as const) px(INK, x, y, w, h);
  for (const [x, y, w, h] of [[500, 13, 7, 11], [498, 15, 11, 7], [499, 14, 9, 9]] as const) px('#ffffff', x, y, w, h);
  px(INK, 503, 15, 1, 4);
  px(INK, 503, 18, 4, 1);

  const board = WHITEBOARD;
  box(px, board.x, board.y, board.w, board.h, '#f4f6fb', '#ffffff');
  px(METAL.mid, board.x, board.y + board.h - 1, board.w, 2);
  write(px, 'HÔM NAY', '#4f6296', board.x + 10, board.y + 6);
  px('#d87d86', board.x + 5, board.y + board.h - 2, 6, 1);
  px('#5f8f8a', board.x + 14, board.y + board.h - 2, 6, 1);
};

const NIGHT_SKY = ['#2a2f63', '#343a75', '#454786', '#5f5596'];

/** The city from high up: roofs and many small lights. */
export const officeViewPainter = (look: Look): Painter => (px, w, h) => {
  paintSkyBands(px, look, NIGHT_SKY, w, h);
  paintStars(px, look, NIGHT_SKY, w, h, Math.round(w / 7));
  paintMoon(px, look, NIGHT_SKY[0]!, 151, 7, 4, true);
  paintSun(px, look, w, h, 4);
  paintWindowClouds(px, look, w, h);
  const row = (color: string, lit: string, top: number, step: number, seed: number) => {
    for (let i = 0, x = -3; x < w; i++) {
      const tw = step + ((i * 7 + seed) % 8);
      const y = top + ((i * 11 + seed * 5) % 13);
      px(color, x, y, tw, h - y);
      if (look.season === 'winter') px(farSnow(look), x, y, tw, 1);
      for (let r = 0; y + 2 + r * 4 < h; r++) {
        for (let c = 0; 2 + c * 3 < tw - 1; c++) {
          if ((r * 3 + c * 5 + i) % 7 < 3) px(lit, x + 2 + c * 3, y + 2 + r * 4, 1, 2);
        }
      }
      x += tw + 1;
    }
  };
  row(mix('#3c3f7c', look.far, look.light), windowColor('#8f86c4', look), 9, 14, 2);
  row(mix('#262a56', look.near, look.light), windowColor('#ffcf7a', look), 17, 11, 5);
};

/** Metal frame. The glass stays transparent. */
export const officeWindowPainter = (panes: number): Painter => (px, w, h) => {
  px(INK, 0, 0, w, 1);
  px(INK, 0, 0, 1, h);
  px(INK, w - 1, 0, 1, h);
  px(METAL.light, 1, 1, w - 2, 2);
  px(METAL.light, 1, 1, 2, h - 4);
  px(METAL.light, w - 3, 1, 2, h - 4);
  for (let part = 1; part < panes; part++) px(METAL.light, Math.round((w * part) / panes) - 1, 1, 2, h - 4);
  px(INK, 0, h - 6, w, 6);
  px(METAL.light, 0, h - 5, w, 3);
  px(METAL.mid, 0, h - 2, w, 1);
};

/** Desk with one wide screen, or the player's with two. */
export const deskPainter = (own: boolean): Painter => (px, w, h) => {
  for (const x of [3, w - 6]) box(px, x, 22, 3, h - 22, METAL.mid, METAL.light);
  px(METAL.dark, 4, 28, w - 8, 3);
  box(px, 0, 15, w, 9, '#e6d3b8', '#fff4e0');
  px('#b99f86', 1, 21, w - 2, 2);
  const screen = (x: number, sw: number, color: string, lines: readonly string[]) => {
    px(INK, x + sw / 2 - 1, 12, 3, 4);
    box(px, x, 0, sw, 13, '#3d3a55', '#54538a');
    px(color, x + 2, 2, sw - 4, 9);
    lines.forEach((line, i) => px(line, x + 4, 3 + i * 2, 4 + ((i * 5) % (sw - 11)), 1));
  };
  if (own) {
    screen(7, 20, '#22304f', ['#8be0d0', '#ffcf7a', '#ff9fb0', '#8be0d0']);
    screen(29, 20, '#2d2450', ['#ff9fd0', '#9ff0d8', '#ffcf7a', '#9ff0d8']);
  } else {
    screen(13, 30, '#dfe8f7', ['#4f6296', '#9aa3c0', '#9aa3c0', '#d87d86']);
  }
  px(METAL.light, w / 2 - 8, 18, 16, 2);
  box(px, 1, 12, 5, 6, own ? '#f2c46a' : '#8fc4b8', '#ffffff');
};

export const paintPrinter: Painter = (px, w, h) => {
  box(px, 0, 14, w, h - 14, METAL.mid, METAL.light);
  for (const y of [20, 27]) {
    px(METAL.dark, 2, y, w - 4, 1);
    px(INK, w / 2 - 4, y + 2, 8, 1);
  }
  px('#ffffff', 10, 0, 18, 4);
  box(px, 5, 3, 30, 12, '#f4f6fb', '#ffffff');
  px(INK, 9, 10, 20, 2);
  px('#ffffff', 11, 11, 16, 3);
  px('#5fa777', 31, 6, 2, 2);
};

export const paintVending: Painter = (px, w, h) => {
  px(INK, 2, h - 2, 5, 2);
  px(INK, w - 7, h - 2, 5, 2);
  box(px, 0, 0, w, h - 2, '#cf5a6a', '#f4939b');
  px('#ffe2a0', 3, 3, w - 6, 4);
  box(px, 2, 9, 19, 34, '#e9fbff', '#ffffff');
  const cans = ['#e07a72', '#f2c46a', '#6fa8a0', '#8fc0dc', '#b06a94'];
  for (let row = 0; row < 4; row++) {
    px('#9fb8c4', 3, 18 + row * 8, 17, 1);
    for (let i = 0; i < 4; i++) {
      px(cans[(i + row * 2) % cans.length]!, 4 + i * 4, 12 + row * 8, 3, 6);
      px('#ffffff', 4 + i * 4, 12 + row * 8, 1, 6);
    }
  }
  box(px, 23, 14, 5, 9, '#3d3a55', '#8be0d0');
  px('#ffe2a0', 24, 26, 3, 2);
  box(px, 5, 48, 16, 8, '#3d2b3a', '#3d2b3a');
};

export const paintCooler: Painter = (px, w, h) => {
  box(px, 2, 0, w - 4, 13, '#8fc8ec', '#d5f1ff');
  px('#b9e2f7', 4, 3, 2, 8);
  box(px, 0, 12, w, h - 12, '#f4f6fb', '#ffffff');
  px('#6f9fe0', 3, 16, 2, 3);
  px('#e07a72', w - 5, 16, 2, 3);
  px(METAL.mid, 2, 22, w - 4, 2);
};

/** Table with papers, a laptop and two mugs. */
export const paintMeetingTable: Painter = (px, w, h) => {
  px(INK, w / 2 - 3, 12, 6, h - 14);
  px(METAL.mid, w / 2 - 2, 12, 4, h - 14);
  box(px, w / 2 - 12, h - 4, 24, 4, METAL.mid, METAL.light);
  box(px, 0, 5, w, 10, '#c98f5f', '#f0c08c');
  px('#a86f48', 1, 12, w - 2, 2);
  px('#ffffff', 26, 7, 8, 4);
  px('#9aa3c0', 27, 8, 5, 1);
  px('#ffe2a0', 35, 8, 6, 3);
  box(px, 4, 2, 5, 6, '#e88f7a', '#ffb39c');
  box(px, w - 9, 2, 5, 6, '#8fc0dc', '#d5f1ff');
};

export const paintBeanbag: Painter = (px, w, h) => {
  // Each row a little wider than the one above, like a drop
  const inset = [13, 10, 8, 7, 6, 5, 4, 4, 3, 3, 2, 2, 1, 1, 1, 0, 0, 0, 0, 0, 0, 1, 1, 2, 4];
  inset.slice(0, h).forEach((x, y) => px(INK, x, y, w - 2 * x, 1));
  for (let y = 1; y < h - 1; y++) {
    const x = Math.max(inset[y - 1]!, inset[y]! + 1, inset[y + 1]!);
    px(y > h - 7 ? '#3f7f86' : '#5fa9a8', x, y, w - 2 * x, 1);
  }
  px('#a5dcd2', 13, 2, 8, 1);
  px('#a5dcd2', 9, 4, 3, 2);
  px('#a5dcd2', 7, 7, 2, 3);
  px('#3f7f86', 10, 12, w - 20, 1);
  px('#3f7f86', 8, 11, 2, 1);
  px('#3f7f86', w - 10, 11, 2, 1);
};

/** Front of the meeting room. What is inside shows through the glass. */
export const paintGlassRoom: Painter = (px, w, h) => {
  px('rgba(214, 240, 255, 0.13)', 2, 4, w - 4, h - 8);
  // Reflections lean to the left
  for (const x of [20, 27, 86]) {
    for (let y = 6; y < h - 6; y += 2) px('rgba(255, 255, 255, 0.16)', x + Math.round((h - y) / 6), y, x === 27 ? 2 : 4, 2);
  }
  // Frosted band at the height of the table
  px('rgba(244, 250, 255, 0.34)', 2, h - 26, w - 4, 7);
  const post = (x: number) => {
    px(INK, x - 1, 0, 4, h);
    px(METAL.light, x, 0, 2, h - 1);
  };
  post(1);
  post(w - 3);
  post(Math.round(w * 0.72));
  px(INK, 0, 0, w, 5);
  px(METAL.light, 0, 1, w, 2);
  px(METAL.mid, 0, 3, w, 1);
  px(INK, 0, h - 5, w, 5);
  px(METAL.light, 0, h - 4, w, 2);
  px(METAL.mid, 0, h - 2, w, 1);
  px(INK, Math.round(w * 0.72) + 5, h - 44, 2, 12);
  box(px, 5, 9, 21, 15, '#3d3a55', '#54538a');
  write(px, 'HỌP', '#ffd98a', 8, 13);
};

/** Table in the meeting room with two laptops. */
export const paintBoardTable: Painter = (px, w, h) => {
  for (const x of [5, w - 8]) box(px, x, 12, 3, h - 12, METAL.mid, METAL.light);
  box(px, 0, 6, w, 9, '#e6d3b8', '#fff4e0');
  px('#b99f86', 1, 12, w - 2, 2);
  for (const x of [8, 36]) {
    px(INK, x - 1, 1, 14, 8);
    px(METAL.light, x, 2, 12, 6);
    px('#ffffff', x + 5, 4, 2, 2);
  }
  box(px, 26, 4, 5, 6, '#e88f7a', '#ffb39c');
};

/** Kitchen counter: coffee machine, kettle, fruit, and a fridge at the end. */
export const paintKitchenette: Painter = (px, w, h) => {
  box(px, 0, 23, 48, h - 23, '#f4f6fb', '#ffffff');
  for (const x of [15, 31]) px(METAL.mid, x, 27, 1, h - 31);
  for (const x of [11, 19, 35]) px(METAL.dark, x, 29, 1, 5);
  px(METAL.dark, 1, h - 4, 46, 3);
  box(px, 0, 18, 49, 6, '#c98f5f', '#f0c08c');
  // Coffee machine
  box(px, 3, 5, 14, 14, '#4a4560', '#6f6a86');
  px('#8be0d0', 5, 7, 4, 2);
  px('#e07a72', 12, 7, 2, 2);
  px('#ffffff', 8, 14, 4, 4);
  // Kettle
  box(px, 20, 9, 9, 10, '#e07a72', '#f4aeb0');
  px(INK, 22, 7, 5, 2);
  px(INK, 29, 11, 2, 5);
  // Fruit bowl
  for (const [x, color] of [[35, '#f0a050'], [39, '#86c98c'], [42, '#ee5f52']] as const) px(color, x, 11, 4, 4);
  box(px, 33, 14, 14, 5, '#8fc0dc', '#d5f1ff');
  // Fridge with notes on its door
  box(px, 49, 0, w - 49, h - 1, '#d8dcec', '#ffffff');
  px(METAL.mid, 50, 16, w - 51, 1);
  px(METAL.dark, 52, 8, 1, 6);
  px(METAL.dark, 52, 20, 1, 9);
  px('#ffd98a', 57, 5, 4, 4);
  px('#ff9fb0', 61, 10, 4, 4);
  px('#9ff0d8', 57, 21, 5, 5);
};

export const paintPingPongTable: Painter = (px, w, h) => {
  for (const x of [6, w - 9]) box(px, x, 14, 3, h - 14, METAL.mid, METAL.light);
  box(px, 0, 4, w, 13, '#3f8f86', '#ffffff');
  px('#ffffff', 1, 10, w - 2, 1);
  px('#2f6f6a', 1, 14, w - 2, 2);
  // Net
  px(INK, w / 2 - 1, 0, 3, 17);
  px('#f4f6fb', w / 2, 1, 1, 15);
};

export const paintRobot: Painter = (px, w, h) => {
  box(px, 0, 1, w, h - 2, '#3d3a55', '#8f86c4');
  px('#8be0d0', w / 2 - 1, 2, 3, 1);
  px(INK, 2, h - 1, w - 4, 1);
};
