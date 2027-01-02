import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import { farSnow, mix, mixRgb, scaleRgb, type Look, type Rgb } from '../scenery/look';
import type { Rect } from '../world/geometry';
import { FLOOR, type FurnitureId, type Light } from '../world/room';
import { paintMoon, paintSkyBands, paintStars, paintSun, paintWindowClouds } from './sky';

/** Fills a rectangle, in pixels relative to the picture's top-left corner. */
export type Px = (color: string, x: number, y: number, w: number, h: number) => void;
export type Painter = (px: Px, w: number, h: number) => void;

export function paint(ctx: CanvasRenderingContext2D, painter: Painter, w: number, h: number): void {
  painter(
    (color, x, y, pw, ph) => {
      ctx.fillStyle = color;
      ctx.fillRect(x, y, pw, ph);
    },
    w,
    h,
  );
}

export const INK = '#2b1d33';
const WOOD = { light: '#c98f5f', mid: '#a86f48', dark: '#7c4c38' };

/** A box with a dark outline and a lighter top edge. */
export function box(px: Px, x: number, y: number, w: number, h: number, fill: string, top: string): void {
  px(INK, x, y, w, h);
  px(fill, x + 1, y + 1, w - 2, h - 2);
  px(top, x + 1, y + 1, w - 2, 1);
}

export const paintBackdrop: Painter = (px) => {
  // Wall with soft stripes, then a skirting board.
  px('#a98bb5', 0, 0, GAME_WIDTH, FLOOR.y);
  for (let x = 0; x < GAME_WIDTH; x += 16) px('#a183ae', x, 0, 8, FLOOR.y);
  px('#8b6d9c', 0, 0, GAME_WIDTH, 3);
  px('#f0dcc8', 0, FLOOR.y - 7, GAME_WIDTH, 6);
  px('#c9ab9f', 0, FLOOR.y - 2, GAME_WIDTH, 1);
  px(INK, 0, FLOOR.y - 1, GAME_WIDTH, 1);

  // Floorboards: joints are offset per row so they don't line up.
  const boards = ['#c08a63', '#b9825c', '#c49069'];
  for (let row = 0, y = FLOOR.y; y < GAME_HEIGHT; row++, y += 9) {
    px(boards[row % boards.length]!, 0, y, GAME_WIDTH, 9);
    px('#9a6748', 0, y + 8, GAME_WIDTH, 1);
    for (let x = (row * 37) % 64; x < GAME_WIDTH; x += 64) px('#9a6748', x, y, 1, 8);
  }
  px('#8f5f48', 0, FLOOR.y, GAME_WIDTH, 2);

  // Fairy lights hanging along the wall.
  const bulbs = ['#ffd98a', '#ff9f8c', '#9fe0d0'];
  for (let x = 0; x < GAME_WIDTH; x++) {
    const y = 4 + Math.round(3 * Math.sin(((x % 40) / 40) * Math.PI));
    px('#5c4470', x, y, 1, 1);
    if (x % 10 === 5) px(bulbs[Math.floor(x / 10) % bulbs.length]!, x - 1, y + 1, 2, 3);
  }
};

const NIGHT_SKY = ['#2a2f63', '#343a75', '#454786', '#5f5596'];

/** City behind the glass. Rain is drawn on top of it by the scene. */
export const skyPainter = (look: Look): Painter => (px, w, h) => {
  paintSkyBands(px, look, NIGHT_SKY, w, h);
  paintStars(px, look, NIGHT_SKY, w, h, 14);
  paintMoon(px, look, NIGHT_SKY[0]!, 49, 9, 5);
  paintSun(px, look, w, h, 3);
  paintWindowClouds(px, look, w, h);

  const towers = [
    [0, 20, 11],
    [11, 27, 8],
    [19, 14, 10],
    [29, 24, 13],
    [42, 18, 9],
    [51, 26, 12],
    [63, 21, 13],
  ] as const;
  towers.forEach(([x, top, tw], i) => {
    px(mix(i % 2 ? '#1f2148' : '#262a56', i % 2 ? look.near : look.far, look.light), x, top, tw, h - top);
    if (look.season === 'winter') px(farSnow(look), x, top, tw, 1);
    for (let row = 0; top + 3 + row * 4 < h - 2; row++) {
      for (let col = 0; 2 + col * 3 < tw - 2; col++) {
        const lit = (row * 2 + col * 3 + i) % 5 < 2;
        if (lit) px(windowColor('#ffcf7a', look), x + 2 + col * 3, top + 3 + row * 4, 1, 2);
      }
    }
  });
};

