import Phaser from 'phaser';
import { STREET_WIDTH } from '../world/street';
import { Umbrella } from './Umbrella';

/** How far outside the street they turn around, out of sight. */
const MARGIN = 30;

/** Someone with an umbrella who walks up and down the street and minds their own business. */
export class Passerby {
  private readonly sprite: Phaser.GameObjects.Sprite;
  private readonly umbrella: Umbrella;
  private speed: number;

  constructor(scene: Phaser.Scene, look: { texture: string; umbrella: string }, x: number, y: number, speed: number) {
    this.sprite = scene.add.sprite(x, y, look.texture).setOrigin(0.5, 1).setDepth(y);
    this.sprite.anims.play({ key: `${look.texture}-side`, frameRate: Math.abs(speed) / 6 });
    this.umbrella = new Umbrella(scene, look.umbrella);
    this.speed = speed;
  }

  update(delta: number, raining: boolean): void {
    this.sprite.x += (this.speed * delta) / 1000;
    if (this.sprite.x < -MARGIN) this.speed = Math.abs(this.speed);
    if (this.sprite.x > STREET_WIDTH + MARGIN) this.speed = -Math.abs(this.speed);
    this.sprite.setFlipX(this.speed < 0);
    this.umbrella.hold(this.sprite, raining);
  }
}
