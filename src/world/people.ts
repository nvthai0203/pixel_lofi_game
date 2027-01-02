import type { Point, Rect } from './geometry';

/** Someone who is always at the same place. */
export interface Bystander {
  texture: string;
  /** The point between the feet. */
  at: Point;
  /** A frame of the person sheet, or 'typing' for someone who works. */
  pose: 'down-idle' | 'up-idle' | 'side-idle' | 'resting-idle' | 'typing';
  /** Looks to the left instead of the right. */
  left?: true;
  /** Nobody can walk between this line and the feet. Left out where a chair or a table is in the way already. */
  blocksFrom?: number;
  /** Has a suitcase on the left. */
  luggage?: true;
}

/** Someone who walks from one stop to the next, around the furniture, and stays there for a moment. */
export interface Wanderer {
  texture: string;
  /** In pixels per second. */
  speed: number;
  stops: readonly { at: Point; facing: 'down' | 'up' | 'left' | 'right' }[];
}

export function bystanderAreas(people: readonly Bystander[]): Rect[] {
  return people.flatMap(({ at, blocksFrom, luggage }) =>
    blocksFrom === undefined
      ? []
      : [{ x: at.x - (luggage ? 14 : 6), y: blocksFrom, w: luggage ? 20 : 12, h: at.y + 1 - blocksFrom }],
  );
}
