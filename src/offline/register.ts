/** Makes the game work without a connection from the second visit on. */
export function workOffline(): void {
  // Not while developing: it would serve old files.
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  // Without it, as in a page that embeds the game, everything else still works.
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
