import type { Rect } from './geometry';
import { RUG, type Light } from './room';

export type DecorationId = 'cactus' | 'painting' | 'blueRug' | 'lantern' | 'guitar' | 'aquarium' | 'kitten';

export interface Decoration extends Rect {
  id: DecorationId;
  name: string;
  /** Finished focus sessions needed. */
  unlockAt: number;
  /** 'rug' replaces the normal rug, 'wall' hangs behind everything, 'floor' stands in the room. */
  layer: 'rug' | 'wall' | 'floor';
  /** How much of the picture's bottom blocks the player. Nothing when left out. */
  footprint?: number;
  /** For things lying on furniture: drawn in front of whatever stands above this y. */
  baseY?: number;
  light?: Light;
}

/** In the order they are unlocked. */
export const DECORATIONS: readonly Decoration[] = [
  { id: 'cactus', name: 'Xương rồng', unlockAt: 1, layer: 'wall', x: 137, y: 38, w: 10, h: 13 },
  { id: 'painting', name: 'Tranh núi', unlockAt: 2, layer: 'wall', x: 34, y: 17, w: 32, h: 22 },
  { id: 'blueRug', name: 'Thảm xanh', unlockAt: 4, layer: 'rug', ...RUG },
  {
    id: 'lantern',
    name: 'Đèn lồng',
    unlockAt: 7,
    layer: 'wall',
    x: 223,
    y: 3,
    w: 16,
    h: 32,
    light: { x: 231, y: 22, radius: 92, color: [0.6, 0.34, 0.12] },
  },
  {
    id: 'guitar',
    name: 'Đàn guitar',
    unlockAt: 10,
    layer: 'floor',
    x: 300,
    y: 48,
    w: 14,
    h: 36,
    footprint: 6,
  },
  {
    id: 'aquarium',
    name: 'Bể cá',
    unlockAt: 15,
    layer: 'floor',
    x: 262,
    y: 142,
    w: 34,
    h: 32,
    // Deep enough that the player can't disappear behind it.
    footprint: 26,
    light: { x: 279, y: 150, radius: 46, color: [0.16, 0.46, 0.5] },
  },
  {
    id: 'kitten',
    name: 'Mèo xám',
    unlockAt: 20,
    layer: 'floor',
    x: 268,
    y: 97,
    w: 18,
    h: 10,
    baseY: 137,
  },
];

/** Floor area the decoration blocks, or null when it can't be bumped into. */
export function blockedArea(d: Decoration): Rect | null {
  return d.footprint ? { x: d.x, y: d.y + d.h - d.footprint, w: d.w, h: d.footprint } : null;
}
