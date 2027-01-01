import Phaser from 'phaser';
import { paint, type Painter } from '../art/room';

/** Paints a texture from scratch. Everything that shows it changes with it. */
export function repaint(scene: Phaser.Scene, key: string, painter: Painter): void {
  const texture = scene.textures.get(key);
  if (!(texture instanceof Phaser.Textures.CanvasTexture)) throw new Error(`"${key}" can't be painted`);
  const { width, height } = texture;
  texture.context.clearRect(0, 0, width, height);
  paint(texture.context, painter, width, height);
  texture.refresh();
}
