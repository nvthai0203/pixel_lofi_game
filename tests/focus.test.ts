import { beforeEach, describe, expect, it } from 'vitest';
import { DEFAULT_PRESET, FocusTimer, formatTime } from '../src/focus/FocusTimer';

const MINUTE = 60_000;
let clock = 0;
let timer: FocusTimer;

const advance = (ms: number) => {
  clock += ms;
  timer.tick();
};

beforeEach(() => {
  clock = 1_000_000;
  timer = new FocusTimer(() => clock);
});

describe('FocusTimer', () => {
  it('waits at the full length until started', () => {
    advance(5 * MINUTE);
    expect(timer.state).toMatchObject({ phase: 'idle', running: false, remainingMs: 25 * MINUTE });
  });

  it('goes from focus to break to idle', () => {
    timer.toggle();
    advance(25 * MINUTE - 1);
    expect(timer.state).toMatchObject({ phase: 'focus', running: true, remainingMs: 1, completed: 0 });
    advance(1);
    expect(timer.state).toMatchObject({ phase: 'break', running: true, remainingMs: 5 * MINUTE, completed: 1 });
    advance(5 * MINUTE);
    expect(timer.state).toMatchObject({ phase: 'idle', running: false, completed: 1 });
  });

  it('does not lose time while paused', () => {
    timer.toggle();
    advance(10 * MINUTE);
    timer.toggle();
    advance(60 * MINUTE);
    expect(timer.state).toMatchObject({ phase: 'focus', running: false, remainingMs: 15 * MINUTE });
    timer.toggle();
    advance(MINUTE);
    expect(timer.state).toMatchObject({ phase: 'focus', running: true, remainingMs: 14 * MINUTE });
  });

  it('takes a late tick off the break', () => {
    timer.toggle();
    advance(26 * MINUTE);
    expect(timer.state).toMatchObject({ phase: 'break', remainingMs: 4 * MINUTE });
  });

  it('ends up idle after sleeping through everything', () => {
    timer.toggle();
    advance(8 * 60 * MINUTE);
    expect(timer.state).toMatchObject({ phase: 'idle', running: false, completed: 1 });
  });

  it('does not count a dropped session', () => {
    timer.toggle();
    advance(24 * MINUTE);
    timer.reset();
    advance(10 * MINUTE);
    expect(timer.state).toMatchObject({ phase: 'idle', completed: 0, remainingMs: 25 * MINUTE });
  });

  it('can start the next session during the break', () => {
    timer.toggle();
    advance(26 * MINUTE);
    timer.toggle();
    expect(timer.state).toMatchObject({ phase: 'focus', running: true, remainingMs: 25 * MINUTE });
  });

  it('changes length only while idle', () => {
    timer.choosePreset(2);
    timer.toggle();
    expect(timer.state.remainingMs).toBe(50 * MINUTE);
    timer.choosePreset(DEFAULT_PRESET);
    expect(timer.state.preset).toBe(2);
    timer.reset();
    timer.choosePreset(99);
    expect(timer.state.preset).toBe(2);
  });
});

describe('formatTime', () => {
  it.each([
    [25 * MINUTE, '25:00'],
    [25 * MINUTE - 1, '25:00'],
    [59_000, '00:59'],
    [1, '00:01'],
    [0, '00:00'],
  ])('%i ms is %s', (ms, text) => {
    expect(formatTime(ms)).toBe(text);
  });
});
