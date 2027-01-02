import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import { farSnow, mains, mix, type Look } from '../scenery/look';
import { ROUTE_LINE, TRAIN_FLOOR } from '../world/train';
import { TILE_WIDTH, type Layer, type TileKind } from '../world/trainTrip';
import { box, INK, lampColor, rugPainter, unlitLamp, windowColor, type Painter, type Px } from './room';
import { paintMoon, paintSkyBands, paintStars, paintSun, paintWindowClouds } from './sky';
import { scatter, write } from './street';
import { personFrame } from './person';
import { PLAYER_SIZE, SPRITE_COLORS, SUITCASE, TOWNSFOLK, type PixelMap, type PlayerRow } from './sprites';

export const TRAIN_AMBIENT = [0.52, 0.45, 0.62] as const;

const NIGHT_SKY = ['#1f2558', '#2a3070', '#3b3d85', '#565096'];
const WOOD = { light: '#c08a5c', mid: '#8f5c44', dark: '#63403a' };
const LAMP = '#ffd98a';

/** Where the land or the sea meets the sky, where the fields and the beach start, and where the line runs. */
const HORIZON = 21;
const FIELD_Y = 25;
const BEACH_Y = 31;
const TRACK_Y = 35;

export const trainSkyPainter = (look: Look): Painter => (px, w, h) => {
  paintSkyBands(px, look, NIGHT_SKY, w, h);
  // A little higher than the window, which spreads them better.
  paintStars(px, look, NIGHT_SKY, w, h + 3, 54);
  paintMoon(px, look, NIGHT_SKY[0]!, 232, 9, 5);
  paintSun(px, look, w, h, 4);
  paintWindowClouds(px, look, w, h);
};

/** A colour for the night and one for the day, which takes on some of the sky with the distance. */
const toner =
  (look: Look) =>
  (night: string, day: string, haze = 0): string =>
    mix(night, mix(day, look.sky[2], haze), look.light);

type TilePainter = (look: Look, variant: number) => Painter;

/** Goes up and down without a seam from one picture to the next. */
const hills = (x: number, variant: number): number => {
  const turn = (2 * Math.PI * x) / TILE_WIDTH;
  // Nothing of it is left at the edges, whatever the variant.
  const wave = Math.sin(turn) * 3 + Math.sin(turn * 2) * 2.4 + Math.sin(turn * 5) * 1.2;
  return wave * (variant ? -0.8 : 1) + Math.sin(turn / 2) * 5;
};

const farCity: TilePainter = (look, variant) => (px, w, h) => {
  const tone = toner(look);
  const body = [tone('#2c3166', '#8fa6cc', 0.35), tone('#262a5b', '#7f97c2', 0.3)];
  const lit = windowColor('#e8bd78', look);
  for (let i = 0, x = 0; x < w; i++) {
    const tw = Math.min(w - x, 12 + scatter(i + variant * 40, 12));
    const top = 5 + scatter(i * 3 + variant * 17, 14);
    px(body[i % 2]!, x, top, tw, h - top);
    if (look.season === 'winter') px(farSnow(look), x, top, tw, 1);
    if (i % 4 === 1) px(body[i % 2]!, x + Math.floor(tw / 2), top - 4, 1, 4);
    for (let y = top + 3; y < h - 4; y += 4) {
      for (let wx = x + 2; wx < x + tw - 2; wx += 3) if (scatter(wx * 7 + y, 5) < 2) px(lit, wx, y, 1, 2);
    }
    x += tw;
  }
};

/** Mountains at the horizon. `land` is how much of them is left at `x`, 0..1. */
function paintMountains(px: Px, look: Look, w: number, h: number, variant: number, land: (x: number) => number): void {
  const tone = toner(look);
  const back = tone('#3d4689', '#8fb0cc', 0.5);
  const front = tone('#333b74', '#6f9fa0', 0.35);
  const plain = tone('#2c3a62', '#8fba8c', 0.3);
  for (let x = 0; x < w; x++) {
    const left = land(x);
    const high = Math.round((8 + hills(x, variant)) * left);
    const low = Math.round((4 + hills((x + 90) % w, variant) * 0.5) * left);
    px(back, x, HORIZON - high, 1, high);
    if (look.season === 'winter' && high > 9) px(farSnow(look), x, HORIZON - high, 1, 2);
    px(front, x, HORIZON - Math.max(0, low), 1, Math.max(0, low));
    if (left > 0.02) px(plain, x, HORIZON, 1, left === 1 ? h - HORIZON : Math.ceil(4 * left));
  }
}

