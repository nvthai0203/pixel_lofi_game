import type Phaser from 'phaser';
import { distance, type Point } from '../world/geometry';
import type { WalkMap } from '../world/path';
import type { Wanderer } from '../world/people';

const MIN_STAY_MS = 3000;
const MAX_STAY_MS = 11000;

/** Walks about in a place and minds their own business. */
export class Stroller {
  private readonly sprite: Phaser.GameObjects.Sprite;
  private readonly map: WalkMap;
  private readonly who: Wanderer;
  private stop: number;
  private route: Point[] = [];
  private stay: number;

  constructor(scene: Phaser.Scene, map: WalkMap, who: Wanderer) {
    this.map = map;
    this.who = who;
    this.stop = Math.floor(Math.random() * who.stops.length);
    const { at } = who.stops[this.stop]!;
    this.sprite = scene.add.sprite(at.x, at.y, who.texture).setOrigin(0.5, 1);
    this.stay = Math.random() * MAX_STAY_MS;
    this.stand();
  }

  update(delta: number): void {
    if (this.route.length === 0) {
      this.stay -= delta;
      if (this.stay > 0) return;
      this.stop = (this.stop + 1) % this.who.stops.length;
      this.route = this.map.findPath(this.sprite, this.who.stops[this.stop]!.at);
    }
    this.walk((this.who.speed * delta) / 1000);
    if (this.route.length > 0) return;
    this.stay = MIN_STAY_MS + Math.random() * (MAX_STAY_MS - MIN_STAY_MS);
    this.stand();
  }

  private walk(length: number): void {
    const { sprite, who } = this;
    let left = length;
    for (let next = this.route[0]; next && left > 0; next = this.route[0]) {
      const d = distance(sprite, next);
      const dx = next.x - sprite.x;
      const dy = next.y - sprite.y;
      if (d > 0) {
        const sideways = Math.abs(dx) >= Math.abs(dy);
        sprite.setFlipX(sideways && dx < 0);
        const row = sideways ? 'side' : dy < 0 ? 'up' : 'down';
        sprite.anims.play({ key: `${who.texture}-${row}`, frameRate: who.speed / 6 }, true);
      }
      const share = d > left ? left / d : 1;
      sprite.setPosition(sprite.x + dx * share, sprite.y + dy * share);
      if (share === 1) this.route.shift();
      left -= d;
    }
    sprite.setDepth(sprite.y);
  }

  private stand(): void {
    const { facing } = this.who.stops[this.stop]!;
    const sideways = facing === 'left' || facing === 'right';
    this.sprite.anims.stop();
    this.sprite
      .setFrame(`${sideways ? 'side' : facing}-idle`)
      .setFlipX(facing === 'left')
      .setDepth(this.sprite.y);
  }
}
