import type { Point, Rect } from './geometry';
import { personArea, type Interactable } from './interactable';
import { bystanderAreas, type Bystander, type Wanderer } from './people';
import { chairAt, seatOn, solidArea, type Furniture, type Light, type PanedWindow } from './room';

/** The café as plain data, like room.ts. Drawn in src/art/cafe.ts. */
export const CAFE_WIDTH = 600;
/** The back room with the piano starts here: brick walls and floorboards. */
export const CAFE_BACK_ROOM = 316;
export const CAFE_FLOOR: Rect = { x: 4, y: 74, w: CAFE_WIDTH - 8, h: 102 };
export const CAFE_WINDOWS: readonly PanedWindow[] = [
  { x: 122, y: 8, w: 124, h: 48, panes: 3 },
  { x: 358, y: 8, w: 124, h: 48, panes: 3 },
];
export const CAFE_RUGS: readonly Rect[] = [
  { x: 98, y: 122, w: 62, h: 30 },
  { x: 504, y: 96, w: 68, h: 28 },
];
export const CAFE_DOORMAT: Rect = { x: 198, y: 165, w: 28, h: 11 };
export const CAFE_ENTRANCE: Point = { x: 212, y: 170 };

/** Where the player works: the feet while sitting, and the free spot right behind the chair. */
export const CAFE_SEAT: Point = { x: 184, y: 102 };
export const BEHIND_CAFE_CHAIR: Point = { x: 184, y: 116 };
/** The same at the quieter table in the back room. */
export const CAFE_BACK_SEAT: Point = { x: 420, y: 102 };
export const BEHIND_CAFE_BACK_CHAIR: Point = { x: 420, y: 116 };
/** At the piano. */
export const PIANO_SEAT: Point = { x: 538, y: 105 };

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
  doorTable: { x: 166, y: 138, w: 26, h: 20, footprint: 7 },
  plant: { x: 8, y: 138, w: 20, h: 34, footprint: 6 },
  cat: { x: 120, y: 130, w: 18, h: 10, footprint: 6 },
  shelf: { x: 322, y: 38, w: 30, h: 48, footprint: 10 },
  backBar: { x: 366, y: 54, w: 108, h: 38, footprint: 18 },
  backFreeChair: chairAt(390),
  backOwnChair: chairAt(CAFE_BACK_SEAT.x),
  backGuestChair: chairAt(450),
  piano: { x: 510, y: 42, w: 56, h: 50, footprint: 16 },
  stool: { x: 530, y: 97, w: 16, h: 12, footprint: 5 },
  /** Stands right in the corner, with no room behind it. */
  cornerPlant: { x: 574, y: 60, w: 20, h: 34, footprint: 20 },
  friendsTable: { x: 348, y: 130, w: 52, h: 20, footprint: 7 },
  treeTable: { x: 416, y: 142, w: 26, h: 20, footprint: 7 },
  tree: { x: 452, y: 106, w: 40, h: 58, footprint: 9 },
  backFreeTable: { x: 526, y: 142, w: 26, h: 20, footprint: 7 },
  backPlant: { x: 572, y: 138, w: 20, h: 34, footprint: 6 },
} satisfies Record<string, Furniture>;

/** Feet of the people who are always here. */
export const BARISTA: Point = { x: 52, y: 74 };
export const GUEST_AT_BAR: Point = { x: 154, y: 102 };
export const GUEST_AT_TABLE: Point = { x: 77, y: 137 };
export const GUEST_IN_BACK: Point = { x: 450, y: 102 };
/** Two friends who talk the whole evening. */
export const FRIENDS: readonly Point[] = [
  { x: 361, y: 137 },
  { x: 387, y: 137 },
];
/** More guests, who read, draw and drink coffee. */
export const CAFE_GUESTS: readonly Bystander[] = [
  // In line at the counter
  { texture: 'passerby-10', at: { x: 20, y: 103 }, pose: 'up-idle', blocksFrom: 94 },
  { texture: 'passerby-11', at: { x: 214, y: 102 }, pose: 'typing' },
  { texture: 'passerby-4', at: { x: 179, y: 145 }, pose: 'resting-idle', blocksFrom: 136 },
  { texture: 'passerby-7', at: { x: 275, y: 145 }, pose: 'resting-idle', blocksFrom: 136 },
  // At the shelf with the games
  { texture: 'passerby-12', at: { x: 337, y: 95 }, pose: 'up-idle', blocksFrom: 84 },
  { texture: 'passerby-3', at: { x: 390, y: 102 }, pose: 'typing' },
  { texture: 'passerby-8', at: { x: 429, y: 149 }, pose: 'resting-idle', blocksFrom: 140 },
  { texture: 'passerby-9', at: { x: 539, y: 149 }, pose: 'resting-idle', blocksFrom: 140 },
];
export const CAFE_WANDERERS: readonly Wanderer[] = [
  {
    texture: 'waiter',
    speed: 30,
    stops: [
      { at: { x: 116, y: 108 }, facing: 'up' },
      { at: { x: 96, y: 160 }, facing: 'left' },
      { at: { x: 250, y: 158 }, facing: 'right' },
      { at: { x: 326, y: 146 }, facing: 'right' },
      { at: { x: 508, y: 152 }, facing: 'right' },
      { at: { x: 440, y: 120 }, facing: 'up' },
    ],
  },
  {
    texture: 'passerby-5',
    speed: 24,
    stops: [
      { at: { x: 502, y: 112 }, facing: 'right' },
      { at: { x: 360, y: 112 }, facing: 'up' },
      { at: { x: 244, y: 122 }, facing: 'up' },
      { at: { x: 66, y: 108 }, facing: 'up' },
    ],
  },
];
const GUEST_AREAS: readonly Rect[] = [
  { x: 69, y: 128, w: 16, h: 15 },
  { x: 353, y: 128, w: 42, h: 15 },
];

