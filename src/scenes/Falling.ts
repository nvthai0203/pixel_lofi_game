import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import type { Look } from '../scenery/look';

interface Kind {
  count: number;
  colors: readonly number[];
  size: readonly [w: number, h: number];
  /** In pixels per second. */
  speed: number;
  /** How far it swings to each side. */
  sway: number;
}
const SNOW: Kind = { count: 70, colors: [0xffffff, 0xe4ecff], size: [1, 1], speed: 22, sway: 5 };
const PETALS: Kind = { count: 16, colors: [0xffc4d8, 0xffa9c6], size: [2, 1], speed: 15, sway: 12 };
const LEAVES: Kind = { count: 14, colors: [0xe08a3e, 0xf2b650, 0xc9603c], size: [2, 2], speed: 19, sway: 14 };

function kindFor({ raining, snowing, season }: Look): Kind | null {
  if (snowing) return SNOW;
  if (raining) return null;
  return season === 'spring' ? PETALS : season === 'autumn' ? LEAVES : null;
}

interface Flake {
  dot: Phaser.GameObjects.Rectangle;
  /** Place on the street, without the swinging. */
  x: number;
  y: number;
  pace: number;
  kind: Kind | null;
}

/** Snow, petals or leaves that float down over the street. */
export class Falling {
  private readonly flakes: Flake[];

  constructor(scene: Phaser.Scene, depth: number) {
    this.flakes = Array.from({ length: SNOW.count }, () => ({
      dot: scene.add.rectangle(0, 0, 1, 1, 0xffffff, 0.9).setDepth(depth).setVisible(false),
      x: 0,
      y: 0,
      pace: 0.7 + Math.random() * 0.6,
      kind: null,
    }));
  }

  /** `left` is where the picture begins. A new kind shows as each one starts again at the top. */
  update(time: number, delta: number, look: Look, left: number): void {
    const next = kindFor(look);
    this.flakes.forEach((flake, i) => {
      const { dot, pace } = flake;
      if (!flake.kind || flake.y > GAME_HEIGHT) {
        const first = !flake.kind;
        flake.kind = next && i < next.count ? next : null;
        dot.setVisible(flake.kind !== null);
        if (!flake.kind) return;
        flake.x = Math.random() * GAME_WIDTH;
        // The first ones are already on their way.
        flake.y = first ? Math.random() * GAME_HEIGHT : -2;
        dot.setSize(...flake.kind.size).setFillStyle(flake.kind.colors[i % flake.kind.colors.length]!, 0.9);
      }
      const { speed, sway } = flake.kind;
      flake.y += (speed * pace * delta) / 1000;
      // Stays at its place on the street while the picture moves along.
      const x = flake.x + sway * Math.sin((time / 1000) * pace + i);
      dot.setPosition(Math.round(left + Phaser.Math.Wrap(x - left, -4, GAME_WIDTH + 4)), Math.round(flake.y));
    });
  }
}
