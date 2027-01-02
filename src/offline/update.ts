const PAUSE_MS = 5 * 60_000;
const EVERY_MS = 30 * 60_000;

/** Address of the script that a page starts. It changes with every version of the game. */
export function scriptOf(html: string): string | null {
  return /<script\b[^>]*\bsrc="([^"]+)"/.exec(html)?.[1] ?? null;
}

/** Calls `onUpdate` once when the server has another version than the one that is open. */
export function watchForUpdate(onUpdate: () => void): void {
  const own = document.querySelector<HTMLScriptElement>('script[type="module"][src]');
  if (!import.meta.env.PROD || !own) return;
  let checkedAt = Date.now();
  let found = false;
  const check = async () => {
    if (found || document.hidden || Date.now() - checkedAt < PAUSE_MS) return;
    checkedAt = Date.now();
    // The extra part of the address keeps the service worker from answering with its copy.
    const response = await fetch('./?check', { cache: 'no-cache' });
    const script = response.ok ? scriptOf(await response.text()) : null;
    if (!script || new URL(script, location.href).pathname === new URL(own.src).pathname) return;
    found = true;
    onUpdate();
  };
  // Without a connection there is nothing to find out.
  const tryCheck = () => void check().catch(() => {});
  document.addEventListener('visibilitychange', tryCheck);
  setInterval(tryCheck, EVERY_MS);
}
