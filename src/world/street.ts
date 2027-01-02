import type { Point, Rect } from './geometry';
import type { Interactable } from './interactable';
import { bystanderAreas, type Bystander } from './people';
import { seatOn, solidArea, type Furniture, type Light } from './room';

/**
 * The street as plain data, like room.ts. It is more than three screens wide and the camera follows
 * the player. The fronts of the houses are drawn in src/art/street.ts.
 */
export const STREET_WIDTH = 1096;
/** Where the house fronts meet the pavement, and where the pavement meets the road. */
export const PAVEMENT_Y = 84;
export const KERB_Y = 138;

/** Area the player's feet may move in: the pavement. */
export const STREET_FLOOR: Rect = { x: 4, y: 86, w: STREET_WIDTH - 8, h: 50 };

/** Left edge and width of every plot, from left to right. */
export const PLOTS = {
  station: { x: 0, w: 64 },
  home: { x: 64, w: 112 },
  alley: { x: 176, w: 24 },
  cafe: { x: 200, w: 112 },
  books: { x: 312, w: 96 },
  park: { x: 408, w: 152 },
  pho: { x: 560, w: 104 },
  grocery: { x: 664, w: 96 },
  office: { x: 760, w: 136 },
  river: { x: 896, w: 200 },
} satisfies Record<string, { x: number; w: number }>;

export const PROPS = {
  cafeTable: { x: 214, y: 76, w: 26, h: 20, footprint: 6 },
  strayCat: { x: 346, y: 86, w: 18, h: 10, footprint: 5 },
  parkBench: { x: 466, y: 76, w: 36, h: 18, footprint: 6 },
  phoCart: { x: 578, y: 54, w: 46, h: 42, footprint: 10 },
  riverBench: { x: 986, y: 76, w: 36, h: 18, footprint: 6 },
  // Up to the railing, so that nobody gets stuck behind it.
  fishingCrate: { x: 946, y: 85, w: 16, h: 12, footprint: 11 },
} satisfies Record<string, Furniture>;
export type PropId = keyof typeof PROPS;
export const PROP_IDS = Object.keys(PROPS) as PropId[];

/** Street lamps along the kerb. */
export const LAMP_POSTS: readonly Furniture[] = [34, 192, 300, 424, 540, 690, 778, 910, 1058].map((x) => ({
  x,
  y: 82,
  w: 9,
  h: 54,
  footprint: 3,
}));

const BUS_SIGN = { y: 90, w: 13, h: 46, footprint: 3 };
/** Signs at the kerb, and where the player waits for the bus and gets off again. */
export const BUS_STOPS = {
  homeStop: { sign: { x: 74, ...BUS_SIGN }, at: { x: 98, y: 128 } },
  officeStop: { sign: { x: 878, ...BUS_SIGN }, at: { x: 862, y: 128 } },
} satisfies Record<string, { sign: Furniture; at: Point }>;

/** The rod beside the crate, and where its line meets the water. */
export const FISHING_ROD: Rect = { x: 963, y: 47, w: 20, h: 36 };
export const BOBBER_SPOT: Point = { x: 981, y: 62 };

/** Next to the stray, after it was fed. */
export const STRAY_BOWL_SPOT: Point = { x: 365, y: 92 };