/** Small windows of far houses: lit after dark, by day they mirror the sky. */
export const windowColor = (lit: string, look: Look): string =>
  look.blackout ? mix('#1d2048', daylit(look), look.light) : lampColor(lit, look);
const daylit = (look: Look) => mix(look.near, '#ffffff', 0.35);
/** Like windowColor, for lights that need no mains. */
export const lampColor = (lit: string, look: Look): string => mix(lit, daylit(look), 1 - look.lamps);
/** Glass of a lamp that is not lit. */
export const unlitLamp = (look: Look): string => (look.blackout ? mix('#4b4f78', '#dbe6ee', look.light) : '#dbe6ee');

/** Frame only: the panes stay transparent so the sky shows through. */
export const paintWindowFrame: Painter = (px, w, h) => {
  const bar = (x: number, y: number, bw: number, bh: number) => px('#f4e4d0', x, y, bw, bh);
  px(INK, 0, 0, w, 1);
  px(INK, 0, 0, 1, h);
  px(INK, w - 1, 0, 1, h);
  bar(1, 1, w - 2, 2);
  bar(1, 1, 2, h - 4);
  bar(w - 3, 1, 2, h - 4);
  bar(w / 2 - 1, 1, 2, h - 4);
  px(INK, 0, h - 6, w, 6);
  px('#f4e4d0', 0, h - 5, w, 2);
  px('#c9ab9f', 0, h - 3, w, 2);
  // Curtains
  for (const [x, dir] of [
    [1, 1],
    [w - 2, -1],
  ] as const) {
    for (let i = 0; i < 9; i++) {
      const drop = h - 8 - Math.floor(i / 3) * 3;
      px(i % 3 === 2 ? '#b25f72' : '#d87d86', x + dir * i, 1, 1, drop);
    }
  }
};

export const paintPoster: Painter = (px, w, h) => {
  box(px, 0, 0, w, h, '#f7d9a8', '#ffe9c4');
  px('#ee8a6a', 5, 6, 12, 10);
  px('#f7d9a8', 5, 11, 12, 1);
  px('#f7d9a8', 5, 14, 12, 1);
  px('#4b5a8c', 3, 17, w - 6, 5);
  px('#6b7db0', 7, 18, 8, 1);
  px(INK, 5, 25, 12, 1);
};

interface RugColors {
  edge: string;
  main: string;
  line: string;
  inner: string;
}

export const rugPainter = (colors: RugColors): Painter => (px, w, h) => {
  const ellipse = (color: string, inset: number) => {
    const rx = w / 2 - inset;
    const ry = h / 2 - inset;
    for (let y = inset; y < h - inset; y++) {
      const t = (y + 0.5 - h / 2) / ry;
      const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - t * t)));
      px(color, w / 2 - half, y, half * 2, 1);
    }
  };
  ellipse(colors.edge, 0);
  ellipse(colors.main, 1);
  ellipse(colors.line, 5);
  ellipse(colors.inner, 7);
  ellipse(colors.main, 14);
};

export const paintRug = rugPainter({ edge: '#7e4a63', main: '#d98a8f', line: '#f3d3bd', inner: '#c9747f' });

