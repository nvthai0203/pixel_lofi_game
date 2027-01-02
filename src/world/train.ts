import type { Point, Rect } from './geometry';
import { personArea, type Interactable } from './interactable';
import { chairAt, solidArea, type Furniture, type Light, type PanedWindow } from './room';
import type { TrainTrip } from './trainTrip';

/** The carriage of the night train as plain data, like room.ts. Drawn in src/art/train.ts. */
export const TRAIN_FLOOR: Rect = { x: 4, y: 74, w: 312, h: 102 };
export const TRAIN_WINDOWS: readonly PanedWindow[] = [14, 114, 214].map((x) => ({ x, y: 8, w: 92, h: 48, panes: 2 }));
export const TRAIN_RUG: Rect = { x: 122, y: 124, w: 132, h: 30 };
export const TRAIN_DOORMAT: Rect = { x: 198, y: 165, w: 28, h: 11 };
export const TRAIN_ENTRANCE: Point = { x: 212, y: 170 };

/** Where the player works: the feet while sitting, and the free spot right behind the chair. */
export const TRAIN_SEAT: Point = { x: 160, y: 102 };
export const BEHIND_TRAIN_CHAIR: Point = { x: 160, y: 116 };

export const TRAIN_FURNITURE = {
  table: { x: 124, y: 52, w: 72, h: 40, footprint: 18 },
  ownChair: chairAt(TRAIN_SEAT.x),
  bench: { x: 16, y: 58, w: 88, h: 36, footprint: 18 },
  luggage: { x: 6, y: 112, w: 28, h: 32, footprint: 12 },
  seats: { x: 50, y: 136, w: 60, h: 26, footprint: 14 },
  trolley: { x: 270, y: 96, w: 46, h: 32, footprint: 12 },
} satisfies Record<string, Furniture>;

/** Feet of the people who always travel along. */
export const SLEEPER: Point = { x: 38, y: 91 };
export const READER: Point = { x: 65, y: 149 };
export const TRAVELLER: Point = { x: 236, y: 81 };
export const ATTENDANT: Point = { x: 293, y: 112 };

export const TRAIN_SOLIDS: readonly Rect[] = [
  ...Object.values(TRAIN_FURNITURE).map(solidArea),
  { x: 228, y: 74, w: 16, h: 9 },
  { x: 284, y: 102, w: 18, h: 14 },
];

export const BENCH_SEAT: Point = { x: 80, y: 91 };

/** Dots of the route above the middle window, from the city to the sea. */
export const ROUTE_LINE = { x: 128, y: 4, w: 64 };

export type TrainInteractableId = 'hanh' | 'table' | 'bench' | 'traveller' | 'trolley' | 'door';

export const TRAIN_INTERACTABLES: readonly Interactable<TrainInteractableId>[] = [
  { id: 'hanh', anchor: { x: 260, y: 116 }, hitArea: personArea(ATTENDANT) },
  { id: 'table', anchor: BEHIND_TRAIN_CHAIR, hitArea: { x: 124, y: 50, w: 72, h: 60 } },
  { id: 'bench', anchor: { x: 80, y: 105 }, hitArea: TRAIN_FURNITURE.bench },
  { id: 'traveller', anchor: { x: 236, y: 97 }, hitArea: { x: 222, y: 48, w: 28, h: 36 } },
  { id: 'trolley', anchor: { x: 290, y: 138 }, hitArea: { x: 268, y: 80, w: 48, h: 48 }, paid: true },
  { id: 'door', anchor: TRAIN_ENTRANCE, hitArea: { x: 194, y: 158, w: 36, h: 22 } },
];

/** What the traveller at the window says, by what is outside. */
export const REMARKS: Record<TrainTrip['landscape'], readonly string[]> = {
  city: ['Nhìn từ đây, phố nhỏ xíu', 'Nhà ai cũng còn sáng đèn', 'Đi tàu là để ngồi yên một lúc'],
  fields: ['Ngửi thấy mùi lúa chưa?', 'Có căn chòi giữa đồng kìa', 'Hồi nhỏ mình hay thả diều ở đây'],
  sea: ['Biển kìa!', 'Thuyền câu đang về đó', 'Nghe tiếng sóng chưa?'],
};

const WARM = [0.46, 0.3, 0.12] as const;
const OUTSIDE = [0.16, 0.22, 0.36] as const;

export const TRAIN_LIGHTS: readonly Light[] = [
  { x: 136, y: 60, radius: 64, color: [0.46, 0.32, 0.14] }, // lamp on the table
  { x: 110, y: 20, radius: 58, color: WARM }, // lamps between the windows
  { x: 210, y: 20, radius: 58, color: WARM },
  { x: 76, y: 130, radius: 76, color: [0.3, 0.2, 0.08] },
  { x: 290, y: 100, radius: 70, color: WARM }, // trolley
  ...TRAIN_WINDOWS.map(({ x, w }) => ({ x: x + w / 2, y: 32, radius: 62, color: OUTSIDE })),
  { x: 212, y: 180, radius: 46, color: [0.2, 0.26, 0.4] }, // from the platform, over the doormat
];
