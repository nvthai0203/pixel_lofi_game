import type Phaser from 'phaser';
import { candleLight, type CandleSpot } from '../world/candles';
import type { Light } from '../world/room';

const FLICKER_MS = 170;
/** Above the wax. */
const FLAME_Y = 7;

/** They stand on the tables only while the power is out. */
export class Candles {
  private burning = false;
  private readonly spots: readonly CandleSpot[];
  private readonly bodies: Phaser.GameObjects.Image[];
  /** Drawn above the darkness. */
  private readonly flames: Phaser.GameObjects.Image[];

  constructor(scene: Phaser.Scene, spots: readonly CandleSpot[], glowDepth: number) {
    this.spots = spots;
    const add = (key: string, x: number, y: number, depth: number) =>
      scene.add.image(x, y, key).setOrigin(0.5, 1).setDepth(depth).setVisible(false);
    this.bodies = spots.map(({ x, y, base }) => add('candle', x, y, base + 0.2));
    this.flames = spots.map(({ x, y }) => add('flame', x, y - FLAME_Y, glowDepth));
  }

  get lit(): boolean {
    return this.burning;
  }

  get lights(): readonly Light[] {
    return this.burning ? this.spots.map(candleLight) : [];
  }

  /** `present` without burning: waiting for a match. */
  set(present: boolean, burning: boolean): void {
    this.burning = present && burning;
    for (const body of this.bodies) body.setVisible(present);
    for (const flame of this.flames) flame.setVisible(this.burning);
  }

  update(time: number): void {
    if (!this.burning) return;
    this.flames.forEach((flame, i) => {
      const beat = Math.floor(time / FLICKER_MS + i * 1.7);
      // No pattern that the eye could follow.
      flame.setFlipX((beat * 7 + i) % 5 < 2).setAlpha((beat * 3 + i) % 4 === 0 ? 0.8 : 1);
    });
  }
}
