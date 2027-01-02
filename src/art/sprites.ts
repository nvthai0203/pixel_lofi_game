/**
 * Small sprites drawn as text: one character is one pixel, '.' is transparent.
 * Every row of a sprite must have the same length (checked in tests/sprites.test.ts).
 */
export type PixelMap = readonly string[];

export const SPRITE_COLORS: Record<string, string> = {
  o: '#2b1d33', // outline
  h: '#5b3a3a', // hair
  H: '#7d5148', // hair highlight
  s: '#f6c9a4', // skin
  r: '#ee9f8d', // blush
  e: '#2b1d33', // eye
  p: '#e8e3f2', // headphones
  m: '#e5a23f', // hoodie
  n: '#bf7a32', // hoodie shade
  w: '#fff4e0', // white
  j: '#4f6296', // jeans
  k: '#3c4a78', // jeans shade
  b: '#f4ead8', // shoes
  c: '#f0a050', // cat fur
  C: '#c97236', // cat stripes
  x: '#ff7d93', // heart
  y: '#ffd98a', // music note
  z: '#cfd8ff', // snore
};

export type Facing = 'down' | 'up' | 'side';
/** Rows of the player sheet: the walking directions, sitting at the desk, sitting on a bench. */
export type PlayerRow = Facing | 'typing' | 'resting';

/** Order of the poses inside each row. */
export const POSES = ['idle', 'stepA', 'stepB'] as const;
export const PLAYER_SIZE = { w: 16, h: 24 };

const mirror = (rows: PixelMap): PixelMap => rows.map((r) => [...r].reverse().join(''));

const FRONT_LEGS = {
  idle: [
    '...ojjjoojjjo...',
    '...ojkjoojkjo...',
    '...ojkjoojkjo...',
    '...obbboobbbo...',
    '....ooo..ooo....',
  ],
  stepA: [
    '...ojjjoojjjo...',
    '...ojkjoojkjo...',
    '...obbboojkjo...',
    '....ooo.obbbo...',
    '.........ooo....',
  ],
};

const DOWN = [
  '....oooooooo....',
  '...ohhhhhhhho...',
  '..ohhHHhhhhhho..',
  '..ohHhhhhhhhho..',
  '.pohhhhhhhhhhop.',
  '.pphhshhhshhhpp.',
  '.pphsssssssshpp.',
  '.ppssessssesspp.',
  '.ppssessssesspp.',
  '..osrssssssrso..',
  '...osssssssso...',
  '....oooooooo....',
  '...ommmwwmmmo...',
  '..ommmmwwmmmmo..',
  '..ommmmmmmmmmo..',
  '..omnmmmmmmnmo..',
  '..omnmmmmmmnmo..',
  '..osnnnnnnnnso..',
  '...ojjjjjjjjo...',
];

const UP = [
  '....oooooooo....',
  '...ohhhhhhhho...',
  '..ohhHHhhhhhho..',
  '..ohHhhhhhhhho..',
  '.pohhhhhhhhhhop.',
  '.pphhhhhhhhhhpp.',
  '.pphhhhhhhhhhpp.',
  '.pphhhhhhhhhhpp.',
  '.pphhhhhhhhhhpp.',
  '..ohhhhhhhhhho..',
  '...ohhhhhhhho...',
  '....oooooooo....',
  '...ommmmmmmmo...',
  '..ommnnnnnnmmo..',
  '..ommmnnnnmmmo..',
  '..omnmmmmmmnmo..',
  '..omnmmmmmmnmo..',
  '..osnnnnnnnnso..',
  '...ojjjjjjjjo...',
];

/** Seen from behind with the left elbow out. The chair covers the legs. */
const TYPING_LEFT = [
  ...UP.slice(0, 15),
  '.ommnmmmmmmnmo..',
  '.osmnmmmmmmnmo..',
  '..oonnnnnnnnso..',
  '...ojjjjjjjjo...',
];

