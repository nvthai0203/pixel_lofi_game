import { DECOR_KEY } from '../decor/decorStorage';
import { DIARY_KEY } from '../diary/diaryStorage';
import { FISHING_KEY } from '../fishing/fishingStorage';
import { COMPLETED_KEY, HISTORY_KEY, SESSION_KEY } from '../focus/focusStorage';
import { GARDEN_KEY } from '../garden/gardenStorage';
import { MAIL_KEY } from '../mail/mailStorage';
import { NEIGHBOURS_KEY } from '../neighbours/neighbourStorage';
import { OUTFIT_KEY } from '../outfit/outfitStorage';
import { CATS_KEY } from '../pets/catStorage';
import { GIFTS_KEY } from '../pets/giftStorage';
import { SCENERY_KEY } from '../scenery/sceneryStorage';
import { WALLET_KEY } from '../shop/walletStorage';
import { readItem, type GetStorage } from '../storage';
import { STARS_KEY } from '../stars/starStorage';
import { TAPES_KEY } from '../tapes/tapeStorage';
import { TASKS_KEY } from '../tasks/taskStorage';

/** All that is copied. The volumes are not: every device keeps its own. */
const KEYS = [
  COMPLETED_KEY,
  HISTORY_KEY,
  SESSION_KEY,
  TASKS_KEY,
  WALLET_KEY,
  DECOR_KEY,
  OUTFIT_KEY,
  CATS_KEY,
  GIFTS_KEY,
  TAPES_KEY,
  FISHING_KEY,
  GARDEN_KEY,
  STARS_KEY,
  NEIGHBOURS_KEY,
  MAIL_KEY,
  DIARY_KEY,
  SCENERY_KEY,
] as const;

/** Written for a moment before everything is replaced, so that other tabs stop saving what they know. */
export const REPLACED_KEY = 'pixel-lofi:replaced';

const APP = 'pixel-lofi';
/** Far more than the game ever saves. */
export const MAX_BACKUP_BYTES = 1_000_000;

export interface Backup {
  savedAt: Date;
  /** Finished sessions, to recognise the copy by. */
  completed: number;
  items: ReadonlyMap<string, string>;
}

/** The text of a file with everything that is saved in this browser. */
export function makeBackup(storage: GetStorage, now: Date): string {
  const items: Record<string, string> = {};
  for (const key of KEYS) {
    const text = readItem(storage, key);
    const copied = key === SESSION_KEY ? withoutRunning(text) : text;
    if (copied !== null) items[key] = copied;
  }
  return JSON.stringify({ app: APP, version: 1, savedAt: now.toISOString(), items }, null, 2);
}

/** Keeps the chosen lengths, but a session only runs on the device it was started on. */
function withoutRunning(session: string | null): string | null {
  try {
    const data: unknown = JSON.parse(session ?? 'null');
    if (typeof data !== 'object' || data === null) return null;
    return JSON.stringify({ ...data, phase: 'idle', longBreak: false, endsAt: null, pausedMs: 0 });
  } catch {
    return null;
  }
}

/** Null for anything that is not such a file. The items are checked when they are loaded. */
export function readBackup(text: string): Backup | null {
  let data: { app?: unknown; savedAt?: unknown; items?: unknown } | null;
  try {
    data = JSON.parse(text);
  } catch {
    return null;
  }
  if (data?.app !== APP || typeof data.items !== 'object' || data.items === null) return null;
  const savedAt = new Date(typeof data.savedAt === 'string' ? data.savedAt : NaN);
  if (Number.isNaN(savedAt.getTime())) return null;
  const found = data.items as Record<string, unknown>;
  const items = new Map<string, string>();
  for (const key of KEYS) {
    const item = Object.hasOwn(found, key) ? found[key] : undefined;
    if (typeof item === 'string') items.set(key, item);
  }
  const completed = Number(items.get(COMPLETED_KEY) ?? 0);
  return { savedAt, completed: Number.isSafeInteger(completed) && completed > 0 ? completed : 0, items };
}

/**
 * Replaces everything saved in this browser. The page must not save anything afterwards, and
 * has to be loaded again.
 * Returns false, with everything as it was, when the browser does not let the game save.
 */
export function applyBackup({ items }: Backup, storage: () => Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>): boolean {
  const put = (texts: ReadonlyMap<string, string | null>) => {
    for (const key of KEYS) {
      const text = texts.get(key) ?? null;
      if (text === null) storage().removeItem(key);
      else storage().setItem(key, text);
    }
  };
  let before: ReadonlyMap<string, string | null> | null = null;
  try {
    before = new Map(KEYS.map((key) => [key, storage().getItem(key)]));
    storage().setItem(REPLACED_KEY, '1');
    put(items);
    storage().removeItem(REPLACED_KEY);
    return true;
  } catch {
    try {
      if (before) put(before);
      storage().removeItem(REPLACED_KEY);
    } catch {
      // Nothing can be written at all, so nothing was changed either.
    }
    return false;
  }
}

/** "pixel-lofi-sao-luu-2027-01-31.json" */
export function backupName(at: Date): string {
  const two = (n: number) => String(n).padStart(2, '0');
  return `pixel-lofi-sao-luu-${at.getFullYear()}-${two(at.getMonth() + 1)}-${two(at.getDate())}.json`;
}
