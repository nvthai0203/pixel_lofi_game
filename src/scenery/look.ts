import type { TimeOfYear } from './calendar';

export type Rgb = readonly [number, number, number];

/** How the world looks at one moment: everything that follows from the time and the weather. */
export interface Look extends TimeOfYear {
  /** 0..24 */
  hour: number;
  raining: boolean;
  snowing: boolean;
  /** The night market is open. */
  market: boolean;
  /** The power is out in the whole city. */
  blackout: boolean;
  /** Daylight: 0 at night, 1 from after sunrise until before sunset. */
  light: number;
  /** How much lamps and lit windows stand out, 0..1. Those on the mains need mains() instead. */
  lamps: number;
  /** From the top down. Only matters as far as there is daylight, like all colours below. */
  sky: readonly [string, string, string, string];
  /** Towers on the horizon. */
  far: string;
  near: string;
  clouds: string;
  /** What the street and the rooms are multiplied by, 0..1 per channel. */
  outdoor: Rgb;
  indoor: Rgb;
  /** Extra light around the windows. */
  window: Rgb;
  /** Sunshine on the floor, 0..1, and its colour. */
  sunshine: number;
  sunColor: string;
}

type Scene = Omit<Look, 'hour' | 'raining' | 'snowing' | 'market' | 'blackout' | keyof TimeOfYear>;
/** What is up to the day rather than the hour. */
export type Surroundings = TimeOfYear & Pick<Look, 'raining' | 'snowing'> & { marketDay?: boolean; blackout?: boolean };

const DAWN: Scene = {
  light: 1,
  lamps: 0.45,
  sky: ['#7787cc', '#b09ad4', '#f2b0bd', '#ffd9b0'],
  far: '#a394c6',
  near: '#7a74ae',
  clouds: '#ffdfe0',
  outdoor: [0.94, 0.84, 0.9],
  indoor: [0.8, 0.72, 0.78],
  window: [0.46, 0.32, 0.28],
  sunshine: 0.7,
  sunColor: '#ffc9a0',
};
const DAY: Scene = {
  light: 1,
  lamps: 0,
  sky: ['#62aee6', '#86c4ef', '#aedbf5', '#d9f0f7'],
  far: '#a9c6e0',
  near: '#82a2c9',
  clouds: '#ffffff',
  outdoor: [1, 1, 0.98],
  indoor: [0.92, 0.9, 0.9],
  window: [0.3, 0.3, 0.26],
  sunshine: 1,
  sunColor: '#fff0c0',
};
const DUSK: Scene = {
  light: 1,
  lamps: 0.7,
  sky: ['#5c58a8', '#ad6aaa', '#f2897c', '#ffc680'],
  far: '#8f629c',
  near: '#5c4784',
  clouds: '#ffb59c',
  outdoor: [0.98, 0.76, 0.76],
  indoor: [0.76, 0.6, 0.66],
  window: [0.6, 0.32, 0.14],
  sunshine: 0.9,
  sunColor: '#ffab60',
};
const dark = (scene: Scene): Scene => ({ ...scene, light: 0, lamps: 1, sunshine: 0 });

/** What the sky is like at these hours. In between, one turns into the next. */
const TIMETABLE: readonly (readonly [hour: number, scene: Scene])[] = [
  [0, dark(DAWN)],
  [5, dark(DAWN)],
  [6, DAWN],
  [8, DAY],
  [16, DAY],
  [17.25, DUSK],
  [17.75, DUSK],
  [18.75, dark(DUSK)],
  [24, dark(DUSK)],
];

const channels = (hex: string) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** `a` at 0, `b` at 1. Both as #rrggbb. */
export function mix(a: string, b: string, t: number): string {
  const to = channels(b);
  const mixed = channels(a).map((value, i) => Math.round(lerp(value, to[i]!, t)));
  return `#${mixed.map((value) => value.toString(16).padStart(2, '0')).join('')}`;
}

export function mixRgb(a: Rgb, b: Rgb, t: number): Rgb {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
}

export const scaleRgb = (color: Rgb, by: number): Rgb => [color[0] * by, color[1] * by, color[2] * by];

/** A see-through #rrggbb. */
export const fade = (hex: string, alpha: number): string => `rgba(${channels(hex).join(', ')}, ${alpha.toFixed(3)})`;

