import type { Point } from './geometry';
import type { Light } from './room';

/** Where a candle stands. */
export interface CandleSpot extends Point {
  /** Base of the furniture below it, which it is drawn in front of. */
  base: number;
}

/** Brought out in a power cut. The train runs on its own power and the street has none. */
export const CANDLES: Partial<Record<string, readonly CandleSpot[]>> = {
  room: [
    { x: 64, y: 72, base: 92 },
    { x: 104, y: 28, base: 82 },
    { x: 186, y: 51, base: 54 },
  ],
  roof: [
    { x: 72, y: 145, base: 156 },
    { x: 96, y: 89, base: 104 },
    { x: 190, y: 89, base: 104 },
  ],
  market: [
    { x: 73, y: 78, base: 87 },
    { x: 182, y: 78, base: 87 },
    { x: 505, y: 92, base: 108 },
    { x: 557, y: 117, base: 130 },
    { x: 243, y: 161, base: 174 },
  ],
  cafe: [
    { x: 14, y: 62, base: 96 },
    { x: 206, y: 73, base: 92 },
    { x: 396, y: 73, base: 92 },
    { x: 531, y: 46, base: 92 },
    { x: 560, y: 46, base: 92 },
  ],
  books: [
    { x: 173, y: 71, base: 92 },
    { x: 312, y: 66, base: 96 },
    { x: 267, y: 130, base: 152 },
  ],
  pho: [
    { x: 80, y: 72, base: 92 },
    { x: 71, y: 146, base: 158 },
    { x: 269, y: 142, base: 154 },
  ],
  office: [
    { x: 130, y: 68, base: 92 },
    { x: 66, y: 68, base: 92 },
    { x: 193, y: 68, base: 92 },
    { x: 76, y: 138, base: 156 },
    { x: 377, y: 92, base: 118 },
    { x: 465, y: 62, base: 92 },
    { x: 597, y: 68, base: 92 },
  ],
};

export const candleLight = ({ x, y }: CandleSpot): Light => ({
  x,
  y: y - 6,
  radius: 56,
  color: [0.62, 0.4, 0.16],
  unplugged: 1,
});
