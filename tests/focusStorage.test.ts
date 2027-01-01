import { beforeEach, describe, expect, it } from 'vitest';
import { bindFocusStorage, COMPLETED_KEY, HISTORY_KEY, SESSION_KEY } from '../src/focus/focusStorage';
import { FocusTimer } from '../src/focus/FocusTimer';
import { dayKey } from '../src/focus/history';

const MINUTE = 60_000;
let clock = 0;
let items: Map<string, string>;
const storage = {
  getItem: (key: string) => items.get(key) ?? null,
  setItem: (key: string, value: string) => void items.set(key, value),
};

/** A freshly opened page, before its first tick. */
const openPage = (getStorage = () => storage) => {
  const timer = new FocusTimer(() => clock);
  const { sync } = bindFocusStorage(timer, getStorage);
  const update = () => {
    sync();
    timer.tick();
  };
  return { timer, sync, update };
};
type Page = ReturnType<typeof openPage>;
const pass = (ms: number, ...pages: Page[]) => {
  clock += ms;
  for (const page of pages) page.update();
};
const finishSession = (page: Page) => {
  page.timer.toggle();
  pass(25 * MINUTE, page);
};

const DAY = 24 * 60 * MINUTE;
/** Both totals, which must always agree. */
const expectSessions = (page: Page, sessions: number) => {
  const { completed, history } = page.timer.state;
  expect(completed).toBe(sessions);
  expect(Object.values(history).reduce((sum, day) => sum + day.sessions, 0)).toBe(sessions);
};

beforeEach(() => {
  clock = 1_000_000;
  items = new Map();
});

describe('number of finished sessions', () => {
  it('starts at zero', () => {
    expect(openPage().timer.state.completed).toBe(0);
  });

  it('keeps counting after the page is reloaded', () => {
    finishSession(openPage());
    const page = openPage();
    expect(page.timer.state.completed).toBe(1);
    finishSession(page);
    expect(openPage().timer.state.completed).toBe(2);
  });

  it('does not include a dropped session', () => {
    const { timer } = openPage();
    timer.toggle();
    timer.reset();
    expect(openPage().timer.state).toMatchObject({ phase: 'idle', completed: 0 });
  });

  it.each(['abc', '-3', '1.5', '', 'Infinity'])('ignores the damaged value "%s"', (value) => {
    items.set(COMPLETED_KEY, value);
    expect(openPage().timer.state.completed).toBe(0);
  });
});

describe('history', () => {
  it('is kept per day across reloads', () => {
    clock = new Date(2027, 0, 1, 12).getTime();
    finishSession(openPage());
    finishSession(openPage());
    clock += DAY;
    const page = openPage();
    page.update();
    page.timer.choosePreset(2);
    page.timer.toggle();
    pass(50 * MINUTE, page);
    expect(openPage().timer.state.history).toEqual({
      '2027-01-01': { sessions: 2, minutes: 50 },
      '2027-01-02': { sessions: 1, minutes: 50 },
    });
  });

  it('puts a session that ended while the page was closed on the day it ended', () => {
    clock = new Date(2027, 0, 1, 23, 50).getTime();
    openPage().timer.toggle();
    clock += 3 * DAY;
    const page = openPage();
    page.update();
    expect(page.timer.state.history).toEqual({ '2027-01-02': { sessions: 1, minutes: 25 } });
  });

  it('starts empty next to an older count', () => {
    items.set(COMPLETED_KEY, '12');
    const page = openPage();
    expect(page.timer.state).toMatchObject({ completed: 12, history: {} });
    finishSession(page);
    expect(openPage().timer.state).toMatchObject({
      completed: 13,
      history: { [dayKey(new Date(clock))]: { sessions: 1, minutes: 25 } },
    });
  });

  it('survives damage', () => {
    items.set(HISTORY_KEY, '{"2027-01-01":[1,');
    expect(openPage().timer.state.history).toEqual({});
  });
});

