import type { Point, Rect } from './geometry';
import { personArea, type Interactable } from './interactable';
import { chairAt, seatOn, solidArea, type Furniture, type Light, type PanedWindow } from './room';

/** The bookshop as plain data, like room.ts. Drawn in src/art/bookshop.ts. */
export const BOOKS_FLOOR: Rect = { x: 4, y: 74, w: 312, h: 102 };
export const BOOKS_WINDOWS: readonly PanedWindow[] = [{ x: 117, y: 7, w: 88, h: 42, panes: 2 }];
export const BOOKS_RUG: Rect = { x: 72, y: 124, w: 76, h: 34 };
export const BOOKS_DOORMAT: Rect = { x: 198, y: 165, w: 28, h: 11 };
export const BOOKS_ENTRANCE: Point = { x: 212, y: 170 };

/** Where the player works: the feet while sitting, and the free spot right behind the chair. */
export const BOOKS_SEAT: Point = { x: 161, y: 102 };
export const BEHIND_BOOKS_CHAIR: Point = { x: 161, y: 116 };

const shelfAt = (x: number): Furniture => ({ x, y: 8, w: 50, h: 78, footprint: 12 });

export const BOOKS_FURNITURE = {
  farShelf: shelfAt(5),
  leftShelf: shelfAt(59),
  rightShelf: shelfAt(211),
  desk: { x: 124, y: 52, w: 74, h: 40, footprint: 18 },
  ownChair: chairAt(BOOKS_SEAT.x),
  counter: { x: 266, y: 58, w: 50, h: 38, footprint: 22 },
  armchair: { x: 22, y: 112, w: 38, h: 34, footprint: 18 },
  floorLamp: { x: 6, y: 92, w: 14, h: 52, footprint: 4 },
  newBooks: { x: 240, y: 124, w: 54, h: 28, footprint: 11 },
  dog: { x: 98, y: 131, w: 22, h: 11, footprint: 7 },
} satisfies Record<string, Furniture>;

/** Feet of the people who are always here. */
export const BOOKSELLER: Point = { x: 291, y: 76 };
export const READER: Point = { x: 84, y: 97 };
const READER_AREA: Rect = { x: 76, y: 88, w: 16, h: 13 };

export const BOOKS_SOLIDS: readonly Rect[] = [...Object.values(BOOKS_FURNITURE).map(solidArea), READER_AREA];

export const ARMCHAIR_SEAT: Point = seatOn(BOOKS_FURNITURE.armchair);

export type BooksInteractableId = 'sau' | 'desk' | 'shelf' | 'armchair' | 'dog' | 'door';

export const BOOKS_INTERACTABLES: readonly Interactable<BooksInteractableId>[] = [
  { id: 'sau', anchor: { x: 288, y: 106 }, hitArea: personArea(BOOKSELLER) },
  { id: 'desk', anchor: BEHIND_BOOKS_CHAIR, hitArea: { x: 126, y: 50, w: 70, h: 60 } },
  { id: 'shelf', anchor: { x: 236, y: 97 }, hitArea: BOOKS_FURNITURE.rightShelf },
  { id: 'armchair', anchor: { x: 41, y: 156 }, hitArea: BOOKS_FURNITURE.armchair },
  { id: 'dog', anchor: { x: 109, y: 152 }, hitArea: { x: 94, y: 126, w: 30, h: 20 } },
  { id: 'door', anchor: BOOKS_ENTRANCE, hitArea: { x: 194, y: 158, w: 36, h: 22 } },
];

/** What the player reads in the books from the shelf: old sayings about work and patience. */
export const SAYINGS: readonly string[] = [
  'Có công mài sắt, có ngày nên kim',
  'Kiến tha lâu cũng đầy tổ',
  'Nước chảy đá mòn',
  'Đi một ngày đàng, học một sàng khôn',
  'Có chí thì nên',
  'Năng nhặt chặt bị',
  'Góp gió thành bão',
  'Chậm mà chắc',
  'Việc hôm nay chớ để ngày mai',
  'Luyện mãi thành tài, miệt mài tất giỏi',
  'Muốn giỏi phải học, muốn biết phải hỏi',
  'Một nghề cho chín còn hơn chín nghề',
];

const WARM = [0.44, 0.29, 0.1] as const;

export const BOOKS_LIGHTS: readonly Light[] = [
  { x: 147, y: 62, radius: 66, color: [0.34, 0.36, 0.14] }, // green desk lamp
  { x: 13, y: 100, radius: 84, color: WARM }, // floor lamp at the armchair
  { x: 291, y: 50, radius: 72, color: WARM }, // counter
  { x: 236, y: 30, radius: 60, color: [0.3, 0.2, 0.08] }, // shelves
  { x: 60, y: 30, radius: 72, color: [0.3, 0.2, 0.08] },
  { x: 267, y: 128, radius: 52, color: [0.3, 0.22, 0.1] },
  { x: 161, y: 30, radius: 66, color: [0.14, 0.2, 0.34], unplugged: 0.45 }, // window
  { x: 212, y: 180, radius: 46, color: [0.2, 0.26, 0.4], unplugged: 0.45 }, // from the street, over the doormat
];
