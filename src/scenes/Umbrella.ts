import Phaser from 'phaser';

/** Height of the hand that holds it, above the feet. */
const HAND = 6;

export class Umbrella {
  private readonly image: Phaser.GameObjects.Image;

  constructor(scene: Phaser.Scene, texture: string) {
    this.image = scene.add.image(0, 0, texture).setOrigin(0.5, 1);
  }

  /** Call after the holder has moved. It is put away while it is dry. */
  hold(holder: Phaser.GameObjects.Sprite, raining: boolean): void {
    this.image
      .setVisible(raining)
      .setPosition(Math.round(holder.x), Math.round(holder.y) - HAND)
      .setFlipX(holder.flipX)
      .setDepth(holder.depth + 0.05);
  }
}
