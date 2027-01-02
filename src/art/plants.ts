import { SESSIONS_TO_BLOOM } from '../garden/Garden';
import type { PlantId } from '../garden/plants';
import { box, INK, type Painter, type Px } from './room';
import type { PixelMap } from './sprites';

/** With its pot. */
export const PLANT_SIZE = { w: 16, h: 26 };
/** Where the soil is. */
const SOIL = 17;
/** How much of its height the plant has at each stage. */
const HEIGHT = [0, 0.3, 0.55, 0.8, 1, 1] as const;
const LEAF = { dark: '#2f7358', light: '#5fae6c' };

interface Bloom {
  /** Flowers or fruits, by the middle of each. Flowers stand on stems, fruits hang in a bush. */
  at: readonly (readonly [x: number, y: number])[];
  bush?: boolean;
  map: PixelMap;
  colors: Readonly<Record<string, string>>;
}

const TUFT: PixelMap = ['.p.p.p.', 'ppqpqpp', '.ppppp.', 'pqpcpqp', '.ppppp.', '..p.p..'];
const BLOOMS: Record<PlantId, Bloom> = {
  daisy: {
    at: [[4, 6], [11, 4], [8, 10]],
    map: ['.w.w.', 'wwwww', '.wcw.', 'wwwww', '.w.w.'],
    colors: { w: '#ffffff', c: '#ffc94a' },
  },
  chilli: {
    at: [[4, 9], [8, 6], [11, 10], [7, 12]],
    bush: true,
    map: ['.g', 'pq', 'pq', 'p.'],
    colors: { g: '#8fd07a', p: '#f0543f', q: '#b9303a' },
  },
  rose: {
    at: [[8, 4], [3, 9], [13, 9]],
    map: ['.ppp.', 'pqqpp', 'pqpqp', 'ppqqp', '.ppp.'],
    colors: { p: '#f06a80', q: '#b93657' },
  },
  tulip: {
    at: [[8, 4], [3, 7], [13, 7]],
    map: ['p.p.p', 'pqpqp', 'ppppp', 'ppppp', '.ppp.'],
    colors: { p: '#ffa15c', q: '#ffd08a' },
  },
  sunflower: {
    at: [[8, 5]],
    map: ['..p.p.p..', '.ppqpqpp.', 'ppcccccpp', '.qccdccq.', 'ppcdcdcpp', '.qccdccq.', 'ppcccccpp', '.ppqpqpp.', '..p.p.p..'],
    colors: { p: '#ffd24a', q: '#f2a33a', c: '#7a4a30', d: '#a8713f' },
  },
  marigold: {
    at: [[5, 5], [11, 10]],
    map: TUFT,
    colors: { p: '#ffc23d', q: '#f0902f', c: '#c9662b' },
  },
  strawberry: {
    at: [[3, 12], [8, 10], [12, 13]],
    bush: true,
    map: ['.g.', 'pyp', 'ppp', '.p.'],
    colors: { g: '#8fd07a', p: '#ee4c58', y: '#ffd9a0' },
  },
  lavender: {
    at: [[3, 6], [8, 4], [13, 6]],
    map: ['.p.', 'pq.', '.pp', 'qp.', '.pq', 'pp.', '.p.'],
    colors: { p: '#c0a0ff', q: '#8d6fdc' },
  },
  nightBloom: {
    at: [[8, 5]],
    map: ['w...w...w', '.ww.w.ww.', '.vwwwwwv.', 'wwwcccwww', '.vwcccwv.', '.wwwwwww.', 'v..vwv..v'],
    colors: { w: '#ffffff', v: '#cbd4ff', c: '#ffe9a0' },
  },
  kumquat: {
    at: [[4, 7], [9, 4], [12, 9], [7, 11], [3, 12]],
    bush: true,
    map: ['qp', 'pp'],
    colors: { p: '#ff9a2a', q: '#ffd07a' },
  },
};

function pot(px: Px, h: number): void {
  box(px, 2, SOIL + 1, 12, h - SOIL - 1, '#b8603f', '#d98759');
  box(px, 1, SOIL, 14, 4, '#cf7a50', '#eaa274');
  px('#4a3038', 2, SOIL, 12, 1);
}

function stem(px: Px, x: number, y: number, seed: number): void {
  const middle = 8;
  for (let at = y; at < SOIL; at++) {
    // All of them come out of the soil close together.
    const near = Math.round(x + (((at - y) / (SOIL - y)) * (middle - x)) * 0.6);
    px(LEAF.dark, near, at, 1, 1);
    if (at > y + 1 && (at + seed) % 4 === 0) px(LEAF.light, near + 1, at, 2, 1);
    if (at > y + 1 && (at + seed) % 4 === 2) px(LEAF.light, near - 2, at, 2, 1);
  }
}

function bush(px: Px, height: number): void {
  const top = SOIL - Math.round(height * 14);
  for (let y = top; y < SOIL; y++) {
    const part = (y - top + 1) / (SOIL - top);
    const half = Math.max(1, Math.round(Math.sin(Math.min(1, part * 1.2) * 1.9) * 7 * Math.min(1, height + 0.15)));
    for (let x = 8 - half; x < 8 + half; x++) px((x * 3 + y * 5) % 7 < 3 ? LEAF.light : LEAF.dark, x, y, 1, 1);
  }
}

/** What stands on the window sill, sown that many sessions ago. An empty pot when nothing was. */
export const plantPainter = (kind: PlantId | null, stage = SESSIONS_TO_BLOOM): Painter => (px, _, h) => {
  pot(px, h);
  if (!kind) return;
  const { at, map, colors, bush: isBush } = BLOOMS[kind];
  const height = HEIGHT[stage] ?? 1;
  if (stage === 0) {
    px(LEAF.light, 8, SOIL - 1, 1, 1);
    return;
  }
  // Looks the same for all kinds at first, so what was sown stays a surprise.
  if (stage === 1) {
    px(LEAF.dark, 8, SOIL - 4, 1, 4);
    px(LEAF.light, 5, SOIL - 5, 3, 2);
    px(LEAF.light, 9, SOIL - 5, 3, 2);
    return;
  }
  const places = at.map(([x, y]) => [x, Math.round(SOIL - (SOIL - y) * height)] as const);
  if (isBush) bush(px, height);
  else places.forEach(([x, y], i) => stem(px, x, y, i));
  if (stage < SESSIONS_TO_BLOOM - 1) return;
  for (const [x, y] of places) {
    if (stage < SESSIONS_TO_BLOOM) {
      px('#a5d88a', x - 1, y - 1, 2, 3);
      px(Object.values(colors).at(0)!, x - 1, y - 1, 2, 1);
      continue;
    }
    const left = x - Math.floor(map[0]!.length / 2);
    const top = y - Math.floor(map.length / 2);
    map.forEach((row, dy) =>
      [...row].forEach((char, dx) => {
        if (char !== '.') px(colors[char] ?? INK, left + dx, top + dy, 1, 1);
      }),
    );
  }
};
