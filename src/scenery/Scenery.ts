import { timeOfYear, type TimeOfYear } from './calendar';
import { isNight, lookAt, marketIsOpen, powerFailsAt, rainsAt, type Look, type Surroundings } from './look';

export const TIMES = { auto: null, dawn: 6.2, day: 11, dusk: 17.4, night: 22 } as const;
export const WEATHERS = ['auto', 'rain', 'snow', 'clear'] as const;
export const SEASONS = {
  auto: null,
  spring: { season: 'spring', holiday: null },
  summer: { season: 'summer', holiday: null },
  autumn: { season: 'autumn', holiday: null },
  winter: { season: 'winter', holiday: null },
  tet: { season: 'spring', holiday: 'tet' },
  christmas: { season: 'winter', holiday: 'christmas' },
} as const satisfies Record<string, TimeOfYear | null>;
/** When the night market is open: in the evenings of the weekend, or every evening. */
export const MARKETS = ['auto', 'always'] as const;
/** Whether the power fails on some wet nights, right now, or never. */
export const POWERS = ['auto', 'out', 'never'] as const;
export type TimeChoice = keyof typeof TIMES;
export type WeatherChoice = (typeof WEATHERS)[number];
export type MarketChoice = (typeof MARKETS)[number];
export type PowerChoice = (typeof POWERS)[number];
export type SeasonChoice = keyof typeof SEASONS;

/** What is remembered between visits. */
export interface SceneryChoice {
  time: TimeChoice;
  weather: WeatherChoice;
  season: SeasonChoice;
  market: MarketChoice;
  power: PowerChoice;
}

/** The sky moves on in steps of this many hours, because every step repaints the place. */
const STEP_HOURS = 1 / 12;

const WEEKEND: readonly number[] = [6, 0];

/** Decides on the time of day, the weather and the season: from the clock, unless the player chose something. */
export class Scenery {
  private current: SceneryChoice = { time: 'auto', weather: 'auto', season: 'auto', market: 'auto', power: 'auto' };
  private last: Look | null = null;
  private readonly now: () => Date;
  private readonly rainHeard: () => boolean;
  private readonly listeners = new Set<(choice: SceneryChoice) => void>();

  /** While `rainHeard`, it also rains in the game, unless the player wants it dry. */
  constructor(rainHeard: () => boolean, now = () => new Date()) {
    this.rainHeard = rainHeard;
    this.now = now;
  }

  get choice(): SceneryChoice {
    return this.current;
  }

  /** Stays the same object until something changes. */
  get look(): Look {
    const date = this.now();
    const hours = date.getHours() + date.getMinutes() / 60;
    const hour = TIMES[this.current.time] ?? Math.floor(hours / STEP_HOURS + 1e-6) * STEP_HOURS;
    const weather = this.surroundings(date);
    const around = { ...weather, blackout: this.powerIsOut(date, hour, weather) };
    const { last } = this;
    const same =
      last?.hour === hour &&
      last.raining === around.raining &&
      last.snowing === around.snowing &&
      last.season === around.season &&
      last.holiday === around.holiday &&
      last.market === marketIsOpen(hour, around.marketDay) &&
      last.blackout === around.blackout;
    return same ? last : (this.last = lookAt(hour, around));
  }

  private powerIsOut(date: Date, hour: number, { raining, snowing }: Surroundings): boolean {
    const { power } = this.current;
    if (power !== 'auto') return power === 'out';
    return (raining || snowing) && isNight(hour) && powerFailsAt(date);
  }

  private surroundings(date: Date): Surroundings {
    const { weather } = this.current;
    const marketDay = this.current.market === 'always' || WEEKEND.includes(date.getDay());
    const year = { ...(SEASONS[this.current.season] ?? timeOfYear(date)), marketDay };
    // Snow makes any place look like winter.
    if (weather === 'snow') return { ...year, season: 'winter', raining: false, snowing: true };
    if (weather !== 'auto') return { ...year, raining: weather === 'rain', snowing: false };
    const raining = this.rainHeard() || (year.season !== 'winter' && rainsAt(date));
    return { ...year, raining, snowing: !raining && year.season === 'winter' && rainsAt(date) };
  }

  choose(choice: Partial<SceneryChoice>): void {
    this.current = { ...this.current, ...choice };
    for (const listener of this.listeners) listener(this.current);
  }

  /** Calls the listener now and after every choice. Returns a function that unsubscribes. */
  subscribe(listener: (choice: SceneryChoice) => void): () => void {
    this.listeners.add(listener);
    listener(this.current);
    return () => this.listeners.delete(listener);
  }
}
