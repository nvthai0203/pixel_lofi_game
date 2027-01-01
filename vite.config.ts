import { defineConfig } from 'vite';

export default defineConfig({
  // Relative URLs, so the build also works from a sub-folder (GitHub Pages, itch.io).
  base: './',
  build: {
    // Phaser alone is over 1 MB; the default 500 kB warning is just noise here.
    chunkSizeWarningLimit: 1600,
  },
});
