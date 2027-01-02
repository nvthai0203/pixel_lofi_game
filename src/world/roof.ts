import type { Point, Rect } from './geometry';
import type { Interactable } from './interactable';
import { chairAt, seatOn, solidArea, type Furniture, type Light } from './room';

/** The roof terrace over the room as plain data, like room.ts. Drawn in src/art/roof.ts. */

/** The wall around the terrace, from its top edge down to the tiles. */
export const PARAPET: Rect = { x: 0, y: 86, w: 320, h: 18 };
export const ROOF_FLOOR: Rect = { x: 4, y: 104, w: 312, h: 72 };
/** Far houses behind the wall. */
export const ROOF_SKYLINE_Y = 34;
/** Above this, only the sky: nothing on the terrace is as high. */
export const OPEN_SKY = 46;

/** The ladder from the room ends here. The player gets in and out on its upper side. */
export const HATCH: Furniture = { x: 196, y: 161, w: 32, h: 16, footprint: 16 };
export const ROOF_ENTRANCE: Point = { x: 212, y: 157 };

/** Where the player works: the feet while sitting, and the free spot right behind the chair. */
export const ROOF_SEAT: Point = { x: 150, y: 128 };
export const BEHIND_ROOF_CHAIR: Point = { x: 150, y: 142 };

export const ROOF_FURNITURE = {
  table: { x: 118, y: 80, w: 64, h: 38, footprint: 14 },
  ownChair: { ...chairAt(ROOF_SEAT.x), y: 120 },
  planters: { x: 6, y: 86, w: 58, h: 28, footprint: 10 },
  lounger: { x: 24, y: 122, w: 30, h: 36, footprint: 16 },
  sideTable: { x: 58, y: 138, w: 16, h: 18, footprint: 8 },
  telescope: { x: 250, y: 104, w: 22, h: 36, footprint: 6 },
  tank: { x: 284, y: 50, w: 34, h: 66, footprint: 12 },
} satisfies Record<string, Furniture>;

/** Over the table, in the sun and in the rain. Its pole stands behind the table. */
export const PARASOL: Rect = { x: 108, y: 56, w: 84, h: 52 };
/** The washing, close to the wall. */
export const LAUNDRY: Rect = { x: 196, y: 62, w: 78, h: 44 };

export const ROOF_SOLIDS: readonly Rect[] = [
  ...Object.values(ROOF_FURNITURE).map(solidArea),
  solidArea(HATCH),
  // The posts of the clothes line
  { x: LAUNDRY.x, y: 104, w: 3, h: 3 },
  { x: LAUNDRY.x + LAUNDRY.w - 3, y: 104, w: 3, h: 3 },
];

export const LOUNGER_SEAT: Point = seatOn(ROOF_FURNITURE.lounger);

export type RoofInteractableId = 'table' | 'lounger' | 'telescope' | 'planters' | 'hatch';

export const ROOF_INTERACTABLES: readonly Interactable<RoofInteractableId>[] = [
  { id: 'table', anchor: BEHIND_ROOF_CHAIR, hitArea: { x: 118, y: 76, w: 64, h: 60 } },
  { id: 'lounger', anchor: { x: 39, y: 166 }, hitArea: ROOF_FURNITURE.lounger },
  { id: 'telescope', anchor: { x: 261, y: 150 }, hitArea: { x: 246, y: 100, w: 30, h: 42 } },
  { id: 'planters', anchor: { x: 76, y: 122 }, hitArea: ROOF_FURNITURE.planters },
  { id: 'hatch', anchor: ROOF_ENTRANCE, hitArea: { x: 192, y: 156, w: 40, h: 24 } },
];

/** A string of bulbs from one side to the other. */
export const BULBS_Y = 50;

const WARM = [0.46, 0.3, 0.1] as const;
/** As bright as the lamps are at that hour. */
export const ROOF_LIGHTS: readonly Light[] = [
  { x: 172, y: 92, radius: 66, color: [0.52, 0.36, 0.14], unplugged: 1 }, // lamp on the table
  { x: 212, y: 166, radius: 52, color: [0.62, 0.42, 0.16], unplugged: 0.4 }, // from the room below
  { x: 54, y: 62, radius: 78, color: WARM }, // the string of bulbs
  { x: 160, y: 62, radius: 78, color: WARM },
  { x: 268, y: 62, radius: 78, color: WARM },
  { x: 40, y: 140, radius: 60, color: [0.24, 0.16, 0.06] },
  { x: 262, y: 130, radius: 60, color: [0.2, 0.14, 0.08] },
];
