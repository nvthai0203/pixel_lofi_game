import { describe, expect, it } from 'vitest';
import { addSession, dayKey, formatHistory, lastDays, parseHistory, streak, type History } from '../src/focus/history';
import { formatMinutes } from '../src/ui/statsPanel';

const noon = (month: number, day: number, year = 2027) => new Date(year, month - 1, day, 12);
const on = (...dates: Date[]) => dates.reduce<History>((h, d) => addSession(h, d.getTime(), 25), {});

describe('addSession', () => {
  it('adds up per local day and leaves the old history alone', () => {
    const before = on(noon(1, 1));
    const late = new Date(2027, 0, 1, 23, 59).getTime();
    const after = addSession(before, late, 50);
    expect(after).toEqual({ '2027-01-01': { sessions: 2, minutes: 75 } });
    expect(before).toEqual({ '2027-01-01': { sessions: 1, minutes: 25 } });
    expect(addSession(after, late + 60_000, 15)['2027-01-02']).toEqual({ sessions: 1, minutes: 15 });
  });
});

describe('lastDays', () => {
  it('ends today and fills the gaps, also across a year', () => {
    const week = lastDays(on(noon(1, 2), noon(12, 30, 2026), noon(12, 1, 2026)), noon(1, 2), 7);
    expect(week.map((d) => [dayKey(d.date), d.minutes])).toEqual([
      ['2026-12-27', 0],
      ['2026-12-28', 0],
      ['2026-12-29', 0],
      ['2026-12-30', 25],
      ['2026-12-31', 0],
      ['2027-01-01', 0],
      ['2027-01-02', 25],
    ]);
  });

  it('has every day of a year once, whenever clocks change', () => {
    for (const hour of [0, 1, 2, 23]) {
      const keys = lastDays({}, new Date(2027, 11, 31, hour, 30), 365).map((d) => dayKey(d.date));
      expect(new Set(keys).size).toBe(365);
      expect(keys[0]).toBe('2027-01-01');
    }
  });
});

describe('streak', () => {
  it.each([
    ['nothing yet', [], 0],
    ['only today', [noon(3, 3)], 1],
    ['up to today', [noon(3, 1), noon(3, 2), noon(3, 3)], 3],
    ['up to yesterday, today still to come', [noon(3, 1), noon(3, 2)], 2],
    ['broken the day before yesterday', [noon(2, 28), noon(3, 1)], 0],
    ['with a gap', [noon(2, 27), noon(3, 2), noon(3, 3)], 2],
  ])('%s', (_name, dates, days) => {
    expect(streak(on(...dates), noon(3, 3))).toBe(days);
  });
});

describe('storage format', () => {
  it('survives a round trip', () => {
    const history = on(noon(1, 1), noon(1, 1), noon(1, 2));
    expect(parseHistory(formatHistory(history))).toEqual(history);
  });

  it.each([null, '', 'abc', '7', 'null', '[]', '[[1,2]]', '{"today":[1,25]}', '{"2027-01-01":5}'])(
    'is empty for %s',
    (text) => expect(parseHistory(text)).toEqual({}),
  );

  it('keeps the good days next to damaged ones', () => {
    const text = '{"2027-01-01":[1,25],"2027-01-02":[-1,25],"2027-01-03":["2",25],"2027-01-04":[1]}';
    expect(parseHistory(text)).toEqual({ '2027-01-01': { sessions: 1, minutes: 25 } });
  });
});

it.each([
  [0, '0 phút'],
  [50, '50 phút'],
  [60, '1 giờ'],
  [135, '2 giờ 15 phút'],
])('formats %i minutes', (minutes, text) => {
  expect(formatMinutes(minutes)).toBe(text);
});