function paintWater(px: Px, look: Look, w: number, h: number): void {
  const tone = toner(look);
  px(tone('#232b62', '#5aa3c4', 0.2), 0, HORIZON, w, h - HORIZON);
  px(tone('#4a5294', look.sky[3]), 0, HORIZON, w, 1);
  for (let i = 0; i < 60; i++) {
    const y = HORIZON + 2 + scatter(i, h - HORIZON - 2);
    const color = i % 3 ? tone('#333d7c', '#86c0d8', 0.1) : tone('#5a64a4', '#c4e6ee', 0.1);
    px(color, scatter(i + 90, w - 12), y, 3 + Math.floor((y - HORIZON) / 2) + (i % 3), 1);
  }
}

const farFields: TilePainter = (look, variant) => (px, w, h) => paintMountains(px, look, w, h, variant, () => 1);

const farCoast: TilePainter = (look) => (px, w, h) => {
  paintWater(px, look, w, h);
  paintMountains(px, look, w, h, 0, (x) => Math.max(0, 1 - x / 170) ** 1.3);
};

const farSea: TilePainter = (look, variant) => (px, w, h) => {
  const tone = toner(look);
  paintWater(px, look, w, h);
  const island = (x: number, iw: number, ih: number) => {
    for (let i = 0; i < iw; i++) {
      const top = Math.round(ih * Math.sin((Math.PI * (i + 0.5)) / iw));
      px(tone('#2a2f66', '#7fa6b4', 0.4), x + i, HORIZON - top, 1, top);
    }
  };
  if (variant) {
    island(36, 58, 7);
    island(74, 34, 4);
  } else {
    island(150, 40, 5);
    // Lighthouse
    px(tone('#4a4f88', '#f4ead8', 0.2), 176, HORIZON - 12, 3, 8);
    px(tone('#4a4f88', '#d8585a', 0.2), 176, HORIZON - 9, 3, 2);
    px(lampColor('#ffe9a8', look), 176, HORIZON - 14, 3, 2);
  }
  // Fishing boats with their lamps
  for (const x of variant ? [150, 196] : [46, 92]) {
    const y = HORIZON + 2 + (x % 3);
    px(tone('#1c2148', '#8c4f44', 0.15), x, y, 9, 2);
    px(tone('#1c2148', '#5c3a36', 0.15), x + 4, y - 5, 1, 5);
    px(tone('#3a4080', '#f4ead8', 0.1), x + 5, y - 4, 3, 3);
    px(lampColor('#ffe27a', look), x + 1, y - 2, 2, 1);
    if (look.lamps > 0.5) for (let i = 0; i < 3; i++) px(lampColor('#a88f6c', look), x + 1 + (i % 2), y + 3 + i * 2, 2, 1);
  }
};

const midCity: TilePainter = (look, variant) => (px, w, h) => {
  const tone = toner(look);
  const walls = ['#c9a08c', '#9fb0c9', '#d3ae9c', '#a3bfb8', '#c4b3c9', '#d9c08c'];
  const nights = ['#3d3866', '#333a70', '#463a66', '#31406c'];
  const lit = windowColor('#f2c46a', look);
  const unlit = tone('#25274f', '#6f86a8');
  for (let i = 0, x = 0; x < w; i++) {
    // Narrow and tall, as houses in a town are here.
    const hw = w - x < 24 ? w - x : 13 + scatter(i + variant * 31, 10);
    const top = 11 + scatter(i * 5 + variant * 13, 12);
    const wall = tone(nights[(i + variant) % 4]!, walls[(i * 5 + variant) % 6]!, 0.15);
    px(wall, x, top, hw, h - top);
    px(tone('#1f2145', '#6d5a78', 0.1), x, top, hw, 1);
    px(tone('#25274f', '#8f7f92', 0.1), x + hw - 1, top, 1, h - top);
    if (look.season === 'winter') px(farSnow(look), x, top - 1, hw, 2);
    else if (i % 3 === 0) box(px, x + 3, top - 4, 6, 4, tone('#3a3f6c', '#9aa3c0'), tone('#4a5080', '#c4cbe0'));
    else if (i % 3 === 1) px(tone('#24464a', '#5fa777'), x + 2, top - 2, hw - 5, 2);
    for (let y = top + 4; y < h - 8; y += 6) {
      for (let wx = x + 3; wx < x + hw - 4; wx += 5) px(scatter(wx * 5 + y, 7) < 3 ? lit : unlit, wx, y, 3, 4);
    }
    x += hw;
  }
  // Street lights between the houses and the line
  px(tone('#20224a', '#7c7594'), 0, h - 6, w, 6);
  for (let x = 14; x < w; x += 40) px(windowColor('#ffb37a', look), x, h - 7, 2, 2);
};

