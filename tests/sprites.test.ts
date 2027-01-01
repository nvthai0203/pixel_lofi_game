import { describe, expect, it } from 'vitest';
import {
  BOWL,
  BUBBLE,
  CAN,
  CAT,
  CAT_BOWL,
  CAT_SIT,
  CAT_WALK,
  CUP,
  DOG,
  FISH,
  HEART,
  NOTE,
  PLAYER_FRAMES,
  PLAYER_SIZE,
  SNORE,
  SPARKLE,
  SPRITE_COLORS,
  STEAM,
  TEA,
} from '../src/art/sprites';

const maps = { BOWL, BUBBLE, CAN, CAT, CAT_BOWL, CAT_SIT, 'CAT_WALK 0': CAT_WALK[0]!, 'CAT_WALK 1': CAT_WALK[1]!, CUP, DOG, FISH, HEART, NOTE, SNORE, SPARKLE, STEAM, TEA };
const playerFrames = Object.entries(PLAYER_FRAMES).flatMap(([facing, frames]) =>
  frames.map((map, i) => [`${facing} ${i}`, map] as const),
);

describe('pixel maps', () => {
  it.each([...Object.entries(maps), ...playerFrames])('%s is a rectangle of known colours', (_, map) => {
    expect(new Set(map.map((row) => row.length)).size).toBe(1);
    const unknown = [...map.join('')].filter((c) => c !== '.' && !(c in SPRITE_COLORS));
    expect(unknown).toEqual([]);
  });

  it.each(playerFrames)('player frame %s has the sheet size', (_, map) => {
    expect([map[0]!.length, map.length]).toEqual([PLAYER_SIZE.w, PLAYER_SIZE.h]);
  });
});
