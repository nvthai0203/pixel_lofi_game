import Phaser from 'phaser';
import { GAME_WIDTH } from '../config';
import { isOvercast, type Look } from '../scenery/look';

const COLORS = [0xffd35a, 0xff8a94, 0x9ffbe0, 0xffb46a, 0xd6b8ff];
const SPARKS = 30;
/** Keeps the bursts off the houses. */
const EDGE = 28;

interface Span {
  x: number;
  w: number;
}

/** In the nights of Tết, over those parts of the street where no house hides the sky. */
export class Fireworks {
  private readonly scene: Phaser.Scene;
  private readonly open: readonly Span[];
  private readonly depth: number;
  private nextAt = 0;

  constructor(scene: Phaser.Scene, open: readonly Span[], depth: number) {
    this.scene = scene;
    this.open = open;
    this.depth = depth;
  }

  /** `left` is where the picture begins. */
  update(time: number, look: Look, left: number): void {
    if (look.holiday !== 'tet' || look.light > 0.1 || isOvercast(look) || time < this.nextAt) return;
    this.nextAt = time + Phaser.Math.Between(500, 1800);
    const inView = this.open
      .map(({ x, w }) => ({ from: Math.max(x, left) + EDGE, to: Math.min(x + w, left + GAME_WIDTH) - EDGE }))
      .filter(({ from, to }) => from < to);
    if (inView.length === 0) return;
    const { from, to } = Phaser.Utils.Array.GetRandom(inView);
    this.burst(Phaser.Math.Between(from, to), Phaser.Math.Between(12, 32));
  }

  private burst(x: number, y: number): void {
    const color = Phaser.Utils.Array.GetRandom(COLORS);
    const reach = Phaser.Math.Between(16, 28);
    for (let i = 0; i < SPARKS; i++) {
      const angle = (i / SPARKS) * Math.PI * 2;
      // Three rings, one inside the other.
      const ring = i % 3;
      const far = reach * [1, 0.7, 0.35][ring]!;
      const size = ring === 2 ? 1 : 2;
      const spark = this.scene.add.rectangle(x, y, size, size, ring === 1 ? 0xffffff : color).setDepth(this.depth);
      this.scene.tweens.add({
        targets: spark,
        x: x + Math.cos(angle) * far,
        y: y + Math.sin(angle) * far + 5,
        alpha: { from: 1, to: 0, ease: 'Quint.easeIn' },
        duration: 2000,
        ease: 'Cubic.easeOut',
        onComplete: () => spark.destroy(),
      });
    }
  }
}
