import type { Point, Rect } from './geometry';
import type { Interactable } from './interactable';
import { bystanderAreas, type Bystander, type Wanderer } from './people';
import { chairAt, seatOn, solidArea, type Furniture, type Light, type PanedWindow } from './room';

/** The office as plain data, like room.ts. Drawn in src/art/office.ts. */
export const OFFICE_WIDTH = 640;
/** The newer part with the meeting room and the kitchen starts here. */
export const OFFICE_NEW_PART = 320;
export const OFFICE_FLOOR: Rect = { x: 4, y: 74, w: OFFICE_WIDTH - 8, h: 102 };
export const OFFICE_WINDOWS: readonly PanedWindow[] = [
  { x: 14, y: 6, w: 186, h: 42, panes: 4 },
  { x: 524, y: 6, w: 98, h: 42, panes: 2 },
];
export const WHITEBOARD: Rect = { x: 208, y: 9, w: 54, h: 38 };
export const OFFICE_DOORMAT: Rect = { x: 198, y: 165, w: 28, h: 11 };
export const OFFICE_ENTRANCE: Point = { x: 212, y: 170 };

/** Where the player works: the feet while sitting, and the free spot right behind the chair. */
export const OFFICE_SEAT: Point = { x: 106, y: 102 };
export const BEHIND_OFFICE_CHAIR: Point = { x: 106, y: 116 };
/** The same at the quiet desk at the far end. */
export const QUIET_SEAT: Point = { x: 573, y: 102 };
export const BEHIND_QUIET_CHAIR: Point = { x: 573, y: 116 };

/** Feet of the colleagues at the desks left and right of the player. */
export const COLLEAGUES_AT_DESKS: readonly Point[] = [
  { x: 42, y: 102 },
  { x: 170, y: 102 },
];
/** Feet of the two who sit together at the meeting table. */
export const COLLEAGUES_IN_MEETING: readonly Point[] = [
  { x: 54, y: 138 },
  { x: 82, y: 138 },
];
const MEETING_AREA: Rect = { x: 46, y: 129, w: 44, h: 16 };

/** Meeting room behind glass. Nobody walks in there: the talk never ends. */
export const GLASS_ROOM: Furniture = { x: 330, y: 20, w: 106, h: 98, footprint: 44 };
export const BOARD_TABLE: Rect = { x: 348, y: 86, w: 58, h: 22 };
export const COLLEAGUES_AT_BOARD: readonly Point[] = [
  { x: 362, y: 97 },
  { x: 390, y: 97 },
];
export const PRESENTER: Point = { x: 422, y: 97 };
export const TV: Rect = { x: 360, y: 26, w: 42, h: 25 };

/** Someone who is always up for a round of table tennis, and where the player stands for it. */
export const PING_PONG_PARTNER: Point = { x: 560, y: 151 };
export const PING_PONG_SPOT: Point = { x: 462, y: 151 };
const PARTNER_AREA: Rect = { x: 553, y: 145, w: 14, h: 7 };
/** The ball flies between these, and bounces once on each half. */
export const BALL_PATH = { from: 471, to: 551, y: 134 };

/** The robot vacuum goes up and down here. */
export const ROBOT_PATH = { from: 322, to: 440, y: 127 };

const deskAt = (x: number): Furniture => ({ x: x - 28, y: 54, w: 56, h: 38, footprint: 18 });

