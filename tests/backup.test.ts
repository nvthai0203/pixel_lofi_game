import { describe, expect, it } from 'vitest';
import { applyBackup, backupName, makeBackup, readBackup } from '../src/backup/backup';
import { Fishing } from '../src/fishing/Fishing';
import { bindFishingStorage } from '../src/fishing/fishingStorage';
import { bindFocusStorage } from '../src/focus/focusStorage';
import { FocusTimer } from '../src/focus/FocusTimer';
import { Wallet } from '../src/shop/Wallet';
import { bindWalletStorage } from '../src/shop/walletStorage';

/** `room` limits how many items fit. */
const device = (start: Record<string, string> = {}, room = Infinity) => {
  const items = new Map(Object.entries(start));
  const storage = {
    getItem: (key: string) => items.get(key) ?? null,
    removeItem: (key: string) => void items.delete(key),
    setItem: (key: string, value: string) => {
      if (!items.has(key) && items.size >= room) throw new Error('Full');
      items.set(key, value);
    },
  };
  return { items, storage: () => storage };
};
const now = new Date(2027, 0, 31, 9, 5);

describe('backup', () => {
  it('moves everything to another device', () => {
    const old = device();
    let time = now.getTime();
    const timer = new FocusTimer(() => time);
    bindFocusStorage(timer, old.storage);
    const wallet = new Wallet();
    bindWalletStorage(wallet, old.storage);
    const fishing = new Fishing(wallet, () => 0);
    bindFishingStorage(fishing, old.storage);
    timer.choosePreset(2);
    fishing.cast();
    timer.toggle();
    time += 50 * 60_000;
    timer.tick();
    wallet.setSessions(timer.state);
    wallet.buyFood();

    const other = device({ 'pixel-lofi:cats': '{"meals":3}', 'pixel-lofi:music': '{"volume":5}', other: 'x' });
    const backup = readBackup(makeBackup(old.storage, now))!;
    expect([backup.completed, backup.savedAt]).toEqual([1, now]);
    expect(applyBackup(backup, other.storage)).toBe(true);

    const moved = new FocusTimer(() => time);
    bindFocusStorage(moved, other.storage);
    expect(moved.state).toMatchObject({ phase: 'idle', preset: 2, completed: 1, history: timer.state.history });
    const movedWallet = new Wallet();
    bindWalletStorage(movedWallet, other.storage);
    movedWallet.setSessions(moved.state);
    expect([movedWallet.balance, movedWallet.food]).toEqual([44, 1]);
    expect(other.items.get('pixel-lofi:fishing')).toBe(old.items.get('pixel-lofi:fishing'));
    // What the copy does not have is gone, and what is not part of it stays.
    expect(other.items.has('pixel-lofi:cats')).toBe(false);
    expect(other.items.has('pixel-lofi:replaced')).toBe(false);
    expect([other.items.get('pixel-lofi:music'), other.items.get('other')]).toEqual(['{"volume":5}', 'x']);
  });

  it('works on a device without anything saved', () => {
    expect(readBackup(makeBackup(device().storage, now))).toMatchObject({ completed: 0, items: new Map() });
  });

  it.each(['', '{', 'null', '7', '[]', '{"app":"other","savedAt":"2027-01-01","items":{}}', '{"app":"pixel-lofi","items":{}}', '{"app":"pixel-lofi","savedAt":"2027-01-01","items":null}'])(
    'refuses other files: %s',
    (text) => expect(readBackup(text)).toBeNull(),
  );

  it('takes only what belongs to the game', () => {
    const items = { 'pixel-lofi:cats': '{}', 'pixel-lofi:tasks': 5, evil: 'x' };
    const backup = readBackup(JSON.stringify({ app: 'pixel-lofi', savedAt: '2027-01-01', items }));
    expect([...backup!.items.keys()]).toEqual(['pixel-lofi:cats']);
  });

  it('changes nothing when there is no room', () => {
    const before = { 'pixel-lofi:completed-sessions': '9', 'pixel-lofi:scenery': '{}' };
    const full = device(before, 3);
    const items = { 'pixel-lofi:completed-sessions': '1', 'pixel-lofi:history': '{}', 'pixel-lofi:cats': '{}' };
    const backup = readBackup(JSON.stringify({ app: 'pixel-lofi', savedAt: '2027-01-01', items }))!;
    expect(applyBackup(backup, full.storage)).toBe(false);
    expect(Object.fromEntries(full.items)).toEqual(before);
  });

  it('reports a browser that blocks storage', () => {
    const backup = readBackup(makeBackup(device().storage, now))!;
    const blocked = () => {
      throw new Error('Blocked');
    };
    expect(applyBackup(backup, blocked)).toBe(false);
  });

  it('is named after the day', () => {
    expect(backupName(now)).toBe('pixel-lofi-sao-luu-2027-01-31.json');
  });
});
