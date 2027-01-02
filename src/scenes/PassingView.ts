import Phaser from 'phaser';
import { LAMPS, tilePainter, trainSkyPainter } from '../art/train';
import { paint, type Painter } from '../art/room';
import { GAME_WIDTH } from '../config';
import type { Look } from '../scenery/look';
import type { Rect } from '../world/geometry';
import { LAYERS, PARALLAX, TILE_WIDTH, tileAt } from '../world/trainTrip';

/** Floor under the windows where the light of a lamp outside falls. */
const LAMPLIGHT_Y = 92;
/** As many as can be seen at once. */
const LAMPLIGHTS = 5;

/** The landscape outside the train, seen through several windows. The layers further away pass by slower. */
export class PassingView {
  private readonly windows: readonly { glass: Rect; texture: Phaser.Textures.CanvasTexture }[];
  private readonly height: number;
  private readonly lamplights: Phaser.GameObjects.Image[];
  /** Pictures painted for the current look. */
  private readonly tiles = new Map<string, HTMLCanvasElement>();
  private look: Look | null = null;
  /** What was drawn last, to leave out frames in which nothing moved. */
  private drawn = '';

  constructor(scene: Phaser.Scene, keys: readonly string[], glass: readonly Rect[], depth: number) {
    this.windows = glass.map((part, i) => ({
      glass: part,
      texture: scene.textures.get(keys[i]!) as Phaser.Textures.CanvasTexture,
    }));
    this.height = glass[0]!.h;
    this.lamplights = Array.from({ length: LAMPLIGHTS }, () =>
      scene.add
        .image(0, LAMPLIGHT_Y, 'train-lamplight')
        .setOrigin(0.5, 0)
        .setDepth(depth)
        .setTint(0xffd9a0)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setVisible(false),
    );
  }

  paint(look: Look): void {
    this.look = look;
    this.tiles.clear();
    this.drawn = '';
  }

  /** Shows what is outside when the train is at `position` of a line with this `length`. */
  show(position: number, length: number): void {
    const { look } = this;
    if (!look) return;
    const offsets = LAYERS.map((layer) => Math.round(position * PARALLAX[layer]));
    const view = [length, ...offsets].join();
    if (view === this.drawn) return;
    this.drawn = view;

    const sky = this.tile('sky', GAME_WIDTH, () => trainSkyPainter(look));
    for (const { glass, texture } of this.windows) {
      const ctx = texture.context;
      ctx.drawImage(sky, -glass.x, 0);
      LAYERS.forEach((layer, i) => {
        const left = offsets[i]! + glass.x;
        for (let index = Math.floor(left / TILE_WIDTH); index * TILE_WIDTH < left + glass.w; index++) {
          const { kind, variant } = tileAt(layer, index, length);
          const tile = this.tile(`${layer}-${kind}-${variant}`, TILE_WIDTH, () => tilePainter(layer, kind, variant, look));
          ctx.drawImage(tile, index * TILE_WIDTH - left, 0);
        }
      });
      texture.refresh();
    }
    this.shine(offsets[LAYERS.indexOf('near')]!, length, look);
  }

  /** Lamps outside throw patches of light on the floor, which wander through the carriage. */
  private shine(offset: number, length: number, { lamps }: Look): void {
    const first = Math.floor(offset / TILE_WIDTH) - 1;
    const places = Array.from({ length: 4 }, (_, i) => first + i).flatMap((index) =>
      (LAMPS[tileAt('near', index, length).kind] ?? []).map((x) => index * TILE_WIDTH + x - offset),
    );
    const near = places.filter((x) => x > -60 && x < GAME_WIDTH + 60);
    this.lamplights.forEach((light, i) => {
      const x = near[i];
      light.setVisible(x !== undefined && lamps > 0).setAlpha(0.09 * lamps);
      if (x !== undefined) light.x = x;
    });
  }

  private tile(key: string, width: number, painter: () => Painter): HTMLCanvasElement {
    let canvas = this.tiles.get(key);
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = this.height;
      paint(canvas.getContext('2d')!, painter(), width, this.height);
      this.tiles.set(key, canvas);
    }
    return canvas;
  }
}
