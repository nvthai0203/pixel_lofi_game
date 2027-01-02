import type { FocusState } from '../focus/FocusTimer';

/**
 * The night train as plain numbers. Its line starts in the city at 0 and ends at the sea at `length`.
 * One focus session takes it from one end to the other, the next one takes it back.
 */
export const LAYERS = ['far', 'mid', 'near'] as const;
export type Layer = (typeof LAYERS)[number];
/** Pixels that a layer moves while the train moves one. */
export const PARALLAX: Record<Layer, number> = { far: 1 / 16, mid: 1 / 4, near: 1 };
/** The landscape is put together from pictures this wide. */
export const TILE_WIDTH = 256;
/** Every length is a multiple of this, so that each layer ends with a whole picture. */
const STEP = TILE_WIDTH / PARALLAX.far;

/** Pixels per second that the nearest things pass by with. */
const CRUISE = 64;
const TOP_SPEED = CRUISE * 1.4;
/** The train takes about this long to get going and to stop. */
const INERTIA_MS = 1600;
/** Further behind than this, the picture jumps: the game was asleep. */
const JUMP = TOP_SPEED * 6;

export type Station = 'city' | 'sea';
export type Landscape = 'city' | 'fields' | 'coast' | 'sea';
export type TileKind = Landscape | 'cityStation' | 'seaStation';

export function routeLength(ms: number): number {
  return Math.max(1, Math.round(((ms / 1000) * CRUISE) / STEP)) * STEP;
}

/** What is outside after this part of the line, 0..1. */
export function landscapeAt(progress: number): Exclude<Landscape, 'coast'> {
  if (progress < 0.3) return 'city';
  return progress < 0.68 ? 'fields' : 'sea';
}

/** The picture number `index` of a layer, counted from the station in the city. */
export function tileAt(layer: Layer, index: number, length: number): { kind: TileKind; variant: number } {
  const last = (length * PARALLAX[layer]) / TILE_WIDTH;
  const atSea = index > last / 2;
  // Counted from the nearest station, so that a longer line does not change what is seen from there.
  const variant = Math.abs(atSea ? last - index : index) % 2;
  if (layer === 'near') {
    if (Math.abs(index) <= 1) return { kind: 'cityStation', variant };
    if (Math.abs(index - last) <= 1) return { kind: 'seaStation', variant };
  }
  // By what the train has passed when the picture is in the middle of the window.
  const landscape = (i: number) => landscapeAt((i - 0.125) / last);
  const kind = landscape(index);
  const shore = kind === 'sea' && landscape(index - 1) !== 'sea' && layer !== 'near';
  return { kind: shore ? 'coast' : kind, variant };
}

export type TripEvent = 'departed' | 'arrived' | 'cancelled';

export class TrainTrip {
  /** Length of the line. Only changes when the train departs. */
  length = STEP;
  /** Where the train is on the line, and how fast it is, 0..1. */
  position = 0;
  speed = 0;
  /** Where the train stands, or where it came from while it is on the way. */
  private origin: Station = 'city';
  private cruise = 0;
  /** Sessions finished when the train departed, or null while it stands at a station. */
  private departedAfter: number | null = null;

  /** The station where the train stands, or null while it is on the way. */
  get station(): Station | null {
    return this.departedAfter === null ? this.origin : null;
  }

  get landscape(): Exclude<Landscape, 'coast'> {
    return landscapeAt(this.position / this.length);
  }

  /** The player gets on in the city. */
  board(): void {
    this.origin = 'city';
    this.departedAfter = null;
    this.position = 0;
    this.speed = 0;
  }

  /** Call it in every frame. Returns what happened since the last one. */
  update({ phase, running, remainingMs, completed }: FocusState, delta: number): TripEvent | null {
    let event: TripEvent | null = null;
    if (this.departedAfter !== null && (phase !== 'focus' || completed !== this.departedAfter)) {
      const arrived = completed > this.departedAfter;
      if (arrived) this.origin = this.origin === 'city' ? 'sea' : 'city';
      this.departedAfter = null;
      if (!arrived) this.position = this.stationAt;
      event = arrived ? 'arrived' : 'cancelled';
    }
    if (phase === 'focus' && this.departedAfter === null) {
      this.departedAfter = completed;
      this.length = routeLength(remainingMs);
      this.cruise = Math.min(TOP_SPEED, this.length / Math.max(1, remainingMs / 1000));
      this.position = this.target(remainingMs);
      event ??= 'departed';
    }
    if (this.departedAfter === null) this.move(this.stationAt, delta, 0);
    else this.move(this.target(remainingMs), delta, running ? this.cruise : 0);
    return event;
  }

  private get stationAt(): number {
    return this.origin === 'city' ? 0 : this.length;
  }

  /** Follows the clock exactly, so that the train arrives when the session ends. */
  private target(remainingMs: number): number {
    const left = (remainingMs / 1000) * this.cruise;
    return this.origin === 'city' ? this.length - left : left;
  }

  /** The train is a little behind its target. That makes it start and stop softly, also for a pause. */
  private move(target: number, delta: number, cruise: number): void {
    if (Math.abs(target - this.position) > JUMP) {
      // Goes on at full speed, if it is running.
      const behind = (cruise * INERTIA_MS) / 1000;
      this.position = target - (this.origin === 'city' ? behind : -behind);
    }
    const gap = target - this.position;
    if (Math.abs(gap) < 0.2) {
      this.position = target;
      this.speed = 0;
      return;
    }
    const step = gap * (1 - Math.exp(-delta / INERTIA_MS));
    this.position += step;
    this.speed = Math.min(1, Math.abs(step) / Math.max(1, delta) / (CRUISE / 1000));
  }
}