/** People who wait, look at the shop windows or enjoy the view. They look different from everyone in PASSERSBY. */
export const BYSTANDERS: readonly Bystander[] = [
  // Waiting for the train
  { texture: 'passerby-14', at: { x: 50, y: 92 }, pose: 'down-idle', blocksFrom: 84, luggage: true },
  { texture: 'passerby-15', at: { x: 64, y: 92 }, pose: 'side-idle', left: true, blocksFrom: 84 },
  // At the table in front of the café
  { texture: 'passerby-16', at: { x: 227, y: 89 }, pose: 'resting-idle', blocksFrom: 84 },
  // At the window of the bookshop
  { texture: 'passerby-17', at: { x: 328, y: 92 }, pose: 'up-idle', blocksFrom: 84 },
  // In the park
  { texture: 'passerby-18', at: { x: 440, y: 92 }, pose: 'down-idle', blocksFrom: 84 },
  { texture: 'passerby-19', at: { x: 518, y: 92 }, pose: 'side-idle', blocksFrom: 84 },
  { texture: 'passerby-20', at: { x: 534, y: 92 }, pose: 'side-idle', left: true, blocksFrom: 84 },
  // In front of the phở cart
  { texture: 'passerby-21', at: { x: 569, y: 96 }, pose: 'side-idle', blocksFrom: 84 },
  // At the grocery
  { texture: 'passerby-16', at: { x: 704, y: 92 }, pose: 'up-idle', blocksFrom: 84 },
  { texture: 'passerby-13', at: { x: 717, y: 92 }, pose: 'up-idle', blocksFrom: 84 },
  // A break in front of the office
  { texture: 'colleague-8', at: { x: 780, y: 92 }, pose: 'side-idle', blocksFrom: 84 },
  { texture: 'colleague-9', at: { x: 796, y: 92 }, pose: 'side-idle', left: true, blocksFrom: 84 },
  // Looking at the river
  { texture: 'passerby-17', at: { x: 1052, y: 90 }, pose: 'up-idle', blocksFrom: 84 },
  { texture: 'passerby-20', at: { x: 1066, y: 90 }, pose: 'up-idle', blocksFrom: 84 },
  // Waiting for the bus
  { texture: 'passerby-19', at: { x: 58, y: 135 }, pose: 'down-idle', blocksFrom: 131 },
  { texture: 'passerby-18', at: { x: 116, y: 135 }, pose: 'side-idle', left: true, blocksFrom: 131 },
  { texture: 'passerby-15', at: { x: 842, y: 135 }, pose: 'down-idle', blocksFrom: 131 },
  { texture: 'passerby-21', at: { x: 900, y: 135 }, pose: 'side-idle', left: true, blocksFrom: 131 },
];
/** Pairs of them who talk, by their place in the list. */
export const STREET_TALKS: readonly (readonly [number, number])[] = [
  [5, 6],
  [10, 11],
];

/** Everything in the way except the stray, which does not stay forever. */
export const STREET_SOLIDS: readonly Rect[] = [
  ...PROP_IDS.filter((id) => id !== 'strayCat').map((id) => PROPS[id]),
  ...LAMP_POSTS,
  ...Object.values(BUS_STOPS).map((stop) => stop.sign),
]
  .map(solidArea)
  .concat(bystanderAreas(BYSTANDERS));

export const HOME_DOOR: Rect = { x: 111, y: 52, w: 20, h: 32 };
/** Where the player stands after coming out of the house. */
export const STREET_START: Point = { x: 121, y: 94 };

/** The player's own, on the wall below those of the others. */
export const MAILBOX: Rect = { x: 78, y: 62, w: 17, h: 13 };

export const STATION_DOOR: Rect = { x: 12, y: 54, w: 20, h: 30 };
export const BOOKS_DOOR: Rect = { x: 382, y: 52, w: 20, h: 32 };
export const PHO_DOOR: Rect = { x: 634, y: 53, w: 20, h: 31 };
export const OFFICE_DOOR: Rect = { x: 815, y: 54, w: 26, h: 30 };
/** Where the player stands after coming out of each place. */
export const DOOR_STEPS = {
  train: { x: 22, y: 94 },
  market: { x: 188, y: 94 },
  cafe: { x: 279, y: 94 },
  books: { x: 392, y: 94 },
  pho: { x: 644, y: 94 },
  office: { x: 828, y: 94 },
} satisfies Record<string, Point>;

/** People who walk straight through the whole street, with their feet on the line y. Negative speeds lead to the left. */
export const PASSERSBY: readonly { look: number; x: number; y: number; speed: number; /** Stops now and then. */ strolls?: true }[] = [
  { look: 0, x: 330, y: 110, speed: 26, strolls: true },
  { look: 1, x: 700, y: 117, speed: -21, strolls: true },
  { look: 2, x: 30, y: 126, speed: 18 },
  // A couple
  { look: 3, x: 150, y: 114, speed: 20 },
  { look: 10, x: 163, y: 114, speed: 20 },
  // A mother and her child
  { look: 11, x: 560, y: 121, speed: -19 },
  { look: 6, x: 573, y: 122, speed: -19 },
  // In a hurry
  { look: 4, x: 820, y: 128, speed: 46 },
  { look: 8, x: 980, y: 104, speed: -14, strolls: true },
  { look: 9, x: 470, y: 107, speed: 23, strolls: true },
  { look: 12, x: 1020, y: 124, speed: -30 },
  { look: 5, x: 260, y: 119, speed: -24, strolls: true },
];

