import { distance, type Point, type Rect } from './geometry';

export interface Interactable<Id extends string = string> {
  id: Id;
  /** Floor position the player has to be near. */
  anchor: Point;
  /** Area that reacts to a click or tap. */
  hitArea: Rect;
  /** Costs coins: the first tap only walks there, so that the price is seen before paying. */
  paid?: true;
}

export const INTERACT_RANGE = 24;

export function nearestInteractable<Id extends string>(
  from: Point,
  items: readonly Interactable<Id>[],
  range = INTERACT_RANGE,
): Interactable<Id> | null {
  let best: Interactable<Id> | null = null;
  let bestDistance = range;
  for (const item of items) {
    const d = distance(from, item.anchor);
    if (d <= bestDistance) {
      best = item;
      bestDistance = d;
    }
  }
  return best;
}