const RICE: Record<Look['season'], readonly [light: string, dark: string]> = {
  spring: ['#9fd67c', '#6fb068'],
  summer: ['#86c46c', '#579c5c'],
  autumn: ['#f0cc62', '#cf9f40'],
  winter: ['#eef4ff', '#c9d6ec'],
};

/** Rice fields between low dykes. */
function paintRice(px: Px, look: Look, w: number, h: number, seed: number, topAt: (x: number) => number): void {
  const tone = toner(look);
  const [light, dark] = RICE[look.season];
  const colors = { light: tone('#3c6878', light, 0.12), dark: tone('#305668', dark, 0.12) };
  const water = tone('#4c58a0', mix(look.sky[1], '#ffffff', 0.15));
  const dyke = tone('#223850', look.season === 'winter' ? '#a9b8d4' : '#5f8a50', 0.1);
  for (let x = 0; x < w; x++) {
    const top = topAt(x);
    px(colors.light, x, top, 1, h - top);
    for (let y = top; y < h; y++) {
      // Rows that get wider towards the train.
      if ((y * y) % 5 < 2) px(colors.dark, x, y, 1, 1);
    }
    px(dyke, x, top, 1, 1);
  }
  // Flooded parts that mirror the sky
  for (let i = 0; i < 9; i++) {
    const y = FIELD_Y + 2 + scatter(i + seed, 8);
    const x = scatter(i * 3 + seed, w - 44);
    if (topAt(x) < y) px(water, x, y, 14 + scatter(i + seed * 2, 26), 1);
  }
  for (let x = 30 + seed * 9; x < w; x += 74) if (topAt(x) <= FIELD_Y) px(dyke, x, FIELD_Y, 2, h - FIELD_Y);
}

function paintPalm(px: Px, look: Look, x: number, bottom: number, tall: number, lean = 0): void {
  const tone = toner(look);
  const trunk = tone('#1c2444', '#8f6a4c', 0.08);
  const leaf = tone('#284c5e', look.season === 'winter' ? '#c3d2e8' : '#3f8a5c', 0.08);
  const shine = tone('#42788a', look.season === 'winter' ? '#ffffff' : '#74b56e', 0.08);
  for (let i = 0; i < tall; i++) px(trunk, x + Math.round((lean * i * i) / (tall * tall)), bottom - i, 1, 1);
  const [cx, cy] = [x + lean, bottom - tall];
  for (const [dx, dy, lw] of [[-5, -1, 5], [1, -1, 5], [-6, 0, 2], [5, 0, 2], [-4, -2, 3], [2, -2, 3], [-3, 1, 2], [2, 1, 2]] as const) {
    px(leaf, cx + dx, cy + dy, lw, 1);
  }
  px(shine, cx - 3, cy - 2, 2, 1);
  px(shine, cx + 2, cy - 1, 2, 1);
}

const midFields: TilePainter = (look, variant) => (px, w, h) => {
  const tone = toner(look);
  paintRice(px, look, w, h, variant * 3, () => FIELD_Y);
  for (const [x, tall] of variant ? ([[38, 13], [45, 10], [206, 12]] as const) : ([[92, 12], [180, 14], [188, 9], [194, 12]] as const)) {
    paintPalm(px, look, x, FIELD_Y + 2, tall, x % 2 ? 2 : -1);
  }
  // A hut on the dyke, with someone still awake
  const hut = variant ? 112 : 24;
  px(tone('#2b2f55', '#c9a06a', 0.1), hut, FIELD_Y - 5, 14, 8);
  for (let i = 0; i < 5; i++) px(tone('#1e2244', look.season === 'winter' ? '#f2f6ff' : '#8f6a44', 0.1), hut - 2 + i, FIELD_Y - 5 - i, 18 - i * 2, 1);
  px(windowColor(LAMP, look), hut + 4, FIELD_Y - 2, 3, 3);
  if (variant) {
    // Haystacks
    for (const x of [150, 162]) {
      px(tone('#3a3c5c', '#d9ae5a', 0.1), x, FIELD_Y - 2, 9, 6);
      px(tone('#3a3c5c', '#f0cc7a', 0.1), x + 2, FIELD_Y - 4, 5, 2);
    }
  } else {
    // A buffalo with a white bird on its back
    const hide = tone('#191d3c', '#5c5468', 0.05);
    px(hide, 132, FIELD_Y + 1, 11, 5);
    px(hide, 128, FIELD_Y + 2, 4, 3);
    px(hide, 127, FIELD_Y, 2, 2);
    for (const x of [133, 141]) px(hide, x, FIELD_Y + 6, 1, 2);
    px(tone('#8f96c8', '#ffffff'), 137, FIELD_Y - 1, 2, 2);
  }
};

