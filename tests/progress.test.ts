import { beforeEach, describe, expect, it } from 'vitest';
import { FocusTimer } from '../src/focus/FocusTimer';
import { bindProgress, STORAGE_KEY } from '../src/focus/progress';

const MINUTE = 60_000;
let clock = 0;
let items: Map<string, string>;
const storage = {
  getItem: (key: string) => items.get(key) ?? null,
  setItem: (key: string, value: string) => void items.set(key, value),
};

/** A freshly opened page. */
const openPage = (getStorage = () => storage) => {
  const timer = new FocusTimer(() => clock);
  return { timer, progress: bindProgress(timer, getStorage) };
};
const finishSession = (timer: FocusTimer) => {
  timer.toggle();
  clock += 25 * MINUTE;
  timer.tick();
};

beforeEach(() => {
  clock = 1_000_000;
  items = new Map();
});

describe('bindProgress', () => {
  it('starts at zero', () => {
    expect(openPage().timer.state.completed).toBe(0);
  });

  it('keeps counting after the page is reloaded', () => {
    finishSession(openPage().timer);
    const { timer } = openPage();
    expect(timer.state.completed).toBe(1);
    finishSession(timer);
    expect(openPage().timer.state.completed).toBe(2);
  });

  it('does not save a dropped session', () => {
    const { timer } = openPage();
    timer.toggle();
    timer.reset();
    expect(openPage().timer.state.completed).toBe(0);
  });

  it.each(['abc', '-3', '1.5', '', 'Infinity'])('ignores the damaged value "%s"', (value) => {
    items.set(STORAGE_KEY, value);
    expect(openPage().timer.state.completed).toBe(0);
  });

  it('still counts when the browser blocks storage', () => {
    const { timer } = openPage(() => {
      throw new Error('SecurityError');
    });
    finishSession(timer);
    expect(timer.state.completed).toBe(1);
  });

  it('adds up sessions from two tabs', () => {
    const first = openPage();
    const second = openPage();
    finishSession(first.timer);
    second.progress.reload();
    finishSession(second.timer);
    expect(openPage().timer.state.completed).toBe(2);
  });
});
