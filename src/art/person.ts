import type { Worn } from '../outfit/Outfit';
import {
  PLAYER_FRAMES,
  PLAYER_SIZE,
  POSES,
  SPRITE_COLORS,
  type PersonStyle,
  type PixelMap,
  type PlayerRow,
} from './sprites';

export type Recolor = Readonly<Record<string, string>>;

export const PERSON_ROWS = Object.keys(PLAYER_FRAMES) as PlayerRow[];
export const PERSON_SHEET = { w: PLAYER_SIZE.w * POSES.length, h: PLAYER_SIZE.h * PERSON_ROWS.length };

export function drawMap(
  ctx: CanvasRenderingContext2D,
  map: PixelMap,
  left: number,
  top: number,
  colors: Recolor = SPRITE_COLORS,
): void {
  map.forEach((row, y) => {
    [...row].forEach((char, x) => {
      const color = colors[char];
      if (!color) return;
      ctx.fillStyle = color;
      ctx.fillRect(left + x, top + y, 1, 1);
    });
  });
}

/** Cat ears on the band of the headphones, over the top rows of the head. */
const EARS = {
  front: ['.opo......opo...', '.oppo....oppo...'],
  side: ['.....opo........', '....opppo.......'],
};

/** Rows that are laid over the picture, from a row counted from the top of the head. */
interface Overlay {
  from: number;
  front: PixelMap;
  back: PixelMap;
  side: PixelMap;
}
const OVERLAYS: Record<Exclude<PersonStyle, 'child'>, Overlay> = {
  long: {
    from: 9,
    front: ['.ohh........hho.', '.ohh........hho.', '.ohh........hho.', '.ohh........hho.', '..oo........oo..'],
    back: [
      '.ohhhhhhhhhhhho.',
      '.ohhhhhhhhhhhho.',
      '.ohhhhhhhhhhhho.',
      '.ohhhhhhhhhhhho.',
      '..ohhhhhhhhhho..',
      '...oooooooooo...',
    ],
    side: ['..ohhh..........', '..ohhh..........', '..ohhh..........', '..ohhh..........', '...ooo..........'],
  },
  cap: {
    from: 1,
    front: ['...ovvvvvvvvo...', '..ovvvvvvvvvvo..', '..ovvvvvvvvvvo..', '.oVVVVVVVVVVVVo.'],
    back: ['...ovvvvvvvvo...', '..ovvvvvvvvvvo..', '..ovvvvvvvvvvo..', '..oVVVVVVVVVVo..'],
    side: ['...ovvvvvvvo....', '..ovvvvvvvvvo...', '..ovvvvvvvvvo...', '..oVVVVVVVVVVVo.'],
  },
  scarf: {
    from: 12,
    front: ['...ovvvvvvvvo...', '.........vv.....', '.........vv.....', '.........VV.....'],
    back: ['...ovvvvvvvvo...'],
    side: ['....ovvvvvvo....', '....vv..........', '....VV..........'],
  },
};
/** Rows of the body and the legs that children don't have yet, counted from the top of the head. */
const GROWN_UP_ROWS = [14, 15, 16, 19];

/** One picture of a person with hair or clothes that differ from the player's. */
export function personFrame(row: PlayerRow, pose: number, style?: PersonStyle): PixelMap {
  const map = PLAYER_FRAMES[row][pose]!;
  if (!style) return map;
  // On a bench the head is lower in the picture.
  const head = map.findIndex((line) => /[^.]/.test(line));
  if (style === 'child') {
    const small = map.filter((_, y) => !GROWN_UP_ROWS.includes(y - head));
    return [...Array<string>(map.length - small.length).fill('.'.repeat(PLAYER_SIZE.w)), ...small];
  }
  const overlay = OVERLAYS[style];
  const rows = overlay[row === 'side' ? 'side' : row === 'up' || row === 'typing' ? 'back' : 'front'];
  return map.map((line, y) => {
    const over = rows[y - head - overlay.from];
    return over ? [...line].map((char, x) => (over[x] === '.' ? char : over[x])).join('') : line;
  });
}

/** One sheet: a row per PlayerRow, a column per pose. */
export function drawPerson(
  ctx: CanvasRenderingContext2D,
  recolor: Recolor = {},
  { ears = false, style }: { ears?: boolean; style?: PersonStyle | undefined } = {},
): void {
  const { w, h } = PLAYER_SIZE;
  const colors = { ...SPRITE_COLORS, ...recolor };
  PERSON_ROWS.forEach((name, row) => {
    POSES.forEach((_, col) => {
      const map = personFrame(name, col, style);
      drawMap(ctx, map, col * w, row * h, colors);
      if (!ears) return;
      // On a bench the head is lower in the picture.
      const head = map.findIndex((line) => /[^.]/.test(line));
      drawMap(ctx, name === 'side' ? EARS.side : EARS.front, col * w, row * h + head, colors);
    });
  });
}

export function drawPlayer(ctx: CanvasRenderingContext2D, { hair, shirt, headphones }: Worn): void {
  const recolor = {
    h: hair.color,
    H: hair.second,
    m: shirt.color,
    n: shirt.second,
    p: headphones.color,
  };
  ctx.clearRect(0, 0, PERSON_SHEET.w, PERSON_SHEET.h);
  drawPerson(ctx, recolor, { ears: headphones.ears });
}
