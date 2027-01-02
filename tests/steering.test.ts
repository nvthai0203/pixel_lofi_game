import { describe, expect, it } from 'vitest';
import { readStick } from '../src/controls/steering';
import { scriptOf } from '../src/offline/update';

describe('readStick', () => {
  it('ignores a thumb that only rests on it', () => {
    expect(readStick({ x: 0, y: 0 }, 40).direction).toBeNull();
    expect(readStick({ x: 5, y: -4 }, 40).direction).toBeNull();
  });

  it('points where the thumb is, at full length', () => {
    expect(readStick({ x: 20, y: 0 }, 40)).toEqual({ knob: { x: 20, y: 0 }, direction: { x: 1, y: 0 } });
  });

  it('keeps the knob inside when the thumb slides off', () => {
    const { knob, direction } = readStick({ x: 30, y: -400 }, 40);
    expect(Math.hypot(knob.x, knob.y)).toBeCloseTo(40);
    expect(Math.hypot(direction!.x, direction!.y)).toBeCloseTo(1);
    expect(direction!.y).toBeLessThan(-0.99);
  });
});

describe('scriptOf', () => {
  it('finds the script of a built page', () => {
    const page = '<head><script type="module" crossorigin src="./assets/index-Ab1.js"></script></head>';
    expect(scriptOf(page)).toBe('./assets/index-Ab1.js');
    expect(scriptOf('<p>404</p>')).toBeNull();
  });
});
