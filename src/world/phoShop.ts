import type { Point, Rect } from './geometry';
import { personArea, type Interactable } from './interactable';
import { chairAt, solidArea, type Furniture, type Light, type PanedWindow } from './room';

/** The phở place as plain data, like room.ts. Drawn in src/art/phoShop.ts. */
export const PHO_FLOOR: Rect = { x: 4, y: 74, w: 312, h: 102 };
export const PHO_WINDOWS: readonly PanedWindow[] = [{ x: 14, y: 8, w: 122, h: 46, panes: 3 }];
export const PHO_DOORMAT: Rect = { x: 198, y: 165, w: 28, h: 11 };
export const PHO_ENTRANCE: Point = { x: 212, y: 170 };

/** Where the player works: the feet while sitting, and the free spot right behind the stool. */
export const PHO_SEAT: Point = { x: 100, y: 102 };
export const BEHIND_PHO_STOOL: Point = { x: 100, y: 116 };

const tableAt = (x: number, y: number): Furniture => ({ x, y, w: 34, h: 20, footprint: 8 });

export const PHO_FURNITURE = {
  /** Long table under the window. */
  table: { x: 20, y: 54, w: 110, h: 38, footprint: 18 },
  guestStool: chairAt(46),
  ownChair: chairAt(PHO_SEAT.x),
  fridge: { x: 146, y: 32, w: 30, h: 60, footprint: 16 },
  kitchen: { x: 208, y: 44, w: 108, h: 52, footprint: 22 },
  leftTable: tableAt(54, 138),
  rightTable: tableAt(252, 134),
  plant: { x: 8, y: 138, w: 20, h: 34, footprint: 6 },
} satisfies Record<string, Furniture>;

/** Feet of the people who are always here. */
export const COOK: Point = { x: 272, y: 74 };
export const GUEST_AT_WINDOW: Point = { x: 46, y: 102 };
/** They face the viewer, behind the small tables. */
export const GUESTS_AT_TABLES: readonly Point[] = [
  { x: 62, y: 145 },
  { x: 80, y: 145 },
  { x: 269, y: 141 },
];
const GUEST_AREAS: readonly Rect[] = [
  { x: 54, y: 136, w: 34, h: 15 },
  { x: 260, y: 132, w: 18, h: 15 },
];

export const PHO_SOLIDS: readonly Rect[] = [...Object.values(PHO_FURNITURE).map(solidArea), ...GUEST_AREAS];

/** Where the ordered bowl is put down. */
export const BOWL_SPOT: Point = { x: 114, y: 62 };
/** Where steam rises from the pots. */
export const POTS: readonly Point[] = [
  { x: 227, y: 44 },
  { x: 249, y: 48 },
];

export type PhoInteractableId = 'tu' | 'table' | 'kitchen' | 'fridge' | 'guests' | 'door';

export const PHO_INTERACTABLES: readonly Interactable<PhoInteractableId>[] = [
  { id: 'tu', anchor: { x: 284, y: 105 }, hitArea: personArea(COOK) },
  { id: 'table', anchor: BEHIND_PHO_STOOL, hitArea: { x: 82, y: 54, w: 38, h: 56 } },
  { id: 'kitchen', anchor: { x: 240, y: 105 }, hitArea: PHO_FURNITURE.kitchen, paid: true },
  { id: 'fridge', anchor: { x: 161, y: 102 }, hitArea: PHO_FURNITURE.fridge },
  { id: 'guests', anchor: { x: 71, y: 168 }, hitArea: { x: 50, y: 114, w: 42, h: 44 } },
  { id: 'door', anchor: PHO_ENTRANCE, hitArea: { x: 194, y: 158, w: 36, h: 22 } },
];

/** Bare tubes on the ceiling, and the fan between them. */
export const PHO_TUBES: readonly number[] = [30, 236];
export const TUBE_WIDTH = 44;
export const FAN_X = 160;

const WARM = [0.42, 0.3, 0.12] as const;

export const PHO_LIGHTS: readonly Light[] = [
  ...PHO_TUBES.map((x) => ({ x: x + TUBE_WIDTH / 2, y: 4, radius: 104, color: [0.34, 0.33, 0.24] as const })),
  { x: 232, y: 60, radius: 66, color: [0.44, 0.26, 0.08], unplugged: 1 }, // fire under the pots
  { x: 161, y: 58, radius: 50, color: [0.2, 0.3, 0.34] }, // fridge
  { x: 75, y: 32, radius: 76, color: [0.14, 0.2, 0.34], unplugged: 0.45 }, // window
  { x: 71, y: 140, radius: 56, color: WARM }, // lamps over the tables
  { x: 269, y: 136, radius: 56, color: WARM },
  { x: 212, y: 180, radius: 46, color: [0.2, 0.26, 0.4], unplugged: 0.45 }, // from the street, over the doormat
];
