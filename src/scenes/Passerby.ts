import Phaser from 'phaser';
import { STREET_WIDTH } from '../world/street';
import { Umbrella } from './Umbrella';

/** How far outside the street they turn around, out of sight. */
const MARGIN = 30;

/** Someone with an umbrella who walks up and down a place `width` wide and minds their own business. */
export class Passerby {
  private readonly sprite: Phaser.GameObjects.Sprite;
  private readonly umbrella: Umbrella;
  private speed: number;
  private readonly width: number;
  private readonly walking: Phaser.Types.Animations.PlayAnimationConfig;
  private readonly texture: string;
  /** Until they stop, or go on, for those who stop now and then. */
  private change: number | null;
  private paused = false;

  constructor(scene: Phaser.Scene, look: { texture: string; umbrella: string; strolls?: boolean | undefined }, x: number, y: number, speed: number, width = STREET_WIDTH) {
    this.sprite = scene.add.sprite(x, y, look.texture).setOrigin(0.5, 1).setDepth(y);
    this.texture = look.texture;
    this.walking = { key: `${look.texture}-side`, frameRate: Math.abs(speed) / 6 };
    this.sprite.anims.play(this.walking);
    this.change = look.strolls ? Phaser.Math.Between(4000, 20000) : null;
    this.umbrella = new Umbrella(scene, look.umbrella);
    this.speed = speed;
    this.width = width;
  }

  update(delta: number, raining: boolean): void {
    if (this.change !== null) {
      this.change -= delta;
      if (this.change <= 0) this.stopOrGoOn();
    }
    if (this.paused) {
      this.umbrella.hold(this.sprite, raining);
      return;
    }
    this.sprite.x += (this.speed * delta) / 1000;
    if (this.sprite.x < -MARGIN) this.speed = Math.abs(this.speed);
    if (this.sprite.x > this.width + MARGIN) this.speed = -Math.abs(this.speed);
    this.sprite.setFlipX(this.speed < 0);
    this.umbrella.hold(this.sprite, raining);
  }

  /** Looks at a shop window or at the road. */
  private stopOrGoOn(): void {
    this.paused = !this.paused;
    this.change = this.paused ? Phaser.Math.Between(2500, 7000) : Phaser.Math.Between(9000, 26000);
    if (!this.paused) {
      this.sprite.anims.play(this.walking);
      return;
    }
    this.sprite.anims.stop();
    this.sprite.setTexture(this.texture, Math.random() < 0.7 ? 'up-idle' : 'down-idle');
  }
}