export const OFFICE_FURNITURE = {
  leftDesk: deskAt(42),
  ownDesk: deskAt(OFFICE_SEAT.x),
  rightDesk: deskAt(170),
  leftChair: chairAt(42),
  ownChair: chairAt(OFFICE_SEAT.x),
  rightChair: chairAt(170),
  printer: { x: 214, y: 60, w: 42, h: 34, footprint: 16 },
  vending: { x: 266, y: 32, w: 30, h: 62, footprint: 16 },
  cooler: { x: 300, y: 54, w: 14, h: 40, footprint: 16 },
  meetingTable: { x: 36, y: 130, w: 64, h: 26, footprint: 12 },
  sharedTable: { x: 126, y: 132, w: 58, h: 22, footprint: 8 },
  beanbag: { x: 264, y: 122, w: 36, h: 25, footprint: 13 },
  plant: { x: 8, y: 140, w: 20, h: 34, footprint: 6 },
  glassRoom: GLASS_ROOM,
  kitchen: { x: 446, y: 42, w: 68, h: 52, footprint: 18 },
  quietDesk: deskAt(QUIET_SEAT.x),
  quietChair: chairAt(QUIET_SEAT.x),
  /** Stands right in the corner, with no room behind it. */
  cornerPlant: { x: 612, y: 60, w: 20, h: 34, footprint: 20 },
  sofa: { x: 346, y: 128, w: 52, h: 34, footprint: 18 },
  sofaPlant: { x: 402, y: 128, w: 20, h: 34, footprint: 8 },
  pingPong: { x: 476, y: 131, w: 70, h: 28, footprint: 16 },
} satisfies Record<string, Furniture>;

/** More colleagues at work, or taking a break. */
export const OFFICE_CROWD: readonly Bystander[] = [
  // Behind the laptops on the shared table
  { texture: 'colleague-10', at: { x: 140, y: 143 }, pose: 'resting-idle', blocksFrom: 134 },
  { texture: 'colleague-11', at: { x: 168, y: 143 }, pose: 'resting-idle', blocksFrom: 134 },
  // At the water cooler
  { texture: 'colleague-12', at: { x: 307, y: 103 }, pose: 'up-idle', blocksFrom: 92 },
  // In the kitchen
  { texture: 'colleague-13', at: { x: 454, y: 103 }, pose: 'side-idle', blocksFrom: 92 },
  { texture: 'colleague-8', at: { x: 506, y: 103 }, pose: 'side-idle', left: true, blocksFrom: 92 },
  // Looks out of the window
  { texture: 'colleague-9', at: { x: 532, y: 88 }, pose: 'up-idle', blocksFrom: 74 },
  // Watching the table tennis
  { texture: 'colleague-14', at: { x: 502, y: 126 }, pose: 'down-idle', blocksFrom: 120 },
  { texture: 'colleague-15', at: { x: 520, y: 126 }, pose: 'down-idle', blocksFrom: 120 },
];
/** Those in the kitchen, by their place in the list. */
export const KITCHEN_TALK = [3, 4] as const;
export const OFFICE_WANDERERS: readonly Wanderer[] = [
  {
    texture: 'colleague-16',
    speed: 34,
    stops: [
      { at: { x: 222, y: 106 }, facing: 'up' },
      { at: { x: 24, y: 118 }, facing: 'up' },
      { at: { x: 116, y: 124 }, facing: 'up' },
      { at: { x: 284, y: 110 }, facing: 'up' },
    ],
  },
  {
    texture: 'colleague-17',
    speed: 28,
    stops: [
      { at: { x: 446, y: 122 }, facing: 'up' },
      { at: { x: 330, y: 168 }, facing: 'left' },
      { at: { x: 200, y: 124 }, facing: 'left' },
      { at: { x: 592, y: 120 }, facing: 'up' },
    ],
  },
  {
    texture: 'colleague-18',
    speed: 38,
    stops: [
      { at: { x: 244, y: 160 }, facing: 'right' },
      { at: { x: 612, y: 160 }, facing: 'up' },
      { at: { x: 440, y: 170 }, facing: 'down' },
    ],
  },
];

export const OFFICE_SOLIDS: readonly Rect[] = [
  ...Object.values(OFFICE_FURNITURE).map(solidArea),
  MEETING_AREA,
  PARTNER_AREA,
  ...bystanderAreas(OFFICE_CROWD),
];

/** Where the can is put down that the player bought, at each of the two desks. */
export const CAN_SPOT: Point = { x: 126, y: 64 };
export const QUIET_CAN_SPOT: Point = { x: 593, y: 64 };