const sandAt = (look: Look) => {
  const tone = toner(look);
  const snow = look.season === 'winter';
  return [tone('#6c679c', snow ? '#e6edfa' : '#f0d8a0', 0.06), tone('#5a568a', snow ? '#c9d6ec' : '#d9b87c', 0.06)] as const;
};

function paintSand(px: Px, look: Look, from: number, w: number, h: number): void {
  const [sand, shade] = sandAt(look);
  px(toner(look)('#8f96c8', '#ffffff'), from, BEACH_Y - 1, w - from, 1);
  px(sand, from, BEACH_Y, w - from, h - BEACH_Y);
  for (let i = 0; i < 26; i++) px(shade, from + scatter(i, w - from), BEACH_Y + 1 + scatter(i + 40, h - BEACH_Y - 1), 4, 1);
}

const midCoast: TilePainter = (look) => (px, w, h) => {
  paintSand(px, look, 96, w, h);
  // The last fields end at the dunes.
  const top = (x: number) => (x < 70 ? FIELD_Y : Math.round(FIELD_Y + ((x - 70) / 80) ** 1.4 * (h - FIELD_Y)));
  paintRice(px, look, 150, h, 1, top);
  for (const [x, tall] of [[20, 12], [84, 13], [104, 11], [170, 12]] as const) paintPalm(px, look, x, x > 100 ? BEACH_Y + 2 : FIELD_Y + 3, tall, 3);
};

const midSea: TilePainter = (look, variant) => (px, w, h) => {
  const tone = toner(look);
  paintSand(px, look, 0, w, h);
  for (const [x, tall, lean] of variant ? ([[22, 15, 4], [33, 11, -3], [214, 14, 3]] as const) : ([[70, 13, -4], [168, 15, 4], [178, 12, 3]] as const)) {
    paintPalm(px, look, x, BEACH_Y + 3, tall, lean);
  }
  if (variant) {
    // Beach hut with a string of lights
    px(tone('#353465', '#b5794a', 0.05), 118, BEACH_Y - 6, 26, 9);
    for (let i = 0; i < 4; i++) px(tone('#24274e', '#d9ae5a', 0.05), 115 + i * 2, BEACH_Y - 7 - i, 32 - i * 4, 1);
    px(windowColor(LAMP, look), 122, BEACH_Y - 4, 7, 4);
    for (let i = 0; i < 9; i++) px(windowColor(['#ffd98a', '#ff9f8c', '#9fe0d0'][i % 3]!, look), 146 + i * 5, BEACH_Y - 5 + [0, 1, 2, 2, 1][i % 5]!, 1, 1);
  } else {
    // Round basket boats pulled up on the sand
    for (const x of [110, 126]) {
      px(tone('#262a52', '#6f4a3c', 0.05), x, BEACH_Y + 1, 12, 4);
      px(tone('#3c4074', '#6fa8a0', 0.05), x + 1, BEACH_Y, 10, 2);
    }
  }
};

/** Posts along the line and the wires that hang between them. */
function paintWires(px: Px, look: Look, w: number): void {
  const color = toner(look)('#141838', '#4a4560', 0.1);
  for (let x = 0; x < w; x++) {
    const sag = 1 - (((x + w / 2) % w) / (w / 2) - 1) ** 2;
    px(color, x, 4 + Math.round(5 * sag), 1, 1);
    px(color, x, 8 + Math.round(4 * sag), 1, 1);
  }
  px(color, w / 2 - 1, 0, 2, TRACK_Y);
  px(color, w / 2 - 5, 3, 10, 1);
  px(color, w / 2 - 4, 7, 8, 1);
}