function blend(a: Scene, b: Scene, t: number): Scene {
  const sky = (i: 0 | 1 | 2 | 3) => mix(a.sky[i], b.sky[i], t);
  return {
    light: lerp(a.light, b.light, t),
    lamps: lerp(a.lamps, b.lamps, t),
    sky: [sky(0), sky(1), sky(2), sky(3)],
    far: mix(a.far, b.far, t),
    near: mix(a.near, b.near, t),
    clouds: mix(a.clouds, b.clouds, t),
    outdoor: mixRgb(a.outdoor, b.outdoor, t),
    indoor: mixRgb(a.indoor, b.indoor, t),
    window: mixRgb(a.window, b.window, t),
    sunshine: lerp(a.sunshine, b.sunshine, t),
    sunColor: mix(a.sunColor, b.sunColor, t),
  };
}

const CLOUDED = {
  rain: { grey: '#8d99b4', clouds: '#a5b0c8', outdoor: [0.8, 0.85, 0.93], indoor: 0.88 },
  snow: { grey: '#c3cde2', clouds: '#dbe3f2', outdoor: [0.9, 0.94, 1], indoor: 0.94 },
} as const;

function clouded(scene: Scene, by: keyof typeof CLOUDED): Scene {
  const weather = CLOUDED[by];
  const grey = (color: string) => mix(color, weather.grey, 0.55);
  const [top, upper, lower, horizon] = scene.sky;
  const [r, g, b] = scene.outdoor;
  return {
    ...scene,
    lamps: Math.max(scene.lamps, 0.45),
    sky: [grey(top), grey(upper), grey(lower), grey(horizon)],
    far: grey(scene.far),
    near: mix(scene.near, weather.grey, 0.3),
    clouds: mix(scene.clouds, weather.clouds, 0.8),
    outdoor: [r * weather.outdoor[0], g * weather.outdoor[1], b * weather.outdoor[2]],
    indoor: scaleRgb(scene.indoor, weather.indoor),
    window: scaleRgb(scene.window, 0.6),
    sunshine: 0,
  };
}

const MARKET_OPENS = 17;
/** The night market goes on until midnight. */
export const marketIsOpen = (hour: number, marketDay = false): boolean => marketDay && hour >= MARKET_OPENS;

export function lookAt(hour: number, around: Surroundings): Look {
  const next = Math.max(1, TIMETABLE.findIndex(([at]) => at > hour));
  const [from, a] = TIMETABLE[next - 1]!;
  const [to, b] = TIMETABLE[next]!;
  const scene = blend(a, b, (hour - from) / (to - from));
  const { marketDay, blackout = false, ...rest } = around;
  const { raining, snowing } = rest;
  return { hour, ...rest, blackout, market: marketIsOpen(hour, marketDay), ...(raining ? clouded(scene, 'rain') : snowing ? clouded(scene, 'snow') : scene) };
}

/** Neither sun nor stars can be seen. */
export const isOvercast = (look: Look): boolean => look.raining || look.snowing;

/** Like `lamps`, for everything that goes dark in a power cut. */
export const mains = (look: Look): number => (look.blackout ? 0 : look.lamps);

/** After dusk and before dawn. */
export const isNight = (hour: number): boolean => hour < 5 || hour >= 18.75;

/** Snow that lies on far roofs. */
export const farSnow = (look: Look): string => mix('#8f9cc8', '#f4f8ff', look.light);

const WEATHER_HOURS = 3;

/** Showers come and go every few hours. The same for everyone at the same local time. */
export function rainsAt(date: Date): boolean {
  const day = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000;
  return scramble(day * (24 / WEATHER_HOURS) + Math.floor(date.getHours() / WEATHER_HOURS)) % 100 < 45;
}

/** Scrambles the bits, so that neighbouring numbers have nothing in common. */
function scramble(number: number): number {
  let n = Math.imul(number ^ (number >>> 15), 0x2c1b3c6d);
  n = Math.imul(n ^ (n >>> 12), 0x297a2d39);
  return (n ^ (n >>> 15)) >>> 0;
}

const CUT_MINUTES = 6;
/** So that power cuts do not go by the same numbers as the showers. */
const CUT_SEED = 0x5bd1e995;

/** Now and then the power would fail for a few minutes, if the night is wet. The same for everyone, like the weather. */
export function powerFailsAt(date: Date): boolean {
  const day = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000;
  const number = scramble((day * (24 / WEATHER_HOURS) + Math.floor(date.getHours() / WEATHER_HOURS)) ^ CUT_SEED);
  if (number % 4 !== 0) return false;
  const minutes = (date.getHours() % WEATHER_HOURS) * 60 + date.getMinutes();
  const start = 10 + (Math.floor(number / 4) % (WEATHER_HOURS * 60 - 20 - CUT_MINUTES));
  return minutes >= start && minutes < start + CUT_MINUTES;
}