export type StreetInteractableId = 
  | 'home'
  | 'mailbox'
  | 'strayCat'
  | 'parkBench'
  | 'phoCart'
  | 'grocery'
  | 'riverBench'
  | 'fishing'
  | keyof typeof DOOR_STEPS
  | keyof typeof BUS_STOPS;

export const STREET_INTERACTABLES: readonly Interactable<StreetInteractableId>[] = [
  { id: 'home', anchor: STREET_START, hitArea: HOME_DOOR },
  { id: 'mailbox', anchor: { x: 88, y: 92 }, hitArea: { x: 72, y: 46, w: 30, h: 36 } },
  { id: 'train', anchor: DOOR_STEPS.train, hitArea: STATION_DOOR },
  // Only while the market is open.
  { id: 'market', anchor: DOOR_STEPS.market, hitArea: { x: 174, y: 26, w: 28, h: 58 } },
  { id: 'cafe', anchor: DOOR_STEPS.cafe, hitArea: { x: 268, y: 52, w: 22, h: 32 } },
  { id: 'books', anchor: DOOR_STEPS.books, hitArea: BOOKS_DOOR },
  { id: 'homeStop', anchor: BUS_STOPS.homeStop.at, hitArea: { x: 68, y: 86, w: 25, h: 50 } },
  { id: 'officeStop', anchor: BUS_STOPS.officeStop.at, hitArea: { x: 872, y: 86, w: 25, h: 50 } },
  { id: 'strayCat', anchor: { x: 355, y: 104 }, hitArea: { x: 342, y: 80, w: 26, h: 20 } },
  { id: 'parkBench', anchor: { x: 484, y: 102 }, hitArea: PROPS.parkBench },
  { id: 'phoCart', anchor: { x: 601, y: 104 }, hitArea: PROPS.phoCart, paid: true },
  { id: 'pho', anchor: DOOR_STEPS.pho, hitArea: PHO_DOOR },
  { id: 'grocery', anchor: { x: 742, y: 94 }, hitArea: { x: 668, y: 52, w: 88, h: 32 } },
  { id: 'office', anchor: DOOR_STEPS.office, hitArea: OFFICE_DOOR },
  { id: 'riverBench', anchor: { x: 1004, y: 102 }, hitArea: PROPS.riverBench },
  { id: 'fishing', anchor: { x: 954, y: 104 }, hitArea: { x: 942, y: 46, w: 43, h: 52 } },
];

/** Where the player's feet are while sitting. */
export const STREET_SEATS = {
  parkBench: seatOn(PROPS.parkBench),
  riverBench: seatOn(PROPS.riverBench),
  /** Behind the crate, looking at the river. */
  fishing: { x: 954, y: 90 },
};

const WARM = [0.62, 0.42, 0.14] as const;

/** Between the houses, while the market is open. */
export const MARKET_LIGHT: Light = { x: 188, y: 62, radius: 74, color: [0.7, 0.4, 0.2], unplugged: 0.7 };

export const STREET_LIGHTS: readonly Light[] = [
  ...LAMP_POSTS.map((lamp) => ({ x: lamp.x + 4, y: lamp.y + 8, radius: 66, color: WARM })),
  { x: 30, y: 66, radius: 52, color: [0.5, 0.38, 0.18], unplugged: 0.4 }, // train station
  { x: 121, y: 62, radius: 44, color: [0.5, 0.36, 0.16], unplugged: 0.3 }, // home door
  { x: 240, y: 72, radius: 62, color: [0.56, 0.36, 0.12], unplugged: 0.5 }, // café
  { x: 360, y: 66, radius: 56, color: [0.5, 0.2, 0.42] }, // bookshop
  { x: 604, y: 70, radius: 64, color: [0.6, 0.32, 0.14], unplugged: 0.35 }, // phở
  { x: 712, y: 68, radius: 64, color: [0.26, 0.54, 0.46] }, // grocery
  { x: 828, y: 68, radius: 76, color: [0.28, 0.4, 0.56] }, // office
  { x: 996, y: 50, radius: 90, color: [0.14, 0.2, 0.34], unplugged: 0.5 }, // river
];