/** Its dial glows while the radio is on, see RoomScene. */
export const paintRadio: Painter = (px, w, h) => {
  px(INK, 11, 0, 1, 3);
  px(INK, 0, 2, w, h - 2);
  px('#d9654f', 1, 3, w - 2, h - 4);
  px('#f08a6a', 1, 3, w - 2, 1);
  px('#5d3a35', 2, 5, 5, 4);
  px('#a8503f', 3, 6, 3, 2);
  px('#3a2a44', 8, 5, 5, 2);
  px('#efe3cf', 9, 8, 1, 1);
  px('#efe3cf', 11, 8, 1, 1);
};

export const paintDoormat: Painter = (px, w, h) => {
  box(px, 0, 0, w, h, '#b9825c', '#d9a87a');
  px('#8f5f48', 2, 2, w - 4, 1);
  px('#8f5f48', 2, h - 3, w - 4, 1);
  // Arrow pointing out of the room
  const mid = w / 2;
  for (let i = 0; i < 4; i++) px('#fff4e0', mid - 4 + i, 4 + i, 8 - i * 2, 1);
};

const FURNITURE_PAINTERS: Record<FurnitureId, Painter> = {
  ladder: (px, w, h) => {
    // Trapdoor in the ceiling
    box(px, 0, 0, w, 7, '#7c4c38', '#a86f48');
    px('#ffd98a', w - 4, 3, 1, 2);
    for (const x of [1, w - 4]) {
      px(INK, x, 7, 3, h - 7);
      px('#d39a6c', x + 1, 7, 1, h - 8);
    }
    for (let y = 12; y < h - 3; y += 8) {
      px(INK, 3, y, w - 6, 3);
      px('#c98f5f', 3, y + 1, w - 6, 1);
    }
  },
  desk: (px, w, h) => {
    // Legs, drawer, then the top.
    box(px, 2, 28, 4, h - 28, WOOD.dark, WOOD.dark);
    box(px, w - 24, 28, 22, h - 29, WOOD.mid, WOOD.light);
    px(WOOD.dark, w - 22, 35, 18, 1);
    px('#f2d49a', w - 15, 32, 4, 1);
    px('#f2d49a', w - 15, 39, 4, 1);
    box(px, 0, 21, w, 9, WOOD.light, '#e0ab78');
    px(WOOD.mid, 1, 26, w - 2, 3);
    // Monitor with a tiny code editor
    box(px, 12, 1, 28, 18, '#4a4560', '#655f80');
    px('#22304f', 14, 3, 24, 13);
    [9, 14, 6, 12, 8].forEach((len, i) => {
      px(['#8be0d0', '#ffcf7a', '#ff9fb0'][i % 3]!, 16 + (i % 2) * 2, 4 + i * 2 + (i > 2 ? 1 : 0), len, 1);
    });
    px(INK, 24, 19, 4, 3);
    px(INK, 20, 21, 12, 1);
    box(px, 15, 23, 20, 3, '#e8e3f2', '#ffffff');
    // Mug
    box(px, 4, 16, 6, 7, '#e88f7a', '#ffb39c');
    px(INK, 10, 18, 1, 3);
    // Lamp
    px('#ffe2a0', 48, 7, 12, 2);
    px(INK, 49, 0, 10, 1);
    px('#f2b65a', 48, 1, 12, 3);
    px('#dd9340', 47, 4, 14, 3);
    px(INK, 53, 9, 2, 12);
    box(px, 49, 20, 10, 3, '#6a5c86', '#8d7dab');
  },
  mirror: (px, w, h) => {
    // Feet, frame, glass
    box(px, 0, h - 4, 4, 4, WOOD.dark, WOOD.mid);
    box(px, w - 4, h - 4, 4, 4, WOOD.dark, WOOD.mid);
    px(INK, 2, 0, w - 4, h - 2);
    px(INK, 1, 1, w - 2, h - 4);
    px(WOOD.light, 2, 1, w - 4, h - 4);
    px(INK, 3, 3, w - 6, h - 8);
    px('#8fb6cf', 4, 4, w - 8, h - 10);
    px('#6f97b8', 4, h - 12, w - 8, 6);
    for (let i = 0; i < 6; i++) {
      px('#d8eef6', 5 + i, 12 - i, 1, 3);
      if (i > 1) px('#b4d6e6', 4 + i, 21 - i, 1, 2);
    }
  },
  shelf: (px, w, h) => {
    box(px, 0, 0, w, h, WOOD.mid, WOOD.light);
    const books = ['#e07a72', '#6fa8a0', '#f2c46a', '#7f83bf', '#efe3cf', '#b06a94'];
    for (let row = 0; row < 3; row++) {
      const top = 3 + row * 17;
      px('#5d3a35', 2, top, w - 4, 14);
      let x = 3;
      for (let i = 0; x < w - 5; i++) {
        const tall = 9 + ((i * 5 + row * 3) % 4);
        const thick = 2 + ((i + row) % 2);
        px(books[(i + row * 2) % books.length]!, x, top + 14 - tall, thick, tall);
        x += thick + (i % 3 === 2 ? 1 : 0);
      }
      px(WOOD.light, 1, top + 14, w - 2, 1);
    }
  },
  turntable: (px, w, h) => {
    box(px, 0, 14, w, h - 14, WOOD.mid, WOOD.light);
    px('#5d3a35', 3, 20, w - 6, 13);
    ['#e07a72', '#f2c46a', '#6fa8a0', '#efe3cf', '#7f83bf', '#b06a94', '#e8a07a'].forEach((c, i) =>
      px(c, 4 + i * 4, 22 + (i % 2), 3, 11 - (i % 2)),
    );
    // Record player seen from slightly above
    box(px, 3, 3, 28, 12, '#d9654f', '#f08a6a');
    px(INK, 6, 5, 15, 8);
    px(INK, 8, 4, 11, 10);
    px('#4b405e', 8, 6, 11, 1);
    px('#f2c46a', 12, 8, 3, 2);
    px('#efe3cf', 26, 5, 2, 5);
    px('#efe3cf', 21, 9, 6, 1);
    px('#ffe2a0', 25, 12, 3, 1);
  },
  bed: (px, w, h) => {
    box(px, 0, 0, w, 18, WOOD.mid, WOOD.light);
    px(WOOD.dark, 4, 4, w - 8, 1);
    box(px, 1, 12, w - 2, h - 12, '#f4ead8', '#ffffff');
    box(px, 8, 15, 30, 12, '#ffffff', '#ffffff');
    px('#d9cfe4', 9, 24, 28, 2);
    // Blanket with a folded edge
    box(px, 0, 30, w, h - 33, '#6f8fb8', '#a9c4de');
    px('#a9c4de', 1, 31, w - 2, 5);
    for (let y = 41; y < h - 6; y += 7) {
      for (let x = 5 + (((y - 41) / 7) % 2) * 5; x < w - 4; x += 10) px('#f2d9a0', x, y, 2, 2);
    }
    px('#587499', 1, h - 7, w - 2, 3);
    box(px, 0, h - 5, w, 5, WOOD.mid, WOOD.light);
  },
  chair: (px, w, h) => {
    px(INK, w / 2 - 1, 8, 2, h - 10);
    px(INK, 2, h - 4, w - 4, 2);
    px(INK, 2, h - 2, 2, 2);
    px(INK, w - 4, h - 2, 2, 2);
    box(px, 0, 0, w, 9, '#5f8f8a', '#8fc4b8');
    px('#4a736f', 2, 6, w - 4, 1);
  },
  plant: (px, w, h) => {
    const leaf = (x: number, y: number, lw: number, lh: number) => {
      px('#2f5d50', x, y, lw, lh);
      px('#5fa777', x + 1, y + 1, lw - 2, lh - 2);
      px('#86c98c', x + 1, y + 1, lw - 3, 1);
    };
    px('#2f5d50', w / 2 - 1, 8, 2, 17);
    leaf(6, 0, 8, 8);
    leaf(0, 6, 9, 7);
    leaf(11, 5, 9, 7);
    leaf(1, 14, 8, 7);
    leaf(11, 13, 8, 7);
    box(px, 3, 22, w - 6, 4, '#e0895f', '#f4ab7f');
    box(px, 4, 25, w - 8, h - 25, '#c9704c', '#a85a3f');
  },
};

