import Phaser from 'phaser';
import type { Look } from '../scenery/look';
import type { Rect } from '../world/geometry';

/** Snow falls slower than rain by this factor. */
const SNOW_PACE = 0.16;

/** Rain or snow seen through a window. */
export class WindowRain {
  private readonly glass: Rect;
  private readonly drops: { drop: Phaser.GameObjects.Rectangle; speed: number; snow: boolean }[];

  constructor(scene: Phaser.Scene, glass: Rect, depth: number, count: number, look: Look) {
    const { Between } = Phaser.Math;
    this.glass = glass;
    this.drops = Array.from({ length: count }, () => {
      const drop = scene.add
        .rectangle(this.randomX(), Between(glass.y, glass.y + glass.h - 4), 1, 3)
        .setOrigin(0)
        .setDepth(depth);
      const item = { drop, speed: Between(60, 110), snow: false };
      this.dress(item, look);
      return item;
    });
  }

  /** A change of the weather shows drop by drop, as each starts again at the top. */
  update(delta: number, look: Look): void {
    const { y, h } = this.glass;
    for (const item of this.drops) {
      const { drop, speed, snow } = item;
      drop.y += (speed * (snow ? SNOW_PACE : 1) * delta) / 1000;
      if (drop.y <= y + h - 3) continue;
      drop.setPosition(this.randomX(), y);
      this.dress(item, look);
    }
  }

  private dress(item: { drop: Phaser.GameObjects.Rectangle; snow: boolean }, { raining, snowing }: Look): void {
    item.snow = snowing;
    item.drop.setVisible(raining || snowing);
    if (snowing) item.drop.setSize(1, 1).setFillStyle(0xffffff, 0.9);
    else item.drop.setSize(1, 3).setFillStyle(0xb9c8f5, 0.55);
  }

  private randomX(): number {
    return Phaser.Math.Between(this.glass.x, this.glass.x + this.glass.w - 1);
  }
}
