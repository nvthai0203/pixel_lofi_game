import type { Season } from '../scenery/calendar';
import { isOvercast, type Look } from '../scenery/look';
import { distance, type Point } from '../world/geometry';

export type ConstellationId =
  | 'orion' | 'pleiades' | 'taurus' | 'gemini' | 'cassiopeia' | 'leo' | 'dipper'
  | 'crux' | 'scorpius' | 'lyra' | 'aquila' | 'cygnus' | 'pegasus';

export interface Constellation {
  id: ConstellationId;
  name: string;
  /** What people tell about it. */
  story: string;
  /** When it is up in the evening. */
  seasons: readonly Season[];
  /** Its middle on the map of the sky. */
  at: Point;
  /** Around the middle. */
  stars: readonly (readonly [x: number, y: number])[];
  /** Pairs of stars that are joined. */
  lines: readonly (readonly [from: number, to: number])[];
}

/** All of the sky that the telescope can be turned to. */
export const SKY_MAP = { w: 640, h: 320 };
/** Radius of what is seen through the telescope. Its middle stays this far from the edge of the map. */
export const SCOPE_RADIUS = 78;
/** In coins, once for each. */
export const DISCOVERY_COINS = 12;

/** In the order of the book. Those of one season never overlap. */
export const CONSTELLATIONS: readonly Constellation[] = [
  {
    id: 'leo',
    name: 'Sư Tử',
    story: 'Cái bờm là dấu hỏi viết ngược',
    seasons: ['spring'],
    at: { x: 500, y: 200 },
    stars: [[-16, 12], [-17, 2], [-10, -6], [-12, -15], [-20, -20], [-26, -15], [18, -6], [17, 6], [30, 4]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [2, 6], [6, 8], [8, 7], [7, 0]],
  },
  {
    id: 'dipper',
    name: 'Bắc Đẩu',
    story: 'Cái gáo lớn chỉ đường về hướng bắc',
    seasons: ['spring', 'summer'],
    at: { x: 390, y: 95 },
    stars: [[-32, -8], [-19, -10], [-9, -5], [1, 0], [4, 12], [22, 14], [25, -2]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]],
  },
  {
    id: 'crux',
    name: 'Nam Thập',
    story: 'Dân đi biển nhìn theo để tìm hướng nam',
    seasons: ['summer'],
    at: { x: 170, y: 225 },
    stars: [[0, -18], [1, 20], [-14, 3], [13, -2]],
    lines: [[0, 1], [2, 3]],
  },
  {
    id: 'scorpius',
    name: 'Thần Nông',
    story: 'Nhà nông xưa nhìn chòm này để đoán mùa màng',
    seasons: ['summer'],
    at: { x: 500, y: 200 },
    stars: [[-22, -21], [-26, -12], [-23, -2], [-10, -13], [-5, -6], [0, 7], [4, 17], [14, 21], [24, 17], [26, 8], [20, 5]],
    lines: [[0, 3], [1, 3], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 10]],
  },
  {
    id: 'lyra',
    name: 'Chức Nữ',
    story: 'Ngồi dệt vải chờ tới tháng bảy',
    seasons: ['summer', 'autumn'],
    at: { x: 150, y: 100 },
    stars: [[-8, -16], [0, -9], [9, -6], [13, 12], [4, 9]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 1]],
  },
  {
    id: 'aquila',
    name: 'Ngưu Lang',
    story: 'Mỗi năm qua cầu Ô Thước gặp Chức Nữ một lần',
    seasons: ['autumn'],
    at: { x: 320, y: 220 },
    stars: [[0, -8], [-6, -12], [6, -5], [2, 6], [-20, 2], [22, 0], [6, 20]],
    lines: [[1, 0], [0, 2], [0, 3], [3, 6], [4, 0], [0, 5]],
  },
  {
    id: 'cygnus',
    name: 'Thiên Nga',
    story: 'Sải cánh bay dọc dải Ngân Hà',
    seasons: ['autumn'],
    at: { x: 170, y: 225 },
    stars: [[-2, -24], [0, -10], [2, 8], [4, 24], [-20, -2], [20, -14]],
    lines: [[0, 1], [1, 2], [2, 3], [4, 1], [1, 5]],
  },
  {
    id: 'pegasus',
    name: 'Phi Mã',
    story: 'Bốn ngôi sao làm thân ngựa bay',
    seasons: ['autumn'],
    at: { x: 490, y: 160 },
    stars: [[-8, -12], [18, -14], [20, 12], [-6, 13], [-20, 18], [-28, 8], [-20, -21]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 0], [3, 4], [4, 5], [0, 6]],
  },
  {
    id: 'cassiopeia',
    name: 'Thiên Hậu',
    story: 'Chữ W treo giữa trời bắc',
    seasons: ['autumn', 'winter'],
    at: { x: 290, y: 95 },
    stars: [[-22, -6], [-11, 8], [0, -3], [11, 9], [22, -8]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4]],
  },
  {
    id: 'pleiades',
    name: 'Tua Rua',
    story: 'Tua rua mọc, vàng cây héo lá, ông bà dặn vậy',
    seasons: ['winter'],
    at: { x: 530, y: 100 },
    stars: [[-16, 3], [-8, -6], [0, -11], [2, 2], [10, -3], [-6, 8], [15, 8]],
    lines: [[0, 5], [5, 3], [3, 1], [1, 2], [3, 4], [4, 6]],
  },
  {
    id: 'taurus',
    name: 'Kim Ngưu',
    story: 'Hai chiếc sừng dài vươn lên trời',
    seasons: ['winter'],
    at: { x: 430, y: 190 },
    stars: [[-8, 6], [0, 2], [-3, -3], [24, -8], [18, -20], [-22, 14]],
    lines: [[0, 1], [0, 2], [1, 3], [2, 4], [0, 5]],
  },
  {
    id: 'orion',
    name: 'Thợ Săn',
    story: 'Ba ngôi sao thẳng hàng là chiếc đai lưng',
    seasons: ['winter', 'spring'],
    at: { x: 270, y: 215 },
    stars: [[-12, -18], [10, -16], [-5, 4], [0, 2], [5, 0], [-9, 22], [12, 20], [0, -25]],
    lines: [[0, 1], [0, 2], [1, 4], [2, 3], [3, 4], [2, 5], [4, 6], [0, 7], [1, 7]],
  },
  {
    id: 'gemini',
    name: 'Song Tử',
    story: 'Hai anh em đứng khoác vai nhau',
    seasons: ['winter', 'spring'],
    at: { x: 150, y: 110 },
    stars: [[-6, -20], [6, -18], [-9, -3], [6, -1], [-13, 17], [-5, 19], [4, 19], [12, 17]],
    lines: [[0, 2], [2, 4], [2, 5], [1, 3], [3, 6], [3, 7], [2, 3]],
  },
];

/** Clear and dark enough. */
export const starsAreOut = (look: Look): boolean => !isOvercast(look) && look.light < 0.35;

export const constellationsOf = (season: Season): readonly Constellation[] =>
  CONSTELLATIONS.filter(({ seasons }) => seasons.includes(season));

/** How near the middle of the picture a constellation has to be. */
const CENTRED = 20;

/** The constellation the telescope is turned to, or null. */
export function constellationAt(middle: Point, season: Season): Constellation | null {
  return constellationsOf(season).find(({ at }) => distance(at, middle) <= CENTRED) ?? null;
}

const SEASON_NAMES: Record<Season, string> = { spring: 'xuân', summer: 'hè', autumn: 'thu', winter: 'đông' };

/** "Mùa đông, mùa xuân" */
export function seasonsText({ seasons }: Constellation): string {
  const text = seasons.map((season) => `mùa ${SEASON_NAMES[season]}`).join(', ');
  return text[0]!.toUpperCase() + text.slice(1);
}
