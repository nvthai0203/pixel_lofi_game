import Phaser from 'phaser';
import { isOvercast, type Look } from '../scenery/look';
import type { Rect } from '../world/geometry';

/** Small lights that wander through the bushes on clear nights, except in winter. */
export class Fireflies {
  private readonly flies: { dot: Phaser.GameObjects.Rectangle; home: { x: number; y: number }; phase: number }[];

  constructor(scene: Phaser.Scene, area: Rect, count: number, depth: number) {
    this.flies = Array.from({ length: count }, (_, i) => {
      const home = { x: Phaser.Math.Between(area.x, area.x + area.w), y: Phaser.Math.Between(area.y, area.y + area.h) };
      const dot = scene.add.rectangle(home.x, home.y, 1, 1, 0xe6ff9a).setDepth(depth);
      return { dot, home, phase: i * 2.3 };
    });
  }

  update(time: number, look: Look): void {
    const out = !isOvercast(look) && look.season !== 'winter' && look.light < 0.3;
    for (const { dot, home, phase } of this.flies) {
      dot.setVisible(out);
      if (!out) continue;
      const t = time / 1000 + phase;
      dot.setPosition(
        Math.round(home.x + 9 * Math.sin(t * 0.5) + 4 * Math.sin(t * 1.3)),
        Math.round(home.y + 6 * Math.cos(t * 0.7)),
      );
      dot.setAlpha(Math.max(0, Math.sin(t * 1.6)));
    }
  }
}
