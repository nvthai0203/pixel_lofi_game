import Phaser from 'phaser';
import type { Rect } from '../world/geometry';

/** Rain seen through a window. */
export class WindowRain {
  private readonly glass: Rect;
  private readonly drops: { drop: Phaser.GameObjects.Rectangle; speed: number }[];

  constructor(scene: Phaser.Scene, glass: Rect, depth: number, count: number, raining: boolean) {
    const { Between } = Phaser.Math;
    this.glass = glass;
    this.drops = Array.from({ length: count }, () => ({
      drop: scene.add
        .rectangle(this.randomX(), Between(glass.y, glass.y + glass.h - 4), 1, 3, 0xb9c8f5, 0.55)
        .setOrigin(0)
        .setVisible(raining)
        .setDepth(depth),
      speed: Between(60, 110),
    }));
  }

  /** A change of the weather shows drop by drop, as each starts again at the top. */
  update(delta: number, raining: boolean): void {
    const { y, h } = this.glass;
    for (const { drop, speed } of this.drops) {
      drop.y += (speed * delta) / 1000;
      if (drop.y > y + h - 3) drop.setPosition(this.randomX(), y).setVisible(raining);
    }
  }

  private randomX(): number {
    return Phaser.Math.Between(this.glass.x, this.glass.x + this.glass.w - 1);
  }
}
