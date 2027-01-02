import Phaser from 'phaser';
import { sunshinePainter } from '../art/sky';
import { GAME_WIDTH } from '../config';
import type { Look } from '../scenery/look';
import type { Rect } from '../world/geometry';
import { repaint } from './repaint';

const MOTES = 12;
const HEIGHT = 44;

/** Sunshine that falls through a window onto the floor, with dust dancing in it. */
export class Sunshine {
  private readonly scene: Phaser.Scene;
  private readonly key: string;
  private readonly panes: readonly { x: number; w: number }[];
  private readonly patch: Phaser.GameObjects.Image;
  private readonly motes: { dot: Phaser.GameObjects.Rectangle; phase: number }[];
  private strength = 0;

  constructor(
    scene: Phaser.Scene,
    panes: readonly { x: number; w: number }[],
    top: number,
    depth: { floor: number; air: number },
    { name = '', width = GAME_WIDTH } = {},
  ) {
    this.scene = scene;
    this.key = `${scene.scene.key}-sunshine${name}`;
    this.panes = panes;
    scene.textures.createCanvas(this.key, width, HEIGHT);
    this.patch = scene.add.image(0, top, this.key).setOrigin(0).setDepth(depth.floor).setBlendMode(Phaser.BlendModes.ADD);
    const first = panes[0]!.x;
    const last = panes.at(-1)!;
    const air: Rect = { x: first, y: top - 34, w: last.x + last.w - first, h: 60 };
    this.motes = Array.from({ length: MOTES }, (_, i) => ({
      dot: scene.add
        .rectangle(Phaser.Math.Between(air.x, air.x + air.w), Phaser.Math.Between(air.y, air.y + air.h), 1, 1, 0xfff4d0)
        .setDepth(depth.air),
      phase: i * 1.7,
    }));
  }

  paint(look: Look): void {
    this.strength = look.sunshine;
    this.patch.setVisible(look.sunshine > 0).setAlpha(0.22 * look.sunshine);
    this.patch.setTint(Phaser.Display.Color.HexStringToColor(look.sunColor).color);
    repaint(this.scene, this.key, sunshinePainter(this.panes, look));
  }

  update(time: number, delta: number): void {
    for (const { dot, phase } of this.motes) {
      dot.setVisible(this.strength > 0);
      dot.x += (Math.sin(time / 2300 + phase) * 3 * delta) / 1000;
      dot.y += (Math.cos(time / 3100 + phase) * 2.5 * delta) / 1000;
      dot.setAlpha(this.strength * Math.max(0, 0.55 * Math.sin(time / 1900 + phase * 2)));
    }
  }
}