/** Lamps next to the line, from the left edge of the picture. */
export const LAMPS: Partial<Record<TileKind, readonly number[]>> = {
  city: [44, 212],
  cityStation: [126, 224],
  seaStation: [126, 224],
};

function paintLamps(px: Px, look: Look, kind: TileKind, h: number): void {
  const post = toner(look)('#171b3c', '#5d5876');
  for (const x of LAMPS[kind] ?? []) {
    px(post, x, 14, 1, h - 14);
    px(post, x - 3, 13, 7, 1);
    px(mix(unlitLamp(look), '#ffe9b8', mains(look)), x - 3, 14, 7, 2);
  }
}

const nearCity: TilePainter = (look) => (px, w, h) => {
  const tone = toner(look);
  paintWires(px, look, w);
  paintLamps(px, look, 'city', h);
  px(tone('#2c2f58', '#b0a0a8'), 0, TRACK_Y - 1, w, h - TRACK_Y + 1);
  px(tone('#454a80', look.season === 'winter' ? '#ffffff' : '#d3c4c4'), 0, TRACK_Y - 1, w, 1);
  for (let x = 0; x < w; x += 16) px(tone('#1f2246', '#8f8294'), x, TRACK_Y, 1, h - TRACK_Y);
};

/** Grass and bushes that rush past. */
function paintVerge(px: Px, look: Look, w: number, h: number, seed: number): void {
  const tone = toner(look);
  const winter = look.season === 'winter';
  const dark = tone('#1b2d44', winter ? '#b9c8e2' : '#4b7d4c');
  const light = tone('#2e4c62', winter ? '#ffffff' : '#7fb364');
  px(dark, 0, TRACK_Y + 1, w, h - TRACK_Y - 1);
  for (let i = 0; i < 46; i++) {
    const tall = 2 + scatter(i + seed, 4);
    px(i % 3 ? dark : light, scatter(i * 3 + seed, w), TRACK_Y + 2 - tall, 1, tall);
  }
  for (let i = 0; i < 4; i++) {
    const x = scatter(i + seed * 7, w - 20);
    px(dark, x, TRACK_Y - 3, 14, 5);
    px(dark, x + 3, TRACK_Y - 5, 8, 3);
    px(light, x + 4, TRACK_Y - 4, 4, 1);
  }
}

const nearFields: TilePainter = (look, variant) => (px, w, h) => {
  paintWires(px, look, w);
  paintVerge(px, look, w, h, 3 + variant);
};

const nearSea: TilePainter = (look, variant) => (px, w, h) => {
  const [sand, shade] = sandAt(look);
  paintWires(px, look, w);
  px(shade, 0, TRACK_Y + 1, w, h - TRACK_Y - 1);
  for (let i = 0; i < 7; i++) px(sand, scatter(i + variant * 9, w - 30), TRACK_Y + (i % 3), 24, 2);
  const grass = toner(look)('#1c3044', look.season === 'winter' ? '#c3d2e8' : '#8fa85c');
  for (let i = 0; i < 24; i++) {
    const tall = 3 + scatter(i + variant, 3);
    px(grass, scatter(i * 5 + variant, w), TRACK_Y + 2 - tall, 1, tall);
  }
};

interface Waiting {
  /** Number in TOWNSFOLK. */
  who: number;
  x: number;
  row: PlayerRow;
  luggage?: true;
}
/** People on the platforms, by the two pictures that take turns. */
const WAITING: Record<'cityStation' | 'seaStation', readonly (readonly Waiting[])[]> = {
  cityStation: [
    [
      { who: 12, x: 8, row: 'down', luggage: true },
      { who: 7, x: 96, row: 'side' },
      { who: 0, x: 122, row: 'down', luggage: true },
      { who: 1, x: 150, row: 'resting' },
      { who: 4, x: 198, row: 'side' },
      { who: 13, x: 212, row: 'down' },
      { who: 2, x: 236, row: 'down' },
    ],
    [
      { who: 5, x: 12, row: 'side' },
      { who: 9, x: 106, row: 'down', luggage: true },
      { who: 10, x: 200, row: 'down' },
    ],
  ],
  seaStation: [
    [
      { who: 3, x: 10, row: 'down' },
      { who: 8, x: 100, row: 'down', luggage: true },
      { who: 6, x: 114, row: 'side' },
      { who: 11, x: 150, row: 'resting' },
      { who: 12, x: 210, row: 'down' },
    ],
    [
      { who: 1, x: 8, row: 'down', luggage: true },
      { who: 0, x: 108, row: 'side' },
      { who: 7, x: 204, row: 'down' },
    ],
  ],
};

