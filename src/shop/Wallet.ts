import { DEFAULT_PRESET, PRESETS, type FocusState } from '../focus/FocusTimer';
import type { History } from '../focus/history';
import { SOLD_STYLES, type StyleKey } from '../outfit/styles';
import { MARKET_ITEMS, SHOP_ITEMS, type DecorationId, type GiftId, type PrizeId } from '../world/decorations';

export interface Treat {
  /** What the player does with it: "Uống cà phê". */
  action: string;
  price: number;
  /** Extra coins for the next finished session. */
  bonus: number;
}
export const TREATS = {
  soda: { action: 'Mua nước ngọt', price: 3, bonus: 6 },
  che: { action: 'Ăn chè', price: 4, bonus: 8 },
  coffee: { action: 'Uống cà phê', price: 5, bonus: 10 },
  banhTrang: { action: 'Ăn bánh tráng nướng', price: 7, bonus: 13 },
  pho: { action: 'Ăn phở', price: 10, bonus: 18 },
} satisfies Record<string, Treat>;
export type TreatId = keyof typeof TREATS;

/** One portion for a cat, in coins. */
export const CAT_FOOD_PRICE = 6;

/** What is remembered between visits. What was earned is not: it follows from the finished sessions. */
export interface WalletSave {
  spent: number;
  /** Extra coins from fish, and from treats already used up. */
  bonus: number;
  owned: readonly DecorationId[];
  /** Clothes and the like. */
  styles: readonly StyleKey[];
  /** Last treat, and how many sessions were finished when it was bought. */
  treat: { id: TreatId; at: number } | null;
  /** Portions of cat food not eaten yet. */
  food: number;
}
export const EMPTY_WALLET: WalletSave = { spent: 0, bonus: 0, owned: [], styles: [], treat: null, food: 0 };

/** One coin per minute. Sessions from before the history was kept count as the usual length. */
export function coinsEarned(completed: number, history: History): number {
  const days = Object.values(history);
  const minutes = days.reduce((sum, day) => sum + day.minutes, 0);
  const undated = completed - days.reduce((sum, day) => sum + day.sessions, 0);
  return minutes + Math.max(0, undated) * PRESETS[DEFAULT_PRESET]!.focusMinutes;
}

/** Coins earned by focusing and what they were spent on. */
export class Wallet {
  private completed = 0;
  private history: History = {};
  private current = EMPTY_WALLET;
  private readonly listeners = new Set<(wallet: Wallet) => void>();

  get balance(): number {
    const { spent } = this.current;
    return Math.max(0, coinsEarned(this.completed, this.history) + this.bonus - spent);
  }

  get owned(): readonly DecorationId[] {
    return this.current.owned;
  }

  get styles(): readonly StyleKey[] {
    return this.current.styles;
  }

  get food(): number {
    return this.current.food;
  }

  /** The treat that still waits for a session to be finished. */
  get treat(): TreatId | null {
    const { treat } = this.current;
    return treat && this.completed <= treat.at ? treat.id : null;
  }

  get save(): WalletSave {
    return this.current;
  }

  /** Calls the listener now and after every change. Returns a function that unsubscribes. */
  subscribe(listener: (wallet: Wallet) => void): () => void {
    this.listeners.add(listener);
    listener(this);
    return () => this.listeners.delete(listener);
  }

  /** Called on every timer tick, so it only reports real changes. */
  setSessions({ completed, history }: Pick<FocusState, 'completed' | 'history'>): void {
    if (completed === this.completed && history === this.history) return;
    this.completed = completed;
    this.history = history;
    this.notify();
  }

  /** Returns whether it was bought. */
  buyDecoration(id: DecorationId): boolean {
    const price = [...SHOP_ITEMS, ...MARKET_ITEMS].find((item) => item.id === id)?.price;
    if (price === undefined || this.owned.includes(id) || price > this.balance) return false;
    this.restore({ ...this.current, spent: this.current.spent + price, owned: [...this.owned, id] });
    return true;
  }

  /** Returns whether it was bought. */
  buyStyle(key: StyleKey): boolean {
    const price = SOLD_STYLES.get(key)?.price;
    if (price === undefined || this.styles.includes(key) || price > this.balance) return false;
    this.restore({ ...this.current, spent: this.current.spent + price, styles: [...this.styles, key] });
    return true;
  }

  /** Returns whether it was bought. Only one at a time, until the next session is finished. */
  buyTreat(id: TreatId): boolean {
    const { price } = TREATS[id];
    if (this.treat || price > this.balance) return false;
    this.restore({
      ...this.current,
      spent: this.current.spent + price,
      bonus: this.bonus,
      treat: { id, at: this.completed },
    });
    return true;
  }

  /** Returns whether it was bought. */
  buyFood(): boolean {
    if (CAT_FOOD_PRICE > this.balance) return false;
    this.restore({ ...this.current, spent: this.current.spent + CAT_FOOD_PRICE, food: this.food + 1 });
    return true;
  }

  /** For something that is over right away. Returns whether there were enough coins. */
  pay(coins: number): boolean {
    if (coins > this.balance) return false;
    this.restore({ ...this.current, spent: this.current.spent + coins });
    return true;
  }

  /** Something for the room that costs nothing. */
  win(id: PrizeId | GiftId): void {
    if (!this.owned.includes(id)) this.restore({ ...this.current, owned: [...this.owned, id] });
  }

  /** Uses up one portion. Returns whether there was any. */
  takeFood(): boolean {
    if (this.food === 0) return false;
    this.restore({ ...this.current, food: this.food - 1 });
    return true;
  }

  /** Coins that do not come from focusing. */
  earn(coins: number): void {
    this.restore({ ...this.current, bonus: this.current.bonus + coins });
  }

  restore(save: WalletSave): void {
    this.current = save;
    this.notify();
  }

  /** Including the last treat, once its session is finished. */
  private get bonus(): number {
    const { bonus, treat } = this.current;
    return bonus + (treat && !this.treat ? TREATS[treat.id].bonus : 0);
  }

  private notify(): void {
    for (const listener of this.listeners) listener(this);
  }
}
