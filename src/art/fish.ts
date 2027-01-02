import type { FishId } from '../fishing/fish';
import { box, INK, type Painter } from './room';
import type { PixelMap } from './sprites';

/** a: body, b: belly, c: back and fins, p: patches, e: eye, w: white. */
const ROUND: PixelMap = [
  '.....oooo.......',
  '...oocccco...oo.',
  '..oaappaaaoooco.',
  '.oaaappaaaaacco.',
  '.oaeaaaaappacco.',
  '.oaaaaaaappacco.',
  '..obbbbbbboooco.',
  '...oobbboo...oo.',
  '.....ooo........',
];
const LONG: PixelMap = [
  '................',
  '....ooooo....oo.',
  '..oocccccoo.oco.',
  '.oaaaapaapaoaco.',
  'oaeaaaaapaapaco.',
  'oaaaabbbbbaaaco.',
  '.oobbbbbbooocco.',
  '...oooooo...oco.',
  '.............oo.',
];
const SMALL: PixelMap = [
  '................',
  '................',
  '.....oooo.......',
  '...ooccccoo.oo..',
  '..oaeaaaaaaoco..',
  '..oaaaapapaaco..',
  '...oobbbboo.oo..',
  '.....oooo.......',
  '................',
];
const WHISKERED: PixelMap = [...LONG.slice(0, 6), 'o.obbbbbbooocco.', '.o.oooooo...oco.', 'o............oo.'];
const PRAWN: PixelMap = [
  'oo..............',
  '..ooo..ooooo....',
  '.....ooaapaaoo..',
  'ooooooaapaapaao.',
  '..ooaeaapaapaao.',
  'ooa.oaaaaoobapo.',
  'oao..o.o.o.opao.',
  '.o..o.o.o.occo..',
  '..........ooo...',
];
const BOOT: PixelMap = [
  '....oooooo......',
  '....obbbbo......',
  '....oaaaao......',
  '....oaapao......',
  '....oaaaaoo.....',
  '....oaaaaaaoo...',
  '....oaapaaaaao..',
  '....occcccccco..',
  '....oooooooooo..',
];

export interface Picture {
  map: PixelMap;
  colors: Readonly<Record<string, string>>;
}

/** Patches look like the body unless they get a colour. */
const picture = (map: PixelMap, a: string, b: string, c: string, p = a): Picture => ({
  map,
  colors: { o: INK, e: INK, w: '#ffffff', a, b, c, p },
});

export const FISH_PICTURES: Record<FishId, Picture> = {
  perch: picture(ROUND, '#8aa35a', '#dfe3a4', '#5c7a45', '#6d8a4c'),
  carp: picture(ROUND, '#c99a5a', '#f4dfae', '#98693f'),
  catfish: picture(WHISKERED, '#6a6488', '#c9c2d8', '#4a4468'),
  snakehead: picture(LONG, '#7d7a52', '#e0d9ae', '#55573c', '#4d4a38'),
  featherback: picture(LONG, '#b9c3d8', '#f1f4fb', '#7f8cb0', '#5a638a'),
  goby: picture(SMALL, '#c98f6a', '#f6dcc0', '#99623f', '#99623f'),
  prawn: picture(PRAWN, '#7fb3c9', '#a9d4de', '#4f86a8', '#5f9ab8'),
  mudCarp: picture(SMALL, '#d3dbe8', '#ffffff', '#8fa3bf'),
  salmon: picture(LONG, '#f0937e', '#ffd9c8', '#c0605e'),
  koi: picture(ROUND, '#fdf3e7', '#ffffff', '#f2a06a', '#ee6c4a'),
  moonfish: picture(ROUND, '#9fc6f5', '#fff4c4', '#6f86d8', '#ffe27a'),
  kitchenCarp: picture(ROUND, '#e2483f', '#ffcf6a', '#f2b23e', '#f2b23e'),
  boot: picture(BOOT, '#8d6a4c', '#b98f68', '#4c3a36', '#6d4f3b'),
};

/** How a kind looks in the book before the first one is caught. */
export const shadowOf = ({ map, colors }: Picture): Picture => ({
  map,
  colors: Object.fromEntries(Object.keys(colors).map((char) => [char, '#3d3157'])),
});

/** To sit on, seen from behind. */
export const paintFishingCrate: Painter = (px, w, h) => {
  box(px, 0, 0, w, h, '#a8713f', '#d09a5c');
  px('#6e4530', 1, 5, w - 2, 1);
  px('#6e4530', 1, 9, w - 2, 1);
  px('#8a5a36', 3, 3, 1, h - 4);
  px('#8a5a36', w - 4, 3, 1, h - 4);
};

/** Leans on the railing, from the bottom left to the tip at the top right. */
export const paintFishingRod: Painter = (px, w, h) => {
  for (let y = 0; y < h; y++) {
    const x = Math.round(((h - 1 - y) / (h - 1)) * (w - 3));
    const handle = y > h - 9;
    px(INK, x, y, handle ? 3 : 2, 1);
    px(handle ? '#d09a5c' : '#e7d3a8', x + 1, y, 1, 1);
  }
  box(px, 2, h - 13, 5, 5, '#9aa3c0', '#d8dcec');
};

export const BITE: PixelMap = ['.ooo.', 'oyyyo', 'oyyyo', 'oyyyo', '.oyo.', '.ooo.', 'oyyyo', '.ooo.'];
export const BOBBER: PixelMap = ['.r.', 'rrr', 'www'];
