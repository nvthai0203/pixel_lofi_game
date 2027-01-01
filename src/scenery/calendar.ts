export type Season = 'spring' | 'summer' | 'autumn' | 'winter';
export type Holiday = 'tet' | 'christmas';

/** What the world is dressed up for. */
export interface TimeOfYear {
  season: Season;
  holiday: Holiday | null;
}

/** By the Vietnamese calendar, in which spring begins in February. */
const SEASONS = [
  'winter', 'spring', 'spring', 'spring', 'summer', 'summer',
  'summer', 'autumn', 'autumn', 'autumn', 'winter', 'winter',
] as const satisfies readonly Season[];

/**
 * First day of the lunar year in Vietnam, as [month, day], from 2027 on: the day of the new moon
 * in Hanoi. The calendars built into browsers are for China, and off by a day in some years.
 */
const TET_FROM = 2027;
const TET: readonly (readonly [month: number, day: number])[] = [
  [2, 6], [1, 26], [2, 13], [2, 2], [1, 23], [2, 11], [1, 31],
  [2, 19], [2, 8], [1, 28], [2, 15], [2, 4], [1, 24], [2, 12],
];
/** Decorations go up this many days before, and stay for the first week. */
const TET_BEFORE = 10;
const TET_AFTER = 7;

function holidayAt(date: Date): Holiday | null {
  const [year, month, day] = [date.getFullYear(), date.getMonth() + 1, date.getDate()];
  if ((month === 12 && day >= 10) || (month === 1 && day <= 5)) return 'christmas';
  const tet = TET[year - TET_FROM];
  if (!tet) return null;
  const days = (Date.UTC(year, month - 1, day) - Date.UTC(year, tet[0] - 1, tet[1])) / 86_400_000;
  return days >= -TET_BEFORE && days < TET_AFTER ? 'tet' : null;
}

export function timeOfYear(date: Date): TimeOfYear {
  const holiday = holidayAt(date);
  // Tết is the feast of spring, even when it comes in January.
  return { season: holiday === 'tet' ? 'spring' : SEASONS[date.getMonth()]!, holiday };
}