/** Sticky notes on the whiteboard, one for each session finished today. */
export const NOTE_SPOTS: readonly Point[] = Array.from({ length: 18 }, (_, i) => ({
  x: WHITEBOARD.x + 4 + (i % 6) * 8,
  y: WHITEBOARD.y + 13 + Math.floor(i / 6) * 7,
}));

export const BEANBAG_SEAT: Point = seatOn(OFFICE_FURNITURE.beanbag);
export const OFFICE_SOFA_SEAT: Point = seatOn(OFFICE_FURNITURE.sofa);

export type OfficeInteractableId =
  | 'desk'
  | 'board'
  | 'vending'
  | 'team'
  | 'beanbag'
  | 'door'
  | 'quietDesk'
  | 'kitchen'
  | 'sofa'
  | 'pingPong';

export const OFFICE_INTERACTABLES: readonly Interactable<OfficeInteractableId>[] = [
  { id: 'desk', anchor: BEHIND_OFFICE_CHAIR, hitArea: { x: 78, y: 52, w: 56, h: 58 } },
  { id: 'board', anchor: { x: 235, y: 106 }, hitArea: WHITEBOARD },
  { id: 'vending', anchor: { x: 281, y: 104 }, hitArea: OFFICE_FURNITURE.vending, paid: true },
  { id: 'team', anchor: { x: 68, y: 164 }, hitArea: { x: 36, y: 112, w: 64, h: 44 } },
  { id: 'beanbag', anchor: { x: 282, y: 157 }, hitArea: OFFICE_FURNITURE.beanbag },
  { id: 'quietDesk', anchor: BEHIND_QUIET_CHAIR, hitArea: { x: 545, y: 52, w: 56, h: 58 } },
  { id: 'kitchen', anchor: { x: 480, y: 104 }, hitArea: OFFICE_FURNITURE.kitchen },
  { id: 'sofa', anchor: { x: 372, y: 171 }, hitArea: OFFICE_FURNITURE.sofa },
  { id: 'pingPong', anchor: PING_PONG_SPOT, hitArea: { x: 476, y: 122, w: 94, h: 38 } },
  { id: 'door', anchor: OFFICE_ENTRANCE, hitArea: { x: 194, y: 158, w: 36, h: 22 } },
];

/** Left edges of the light panels in the ceiling. */
export const CEILING_PANELS: readonly number[] = Array.from({ length: 10 }, (_, i) => 24 + i * 64);
export const PANEL_WIDTH = 32;

const COOL = [0.3, 0.32, 0.32] as const;
const SCREEN = [0.14, 0.22, 0.28] as const;

export const OFFICE_LIGHTS: readonly Light[] = [
  ...CEILING_PANELS.map((x) => ({ x: x + PANEL_WIDTH / 2, y: 4, radius: 90, color: COOL })),
  ...[42, 106, 170, QUIET_SEAT.x].map((x) => ({ x, y: 66, radius: 46, color: SCREEN, unplugged: 0.7 })),
  { x: 281, y: 64, radius: 56, color: [0.34, 0.2, 0.3] }, // vending machine
  { x: 68, y: 134, radius: 64, color: [0.34, 0.27, 0.14] }, // lamp over the meeting table
  { x: 282, y: 136, radius: 50, color: [0.26, 0.2, 0.12] },
  { x: 377, y: 40, radius: 58, color: [0.16, 0.26, 0.34] }, // screen in the meeting room
  { x: 480, y: 62, radius: 58, color: [0.34, 0.26, 0.12] }, // kitchen
  { x: 372, y: 146, radius: 56, color: [0.28, 0.21, 0.12] },
  { x: 511, y: 138, radius: 66, color: [0.24, 0.24, 0.2] },
  { x: 212, y: 180, radius: 46, color: [0.2, 0.26, 0.4], unplugged: 0.45 }, // from the street, over the doormat
];
