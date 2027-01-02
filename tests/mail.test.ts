import { beforeEach, describe, expect, it } from 'vitest';
import { makeBackup } from '../src/backup/backup';
import { dayKey } from '../src/focus/history';
import { LETTERS, WELCOME } from '../src/mail/letters';
import { DELAYS, Mailbox, MAX_LETTER, MAX_OWN, type Delay } from '../src/mail/Mailbox';
import { bindMailStorage, MAIL_KEY } from '../src/mail/mailStorage';
import { neighbour, NEIGHBOURS, type Moment, type NeighbourId } from '../src/neighbours/people';
import { Wallet } from '../src/shop/Wallet';

const day = (n: number) => new Date(2027, 2, 1 + n, 15);
const moment = (n: number, change: Partial<Moment> = {}): Moment => ({
  now: day(n),
  look: { hour: 15, raining: false, snowing: false, market: false, blackout: false, holiday: null },
  sessions: 0,
  treat: null,
  adopted: false,
  ...change,
});

describe('letters', () => {
  it('have different names and texts that fit a letter', () => {
    expect(new Set(LETTERS.map(({ id }) => id)).size).toBe(LETTERS.length);
    expect(new Set(LETTERS.map(({ text }) => text)).size).toBe(LETTERS.length);
    for (const { text } of LETTERS) expect(text.length).toBeLessThanOrEqual(MAX_LETTER);
  });

  it.each(NEIGHBOURS.map(({ id }) => id))('%s writes from the first story to the last', (id) => {
    const told = LETTERS.filter(({ from }) => from === id).map((letter) => letter.told!);
    expect(Math.min(...told)).toBe(1);
    expect(Math.max(...told)).toBe(neighbour(id).stories.length);
  });

  it('say who must be known only for neighbours', () => {
    const ids: string[] = NEIGHBOURS.map(({ id }) => id);
    for (const { from, told } of LETTERS) expect(told !== undefined).toBe(ids.includes(from));
  });
});

