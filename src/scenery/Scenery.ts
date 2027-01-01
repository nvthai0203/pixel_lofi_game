import { lookAt, rainsAt, type Look } from './look';

export const TIMES = { auto: null, dawn: 6.2, day: 11, dusk: 17.4, night: 22 } as const;
export const WEATHERS = ['auto', 'rain', 'clear'] as const;
export type TimeChoice = keyof typeof TIMES;
export type WeatherChoice = (typeof WEATHERS)[number];

/** What is remembered between visits. */
export interface SceneryChoice {
  time: TimeChoice;
  weather: WeatherChoice;
}

/** The sky moves on in steps of this many hours, because every step repaints the place. */
const STEP_HOURS = 1 / 12;

/** Decides on the time of day and the weather: from the clock, unless the player chose something. */
export class Scenery {
  private current: SceneryChoice = { time: 'auto', weather: 'auto' };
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
    const { weather } = this.current;
    const raining = weather === 'auto' ? this.rainHeard() || rainsAt(date) : weather === 'rain';
    if (this.last?.hour !== hour || this.last.raining !== raining) this.last = lookAt(hour, raining);
    return this.last;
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
