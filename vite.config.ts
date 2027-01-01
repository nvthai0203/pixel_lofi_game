import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';

/** Adds sw.js to the build, with the list of all files it has to keep for playing offline. */
function serviceWorker(): Plugin {
  return {
    name: 'service-worker',
    apply: 'build',
    enforce: 'post',
    generateBundle(_, bundle) {
      const hash = createHash('sha256');
      const source = readFileSync('src/offline/sw.js', 'utf8');
      hash.update(source);
      for (const file of Object.values(bundle)) hash.update(file.type === 'chunk' ? file.code : file.source);
      const extras = readdirSync('public').sort();
      for (const file of extras) hash.update(readFileSync(`public/${file}`));
      // The page itself is kept under the address it is opened with. Old font formats are never used.
      const built = Object.keys(bundle).filter((file) => file !== 'index.html' && !file.endsWith('.woff'));
      const files = ['./', ...built, ...extras].sort();
      this.emitFile({
        type: 'asset',
        fileName: 'sw.js',
        source: source
          .replace('__FILES__', JSON.stringify(files))
          .replace('__VERSION__', JSON.stringify(hash.digest('hex').slice(0, 12))),
      });
    },
  };
}

export default defineConfig({
  // Relative URLs, so the build also works from a sub-folder (GitHub Pages, itch.io).
  base: './',
  plugins: [serviceWorker()],
  build: {
    // Phaser alone is over 1 MB; the default 500 kB warning is just noise here.
    chunkSizeWarningLimit: 1600,
  },
});