export function furniturePainter(id: FurnitureId): Painter {
  return FURNITURE_PAINTERS[id];
}

const NIGHT_AMBIENT = [0.5, 0.46, 0.68] as const;

const ROOM_LIGHTS: readonly Light[] = [
  { x: 160, y: 34, radius: 84, color: [0.3, 0.36, 0.5], unplugged: 0.45 }, // window
  { x: 46, y: 58, radius: 44, color: [0.22, 0.42, 0.42], unplugged: 1 }, // monitor
  { x: 212, y: 180, radius: 46, color: [0.34, 0.4, 0.5], unplugged: 0.45 }, // from the street, over the doormat
  ...Array.from({ length: 8 }, (_, i) => ({
    x: 20 + i * 40,
    y: 6,
    radius: 26,
    color: [0.34, 0.26, 0.14] as const,
  })),
];
export const LAMP: Light = { x: 74, y: 56, radius: 128, color: [0.74, 0.54, 0.16] };

// 4x4 Bayer matrix: turns smooth falloff into pixel-art dithering.
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const LIGHT_STEPS = 7;

/** Paints the colours the finished room is multiplied by. `extra` adds to the lights that are always on. */
export function paintLightmap(ctx: CanvasRenderingContext2D, look: Look, extra: readonly Light[]): void {
  paintLights(ctx, indoorAmbient(NIGHT_AMBIENT, look), stillLit([...ROOM_LIGHTS, daylight(160, look), ...extra], look));
}