function paintWaiting(px: Px, look: Look, { who, x, row, luggage }: Waiting): void {
  const { colors, style } = TOWNSFOLK[who]!;
  const palette = { ...SPRITE_COLORS, ...colors };
  const draw = (map: PixelMap, left: number, bottom: number) =>
    map.forEach((line, y) =>
      [...line].forEach((char, i) => {
        // Darker at night, but there is light from the lamps and the train.
        if (char !== '.') px(mix('#23264f', palette[char]!, 0.55 + 0.45 * look.light), left + i, bottom - map.length + y, 1, 1);
      }),
    );
  draw(personFrame(row, 0, style), x, TRACK_Y + (row === 'resting' ? -1 : 1));
  if (luggage) draw(SUITCASE, x + PLAYER_SIZE.w - 1, TRACK_Y + 1);
}

const platform =
  (kind: 'cityStation' | 'seaStation', name: string, board: string): TilePainter =>
  (look, variant) =>
  (px, w, h) => {
    const tone = toner(look);
    paintLamps(px, look, kind, h);
    px(tone('#4a4a7c', '#c4bccb'), 0, TRACK_Y - 3, w, h - TRACK_Y + 3);
    px(tone('#6a6a9c', look.season === 'winter' ? '#ffffff' : '#e3dce6'), 0, TRACK_Y - 3, w, 1);
    px(mix('#a88a3c', '#f2c94c', look.light), 0, TRACK_Y + 1, w, 1);
    // Name of the station
    const wood = tone('#2b2748', WOOD.mid);
    for (const x of [30, 86]) px(wood, x, 12, 2, TRACK_Y - 14);
    px(INK, 27, 12, 64, 15);
    px(board, 28, 13, 62, 13);
    px('#ffffff', 29, 14, 60, 1);
    const width = write(() => {}, name, '', 0, 0);
    write(px, name, '#ffffff', 59 - Math.round(width / 2), 19);
    // Bench and a pot
    for (const x of [146, 166]) px(tone('#1f2246', '#4a4560'), x, TRACK_Y - 7, 2, 5);
    px(wood, 143, TRACK_Y - 8, 28, 2);
    px(wood, 143, TRACK_Y - 12, 28, 2);
    px(tone('#24464a', '#5fa777'), 184, TRACK_Y - 11, 9, 6);
    px(tone('#4a3a5c', '#e0895f'), 185, TRACK_Y - 6, 7, 4);
    for (const one of WAITING[kind][variant % 2]!) paintWaiting(px, look, one);
  };

const TILES: Record<Layer, Partial<Record<TileKind, TilePainter>>> = {
  far: { city: farCity, fields: farFields, coast: farCoast, sea: farSea },
  mid: { city: midCity, fields: midFields, coast: midCoast, sea: midSea },
  near: {
    city: nearCity,
    fields: nearFields,
    sea: nearSea,
    cityStation: platform('cityStation', 'GA TÀU', '#3f5f9a'),
    seaStation: platform('seaStation', 'CÁT VÀNG', '#2f8a8f'),
  },
};

/** One picture of the landscape, see-through where a layer further away shows. */
export function tilePainter(layer: Layer, kind: TileKind, variant: number, look: Look): Painter {
  const painter = TILES[layer][kind];
  if (!painter) throw new Error(`There is no "${kind}" in the ${layer} layer`);
  return painter(look, variant);
}

