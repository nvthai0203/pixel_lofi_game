import { readItem, writeItem, type GetStorage } from '../storage';
import { SOLD_STYLES, type StyleKey } from '../outfit/styles';
import { SHOP_ITEMS } from '../world/decorations';
import { EMPTY_WALLET, TREATS, type TreatId, type Wallet, type WalletSave } from './Wallet';

export const WALLET_KEY = 'pixel-lofi:wallet';

/** Remembers in this browser what was bought. */
export function bindWalletStorage(wallet: Wallet, storage: GetStorage): { reload(): void } {
  let saved = wallet.save;
  /** Takes over what is saved, which another tab may have changed. */
  const reload = () => {
    saved = parse(readItem(storage, WALLET_KEY));
    wallet.restore(saved);
  };
  reload();
  wallet.subscribe(({ save }) => {
    if (save === saved) return;
    saved = save;
    writeItem(storage, WALLET_KEY, JSON.stringify(save));
  });
  return { reload };
}

const isCount = (n: unknown): n is number => Number.isSafeInteger(n) && (n as number) >= 0;

/** Parts that are damaged fall back to nothing bought. */
function parse(text: string | null): WalletSave {
  let data: Partial<Record<keyof WalletSave, unknown>> | null = null;
  try {
    data = JSON.parse(text ?? 'null');
  } catch {
    // Damaged: start empty.
  }
  const { spent, bonus, owned, styles, treat, food } = data ?? {};
  const ids: unknown[] = Array.isArray(owned) ? owned : [];
  const keys: unknown[] = Array.isArray(styles) ? styles : [];
  return {
    spent: isCount(spent) ? spent : EMPTY_WALLET.spent,
    bonus: isCount(bonus) ? bonus : EMPTY_WALLET.bonus,
    owned: SHOP_ITEMS.map((item) => item.id).filter((id) => ids.includes(id)),
    styles: [...SOLD_STYLES.keys()].filter((key): key is StyleKey => keys.includes(key)),
    treat: parseTreat(treat),
    food: isCount(food) ? food : EMPTY_WALLET.food,
  };
}

function parseTreat(data: unknown): WalletSave['treat'] {
  if (typeof data !== 'object' || data === null) return null;
  const { id, at } = data as { id?: unknown; at?: unknown };
  return typeof id === 'string' && Object.hasOwn(TREATS, id) && isCount(at) ? { id: id as TreatId, at } : null;
}
