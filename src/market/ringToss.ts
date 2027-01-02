/** In coins, for all rings of one game. */
export const TOSS_PRICE = 5;
export const RINGS = 3;
/** Rings that have to land for a prize. */
export const HITS_TO_WIN = 2;
/** How far from the middle of a bottle a ring may come down. In pixels. */
const TOLERANCE = 2;
/** The hand moves faster with every ring. In pixels per second. */
const SPEEDS = [34, 42, 50] as const;
/** How far the hand goes past the outer bottles. */
const MARGIN = 9;

export interface Throw {
  /** Where the ring comes down, and the bottle it lands on. */
  x: number;
  bottle: number | null;
}

/** Three rings, a row of bottles, and a hand that moves from side to side. */
export class RingToss {
  hits = 0;
  private thrown = RINGS;
  private travelled = 0;
  private readonly bottles: readonly number[];

  /** With the middle of each bottle, from left to right. */
  constructor(bottles: readonly number[]) {
    this.bottles = bottles;
  }

  get left(): number {
    return RINGS - this.thrown;
  }

  /** Where the hand is now. */
  get x(): number {
    const from = this.bottles[0]! - MARGIN;
    const length = this.bottles.at(-1)! + MARGIN - from;
    const at = this.travelled % (2 * length);
    return from + (at < length ? at : 2 * length - at);
  }

  get won(): boolean {
    return this.hits >= HITS_TO_WIN;
  }

  start(): void {
    this.hits = 0;
    this.thrown = 0;
    this.travelled = 0;
  }

  stop(): void {
    this.thrown = RINGS;
  }

  update(delta: number): void {
    if (this.left > 0) this.travelled += (SPEEDS[this.thrown]! * delta) / 1000;
  }

  /** Lets go of a ring. Null when there is none left. */
  throw(): Throw | null {
    if (this.left === 0) return null;
    this.thrown++;
    const x = Math.round(this.x);
    const bottle = this.bottles.findIndex((at) => Math.abs(at - x) <= TOLERANCE);
    if (bottle >= 0) this.hits++;
    return { x, bottle: bottle < 0 ? null : bottle };
  }
}
