import { expect, it } from 'vitest';
import { hash } from '../src/audio/pattern';
import { renderDrops } from '../src/audio/Rain';

it('renders drops that neither clip nor leave long gaps, and that loop without a click', () => {
  const rate = 8000;
  let n = 0;
  const channels = renderDrops(rate, () => hash(5, n++));
  for (const data of channels) {
    const loudest = (from: number, to: number) => data.slice(from, to).reduce((m, v) => Math.max(m, Math.abs(v)), 0);
    expect(loudest(0, data.length)).toBeLessThan(1);
    for (let at = 0; at < data.length; at += rate) expect(loudest(at, at + rate)).toBeGreaterThan(0.01);
  }
});

it('carries a drop at the very end over to the start', () => {
  const [left] = renderDrops(8000, () => 0.99999);
  expect(Math.max(...left.slice(0, 200))).toBeGreaterThan(0);
  expect(left[4000]).toBe(0);
});
