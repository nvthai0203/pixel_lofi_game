import type { Point } from '../world/geometry';

/** Where the player is being sent by something outside the picture, such as the stick for the thumb. */
export interface Steering {
  /** Null while it is let go. */
  direction: Point | null;
}

/** Part of the way to the edge within which the stick does nothing. */
const DEAD_ZONE = 0.22;

/** Reads a stick that was pushed by `push` pixels from its middle. */
export function readStick(push: Point, radius: number): { knob: Point; direction: Point | null } {
  const far = Math.hypot(push.x, push.y);
  const scale = far > radius ? radius / far : 1;
  return {
    knob: { x: push.x * scale, y: push.y * scale },
    direction: far < radius * DEAD_ZONE ? null : { x: push.x / far, y: push.y / far },
  };
}
