import { dayKey } from '../focus/history';
import type { Moment, NeighbourId } from '../neighbours/people';
import type { Wallet } from '../shop/Wallet';
import { LETTERS, letterText, WELCOME, type LetterText, type Sender } from './letters';

export const MAX_LETTER = 600;
/** Letters to oneself, on the way and arrived. Nothing is ever thrown away. */
export const MAX_OWN = 200;
/** Days between taking out a letter and the next one from somebody else. */
const PAUSE_DAYS = [2, 3] as const;

/** When a letter to oneself can arrive. */
export const DELAYS = {
  week: { name: 'Tuần sau', after: (day: Date) => later(day, 0, 7) },
  month: { name: 'Tháng sau', after: (day: Date) => later(day, 1) },
  season: { name: 'Ba tháng sau', after: (day: Date) => later(day, 3) },
  year: { name: 'Năm sau', after: (day: Date) => later(day, 12) },
} satisfies Record<string, { name: string; after: (day: Date) => Date }>;
export type Delay = keyof typeof DELAYS;

/** By calendar. A month after January 31 is the last day of February. */
function later(day: Date, months: number, days = 0): Date {
  const [year, month] = [day.getFullYear(), day.getMonth() + months];
  const last = new Date(year, month + 1, 0).getDate();
  return new Date(year, month, Math.min(day.getDate(), last) + days);
}

/** A letter somebody sent, and the dayKey() of its arrival. */
export interface Received {
  id: string;
  on: string;
}

/** A letter to oneself, with the days of writing and arrival. */
export interface OwnLetter {
  text: string;
  wrote: string;
  due: string;
  /** Taken out of the mailbox. */
  taken: boolean;
}

export interface MailSave {
  /** In the mailbox. There is never more than one, however long the player was away. */
  waiting: Received | null;
  taken: readonly Received[];
  /** The first day on which somebody else may write again. */
  next: string;
  own: readonly OwnLetter[];
}

/** A letter to read. */
export interface Letter {
  key: string;
  from: Sender;
  on: string;
  /** Only on letters to oneself. */
  wrote?: string;
  text: string;
  coins: number;
}

export const NO_MAIL: MailSave = { waiting: null, taken: [], next: '', own: [] };

const fromOther = ({ id, on }: Received): Letter[] => {
  const letter = letterText(id);
  return letter ? [{ key: id, from: letter.from, on, text: letter.text, coins: letter.coins }] : [];
};
const fromSelf = ({ text, wrote, due }: OwnLetter, i: number): Letter => ({
  key: `self-${i}`,
  from: 'self',
  on: due,
  wrote,
  text,
  coins: 0,
});

/** The red box next to the door. */
export class Mailbox {
  private current = NO_MAIL;
  private today = '';
  private readonly wallet: Pick<Wallet, 'earn'>;
  private readonly random: () => number;
  private readonly listeners = new Set<(mailbox: Mailbox) => void>();

  constructor(wallet: Pick<Wallet, 'earn'>, random = Math.random) {
    this.wallet = wallet;
    this.random = random;
  }

  get save(): MailSave {
    return this.current;
  }

  /** Letters in the mailbox. */
  get waiting(): number {
    return (this.current.waiting ? 1 : 0) + this.current.own.filter((letter) => this.hasArrived(letter)).length;
  }

  /** Everything taken out so far, the newest first. */
  get letters(): Letter[] {
    const { taken, own } = this.current;
    const mine = own.flatMap((letter, i) => (letter.taken ? [fromSelf(letter, i)] : []));
    // Stable, and both lists are in the order of their arrival.
    return [...taken.flatMap(fromOther), ...mine].reverse().sort((a, b) => b.on.localeCompare(a.on));
  }

  /** Letters to oneself that are still on their way, the next one first. */
  get underway(): OwnLetter[] {
    return this.current.own.filter(({ taken }) => !taken).sort((a, b) => a.due.localeCompare(b.due));
  }

  get isFull(): boolean {
    return this.current.own.length >= MAX_OWN;
  }

  /** Calls the listener now and after every change. Returns a function that unsubscribes. */
  subscribe(listener: (mailbox: Mailbox) => void): () => void {
    this.listeners.add(listener);
    listener(this);
    return () => this.listeners.delete(listener);
  }

  /** The postman comes by. Called again and again. */
  deliver(now: Date, situation: () => { moment: Moment; told: (id: NeighbourId) => number }): void {
    const today = dayKey(now);
    const before = this.waiting;
    this.today = today;
    const { waiting, next } = this.current;
    // A date further away than any pause was saved while the clock was wrong.
    const isDue = today >= next || next > dayKey(later(now, 0, PAUSE_DAYS[1]));
    const letter = !waiting && isDue ? this.choose(situation()) : undefined;
    if (letter) this.restore({ ...this.current, waiting: { id: letter.id, on: today } });
    else if (this.waiting !== before) this.emit();
  }

  /** Takes out everything, with the coins. Returns what it was. */
  collect(now: Date): Letter[] {
    const { waiting, taken, own } = this.current;
    const arrived = own.filter((letter) => this.hasArrived(letter));
    const letters = [
      ...(waiting ? fromOther(waiting) : []),
      ...own.flatMap((letter, i) => (arrived.includes(letter) ? [fromSelf(letter, i)] : [])),
    ];
    if (letters.length === 0) return [];
    const pause = PAUSE_DAYS[Math.floor(this.random() * PAUSE_DAYS.length)]!;
    this.restore({
      waiting: null,
      taken: waiting ? [...taken, waiting] : taken,
      next: waiting ? dayKey(later(now, 0, pause)) : this.current.next,
      own: own.map((letter) => (arrived.includes(letter) ? { ...letter, taken: true } : letter)),
    });
    const coins = letters.reduce((sum, letter) => sum + letter.coins, 0);
    if (coins > 0) this.wallet.earn(coins);
    return letters;
  }

  /** Sends a letter to oneself. Returns the day it arrives, or null when it was not sent. */
  write(text: string, delay: Delay, now: Date): string | null {
    const trimmed = text.trim().slice(0, MAX_LETTER);
    if (!trimmed || this.isFull) return null;
    const due = dayKey(DELAYS[delay].after(now));
    this.restore({ ...this.current, own: [...this.current.own, { text: trimmed, wrote: dayKey(now), due, taken: false }] });
    return due;
  }

  restore(save: MailSave): void {
    this.current = save;
    this.emit();
  }

  private hasArrived({ taken, due }: OwnLetter): boolean {
    return !taken && due <= this.today;
  }

  private choose({ moment, told }: { moment: Moment; told: (id: NeighbourId) => number }): LetterText | undefined {
    const known = new Set(this.current.taken.map(({ id }) => id));
    if (!known.has(WELCOME)) return letterText(WELCOME);
    const ready = LETTERS.filter(
      (letter) =>
        !known.has(letter.id) &&
        (letter.told === undefined || told(letter.from as NeighbourId) >= letter.told) &&
        (letter.when?.(moment) ?? true),
    );
    const special = ready.filter(({ when }) => when);
    const pool = special.length > 0 ? special : ready;
    return pool[Math.floor(this.random() * pool.length)];
  }

  private emit(): void {
    for (const listener of this.listeners) listener(this);
  }
}