describe('session under way', () => {
  it('goes on after a reload', () => {
    const page = openPage();
    page.timer.choosePreset(2);
    page.timer.toggle();
    pass(10 * MINUTE, page);
    pass(MINUTE);
    expect(openPage().timer.state).toMatchObject({
      phase: 'focus',
      running: true,
      preset: 2,
      remainingMs: 39 * MINUTE,
    });
  });

  it('stays paused after a reload', () => {
    const page = openPage();
    page.timer.toggle();
    pass(10 * MINUTE, page);
    page.timer.toggle();
    pass(8 * 60 * MINUTE);
    const next = openPage();
    next.update();
    expect(next.timer.state).toMatchObject({ phase: 'focus', running: false, remainingMs: 15 * MINUTE });
    next.timer.toggle();
    expect(openPage().timer.state).toMatchObject({ running: true, remainingMs: 15 * MINUTE });
  });

  it('goes on with the break after a reload', () => {
    const page = openPage();
    finishSession(page);
    pass(2 * MINUTE);
    expect(openPage().timer.state).toMatchObject({ phase: 'break', running: true, remainingMs: 3 * MINUTE });
  });

  it('is finished once when it ran out while the page was closed', () => {
    openPage().timer.toggle();
    pass(26 * MINUTE);
    openPage().update();
    const page = openPage();
    page.update();
    expect(page.timer.state).toMatchObject({ phase: 'break', remainingMs: 4 * MINUTE, completed: 1 });
  });

  it('is never longer than a full one after the clock was set back', () => {
    openPage().timer.toggle();
    clock -= 60 * MINUTE;
    expect(openPage().timer.state).toMatchObject({ phase: 'focus', remainingMs: 25 * MINUTE });
  });

  it.each([
    'abc',
    'null',
    '[]',
    '{"phase":"nap","preset":1,"endsAt":null,"pausedMs":0}',
    '{"phase":"focus","preset":9,"endsAt":null,"pausedMs":5}',
    '{"phase":"focus","preset":3,"endsAt":null,"pausedMs":5}',
    '{"phase":"focus","preset":3,"custom":{"focusMinutes":1,"breakMinutes":5},"endsAt":null,"pausedMs":5}',
    '{"phase":"focus","preset":0.5,"endsAt":null,"pausedMs":5}',
    '{"phase":"focus","preset":1,"endsAt":"soon","pausedMs":0}',
    '{"phase":"break","preset":1,"endsAt":null,"pausedMs":0}',
  ])('is ignored when damaged: %s', (value) => {
    items.set(SESSION_KEY, value);
    items.set(COMPLETED_KEY, '3');
    expect(openPage().timer.state).toMatchObject({
      phase: 'idle',
      running: false,
      remainingMs: 25 * MINUTE,
      completed: 3,
    });
  });
});

describe('blocked or full storage', () => {
  it.each([
    [
      'blocked',
      () => {
        throw new Error('SecurityError');
      },
    ],
    [
      'full',
      () => ({
        getItem: () => null,
        setItem: () => {
          throw new Error('QuotaExceededError');
        },
      }),
    ],
  ])('still runs and counts when %s', (_name, getStorage) => {
    const page = openPage(getStorage);
    page.timer.toggle();
    pass(MINUTE, page);
    expect(page.timer.state).toMatchObject({ phase: 'focus', remainingMs: 24 * MINUTE });
    pass(24 * MINUTE, page);
    pass(MINUTE, page);
    expect(page.timer.state).toMatchObject({ phase: 'break', completed: 1 });
  });
});

describe('two tabs', () => {
  it('share one timer', () => {
    const [a, b] = [openPage(), openPage()];
    a.timer.toggle();
    pass(MINUTE, a, b);
    expect(b.timer.state).toMatchObject({ phase: 'focus', remainingMs: 24 * MINUTE });
    b.timer.toggle();
    pass(MINUTE, a, b);
    expect(a.timer.state).toMatchObject({ running: false, remainingMs: 24 * MINUTE });
  });

  it('count a shared session once', () => {
    const [a, b] = [openPage(), openPage()];
    a.timer.toggle();
    pass(25 * MINUTE, b, a);
    pass(MINUTE, a, b);
    for (const page of [a, b, openPage()]) expectSessions(page, 1);
  });

  it('count it once when both finish it before seeing the other', () => {
    const [a, b] = [openPage(), openPage()];
    a.timer.toggle();
    b.update();
    clock += 25 * MINUTE;
    a.timer.tick();
    b.timer.tick();
    pass(MINUTE, a, b);
    for (const page of [a, b, openPage()]) expectSessions(page, 1);
  });

  it('count it once when one looks while the other is still saving', () => {
    const [a, b] = [openPage(), openPage()];
    a.timer.toggle();
    b.update();
    const { setItem } = storage;
    storage.setItem = (key, value) => {
      setItem(key, value);
      b.update();
    };
    try {
      pass(25 * MINUTE, a);
    } finally {
      storage.setItem = setItem;
    }
    pass(MINUTE, a, b);
    for (const page of [a, b, openPage()]) expectSessions(page, 1);
  });

  it('count it once when one is saving while the other looks', () => {
    const a = openPage();
    let interrupt = () => {};
    const b = openPage(() => ({
      ...storage,
      getItem: (key) => {
        const value = storage.getItem(key);
        interrupt();
        return value;
      },
    }));
    a.timer.toggle();
    b.update();
    clock += 25 * MINUTE;
    interrupt = () => a.update();
    b.update();
    pass(MINUTE, a, b);
    for (const page of [a, b, openPage()]) expectSessions(page, 1);
  });

  it('add up sessions done one after the other', () => {
    const [a, b] = [openPage(), openPage()];
    finishSession(a);
    // The second tab was asleep the whole time.
    pass(60 * MINUTE, b);
    finishSession(b);
    expectSessions(openPage(), 2);
  });
});
