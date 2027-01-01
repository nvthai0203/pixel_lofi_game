import Phaser from 'phaser';
import { PHOTO_FORMATS, photoArea, photoName, type PhotoFormat } from '../photo/format';
import { byId } from './dom';
import { saveFile } from './saveFile';

/** Connects the two buttons that save what is on the screen as a wallpaper. */
export function bindPhotoButtons(game: Phaser.Game, playerX: () => number): void {
  const status = byId('photo-status', HTMLElement);
  for (const [name, format] of Object.entries(PHOTO_FORMATS)) {
    const button = byId(`photo-${name}`, HTMLButtonElement);
    button.addEventListener('click', () => {
      status.textContent = '';
      button.disabled = true;
      take(game, format, playerX)
        .then(saveFile)
        .then(
          (downloaded) => (status.textContent = downloaded ? 'Đã tải ảnh xuống.' : ''),
          () => (status.textContent = 'Không lưu được ảnh, bạn thử lại nhé.'),
        )
        .finally(() => (button.disabled = false));
    });
  }
}

async function take(game: Phaser.Game, format: PhotoFormat, playerX: () => number): Promise<File> {
  const canvas = document.createElement('canvas');
  await new Promise<void>((done) => {
    // Right after drawing, because WebGL clears its picture once it has been shown.
    game.events.once(Phaser.Core.Events.POST_RENDER, () => {
      const { x, y, w, h } = photoArea(format, playerX());
      canvas.width = w * format.zoom;
      canvas.height = h * format.zoom;
      const context = canvas.getContext('2d')!;
      context.imageSmoothingEnabled = false;
      context.drawImage(game.canvas, x, y, w, h, 0, 0, canvas.width, canvas.height);
      done();
    });
  });
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/png'));
  if (!blob) throw new Error('The browser could not make the picture');
  return new File([blob], photoName(new Date()), { type: blob.type });
}
