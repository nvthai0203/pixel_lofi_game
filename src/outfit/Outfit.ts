import type { Wallet } from '../shop/Wallet';
import { PARTS, STYLES, styleKey, type Part, type Style } from './styles';

/** The id of the style chosen for each part. Parts left out are as at the start. */
export type OutfitSave = Partial<Record<Part, string>>;
export type Worn = Readonly<Record<Part, Style>>;

/** What the player is wearing. */
export class Outfit {
  private readonly wallet: Wallet;
  private chosen: OutfitSave = {};
  private current: Worn;
  private readonly listeners = new Set<(worn: Worn) => void>();

  constructor(wallet: Wallet) {
    this.wallet = wallet;
    this.current = this.find();
    wallet.subscribe(() => this.update());
  }

  get save(): OutfitSave {
    return this.chosen;
  }

  get worn(): Worn {
    return this.current;
  }

  owns(part: Part, style: Style): boolean {
    return style.price === 0 || this.wallet.styles.includes(styleKey(part, style));
  }

  /** Puts it on. Does nothing with something that was not bought yet. */
  wear(part: Part, style: Style): void {
    if (this.owns(part, style)) this.restore({ ...this.chosen, [part]: style.id });
  }

  /** Buys it and puts it on. Returns whether there were enough coins. */
  buy(part: Part, style: Style): boolean {
    if (!this.wallet.buyStyle(styleKey(part, style))) return false;
    this.wear(part, style);
    return true;
  }

  /** Calls the listener now and after every change. Returns a function that unsubscribes. */
  subscribe(listener: (worn: Worn) => void): () => void {
    this.listeners.add(listener);
    listener(this.current);
    return () => this.listeners.delete(listener);
  }

  restore(save: OutfitSave): void {
    this.chosen = save;
    this.update();
  }

  /** The wallet reports every coin, so this only passes on real changes. */
  private update(): void {
    const worn = this.find();
    if (PARTS.every((part) => worn[part] === this.current[part])) return;
    this.current = worn;
    for (const listener of this.listeners) listener(worn);
  }

  private find(): Worn {
    const styleOf = (part: Part): Style => {
      const styles = STYLES[part];
      return styles.find((s) => s.id === this.chosen[part] && this.owns(part, s)) ?? styles[0]!;
    };
    return {
      hair: styleOf('hair'),
      shirt: styleOf('shirt'),
      headphones: styleOf('headphones'),
      umbrella: styleOf('umbrella'),
    };
  }
}
