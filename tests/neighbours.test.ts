import { beforeEach, describe, expect, it } from 'vitest';
import { FRIEND_COINS, Neighbours } from '../src/neighbours/Neighbours';
import { bindNeighbourStorage, NEIGHBOURS_KEY } from '../src/neighbours/neighbourStorage';
import { neighbour, NEIGHBOURS, type Moment } from '../src/neighbours/people';
import { Wallet } from '../src/shop/Wallet';

const DAY = 86_400_000;
const at = (day: number): Moment => ({
  now: new Date(new Date(2027, 2, 1, 15).getTime() + day * DAY),
  look: { hour: 15, raining: false, snowing: false, market: false, blackout: false, holiday: null },
  sessions: 0,
  treat: null,
  adopted: false,
});

describe('people', () => {
  it.each(NEIGHBOURS.map((person) => [person.name, person] as const))('%s has enough to say, in short lines', (_, person) => {
    expect(new Set(person.stories.map(({ title }) => title)).size).toBe(5);
    expect(person.topics.filter(({ when }) => !when).length).toBeGreaterThanOrEqual(3);
    const lines = [
      ...person.stories.flatMap((story) => story.lines),
      ...person.topics.map(({ text }) => text),
      person.missed(120),
      person.busy(12),
      person.regular(100),
      person.hello,
    ];
    expect(new Set(lines).size).toBe(lines.length);
    // At most five lines next to the face on a phone.
    for (const line of lines) expect(line.length).toBeLessThanOrEqual(120);
  });
});

describe('Neighbours', () => {
  let items: Map<string, string>;
  const storage = () => ({
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
  });
  const openPage = () => {
    const wallet = new Wallet();
    const neighbours = new Neighbours(wallet);
    return { wallet, neighbours, saved: bindNeighbourStorage(neighbours, storage) };
  };
  const linh = neighbour('linh');
  /** Listens to the end. */
  const hear = (neighbours: Neighbours, moment: Moment) => {
    const chat = neighbours.talk('linh', moment);
    return chat.story === null ? null : neighbours.heard('linh', chat.story, moment.now);
  };
  beforeEach(() => {
    items = new Map();
  });

  it('introduces somebody first, and tells the next story another day', () => {
    const { neighbours } = openPage();
    expect(neighbours.labelFor('linh', at(0).now)).toBe('Làm quen với cô pha chế');
    expect(neighbours.talk('linh', at(0))).toEqual({ story: 0, lines: linh.stories[0]!.lines });
    neighbours.heard('linh', 0, at(0).now);
    expect(neighbours.labelFor('linh', at(0).now)).toBe('Hỏi thăm Linh');
    expect(neighbours.talk('linh', at(0))).toMatchObject({ story: null, lines: [expect.any(String)] });
    expect(neighbours.labelFor('linh', at(1).now)).toBe('Nghe Linh kể chuyện');
    expect(neighbours.talk('linh', at(1))).toEqual({ story: 1, lines: [linh.hello, ...linh.stories[1]!.lines] });
  });

  it('tells a story again that was not heard to the end', () => {
    const { neighbours } = openPage();
    neighbours.talk('linh', at(0));
    expect(neighbours.talk('linh', at(0)).story).toBe(0);
    expect(neighbours.labelFor('linh', at(0).now)).toBe('Làm quen với cô pha chế');
  });

  it('has a story after every session, without saying hello again', () => {
    const { neighbours } = openPage();
    hear(neighbours, at(0));
    neighbours.setCompleted(1);
    expect(neighbours.talk('linh', at(0))).toEqual({ story: 1, lines: linh.stories[1]!.lines });
  });

  it('remembers how long the player was away, and how often they came', () => {
    const { neighbours } = openPage();
    for (const day of [0, 1, 2, 3]) hear(neighbours, at(day));
    expect(neighbours.talk('linh', at(4)).lines[0]).toBe(linh.regular(5));
    expect(neighbours.talk('linh', { ...at(5), sessions: 6 }).lines[0]).toBe(linh.busy(6));
    expect(neighbours.talk('linh', at(7)).lines[0]).toBe(linh.hello);
    expect(neighbours.talk('linh', { ...at(12), sessions: 6 }).lines[0]).toBe(linh.missed(5));
  });

  it('makes friends with the last story, once', () => {
    const { neighbours, wallet } = openPage();
    expect([0, 1, 2, 3, 4, 5].map((day) => hear(neighbours, at(day)))).toEqual([false, false, false, false, true, null]);
    expect(neighbours.friends).toEqual(['linh']);
    expect(neighbours.heard('linh', 4, at(6).now)).toBe(false);
    expect([wallet.balance, wallet.owned]).toEqual([FRIEND_COINS, ['photos']]);
  });

  it('talks about what is going on first, and about something else the next time', () => {
    const { neighbours } = openPage();
    hear(neighbours, at(0));
    const rain = { ...at(0), look: { ...at(0).look, raining: true } };
    const [first, second] = [neighbours.talk('linh', rain), neighbours.talk('linh', rain)];
    expect(first.lines).toEqual([linh.topics[0]!.text]);
    expect(second.lines).not.toEqual(first.lines);
  });

  it('is remembered, also in another tab', () => {
    const [first, other] = [openPage(), openPage()];
    hear(first.neighbours, at(0));
    other.saved.reload();
    for (const { neighbours } of [other, openPage()]) {
      expect(neighbours.save).toEqual(first.neighbours.save);
      expect(neighbours.hasStory('linh', at(0).now)).toBe(false);
    }
    // The other tab had already begun with the same story.
    expect(other.neighbours.heard('linh', 0, at(0).now)).toBe(false);
  });

  it.each([
    '{',
    '7',
    'null',
    '{"linh":3}',
    '{"linh":{"told":-1}}',
    '{"linh":{"told":1,"storyDay":"x","storyAt":0,"visits":1,"lastDay":"2027-03-01"}}',
    '{"linh":{"told":1,"storyDay":"2027-03-01","storyAt":0,"visits":1,"lastDay":"2027-99-99"}}',
    '{"stranger":{"told":1,"storyDay":"2027-03-01","storyAt":0,"visits":1,"lastDay":"2027-03-01"}}',
  ])('leaves out damaged parts: %s', (text) => {
    items.set(NEIGHBOURS_KEY, text);
    expect(openPage().neighbours.save).toEqual({});
  });
});
