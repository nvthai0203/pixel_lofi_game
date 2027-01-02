import { beforeEach, describe, expect, it } from 'vitest';
import { MusicPlayer } from '../src/audio/MusicPlayer';
import { TRACKS } from '../src/audio/tracks';
import { CASSETTE } from '../src/art/cassette';
import { TAPES } from '../src/tapes/tapeKinds';
import { Tapes } from '../src/tapes/Tapes';
import { bindTapeStorage, TAPES_KEY } from '../src/tapes/tapeStorage';
import * as books from '../src/world/bookshop';
import * as cafe from '../src/world/cafe';
import { contains, distance, type Point, type Rect } from '../src/world/geometry';
import type { Interactable } from '../src/world/interactable';
import * as market from '../src/world/market';
import * as office from '../src/world/office';
import { WalkMap } from '../src/world/path';
import * as pho from '../src/world/phoShop';
import * as roof from '../src/world/roof';
import * as street from '../src/world/street';
import * as train from '../src/world/train';

let items: Map<string, string>;
const open = () => {
  const tapes = new Tapes();
  const storage = () => ({
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
  });
  return { tapes, ...bindTapeStorage(tapes, storage) };
};
beforeEach(() => {
  items = new Map();
});

describe('Tapes', () => {
  it('has one lying about from the start, and the next one after another session', () => {
    const { tapes } = open();
    tapes.setCompleted(12);
    expect(tapes.lost).toBe(TAPES[0]);
    expect(tapes.pickUp()).toBe(TAPES[0]);
    expect(tapes.lost).toBeNull();
    expect(tapes.pickUp()).toBeNull();
    tapes.setCompleted(13);
    expect(tapes.lost).toBe(TAPES[1]);
  });

  it('runs out', () => {
    const { tapes } = open();
    for (let i = 0; i < TAPES.length; i++) {
      tapes.setCompleted(i);
      expect(tapes.pickUp()).not.toBeNull();
    }
    tapes.setCompleted(100);
    expect(tapes.lost).toBeNull();
    expect(tapes.found).toEqual(TAPES);
  });

  it('tells about each one once', () => {
    const { tapes } = open();
    expect(tapes.tell()).toBe(TAPES[0]);
    expect(tapes.tell()).toBeNull();
    expect(open().tapes.tell()).toBeNull();
    tapes.pickUp();
    expect(tapes.tell()).toBeNull();
    tapes.setCompleted(1);
    expect(tapes.tell()).toBe(TAPES[1]);
  });
});

describe('bindTapeStorage', () => {
  it('remembers what was found', () => {
    open().tapes.pickUp();
    const { tapes } = open();
    expect(tapes.found).toEqual([TAPES[0]]);
    expect(tapes.lost).toBeNull();
  });

  it.each(['{', 'null', '3', '[]', '{"found":"cafe","foundAt":-1,"told":1}', '{"found":["x"],"foundAt":"2"}'])(
    'starts without any when the saved text is %s',
    (text) => {
      items.set(TAPES_KEY, text);
      expect(open().tapes.save).toEqual({ found: [], foundAt: null, told: false });
    },
  );
});

describe('the player', () => {
  it('can only choose the tapes that were found', () => {
    const music = new MusicPlayer();
    const { track } = TAPES[2];
    music.restore({ track: track.title });
    expect(music.state.track).toBe(TRACKS[0]);
    music.setLibrary([...TRACKS, track]);
    music.restore({ track: track.title });
    expect(music.state.track).toBe(track);
  });

  it('puts on a new tape without making a sound', () => {
    const music = new MusicPlayer();
    music.insert(TAPES[1].track);
    expect(music.state).toMatchObject({ playing: false, track: TAPES[1].track });
  });
});

describe('where they lie', () => {
  const PLACES: Record<string, { floor: Rect; solids: readonly Rect[]; entrance: Point; things: readonly Interactable<string>[] }> = {
    cafe: { floor: cafe.CAFE_FLOOR, solids: cafe.CAFE_SOLIDS, entrance: cafe.CAFE_ENTRANCE, things: cafe.CAFE_INTERACTABLES },
    books: { floor: books.BOOKS_FLOOR, solids: books.BOOKS_SOLIDS, entrance: books.BOOKS_ENTRANCE, things: books.BOOKS_INTERACTABLES },
    street: { floor: street.STREET_FLOOR, solids: street.STREET_SOLIDS, entrance: street.STREET_START, things: street.STREET_INTERACTABLES },
    roof: { floor: roof.ROOF_FLOOR, solids: roof.ROOF_SOLIDS, entrance: roof.ROOF_ENTRANCE, things: roof.ROOF_INTERACTABLES },
    pho: { floor: pho.PHO_FLOOR, solids: pho.PHO_SOLIDS, entrance: pho.PHO_ENTRANCE, things: pho.PHO_INTERACTABLES },
    office: { floor: office.OFFICE_FLOOR, solids: office.OFFICE_SOLIDS, entrance: office.OFFICE_ENTRANCE, things: office.OFFICE_INTERACTABLES },
    train: { floor: train.TRAIN_FLOOR, solids: train.TRAIN_SOLIDS, entrance: train.TRAIN_ENTRANCE, things: train.TRAIN_INTERACTABLES },
    market: { floor: market.MARKET_FLOOR, solids: market.MARKET_SOLIDS, entrance: market.MARKET_ENTRANCE, things: market.MARKET_INTERACTABLES },
  };

  it.each(TAPES.map((tape) => [tape.id, tape] as const))('%s can be walked up to, and tapped', (_, { at, place }) => {
    const { floor, solids, entrance, things } = PLACES[place]!;
    const map = new WalkMap(floor, solids);
    expect(map.isFree(at)).toBe(true);
    expect(map.findPath(entrance, at).at(-1)).toEqual(at);
    expect(distance(entrance, at)).toBeGreaterThan(40);
    const middle = { x: at.x, y: at.y - 4 };
    expect(things.filter(({ hitArea }) => contains(hitArea, middle)).map(({ id }) => id)).toEqual([]);
  });

  it('has a picture with even rows', () => {
    for (const row of CASSETTE) expect(row).toHaveLength(CASSETTE[0]!.length);
  });
});
