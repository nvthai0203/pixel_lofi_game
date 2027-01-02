import Phaser from 'phaser';
import type { Look } from '../scenery/look';
import { starsAreOut } from '../stars/constellations';

/** How long there is to make a wish. */
const WISH_MS = 6000;
const { Between } = Phaser.Math;

/** Every now and then one crosses the clear night sky. */
export class ShootingStars {
  private readonly scene: Phaser.Scene;
  private readonly meteor: Phaser.GameObjects.Image;
  private nextIn = Between(12_000, 30_000);
  private wishMs = 0;

  constructor(scene: Phaser.Scene, depth: number) {
    this.scene = scene;
    this.meteor = scene.add.image(0, 0, 'meteor').setOrigin(0, 1).setDepth(depth).setVisible(false);
  }

  /** One has just fallen, and nothing was wished for yet. */
  get canWish(): boolean {
    return this.wishMs > 0;
  }

  wished(): void {
    this.wishMs = 0;
  }

  /** They come more often to someone who lies down and looks up. */
  update(delta: number, look: Look, lookingUp: boolean): void {
    this.wishMs = Math.max(0, this.wishMs - delta);
    if (!starsAreOut(look)) return;
    this.nextIn -= delta * (lookingUp ? 2 : 1);
    if (this.nextIn > 0) return;
    this.nextIn = Between(60_000, 150_000);
    this.fall();
  }

  private fall(): void {
    this.wishMs = WISH_MS;
    const { worldView } = this.scene.cameras.main;
    const x = Between(worldView.x + worldView.width * 0.4, worldView.right - 30);
    const y = Between(8, 16);
    this.meteor.setPosition(x, y).setAlpha(1).setVisible(true);
    this.scene.tweens.add({
      targets: this.meteor,
      x: x - 64,
      y: y + 27,
      alpha: { from: 1, to: 0, ease: 'Quint.easeIn' },
      duration: 1100,
      onComplete: () => this.meteor.setVisible(false),
    });
  }
}