/** Faces right; the sprite is flipped to face left. */
const SIDE = [
  '....ooooooo.....',
  '...ohhhhhhho....',
  '..ohhHHhhhhho...',
  '..ohHhhhhhhho...',
  '..ohhhpphhhho...',
  '..ohhppppshho...',
  '..ohhppppssso...',
  '..ohhppppseso...',
  '..ohhppppseso...',
  '...ohhppsssro...',
  '....osssssso....',
  '.....oooooo.....',
  '....ommmmmmo....',
  '...ommmmmmmmo...',
  '...ommmnnmmmo...',
  '...ommmnnmmmo...',
  '...ommmnnmmmo...',
  '...onnnssnnno...',
  '....ojjjjjjo....',
];

const SIDE_LEGS = {
  idle: [
    '....ojjjjjjo....',
    '....ojjkkjjo....',
    '....ojjkkjjo....',
    '....obbbbbbo....',
    '.....oooooo.....',
  ],
  stepA: [
    '....ojjjjjjo....',
    '...ojjjookkko...',
    '...ojjo..okko...',
    '..obbbo..obbbo..',
    '...ooo....ooo...',
  ],
  stepB: [
    '....ojjjjjjo....',
    '....okkjjjjo....',
    '...okko.ojjo....',
    '...obbo.obbbo...',
    '....oo...ooo....',
  ],
};

/** Seen from the front on a bench: lower than standing, with the knees towards the viewer. */
const RESTING: PixelMap = [
  '................',
  '................',
  ...DOWN,
  '...ojkjoojkjo...',
  '...obbboobbbo...',
  '....ooo..ooo....',
];

export const PLAYER_FRAMES: Record<PlayerRow, readonly PixelMap[]> = {
  down: [
    [...DOWN, ...FRONT_LEGS.idle],
    [...DOWN, ...FRONT_LEGS.stepA],
    [...DOWN, ...mirror(FRONT_LEGS.stepA)],
  ],
  up: [
    [...UP, ...FRONT_LEGS.idle],
    [...UP, ...FRONT_LEGS.stepA],
    [...UP, ...mirror(FRONT_LEGS.stepA)],
  ],
  side: [
    [...SIDE, ...SIDE_LEGS.idle],
    [...SIDE, ...SIDE_LEGS.stepA],
    [...SIDE, ...SIDE_LEGS.stepB],
  ],
  typing: [
    [...UP, ...FRONT_LEGS.idle],
    [...TYPING_LEFT, ...FRONT_LEGS.idle],
    [...mirror(TYPING_LEFT), ...FRONT_LEGS.idle],
  ],
  resting: [RESTING, RESTING, RESTING],
};

export const CAT: PixelMap = [
  '....oo....oo......',
  '...occo..occo.....',
  '...occcoocccoooo..',
  '..occcccccccccccoo',
  '..ocoocCcooccCccCo',
  '..occcnnccccccCccC',
  '..owcwwwwcccccccco',
  '...owwwwccccccccco',
  '..occccCccCccCcco.',
  '...oooooooooooooo.',
];

export const DOG: PixelMap = [
  '...ooooooo............',
  '..occccccco...........',
  '.ohcccccchhoooooooo...',
  '.ohoocccoohccccccccoo.',
  '.ohcccccccohcccccccCco',
  '.oowwwoowwocccccccccCo',
  '..owwwwwwwoccccccCccco',
  '...owwwwwoccccccCccco.',
  '..oooooooccccccCccccoo',
  '.owwcccowwcccccwwcocco',
  '..oooooooooooooooooooo',
];
/** Honey-coloured, with dark ears. */
export const DOG_COLORS = { c: '#dba468', C: '#b87a48', h: '#8a5a3c' };

/** Awake and walking to the left. */
export const CAT_WALK: readonly PixelMap[] = [
  ['....ocoocoocooco..', '....oo.oo..oo.oo..'],
  ['...oco.ocooco.oco.', '...oo...oo.oo..oo.'],
].map((legs) => [
  '.o...o..........o.',
  'oco.oco........oco',
  'occoccco.......oco',
  'occccccooooooooCco',
  'oycccycoccCccCccco',
  'occnncccccCccCccco',
  '.owwwccccccccccco.',
  '..ooocccccCccCcco.',
  '....occcccccccco..',
  ...legs,
]);