export const paintTrain: Painter = (px) => {
  const floor = TRAIN_FLOOR.y;
  // Wooden panels below the windows, cream above
  px('#d9c7a8', 0, 0, GAME_WIDTH, floor);
  px('#f0e2c4', 0, 0, GAME_WIDTH, 2);
  px('#b9a488', 0, 7, GAME_WIDTH, 1);
  px(WOOD.mid, 0, 58, GAME_WIDTH, floor - 58);
  px(WOOD.light, 0, 57, GAME_WIDTH, 2);
  for (let x = 10; x < GAME_WIDTH; x += 20) px(WOOD.dark, x, 61, 1, floor - 63);
  px(INK, 0, floor - 1, GAME_WIDTH, 1);
  // Lamps between the windows
  for (const x of [7, 110, 210, 313]) {
    px('#b9863f', x - 1, 24, 3, 8);
    box(px, x - 3, 15, 7, 10, '#ffe2a0', '#fff6dc');
  }
  // The route: city, fields, sea
  const { x, y, w } = ROUTE_LINE;
  px('#5c4a52', x - 4, y - 3, w + 9, 7);
  px('#8f7a78', x, y, w, 1);
  ['#ffb37a', '#a4d67c', '#7cc8e8'].forEach((color, i) => px(color, x - 1 + (i * w) / 2, y - 1, 3, 3));

  // Floor of a carriage: long boards
  px('#7c5a5c', 0, floor, GAME_WIDTH, GAME_HEIGHT - floor);
  for (let i = 0, top = floor; top < GAME_HEIGHT; i++, top += 9) {
    px('#6a4a50', 0, top, GAME_WIDTH, 1);
    for (let at = (i * 53) % 90; at < GAME_WIDTH; at += 90) px('#6a4a50', at, top, 1, 9);
    for (let at = (i * 37) % 64; at < GAME_WIDTH; at += 64) px('#876468', at, top + 4, 20, 1);
  }
  px('#54393f', 0, floor, GAME_WIDTH, 2);
};

/** Metal frame and two curtains, tied back. */
export const trainWindowPainter = (): Painter => (px, w, h) => {
  const metal = { light: '#e3dce6', mid: '#a9a0b8' };
  px(INK, 1, 0, w - 2, 1);
  px(INK, 0, 1, 1, h - 2);
  px(INK, w - 1, 1, 1, h - 2);
  px(metal.light, 1, 1, w - 2, 2);
  px(metal.mid, 1, 1, 2, h - 4);
  px(metal.mid, w - 3, 1, 2, h - 4);
  for (const x of [3, w - 4]) for (const y of [3, h - 7]) px(metal.mid, x, y, 1, 1);
  for (const side of [0, 1]) {
    for (let y = 3; y < h - 6; y++) {
      // Gathered a little below the middle.
      const cw = y < 25 ? 9 - Math.floor(y / 5) : y < 28 ? 3 : 4 + Math.floor((y - 28) / 5);
      const x = side ? w - 3 - cw : 3;
      px('#b2505c', x, y, cw, 1);
      px('#d87d86', x + (side ? cw - 2 : 1), y, 1, 1);
      px('#7c3448', side ? x : x + cw - 1, y, 1, 1);
    }
    px('#f2c46a', side ? w - 7 : 3, 25, 4, 2);
  }
  px(INK, 0, h - 6, w, 6);
  px(metal.light, 0, h - 5, w, 2);
  px(metal.mid, 0, h - 3, w, 2);
};

/** Folding table with a small lamp, the player's laptop and a thermos. */
export const paintTrainTable: Painter = (px, w, h) => {
  box(px, w / 2 - 4, 23, 8, h - 23, WOOD.dark, WOOD.mid);
  box(px, w / 2 - 12, h - 4, 24, 4, WOOD.dark, WOOD.mid);
  box(px, 0, 17, w, 9, WOOD.light, '#e0ab78');
  px(WOOD.mid, 1, 23, w - 2, 2);
  px('#f4ead8', 22, 18, 28, 4);
  // Lamp
  px('#b9863f', 11, 10, 2, 8);
  box(px, 8, 16, 8, 3, '#b9863f', '#f2c46a');
  box(px, 6, 3, 12, 8, '#ffe2a0', '#fff6dc');
  // Laptop
  box(px, 26, 4, 20, 14, '#4a4560', '#54538a');
  px('#22304f', 28, 6, 16, 10);
  ['#8be0d0', '#ffcf7a', '#8be0d0', '#ff9fb0'].forEach((color, i) => px(color, 30, 7 + i * 2, 5 + ((i * 7) % 8), 1));
  px(INK, 25, 18, 22, 2);
  px('#4a4560', 26, 18, 20, 1);
  // Thermos
  box(px, 61, 5, 6, 14, '#5f8f8a', '#8fc4b8');
  px('#f4ead8', 62, 5, 4, 2);
};

