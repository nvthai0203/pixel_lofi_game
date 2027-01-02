import type { Recolor } from './person';
import type { Tape } from '../tapes/tapeKinds';
import type { PixelMap } from './sprites';

/** a: shell, l: label, w: writing and reels. */
export const CASSETTE: PixelMap = [
  '.ooooooooooo.',
  'oaaaaaaaaaaao',
  'oalllllllllao',
  'oalwwwwwwwlao',
  'oaloowwwoolao',
  'oaloowwwoolao',
  'oalllllllllao',
  'oaaoaaaaaoaao',
  '.ooooooooooo.',
];
export const cassetteColors = ({ colors }: Tape): Recolor => ({ o: '#2b1d33', a: colors.shell, l: colors.label, w: '#fff4e0' });
