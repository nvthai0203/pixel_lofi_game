import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import { CEILING_PANELS, OFFICE_FLOOR, PANEL_WIDTH, WHITEBOARD } from '../world/office';
import { farSnow, mix, type Look } from '../scenery/look';
import { box, INK, windowColor, type Painter } from './room';
import { paintMoon, paintSkyBands, paintStars, paintSun, paintWindowClouds } from './sky';
import { write } from './street';

export const OFFICE_AMBIENT = [0.7, 0.69, 0.78] as const;
export const NOTE_COLORS: readonly string[] = ['#ffd98a', '#ff9fb0', '#9ff0d8', '#a9c4ff'];

const METAL = { light: '#d8dcec', mid: '#9aa3c0', dark: '#666a8c' };

export const paintOffice: Painter = (px) => {
  const floor = OFFICE_FLOOR.y;
  px('#c3c8da', 0, 0, GAME_WIDTH, floor);
  for (let x = 0; x < GAME_WIDTH; x += 40) px('#b6bcd1', x, 0, 1, floor);
  px(METAL.dark, 0, 0, GAME_WIDTH, 4);
  for (const x of CEILING_PANELS) px('#f4fbff', x, 0, PANEL_WIDTH, 3);
  px('#8f97b6', 0, floor - 5, GAME_WIDTH, 4);
  px(INK, 0, floor - 1, GAME_WIDTH, 1);

  // Carpet tiles
  for (let y = floor, row = 0; y < GAME_HEIGHT; y += 17, row++) {
    for (let x = 0, col = 0; x < GAME_WIDTH; x += 24, col++) {
      px((row + col) % 2 ? '#7886a8' : '#71809f', x, y, 24, 17);
      for (let i = 0; i < 4; i++) px('#8290b2', x + ((i * 11 + row * 5) % 22), y + 2 + i * 4, 2, 1);
    }
  }
  px('#56617f', 0, floor, GAME_WIDTH, 2);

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
  paintStars(px, look, NIGHT_SKY, w, h, 26);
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

/** Metal frame with four panes. The glass stays transparent. */
export const paintOfficeWindow: Painter = (px, w, h) => {
  px(INK, 0, 0, w, 1);
  px(INK, 0, 0, 1, h);
  px(INK, w - 1, 0, 1, h);
  px(METAL.light, 1, 1, w - 2, 2);
  px(METAL.light, 1, 1, 2, h - 4);
  px(METAL.light, w - 3, 1, 2, h - 4);
  for (const part of [1, 2, 3]) px(METAL.light, Math.round((w * part) / 4) - 1, 1, 2, h - 4);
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