export const CAT_SIT: PixelMap = [
  '.oo....oo......',
  'occo..occo.....',
  'occcoocCco.....',
  'occcccCcco.....',
  'ocycccyCco.....',
  'occcnnccco.....',
  '.ocwwwwco......',
  '..occccoo..oo..',
  '.occwwccco.oco.',
  '.ocwwwwcCco.oco',
  '.ocwwwwccCo.oco',
  '.occwwcccCooco.',
  '.owwowwcccccoo.',
  '..oo.ooooooo...',
];

/** Replaces the cat's fur colours for the grey kitten and the black cat in the street. */
export const KITTEN_COLORS = { c: '#aeb4cc', C: '#7f86a6' };
export const STRAY_COLORS = { c: '#5d5876', C: '#454060' };

export const WHITE_COLORS = { c: '#f4ead8', C: '#e3bd90' };

/** White shirt and green apron. */
export const BARISTA_COLORS = { h: '#3d2b3a', H: '#5d4354', p: '#3d2b3a', m: '#f4ead8', n: '#5fa777', w: '#5fa777' };

/** Uniform and cap of the railway. */
export const ATTENDANT_COLORS = { h: '#2f3b6c', H: '#4f6296', p: '#3d2b3a', m: '#4f6296', n: '#3a4a7c', w: '#f2c46a', j: '#2f3350', k: '#262a44' };

/** Cardigan and grey hair. */
export const BOOKSELLER_COLORS = { h: '#a7a2b4', H: '#cfcad9', p: '#a7a2b4', m: '#7c5a86', n: '#61456b', j: '#5b4a63', k: '#473a50' };
/** All in white. The cap is where others have hair. */
export const COOK_COLORS = { h: '#e3deea', H: '#ffffff', p: '#e3deea', m: '#f4f6fb', n: '#c6cbe0', w: '#d8585a' };

export const MUSICIAN_COLORS = { h: '#3d2b3a', H: '#5d4354', p: '#3d2b3a', m: '#7a9c6a', n: '#5f7f52', j: '#4f5a86', k: '#3c4670' };

/** In shirts, for the office. Hair colour also hides the headphones. */
export const COLLEAGUE_COLORS: readonly Record<string, string>[] = [
  { h: '#2f2b3d', H: '#4a4560', p: '#2f2b3d', m: '#e8eef8', n: '#b9c4dc', j: '#3a3f5c', k: '#2d3149' },
  { h: '#6b3f34', H: '#8f5a44', p: '#6b3f34', m: '#8fc0dc', n: '#6b9dbd', j: '#3a3f5c', k: '#2d3149' },
  { h: '#c9803f', H: '#e8a55c', p: '#c9803f', m: '#8f86c4', n: '#6f67a6', j: '#4a4560', k: '#3a3650' },
  { h: '#3d2b3a', H: '#5d4354', p: '#3d2b3a', m: '#f4b6b0', n: '#d68d8c', j: '#4a4560', k: '#3a3650' },
  { h: '#4a3038', H: '#6f4a4c', p: '#4a3038', m: '#f2d28a', n: '#d0a85f', j: '#3a3f5c', k: '#2d3149' },
  { h: '#a7a2b4', H: '#cfcad9', p: '#a7a2b4', m: '#5f8f8a', n: '#4a736f', j: '#3a3f5c', k: '#2d3149' },
  { h: '#2b2433', H: '#473d57', p: '#2b2433', m: '#b25f72', n: '#934a5c', j: '#3a3f5c', k: '#2d3149' },
  { h: '#8a4b3c', H: '#b06a4c', p: '#8a4b3c', m: '#8fd0b4', n: '#67a98d', j: '#4a4560', k: '#3a3650' },
];

