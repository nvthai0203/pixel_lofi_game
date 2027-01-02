import { beforeEach, describe, expect, it } from 'vitest';
import { PLANT_SIZE, plantPainter } from '../src/art/plants';
import { Garden, SESSIONS_TO_BLOOM } from '../src/garden/Garden';
import { bindGardenStorage, GARDEN_KEY } from '../src/garden/gardenStorage';
import { pickPlant, PLANT_KINDS, type PlantId } from '../src/garden/plants';
import { lookAt, type Look, type Surroundings } from '../src/scenery/look';
import { Wallet } from '../src/shop/Wallet';

const look = (hour: number, around: Partial<Surroundings> = {}): Look =>
  lookAt(hour, { season: 'summer', holiday: null, raining: false, snowing: false, ...around });
const noon = look(12);

let items: Map<string, string>;
const storage = () => ({
  getItem: (key: string) => items.get(key) ?? null,
  setItem: (key: string, value: string) => void items.set(key, value),
});
beforeEach(() => {
  items = new Map();
});
const openPage = (random = () => 0) => {
  const wallet = new Wallet();
  const garden = new Garden(wallet, random);
  const saved = bindGardenStorage(garden, storage);
  return { wallet, garden, saved };
};

describe('pickPlant', () => {
  const growing = (at: Look) => {
    const found = new Set<PlantId>();
    for (let i = 0; i < 1000; i++) found.add(pickPlant(at, () => true, () => i / 1000).id);
    return found;
  };

  it('depends on when it is sown', () => {
    expect([...growing(noon)].sort()).toEqual(['chilli', 'daisy', 'rose', 'sunflower']);
    expect(growing(look(23, { raining: true }))).toContain('nightBloom');
    expect(growing(look(23, { raining: true }))).toContain('lavender');
  });

  it('can grow every kind at some point', () => {
    const all = new Set<PlantId>();
    for (const season of ['spring', 'summer', 'autumn', 'winter'] as const) {
      for (const raining of [false, true]) growing(look(23, { season, raining })).forEach((id) => all.add(id));
    }
    growing(look(12, { season: 'spring', holiday: 'tet' })).forEach((id) => all.add(id));
    expect(all.size).toBe(PLANT_KINDS.length);
  });
});

describe('Garden', () => {
  it('grows with every finished session', () => {
    const { garden } = openPage();
    garden.setCompleted(7);
    expect(garden.stage).toBeNull();
    garden.sow(noon);
    expect(garden.stage).toBe(0);
    garden.setCompleted(9);
    expect([garden.stage, garden.isRipe, garden.harvest(noon)]).toEqual([2, false, null]);
    garden.setCompleted(7 + SESSIONS_TO_BLOOM + 3);
    expect([garden.stage, garden.isRipe]).toEqual([SESSIONS_TO_BLOOM, true]);
  });

  it('pays for the harvest once, and sows again', () => {
    const { garden, wallet } = openPage();
    garden.sow(noon);
    garden.setCompleted(SESSIONS_TO_BLOOM);
    expect(garden.harvest(noon)).toMatchObject({ plant: { id: 'daisy' }, isNew: true });
    expect([wallet.balance, garden.count('daisy'), garden.stage]).toEqual([12, 1, 0]);
    expect(garden.harvest(noon)).toBeNull();
  });

  it('does not replace what is growing', () => {
    const { garden } = openPage();
    garden.sow(noon);
    garden.setCompleted(3);
    garden.sow(noon);
    expect(garden.stage).toBe(3);
  });

  it('grows again after the sessions were cleared', () => {
    const { garden } = openPage();
    garden.setCompleted(50);
    garden.sow(noon);
    garden.setCompleted(0);
    garden.setCompleted(1);
    expect(garden.stage).toBe(1);
  });
});

describe('garden storage', () => {
  it('remembers the plant and the harvests, also those of another tab', () => {
    const [first, other] = [openPage().garden, openPage()];
    first.sow(noon);
    first.setCompleted(SESSIONS_TO_BLOOM);
    first.harvest(noon);
    first.setCompleted(SESSIONS_TO_BLOOM + 2);
    const second = openPage().garden;
    second.setCompleted(SESSIONS_TO_BLOOM + 2);
    expect([second.count('daisy'), second.stage]).toEqual([1, 2]);
    other.saved.reload();
    expect(other.garden.count('daisy')).toBe(1);
  });

  it.each(['{', '7', 'null', '{"sown":{"kind":"oak","at":1},"grown":null}', '{"sown":{"kind":"rose"},"grown":{"rose":-1,"oak":2}}'])(
    'leaves out damaged parts: %s',
    (text) => {
      items.set(GARDEN_KEY, text);
      expect(openPage().garden.save).toEqual({ sown: null, grown: {} });
    },
  );
});

describe('pictures', () => {
  const pixels = (id: PlantId | null, stage?: number) => {
    const found: string[] = [];
    plantPainter(id, stage)((...px) => void found.push(px.join()), PLANT_SIZE.w, PLANT_SIZE.h);
    return found;
  };
  it.each(PLANT_KINDS.map(({ id }) => id))('%s changes at every stage and stays inside its picture', (id) => {
    const stages = Array.from({ length: SESSIONS_TO_BLOOM + 1 }, (_, stage) => pixels(id, stage));
    expect(new Set(stages.map((s) => s.join('|'))).size).toBe(stages.length);
    for (const px of stages.flat()) {
      const [x, y, w, h] = px.split(',').slice(1).map(Number) as [number, number, number, number];
      expect(x >= 0 && y >= 0 && x + w <= PLANT_SIZE.w && y + h <= PLANT_SIZE.h, px).toBe(true);
    }
  });
});