describe('Mailbox', () => {
  let items: Map<string, string>;
  const storage = () => ({
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
  });
  const openPage = (random = () => 0) => {
    const wallet = new Wallet();
    const mailbox = new Mailbox(wallet, random);
    return { wallet, mailbox, saved: bindMailStorage(mailbox, storage) };
  };
  const visit = (mailbox: Mailbox, n: number, told: Partial<Record<NeighbourId, number>> = {}, change: Partial<Moment> = {}) => {
    mailbox.deliver(day(n), () => ({ moment: moment(n, change), told: (id) => told[id] ?? 0 }));
    return mailbox.collect(day(n)).map(({ key }) => key);
  };
  const everybody = Object.fromEntries(NEIGHBOURS.map(({ id }) => [id, 5]));

  beforeEach(() => {
    items = new Map();
  });

  it('welcomes the player at once, with coins that are only paid once', () => {
    const { mailbox, wallet } = openPage();
    mailbox.deliver(day(0), () => ({ moment: moment(0), told: () => 0 }));
    expect(mailbox.waiting).toBe(1);
    expect(mailbox.letters).toEqual([]);
    const [letter] = mailbox.collect(day(0));
    expect(letter!.key).toBe(WELCOME);
    expect(wallet.balance).toBe(letter!.coins);
    expect(mailbox.collect(day(0))).toEqual([]);
    expect(wallet.balance).toBe(letter!.coins);
    expect(mailbox.letters).toHaveLength(1);
  });

  it.each([
    [0, 2],
    [0.99, 3],
  ])('pauses between two letters (random %d)', (random, days) => {
    const { mailbox } = openPage(() => random);
    visit(mailbox, 0);
    for (let n = 0; n < days; n++) expect(visit(mailbox, n)).toEqual([]);
    expect(visit(mailbox, days)).toHaveLength(1);
  });

  it('holds one letter however long the player was away', () => {
    const { mailbox } = openPage();
    visit(mailbox, 0);
    for (let n = 1; n < 60; n++) mailbox.deliver(day(n), () => ({ moment: moment(n), told: () => 5 }));
    expect(mailbox.waiting).toBe(1);
  });

  it('only brings letters from those the player knows well enough', () => {
    const { mailbox } = openPage(Math.random);
    const got = Array.from({ length: 30 }, (_, i) => visit(mailbox, i * 3, { linh: 3 })).flat();
    expect(got).toContain('linh-2');
    expect(got).not.toContain('linh-3');
    expect(got.some((key) => key.startsWith('tu'))).toBe(false);
  });

  it('brings every letter once, and special ones first', () => {
    const { mailbox } = openPage(Math.random);
    visit(mailbox, 0);
    expect(visit(mailbox, 3, everybody, { adopted: true })).toEqual(['cat-1']);
    const tet = { look: { ...moment(0).look, holiday: 'tet' as const } };
    expect(visit(mailbox, 6, everybody, tet)).toEqual(['sau-tet']);
    for (let n = 9; n < 200; n += 3) visit(mailbox, n, everybody);
    const usual = LETTERS.filter(({ when }) => !when).length;
    expect(mailbox.letters).toHaveLength(usual + 2);
    expect(mailbox.waiting).toBe(0);
  });

  it('goes on after the clock was wrong', () => {
    const { mailbox } = openPage();
    visit(mailbox, 4000);
    expect(visit(mailbox, 0, everybody)).toHaveLength(1);
  });

  it.each<[Delay, Date, string]>([
    ['week', new Date(2027, 11, 28), '2028-01-04'],
    ['month', new Date(2027, 0, 31), '2027-02-28'],
    ['season', new Date(2027, 10, 30), '2028-02-29'],
    ['year', new Date(2028, 1, 29), '2029-02-28'],
  ])('knows when a letter to oneself arrives: %s', (delay, from, to) => {
    expect(dayKey(DELAYS[delay].after(from))).toBe(to);
  });

  it('keeps a letter to oneself closed until its day', () => {
    const { mailbox, wallet } = openPage();
    visit(mailbox, 0);
    const coins = wallet.balance;
    expect(mailbox.write('  Chào mình!  ', 'week', day(0))).toBe('2027-03-08');
    mailbox.deliver(day(6), () => ({ moment: moment(6), told: () => 0 }));
    mailbox.collect(day(6));
    expect(mailbox.letters.some(({ from }) => from === 'self')).toBe(false);
    expect(mailbox.underway).toHaveLength(1);
    expect(visit(mailbox, 7)).toEqual(['self-0']);
    expect(mailbox.letters[0]).toMatchObject({ text: 'Chào mình!', wrote: '2027-03-01', on: '2027-03-08' });
    expect(mailbox.underway).toEqual([]);
    expect(wallet.balance).toBeGreaterThanOrEqual(coins);
  });

  it('does not send empty letters, or more than it can keep', () => {
    const { mailbox } = openPage();
    expect(mailbox.write('  \n ', 'week', day(0))).toBeNull();
    for (let i = 0; i < MAX_OWN; i++) mailbox.write(`Thư ${i}`, 'week', day(0));
    expect(mailbox.isFull).toBe(true);
    expect(mailbox.write('Thêm', 'week', day(0))).toBeNull();
    expect(mailbox.save.own).toHaveLength(MAX_OWN);
  });

  it('remembers everything on the next visit, and in a backup', () => {
    const { mailbox } = openPage();
    visit(mailbox, 0);
    mailbox.write('Chào mình!', 'month', day(0));
    expect(openPage().mailbox.save).toEqual(mailbox.save);
    expect(makeBackup(storage, day(0))).toContain('Chào mình!');
  });

  it('keeps what is readable of a damaged save', () => {
    const good = { text: 'Chào', wrote: '2027-03-01', due: '2027-04-01', taken: false };
    const save = {
      waiting: { id: WELCOME, on: '2027-03-01' },
      taken: [{ id: WELCOME, on: '2027-03-01' }, { id: 'gone', on: '2027-03-01' }, null, 3],
      next: 'soon',
      own: [good, { ...good, due: 'never' }, { ...good, text: 5 }, null],
    };
    items.set(MAIL_KEY, JSON.stringify(save));
    expect(openPage().mailbox.save).toEqual({ waiting: null, taken: [save.taken[0]], next: '', own: [good] });
    for (const text of ['{', 'null', '[]', '7']) {
      items.set(MAIL_KEY, text);
      expect(openPage().mailbox.save.own).toEqual([]);
    }
  });
});