export const paintTrainChair: Painter = (px, w, h) => {
  for (const x of [2, w - 4]) px(INK, x, 8, 2, h - 8);
  box(px, 0, 0, w, 9, '#9a4a58', '#c9707a');
  px('#7c3448', 2, 6, w - 4, 1);
};

/** Long upholstered bench along the wall. */
export const paintTrainBench: Painter = (px, w, h) => {
  px(INK, 4, h - 4, w - 8, 4);
  box(px, 0, 0, w, h - 8, '#9a4a58', '#c9707a');
  for (let x = 14; x < w - 6; x += 14) for (const y of [5, 11]) px('#7c3448', x, y, 2, 2);
  box(px, 2, h - 16, w - 4, 12, '#b2606a', '#dc8f94');
  px('#8c4050', w / 2, h - 15, 1, 10);
  for (const x of [0, w - 5]) box(px, x, 10, 5, h - 12, WOOD.mid, WOOD.light);
};

/** Suitcases, and a guitar bag on top. */
export const paintLuggage: Painter = (px, w, h) => {
  box(px, 0, h - 14, w, 14, '#8f5c44', '#c08a5c');
  for (const x of [5, w - 8]) px('#f2c46a', x, h - 14, 3, 14);
  box(px, 2, h - 24, w - 7, 11, '#4f7a8c', '#7fb0c0');
  px('#dbe6ee', 6, h - 20, 6, 4);
  px('#e88f7a', 14, h - 19, 4, 3);
  box(px, 5, h - 31, 13, 8, '#d9ae5a', '#f2cf86');
  px(INK, 9, h - 32, 5, 1);
};

/** Two seats seen from behind. Who sits there looks over the back. */
export const paintTrainSeats: Painter = (px, w, h) => {
  for (const x of [1, w / 2 + 1]) {
    const sw = w / 2 - 2;
    box(px, x, 0, sw, h - 3, '#8a4252', '#c9707a');
    px('#f4ead8', x + 4, 1, sw - 8, 5);
    px('#d9c7a8', x + 4, 5, sw - 8, 1);
    px('#713444', x + 3, 10, sw - 6, 1);
    px('#713444', x + 3, 17, sw - 6, 1);
    px(INK, x + 2, h - 3, 3, 3);
    px(INK, x + sw - 5, h - 3, 3, 3);
  }
};

/** Coffee, tea and snacks on wheels. */
export const paintTrolley: Painter = (px, w, h) => {
  for (const x of [5, w - 11]) {
    px(INK, x, h - 6, 6, 6);
    px('#9aa3c0', x + 2, h - 4, 2, 2);
  }
  box(px, 0, 12, w, h - 16, '#c4cbe0', '#eef2fb');
  for (const x of [4, 25]) {
    box(px, x, 16, 17, 9, '#8f9abc', '#a9b4d4');
    px('#e3e9f6', x + 6, 18, 5, 1);
  }
  box(px, 0, 9, w, 4, '#9aa3c0', '#d8dcec');
  // Pot, cups, buns, oranges
  box(px, 5, 0, 9, 10, '#b9b4c6', '#f4f6fb');
  px(INK, 14, 3, 2, 4);
  for (let i = 0; i < 3; i++) box(px, 19 + i * 3, 5 - (i % 2), 4, 5, '#f4ead8', '#ffffff');
  for (let i = 0; i < 3; i++) px(i % 2 ? '#e8a65c' : '#f0bd78', 31 + i * 4, 6, 4, 3);
  px('#f08a3c', 34, 4, 3, 2);
  px('#f08a3c', 38, 4, 3, 2);
};

export const paintTrainRug = rugPainter({ edge: '#5c2f42', main: '#9a4a58', line: '#f0c98a', inner: '#843f50' });

/** Light of a lamp outside that falls through the window onto the floor. Leans away from it. */
export const LAMPLIGHT = { w: 92, h: 62 };
export const paintLamplight: Painter = (px, w, h) => {
  for (let y = 0; y < h; y++) {
    const half = 12 + Math.round((y / h) * 30);
    const thin = y < 6 || y > h - 12;
    for (let x = Math.round(w / 2) - half; x < w / 2 + half; x++) {
      const edge = Math.abs(x - w / 2) > half - 4;
      if ((thin || edge) && (x + y) % 2) continue;
      px('#ffffff', x, y, 1, 1);
    }
  }
};