export const CAFE_SOLIDS: readonly Rect[] = [
  ...Object.values(CAFE_FURNITURE).map(solidArea),
  ...GUEST_AREAS,
  ...bystanderAreas(CAFE_GUESTS),
];

/** Where the ordered coffee is put down, at each of the two tables. */
export const CUP_SPOT: Point = { x: 200, y: 63 };
export const BACK_CUP_SPOT: Point = { x: 400, y: 63 };

export const SOFA_SEAT: Point = seatOn(CAFE_FURNITURE.sofa);

export type CafeInteractableId = 'linh' | 'table' | 'counter' | 'sofa' | 'cat' | 'door' | 'backTable' | 'piano' | 'friends';

export const CAFE_INTERACTABLES: readonly Interactable<CafeInteractableId>[] = [
  { id: 'linh', anchor: { x: 88, y: 104 }, hitArea: personArea(BARISTA) },
  { id: 'table', anchor: BEHIND_CAFE_CHAIR, hitArea: { x: 169, y: 54, w: 30, h: 56 } },
  { id: 'counter', anchor: { x: 44, y: 104 }, hitArea: CAFE_FURNITURE.counter, paid: true },
  { id: 'sofa', anchor: { x: 278, y: 119 }, hitArea: CAFE_FURNITURE.sofa },
  { id: 'cat', anchor: { x: 129, y: 150 }, hitArea: { x: 116, y: 124, w: 26, h: 20 } },
  { id: 'backTable', anchor: BEHIND_CAFE_BACK_CHAIR, hitArea: { x: 405, y: 54, w: 30, h: 56 } },
  { id: 'piano', anchor: { x: 538, y: 120 }, hitArea: { x: 510, y: 42, w: 56, h: 68 } },
  { id: 'friends', anchor: { x: 374, y: 160 }, hitArea: { x: 348, y: 106, w: 52, h: 44 } },
  { id: 'door', anchor: CAFE_ENTRANCE, hitArea: { x: 194, y: 158, w: 36, h: 22 } },
];

/** Lamps that hang from the ceiling. */
export const CAFE_LAMPS: readonly number[] = [12, 104, 252, 302, 352, 494, 586];

const WARM = [0.42, 0.28, 0.08] as const;

export const CAFE_LIGHTS: readonly Light[] = [
  ...CAFE_LAMPS.map((x) => ({ x, y: 16, radius: 74, color: WARM })),
  { x: 56, y: 62, radius: 70, color: [0.4, 0.28, 0.1] }, // counter
  { x: 184, y: 32, radius: 84, color: [0.16, 0.22, 0.36], unplugged: 0.45 }, // window
  { x: 184, y: 66, radius: 40, color: [0.2, 0.28, 0.28], unplugged: 1 }, // laptop
  { x: 281, y: 30, radius: 52, color: [0.36, 0.1, 0.24] }, // neon sign
  { x: 77, y: 132, radius: 50, color: WARM, unplugged: 1 }, // candles on the tables
  { x: 275, y: 140, radius: 50, color: WARM, unplugged: 1 },
  { x: 420, y: 32, radius: 84, color: [0.16, 0.22, 0.36], unplugged: 0.45 }, // back room: window, laptop, sign, candles, tree
  { x: 420, y: 66, radius: 40, color: [0.2, 0.28, 0.28], unplugged: 1 },
  { x: 538, y: 30, radius: 56, color: [0.34, 0.14, 0.26] },
  { x: 374, y: 132, radius: 54, color: WARM, unplugged: 1 },
  { x: 539, y: 144, radius: 50, color: WARM, unplugged: 1 },
  { x: 472, y: 128, radius: 62, color: [0.4, 0.3, 0.12] },
  { x: 212, y: 180, radius: 46, color: [0.2, 0.26, 0.4], unplugged: 0.45 }, // from the street, over the doormat
];
