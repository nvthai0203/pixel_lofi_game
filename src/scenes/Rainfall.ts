import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';

const DROPS = 70;
const SPLASHES = 14;
/** Sideways movement of the rain, as a share of its fall. */
const WIND = 0.18;

/** Rain in front of everything that is outside. */
export class Rainfall {
  private readonly drops: { drop: Phaser.GameObjects.Rectangle; speed: number }[];
  private raining: boolean;

  /** `ground` is the highest line on which drops hit the floor. */
  constructor(scene: Phaser.Scene, depth: number, ground: number, raining: boolean) {
    const { Between } = Phaser.Math;
    this.raining = raining;
    this.drops = Array.from({ length: DROPS }, () => ({
      drop: scene.add
        .rectangle(Between(0, GAME_WIDTH), Between(0, GAME_HEIGHT), 1, Between(3, 5), 0xb9c8f5, 0.38)
        .setOrigin(0)
        .setScrollFactor(0)
        .setVisible(raining)
        .setDepth(depth),
      speed: Between(150, 230),
    }));

    // Drops hitting the ground: each splash jumps to a new place a few times per second.
    const splashes = Array.from({ length: SPLASHES }, () =>
      scene.add.rectangle(0, 0, 3, 1, 0xb9c8f5, 0.45).setOrigin(0).setScrollFactor(0).setDepth(0),
    );
    scene.time.addEvent({
      delay: 130,
      loop: true,
      callback: () => {
        for (const splash of splashes) {
          splash.setVisible(this.raining);
          if (Math.random() < 0.5) splash.setPosition(Between(0, GAME_WIDTH), Between(ground, GAME_HEIGHT - 2));
        }
      },
    });
  }

  update(delta: number, raining: boolean): void {
    this.raining = raining;
    for (const { drop, speed } of this.drops) {
      const fall = (speed * delta) / 1000;
      drop.y += fall;
      drop.x -= fall * WIND;
      if (drop.y > GAME_HEIGHT) drop.setPosition(Phaser.Math.Between(0, GAME_WIDTH * 1.15), -5).setVisible(raining);
    }
  }
}
