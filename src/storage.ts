export type KeyValueStorage = Pick<Storage, 'getItem' | 'setItem'>;

/**
 * Storage is passed as a function because merely reading window.localStorage throws
 * when the browser blocks it. The game then works, but forgets everything on closing.
 */
export type GetStorage = () => KeyValueStorage;

export function readItem(storage: GetStorage, key: string): string | null {
  try {
    return storage().getItem(key);
  } catch {
    return null;
  }
}

export function writeItem(storage: GetStorage, key: string, value: string): void {
  try {
    storage().setItem(key, value);
  } catch {
    // Blocked or full.
  }
}
