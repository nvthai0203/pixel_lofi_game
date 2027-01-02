import { readItem, writeItem, type GetStorage } from '../storage';
import { letterText } from './letters';
import { MAX_LETTER, MAX_OWN, NO_MAIL, type Mailbox, type MailSave, type OwnLetter, type Received } from './Mailbox';

export const MAIL_KEY = 'pixel-lofi:mail';

/** Keeps the letters in this browser. */
export function bindMailStorage(mailbox: Mailbox, storage: GetStorage): { reload(): void } {
  let saved = mailbox.save;
  /** Takes over what is saved, which another tab may have changed. */
  const reload = () => {
    saved = parse(readItem(storage, MAIL_KEY));
    mailbox.restore(saved);
  };
  reload();
  mailbox.subscribe(({ save }) => {
    if (save === saved) return;
    saved = save;
    writeItem(storage, MAIL_KEY, JSON.stringify(save));
  });
  return { reload };
}

type Loose<T> = Partial<Record<keyof T, unknown>> | null | undefined;

const isDay = (day: unknown): day is string =>
  typeof day === 'string' && /^\d{4}-\d\d-\d\d$/.test(day) && !Number.isNaN(Date.parse(day));

function parseReceived(data: Loose<Received>): Received[] {
  const { id, on } = data ?? {};
  return typeof id === 'string' && letterText(id) && isDay(on) ? [{ id, on }] : [];
}

function parseOwn(data: Loose<OwnLetter>): OwnLetter[] {
  const { text, wrote, due, taken } = data ?? {};
  if (typeof text !== 'string' || !text.trim() || !isDay(wrote) || !isDay(due)) return [];
  return [{ text: text.slice(0, MAX_LETTER), wrote, due, taken: taken === true }];
}

/** Keeps every letter that is still readable. */
function parse(text: string | null): MailSave {
  let data: Loose<MailSave> = null;
  try {
    data = JSON.parse(text ?? 'null');
  } catch {
    // Damaged: start with an empty box.
  }
  if (typeof data !== 'object' || data === null) return NO_MAIL;
  const all = Array.isArray(data.taken) ? data.taken.flatMap(parseReceived) : [];
  const taken = all.filter(({ id }, i) => all.findIndex((other) => other.id === id) === i);
  const waiting = parseReceived(data.waiting as Loose<Received>)[0] ?? null;
  return {
    waiting: waiting && taken.some(({ id }) => id === waiting.id) ? null : waiting,
    taken,
    next: isDay(data.next) ? data.next : '',
    own: Array.isArray(data.own) ? data.own.flatMap(parseOwn).slice(0, MAX_OWN) : [],
  };
}
