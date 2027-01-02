import type { Point, Rect } from './geometry';
import { personArea, type Interactable } from './interactable';
import { chairAt, solidArea, type Furniture, type Light } from './room';

/** The night market in the lane next to the house, as plain data like room.ts. Drawn in src/art/market.ts. */
export const MARKET_WIDTH = 600;
/** Where the houses meet the ground. */
export const LANE_Y = 84;
export const MARKET_FLOOR: Rect = { x: 4, y: 88, w: MARKET_WIDTH - 8, h: 88 };

export const MARKET_DOORMAT: Rect = { x: 30, y: 165, w: 28, h: 11 };
export const MARKET_ENTRANCE: Point = { x: 44, y: 170 };

/** All stalls end here. They block the way up to the houses. */
const STALLS_END = 98;
const stall = (x: number, w: number): Furniture => ({ x, y: 38, w, h: STALLS_END - 38, footprint: 11 });

/** Where the player works: the feet while sitting, and the free spot right behind the stool. */
export const MARKET_SEAT: Point = { x: 487, y: 118 };
export const BEHIND_MARKET_STOOL: Point = { x: 487, y: 132 };
/** In front of the guitar player. */
export const LISTENING_SEAT: Point = { x: 314, y: 118 };

const stoolAt = ({ x, y }: Point): Furniture => ({ ...chairAt(x), y: y - 8 });
const tableAt = (x: number, y: number): Furniture => ({ x, y, w: 34, h: 20, footprint: 8 });

export const MARKET_FURNITURE = {
  sweets: stall(10, 70),
  toss: stall(96, 94),
  grill: stall(206, 62),
  lanterns: stall(362, 74),
  listeningStool: stoolAt(LISTENING_SEAT),
  table: { x: 462, y: 76, w: 50, h: 32, footprint: 14 },
  ownChair: stoolAt(MARKET_SEAT),
  guestTable: tableAt(540, 112),
  frontTable: tableAt(226, 156),
} satisfies Record<string, Furniture>;

/** Over the table, like the one on the roof. */
export const MARKET_PARASOL: Point = { x: 445, y: 46 };

/** Feet of everyone who stays at their place. */
export const SELLERS = {
  sweets: { x: 62, y: 87 },
  toss: { x: 176, y: 87 },
  grill: { x: 222, y: 87 },
  lanterns: { x: 399, y: 87 },
} satisfies Record<string, Point>;
/** On a stool, with the guitar on the knees. */
export const MUSICIAN: Point = { x: 314, y: 98 };
/** They face the viewer, behind the small tables. */
export const MARKET_GUESTS: readonly Point[] = [
  { x: 549, y: 119 },
  { x: 566, y: 119 },
  { x: 234, y: 163 },
  { x: 251, y: 163 },
];

export const MARKET_SOLIDS: readonly Rect[] = [
  ...Object.values(MARKET_FURNITURE).map(solidArea),
  // The guitar player with microphone and loudspeaker
  { x: 292, y: 88, w: 46, h: 13 },
  // Guests behind their tables
  { x: 540, y: 110, w: 34, h: 15 },
  { x: 226, y: 154, w: 34, h: 15 },
];

/** Feet of the people who stroll through the market. */
export const MARKET_LANES: readonly number[] = [140, 148];

/** Middle of each bottle to throw rings over, and the height of their necks. */
export const BOTTLES: readonly number[] = [110, 124, 138, 152, 166].map((x) => x - 1);
export const BOTTLE_TOP = 64;
/** Where the hand with the ring moves from side to side. */
export const HAND_Y = 84;

/** Where something bought is put down on the table. */
export const SNACK_SPOT: Point = { x: 497, y: 77 };

export type MarketInteractableId =
  | 'khoa'
  | 'sweets'
  | 'toss'
  | 'grill'
  | 'music'
  | 'lanterns'
  | 'table'
  | 'guests'
  | 'frontGuests'
  | 'door';

export const MARKET_INTERACTABLES: readonly Interactable<MarketInteractableId>[] = [
  { id: 'khoa', anchor: { x: 350, y: 112 }, hitArea: personArea(MUSICIAN) },
  { id: 'sweets', anchor: { x: 45, y: 108 }, hitArea: MARKET_FURNITURE.sweets, paid: true },
  { id: 'toss', anchor: { x: 126, y: 112 }, hitArea: MARKET_FURNITURE.toss, paid: true },
  { id: 'grill', anchor: { x: 237, y: 108 }, hitArea: MARKET_FURNITURE.grill, paid: true },
  { id: 'music', anchor: { x: 314, y: 132 }, hitArea: { x: 290, y: 66, w: 50, h: 60 } },
  { id: 'lanterns', anchor: { x: 399, y: 108 }, hitArea: MARKET_FURNITURE.lanterns, paid: true },
  { id: 'table', anchor: BEHIND_MARKET_STOOL, hitArea: { x: 462, y: 70, w: 50, h: 56 } },
  { id: 'guests', anchor: { x: 557, y: 142 }, hitArea: { x: 536, y: 90, w: 42, h: 44 } },
  { id: 'frontGuests', anchor: { x: 216, y: 146 }, hitArea: { x: 222, y: 136, w: 42, h: 42 } },
  { id: 'door', anchor: MARKET_ENTRANCE, hitArea: { x: 26, y: 158, w: 36, h: 22 } },
];

const WARM = [0.6, 0.4, 0.14] as const;

/** As bright as the lamps are at that hour. */
export const MARKET_LIGHTS: readonly Light[] = [
  { x: 45, y: 70, radius: 70, color: WARM },
  { x: 143, y: 68, radius: 82, color: [0.56, 0.38, 0.3] },
  { x: 237, y: 76, radius: 68, color: [0.66, 0.34, 0.1], unplugged: 1 }, // charcoal
  { x: 314, y: 84, radius: 62, color: [0.42, 0.36, 0.26] },
  { x: 399, y: 66, radius: 92, color: [0.66, 0.36, 0.2], unplugged: 0.9 }, // lanterns for sale
  { x: 487, y: 80, radius: 70, color: WARM },
  { x: 557, y: 110, radius: 66, color: [0.46, 0.32, 0.12] },
  { x: 243, y: 158, radius: 60, color: [0.36, 0.25, 0.1] },
  { x: 44, y: 170, radius: 50, color: [0.24, 0.24, 0.34], unplugged: 0.45 }, // from the street
  // The strings of lanterns
  ...[30, 130, 230, 330, 430, 530].map((x) => ({ x, y: 24, radius: 84, color: [0.34, 0.2, 0.12] as const })),
];
