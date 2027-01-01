import Phaser from 'phaser';
import { PHOTO_FORMATS, photoArea, photoName, type PhotoFormat } from '../photo/format';
import { byId } from './dom';

/** Connects the two buttons that save what is on the screen as a wallpaper. */
export function bindPhotoButtons(game: Phaser.Game, playerX: () => number): void {
  const status = byId('photo-status', HTMLElement);
  for (const [name, format] of Object.entries(PHOTO_FORMATS)) {
    const button = byId(`photo-${name}`, HTMLButtonElement);
    button.addEventListener('click', () => {
      status.textContent = '';
      button.disabled = true;
      take(game, format, playerX)
        .then(save)
        .then(
          (text) => (status.textContent = text),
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

/** Returns what to tell the player. */
async function save(photo: File): Promise<string> {
  // On phones only the share sheet can put a picture into the photo library.
  const data = { files: [photo] };
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.(data)) {
    try {
      await navigator.share(data);
      return '';
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return '';
      // Not allowed here: download it instead.
    }
  }
  const link = document.createElement('a');
  link.href = URL.createObjectURL(photo);
  link.download = photo.name;
  link.click();
  // Some browsers start to read it only after the click.
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
  return 'Đã tải ảnh xuống.';
}
