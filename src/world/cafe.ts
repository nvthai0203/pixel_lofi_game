import type { Point, Rect } from './geometry';
import type { Interactable } from './interactable';
import { seatOn, solidArea, type Furniture, type Light } from './room';

/** The café as plain data, like room.ts. Drawn in src/art/cafe.ts. */
export const CAFE_FLOOR: Rect = { x: 4, y: 74, w: 312, h: 102 };
export const CAFE_WINDOW: Rect = { x: 122, y: 8, w: 124, h: 48 };
export const CAFE_RUG: Rect = { x: 98, y: 122, w: 62, h: 30 };
export const CAFE_DOORMAT: Rect = { x: 198, y: 165, w: 28, h: 11 };
export const CAFE_ENTRANCE: Point = { x: 212, y: 170 };

/** Where the player works: the feet while sitting, and the free spot right behind the chair. */
export const CAFE_SEAT: Point = { x: 184, y: 102 };
export const BEHIND_CAFE_CHAIR: Point = { x: 184, y: 116 };

const chairAt = (x: number): Furniture => ({ x: x - 7, y: 94, w: 14, h: 15, footprint: 5 });

export const CAFE_FURNITURE = {
  counter: { x: 4, y: 46, w: 104, h: 50, footprint: 22 },
  /** Long table under the window. */
  bar: { x: 130, y: 54, w: 108, h: 38, footprint: 18 },
  guestChair: chairAt(154),
  ownChair: chairAt(CAFE_SEAT.x),
  spareChair: chairAt(214),
  sofa: { x: 252, y: 76, w: 52, h: 34, footprint: 20 },
  guestTable: { x: 64, y: 130, w: 26, h: 20, footprint: 7 },
  freeTable: { x: 262, y: 138, w: 26, h: 20, footprint: 7 },
  plant: { x: 8, y: 138, w: 20, h: 34, footprint: 6 },
  cat: { x: 120, y: 130, w: 18, h: 10, footprint: 6 },
} satisfies Record<string, Furniture>;
export type CafeFurnitureId = keyof typeof CAFE_FURNITURE;
export const CAFE_FURNITURE_IDS = Object.keys(CAFE_FURNITURE) as CafeFurnitureId[];

/** Feet of the people who are always here. */
export const BARISTA: Point = { x: 52, y: 74 };
export const GUEST_AT_BAR: Point = { x: 154, y: 102 };
export const GUEST_AT_TABLE: Point = { x: 77, y: 137 };
const GUEST_AREA: Rect = { x: 69, y: 128, w: 16, h: 15 };

export const CAFE_SOLIDS: readonly Rect[] = [
  ...CAFE_FURNITURE_IDS.map((id) => solidArea(CAFE_FURNITURE[id])),
  GUEST_AREA,
];

/** Where the ordered coffee is put down. */
export const CUP_SPOT: Point = { x: 200, y: 63 };

export const SOFA_SEAT: Point = seatOn(CAFE_FURNITURE.sofa);

export type CafeInteractableId = 'table' | 'counter' | 'sofa' | 'cat' | 'door';

export const CAFE_INTERACTABLES: readonly Interactable<CafeInteractableId>[] = [
  { id: 'table', anchor: BEHIND_CAFE_CHAIR, hitArea: { x: 169, y: 54, w: 30, h: 56 } },
  { id: 'counter', anchor: { x: 56, y: 104 }, hitArea: CAFE_FURNITURE.counter },
  { id: 'sofa', anchor: { x: 278, y: 119 }, hitArea: CAFE_FURNITURE.sofa },
  { id: 'cat', anchor: { x: 129, y: 150 }, hitArea: { x: 116, y: 124, w: 26, h: 20 } },
  { id: 'door', anchor: CAFE_ENTRANCE, hitArea: { x: 194, y: 158, w: 36, h: 22 } },
];

/** Lamps that hang from the ceiling. */
export const CAFE_LAMPS: readonly number[] = [12, 104, 252, 308];

const WARM = [0.42, 0.28, 0.08] as const;

export const CAFE_LIGHTS: readonly Light[] = [
  ...CAFE_LAMPS.map((x) => ({ x, y: 16, radius: 74, color: WARM })),
  { x: 56, y: 62, radius: 70, color: [0.4, 0.28, 0.1] }, // counter
  { x: 184, y: 32, radius: 84, color: [0.16, 0.22, 0.36] }, // window
  { x: 184, y: 66, radius: 40, color: [0.2, 0.28, 0.28] }, // laptop
  { x: 281, y: 30, radius: 52, color: [0.36, 0.1, 0.24] }, // neon sign
  { x: 77, y: 132, radius: 50, color: WARM }, // candles on the tables
  { x: 275, y: 140, radius: 50, color: WARM },
  { x: 212, y: 180, radius: 46, color: [0.2, 0.26, 0.4] }, // from the street, over the doormat
];
