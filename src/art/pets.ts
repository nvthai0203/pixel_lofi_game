import { box, INK, type Painter } from './room';

/** A bag of cat food with a fish on it. */
export const paintCatFood: Painter = (px, w, h) => {
  box(px, 1, 3, w - 2, h - 3, '#4f8f8a', '#8fc4b8');
  px(INK, 2, 0, w - 4, 4);
  px('#f2c46a', 3, 1, w - 6, 2);
  px('#fff4e0', 4, 9, w - 8, 8);
  px('#f2a06a', 6, 11, 6, 4);
  px('#f2a06a', 5, 12, 1, 2);
  px('#f2a06a', 12, 12, 1, 2);
  px('#f2a06a', 13, 11, 1, 4);
  px(INK, 7, 12, 1, 1);
  px('#3b6f6c', 4, h - 4, w - 8, 1);
};
