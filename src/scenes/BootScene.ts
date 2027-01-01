import Phaser from 'phaser';
import {
  furniturePainter,
  glassArea,
  paint,
  paintBackdrop,
  paintLightmap,
  paintPoster,
  paintRug,
  paintSky,
  paintWindowFrame,
} from '../art/room';
import {
  CAT,
  HEART,
  NOTE,
  PLAYER_FRAMES,
  PLAYER_SIZE,
  POSES,
  SNORE,
  SPRITE_COLORS,
  type Facing,
  type PixelMap,
} from '../art/sprites';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import { FURNITURE, FURNITURE_IDS, POSTER, RUG, WINDOW } from '../world/room';

/**
 * Prepares every texture and animation, then starts the room.
 * To use real image files, add a preload() with this.load.* and the same keys.
 */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('boot');
  }

  create(): void {
    this.texture('backdrop', GAME_WIDTH, GAME_HEIGHT, (ctx, w, h) => paint(ctx, paintBackdrop, w, h));
    const glass = glassArea(WINDOW);
    this.texture('sky', glass.w, glass.h, (ctx, w, h) => paint(ctx, paintSky, w, h));
    this.texture('window', WINDOW.w, WINDOW.h, (ctx, w, h) => paint(ctx, paintWindowFrame, w, h));
    this.texture('poster', POSTER.w, POSTER.h, (ctx, w, h) => paint(ctx, paintPoster, w, h));
    this.texture('rug', RUG.w, RUG.h, (ctx, w, h) => paint(ctx, paintRug, w, h));
    for (const id of FURNITURE_IDS) {
      if (id === 'cat') continue;
      const { w, h } = FURNITURE[id];
      this.texture(id, w, h, (ctx) => paint(ctx, furniturePainter(id), w, h));
    }
    this.texture('light-on', GAME_WIDTH, GAME_HEIGHT, (ctx) => paintLightmap(ctx, true));
    this.texture('light-off', GAME_WIDTH, GAME_HEIGHT, (ctx) => paintLightmap(ctx, false));

    this.pixelMap('cat', CAT);
    this.pixelMap('heart', HEART);
    this.pixelMap('note', NOTE);
    this.pixelMap('snore', SNORE);
    this.createPlayer();

    this.scene.start('room');
  }

  private texture(
    key: string,
    w: number,
    h: number,
    draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  ): Phaser.Textures.CanvasTexture {
    const texture = this.textures.createCanvas(key, w, h);
    if (!texture) throw new Error(`Texture "${key}" already exists`);
    draw(texture.context, w, h);
    texture.refresh();
    return texture;
  }

  private pixelMap(key: string, map: PixelMap): void {
    this.texture(key, map[0]!.length, map.length, (ctx) => drawMap(ctx, map, 0, 0));
  }

  /** One sheet: a row per facing, a column per pose. Frames are named e.g. "down-idle". */
  private createPlayer(): void {
    const { w, h } = PLAYER_SIZE;
    const facings = Object.keys(PLAYER_FRAMES) as Facing[];
    const sheet = this.texture('player', w * POSES.length, h * facings.length, (ctx) => {
      facings.forEach((facing, row) => {
        PLAYER_FRAMES[facing].forEach((map, col) => drawMap(ctx, map, col * w, row * h));
      });
    });
    facings.forEach((facing, row) => {
      POSES.forEach((pose, col) => sheet.add(`${facing}-${pose}`, 0, col * w, row * h, w, h));
      this.anims.create({
        key: `walk-${facing}`,
        frames: ['stepA', 'idle', 'stepB', 'idle'].map((pose) => ({
          key: 'player',
          frame: `${facing}-${pose}`,
        })),
        frameRate: 8,
        repeat: -1,
      });
    });
  }
}

function drawMap(ctx: CanvasRenderingContext2D, map: PixelMap, left: number, top: number): void {
  map.forEach((row, y) => {
    [...row].forEach((char, x) => {
      const color = SPRITE_COLORS[char];
      if (!color) return;
      ctx.fillStyle = color;
      ctx.fillRect(left + x, top + y, 1, 1);
    });
  });
}
