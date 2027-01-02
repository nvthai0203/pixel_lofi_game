import Phaser from 'phaser';
import { RingToss } from '../market/ringToss';
import type { Point } from '../world/geometry';
import { BOTTLE_TOP, BOTTLES, HAND_Y } from '../world/market';

const FLIGHT_MS = 420;
const ARC = 16;
/** How long the rings of the last game stay on the bottles. */
const CLEAR_MS = 2500;

/** The game with rings and bottles, as it is seen in the market. */
export class RingBooth {
  private readonly scene: Phaser.Scene;
  private readonly depth: number;
  private readonly game = new RingToss(BOTTLES);
  private readonly hand: Phaser.GameObjects.Image;
  private rings: Phaser.GameObjects.Image[] = [];
  /** Until the last ring has come down. */
  private open = false;
  private readonly onEnd: (hits: number, won: boolean) => void;

  constructor(scene: Phaser.Scene, depth: number, onEnd: (hits: number, won: boolean) => void) {
    this.scene = scene;
    this.depth = depth;
    this.onEnd = onEnd;
    this.hand = scene.add.image(0, HAND_Y, 'ring').setDepth(depth).setVisible(false);
  }

  get isOpen(): boolean {
    return this.open;
  }

  get ringsLeft(): number {
    return this.game.left;
  }

  start(): void {
    this.clear();
    this.open = true;
    this.game.start();
  }

  /** Without a result. */
  cancel(): void {
    this.open = false;
    this.game.stop();
    this.hand.setVisible(false);
    this.clear();
  }

  update(delta: number): void {
    this.game.update(delta);
    this.hand.setVisible(this.open && this.game.left > 0).setX(Math.round(this.game.x));
  }

  throw(): void {
    const thrown = this.game.throw();
    if (!thrown) return;
    const { x, bottle } = thrown;
    const ring = this.scene.add.image(x, HAND_Y, 'ring').setDepth(this.depth);
    this.rings.push(ring);
    const last = this.game.left === 0;
    const to: Point = { x: bottle === null ? x : BOTTLES[bottle]! + 1, y: BOTTLE_TOP + 4 };
    this.scene.tweens.addCounter({
      from: 0,
      to: 1,
      duration: FLIGHT_MS,
      onUpdate: (tween) => {
        const t = tween.getValue() ?? 1;
        ring.setPosition(Math.round(x + (to.x - x) * t), Math.round(HAND_Y + (to.y - HAND_Y) * t - ARC * Math.sin(t * Math.PI)));
      },
      onComplete: () => {
        // Cancelled in the meantime.
        if (!ring.active) return;
        if (bottle === null) this.scene.tweens.add({ targets: ring, y: to.y + 9, alpha: 0, duration: 260 });
        if (last) this.finish();
      },
    });
  }

  private finish(): void {
    this.open = false;
    const { rings } = this;
    this.scene.time.delayedCall(CLEAR_MS, () => {
      if (this.rings === rings) this.clear();
    });
    this.onEnd(this.game.hits, this.game.won);
  }

  private clear(): void {
    for (const ring of this.rings) ring.destroy();
    this.rings = [];
  }
}
