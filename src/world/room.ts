import type { Point, Rect } from './geometry';
import type { Interactable } from './interactable';

/**
 * The room as plain data. Move furniture here; the art (src/art/room.ts) and the
 * collisions (src/scenes/RoomScene.ts) both follow these numbers.
 */

/** Area the player's feet may move in. The wall ends where the floor starts. */
export const FLOOR: Rect = { x: 4, y: 74, w: 312, h: 102 };

export const PLAYER_START: Point = { x: 146, y: 122 };

export const WINDOW: Rect = { x: 122, y: 10, w: 76, h: 44 };
export const POSTER: Rect = { x: 264, y: 14, w: 22, h: 30 };
export const RUG: Rect = { x: 98, y: 102, w: 120, h: 50 };

export interface Light extends Point {
  radius: number;
  /** Added to the ambient colour at full strength, 0..1 per channel. */
  color: readonly [number, number, number];
  /** How much of it is left when the power is out, 0..1. Nothing by default. */
  unplugged?: number;
}

export interface PanedWindow extends Rect {
  /** Number of panes side by side. The sun shines through each of them. */
  panes: number;
}

export interface Furniture extends Rect {
  /** How much of the picture's bottom blocks the player. The rest can be walked behind. */
  footprint: number;
}

export const FURNITURE = {
  desk: { x: 20, y: 46, w: 66, h: 46, footprint: 18 },
  shelf: { x: 92, y: 26, w: 24, h: 56, footprint: 8 },
  /** Up to the roof. */
  ladder: { x: 239, y: 1, w: 14, h: 80, footprint: 7 },
  turntable: { x: 206, y: 48, w: 34, h: 36, footprint: 10 },
  bed: { x: 252, y: 64, w: 46, h: 72, footprint: 62 },
  /** Stands in front of the desk; the player sits in it during a focus session. */
  chair: { x: 39, y: 94, w: 14, h: 15, footprint: 5 },
  /** Blocks the floor up to the wall: nobody could get out of the corner behind it. */
  mirror: { x: 4, y: 90, w: 15, h: 34, footprint: 50 },
  plant: { x: 12, y: 138, w: 20, h: 34, footprint: 6 },
} satisfies Record<string, Furniture>;

export type FurnitureId = keyof typeof FURNITURE;
export const FURNITURE_IDS = Object.keys(FURNITURE) as FurnitureId[];

export function solidArea(f: Furniture): Rect {
  return { x: f.x, y: f.y + f.h - f.footprint, w: f.w, h: f.footprint };
}
/** Office chair for someone whose feet are at `x`, 102. */
export const chairAt = (x: number): Furniture => ({ x: x - 7, y: 94, w: 14, h: 15, footprint: 5 });

/** Where the feet are of someone who sits on a bench or sofa and looks at the viewer. */
export function seatOn(f: Furniture): Point {
  return { x: f.x + f.w / 2, y: f.y + f.h - 3 };
}
export const ROOM_SOLIDS: readonly Rect[] = FURNITURE_IDS.map((id) => solidArea(FURNITURE[id]));

/** Where the player's feet are while sitting, and the free spot right behind the chair. */
export const SEAT: Point = { x: 46, y: 102 };
export const BEHIND_CHAIR: Point = { x: 46, y: 116 };

/** Lies at the open front of the room. This way out to the street. */
export const DOORMAT: Rect = { x: 198, y: 165, w: 28, h: 11 };
/** Where the player stands after coming home. */
export const ROOM_ENTRANCE: Point = { x: 212, y: 170 };

/** At the foot of the ladder. */
export const LADDER_FOOT: Point = { x: 244, y: 96 };

/** A place for a cat to lie on. */
export interface CatPerch {
  /** Where its paws are, and the spot on the floor it gets there from. */
  at: Point;
  below: Point;
  /** Takes a jump. */
  raised: boolean;
  depth: number;
}
/** On the rug. */
export const CAT_BED: CatPerch = { at: { x: 193, y: 130 }, below: { x: 193, y: 130 }, raised: false, depth: 130 };
/** On the window sill, for the black cat once it has moved in. Behind whatever stands at the wall. */
export const SILL_BED: CatPerch = { at: { x: 174, y: 51 }, below: { x: 178, y: 92 }, raised: true, depth: -7 };
/** Under the lamp, in front of everything on the desk. */
export const DESK_PERCH: CatPerch = { at: { x: 73, y: 72 }, below: { x: 76, y: 100 }, raised: true, depth: 92.5 };
/** On the floor next to the cat's bed, after it was fed. */
export const CAT_BOWL_SPOT: Point = { x: 172, y: 127 };

/** Left of the door: the middle of the lower edge of what a cat has brought, and where the cat puts it down. */
export const GIFT_SPOT: Point = { x: 176, y: 160 };
export const GIFT_GIVER: Point = { x: 164, y: 159 };

/** The flower pot on the window sill, and how high it stands there. */
export const SILL_PLANT: Rect = { x: 133, y: 25, w: 16, h: 26 };

/** A fir or a peach tree, while there is something to celebrate. */
export const HOLIDAY_PLANT: Furniture = { x: 86, y: 126, w: 28, h: 48, footprint: 8 };
export const FIR_LIGHT: Light = { x: 100, y: 146, radius: 48, color: [0.36, 0.26, 0.12] };
export const HOLIDAY_WALL: Rect = { x: 6, y: 15, w: 22, h: 30 };

export type InteractableId = 'gift' | 'desk' | 'lamp' | 'turntable' | 'radio' | 'mirror' | 'sillPlant' | 'ladder' | 'cat' | 'blackCat' | 'door';

/** The cats walk about. These are their beds. */
/** Among the books in the shelf. */
export const RADIO: Rect = { x: 99, y: 49, w: 15, h: 11 };

/** Only while there is one. */
export const GIFT: Interactable<InteractableId> = {
  id: 'gift',
  anchor: { x: 178, y: 165 },
  hitArea: { x: GIFT_SPOT.x - 10, y: GIFT_SPOT.y - 15, w: 19, h: 20 },
};

export const INTERACTABLES: readonly Interactable<InteractableId>[] = [
  { id: 'desk', anchor: BEHIND_CHAIR, hitArea: { x: 32, y: 46, w: 29, h: 63 } },
  { id: 'lamp', anchor: { x: 74, y: 96 }, hitArea: { x: 64, y: 46, w: 22, h: 26 } },
  { id: 'turntable', anchor: { x: 223, y: 88 }, hitArea: FURNITURE.turntable },
  { id: 'radio', anchor: { x: 107, y: 91 }, hitArea: { x: 92, y: 45, w: 24, h: 20 } },
  { id: 'mirror', anchor: { x: 26, y: 128 }, hitArea: FURNITURE.mirror },
  { id: 'sillPlant', anchor: { x: 141, y: 86 }, hitArea: { x: 129, y: 22, w: 24, h: 34 } },
  { id: 'ladder', anchor: LADDER_FOOT, hitArea: { x: 240, y: 0, w: 14, h: 84 } },
  { id: 'cat', anchor: CAT_BED.below, hitArea: { x: 180, y: 114, w: 26, h: 20 } },
  { id: 'blackCat', anchor: SILL_BED.below, hitArea: { x: 161, y: 34, w: 26, h: 20 } },
  { id: 'door', anchor: ROOM_ENTRANCE, hitArea: { x: 194, y: 158, w: 36, h: 22 } },
];