/** The two friends in the back room of the café. */
export const FRIEND_COLORS: readonly Record<string, string>[] = [
  { h: '#3d2b3a', H: '#5d4354', p: '#3d2b3a', m: '#f2c46a', n: '#cf9a48', j: '#5b4a63', k: '#473a50' },
  { h: '#c9803f', H: '#e8a55c', p: '#c9803f', m: '#7fb0d0', n: '#5f8fb0', j: '#4f6296', k: '#3c4a78' },
];

/** Hair, hoodie and trousers of the people in the street. */
export const PASSERBY_COLORS: readonly Record<string, string>[] = [
  { h: '#2f2b3d', H: '#4a4560', m: '#5f8f8a', n: '#4a736f', p: '#2f2b3d', j: '#5b4a63', k: '#473a50' },
  { h: '#8a4b3c', H: '#b06a4c', m: '#d87d86', n: '#b25f72', p: '#8a4b3c', j: '#3f5878', k: '#324660' },
  { h: '#b9b4c6', H: '#d9d4e4', m: '#7f83bf', n: '#666aa3', p: '#b9b4c6', j: '#6a5c86', k: '#54486c' },
];

export const FISH: PixelMap = ['x.xx.', 'xxxxe', 'x.xx.'];
export const SPARKLE: PixelMap = ['..y..', '..y..', 'yywyy', '..y..', '..y..'];
export const ENVELOPE: PixelMap = [
  'xxxxxxxxxxx',
  'xwwwwwwwwwx',
  'xlwwwwwwwlx',
  'xwlwwwwwlwx',
  'xwwlwrwlwwx',
  'xwwwlllwwwx',
  'xwwwwwwwwwx',
  'xxxxxxxxxxx',
];
export const HEART: PixelMap = ['.xx.xx.', 'xxxxxxx', 'xxxxxxx', '.xxxxx.', '..xxx..', '...x...'];
export const CANDLE: PixelMap = ['.owo.', '.owo.', '.owo.', 'owwwo', '.ooo.'];
export const FLAME: PixelMap = ['.y..', '.yy.', 'yyy.', 'ywy.', '.y..'];
export const NOTE: PixelMap = ['..yyyy', '..yyyy', '..y..y', '..y..y', 'yyy.yy', 'yy..yy'];
export const SNORE: PixelMap = ['zzzz', '..z.', '.z..', 'zzzz'];
export const CUP: PixelMap = ['.w..w.', '..w..w', 'oooooo', 'owwwwo', 'occcco', 'occcco', '.owwo.', '.oooo.'];
export const BOWL: PixelMap = [
  '..w..w..w.',
  '...w..w...',
  'oooooooooo',
  'owyywCCywo',
  'oppppppppo',
  '.oppppppo.',
  '..oooooo..',
];
export const CAT_BOWL: PixelMap = ['..oooooo..', '.oCCcCCco.', 'ojjjjjjjjo', '.okkkkkko.', '..oooooo..'];
export const CAN: PixelMap = ['.oooo.', 'owwwwo', 'oxxxxo', 'oxwwxo', 'oxxxxo', 'oxxxxo', 'owwwwo', '.oooo.'];
/** Iced tea. */
export const TEA: PixelMap = ['oooooo', 'owwwwo', 'occcco', 'owccco', 'occwco', 'occcco', '.oooo.'];
/** A glass of chè, with ice on top. */
export const SWEETS: PixelMap = ['.owwo.', 'owwwwo', 'oCwCCo', 'oyyyyo', 'oCCCCo', 'owwwwo', '.oooo.'];
/** Grilled rice paper, folded. */
export const RICE_PAPER: PixelMap = ['..ooooo..', '.oyyCyyo.', 'oyCyyyCyo', 'oyyyCyyyo', '.ooooooo.'];
export const BUBBLE: PixelMap = [
  '.ooooooo.',
  'owwwwwwwo',
  'owjwjwjwo',
  'owwwwwwwo',
  '.ooowooo.',
  '...owo...',
  '....o....',
];
export const STEAM: PixelMap = ['.ww..', '..ww.', '.ww..', 'ww...', '.ww..'];