/** General brightness of a room that has the given one at night. */
export const indoorAmbient = (night: Rgb, look: Look): Rgb =>
  mixRgb(scaleRgb(night, look.blackout ? 0.58 : 1), look.indoor, look.light);

/** The lights that are left when the power is out. */
export const stillLit = (lights: readonly Light[], look: Look): readonly Light[] =>
  look.blackout ? lights.map((light) => ({ ...light, color: scaleRgb(light.color, light.unplugged ?? 0) })) : lights;

/** What comes in through a window in the back wall, in the middle around `x`. */
export const daylight = (x: number, look: Look): Light => ({
  x,
  y: 40,
  radius: 150,
  color: scaleRgb(look.window, look.light),
  unplugged: 1,
});

/** Fills the whole canvas with the ambient colour plus every light. */
export function paintLights(
  ctx: CanvasRenderingContext2D,
  ambient: readonly [number, number, number],
  lights: readonly Light[],
): void {
  const { width, height } = ctx.canvas;
  const levels = new Float32Array(width * height * 3);
  for (let i = 0; i < levels.length; i++) levels[i] = ambient[i % 3]!;

  for (const { x: cx, y: cy, radius, color } of lights) {
    // Only the square around the light, which matters for a picture as wide as the street.
    for (let y = Math.max(0, cy - radius); y < Math.min(height, cy + radius); y++) {
      for (let x = Math.max(0, cx - radius); x < Math.min(width, cx + radius); x++) {
        const reach = 1 - Math.hypot(x - cx, y - cy) / radius;
        if (reach <= 0) continue;
        const threshold = (BAYER[(y % 4) * 4 + (x % 4)]! + 0.5) / 16;
        const level = Math.floor(reach * LIGHT_STEPS + threshold) / LIGHT_STEPS;
        const at = (y * width + x) * 3;
        for (let c = 0; c < 3; c++) levels[at + c]! += color[c]! * level;
      }
    }
  }

  const image = ctx.createImageData(width, height);
  for (let i = 0; i < width * height; i++) {
    // Uint8ClampedArray clamps anything above 255.
    for (let c = 0; c < 3; c++) image.data[i * 4 + c] = levels[i * 3 + c]! * 255;
    image.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);
}

/** Glass area of a window, without frame, sill and curtains. */
export function glassArea(frame: Rect): Rect {
  return { x: frame.x + 3, y: frame.y + 3, w: frame.w - 6, h: frame.h - 9 };
}
