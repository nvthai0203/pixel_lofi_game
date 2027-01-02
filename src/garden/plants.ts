import type { Look } from '../scenery/look';

export interface Plant {
  id: string;
  name: string;
  /** When it can be sown, in a few words. */
  when: string;
  /** Coins for every harvest. */
  coins: number;
  /** How often it comes up compared to the others. */
  weight: number;
  grows: (look: Look) => boolean;
}

export const PLANT_KINDS = [
  { id: 'daisy', name: 'cúc họa mi', when: 'Gieo lúc nào cũng được', coins: 12, weight: 10, grows: () => true },
  { id: 'chilli', name: 'cây ớt', when: 'Gieo lúc nào cũng được', coins: 12, weight: 10, grows: () => true },
  { id: 'rose', name: 'hoa hồng', when: 'Gieo lúc nào cũng được', coins: 14, weight: 8, grows: () => true },
  { id: 'tulip', name: 'hoa tulip', when: 'Gieo vào mùa xuân', coins: 16, weight: 10, grows: (look) => look.season === 'spring' },
  { id: 'sunflower', name: 'hoa hướng dương', when: 'Gieo vào mùa hạ', coins: 16, weight: 10, grows: (look) => look.season === 'summer' },
  { id: 'marigold', name: 'cúc vàng', when: 'Gieo vào mùa thu', coins: 16, weight: 10, grows: (look) => look.season === 'autumn' },
  { id: 'strawberry', name: 'dâu tây', when: 'Gieo vào mùa đông', coins: 16, weight: 10, grows: (look) => look.season === 'winter' },
  { id: 'lavender', name: 'oải hương', when: 'Gieo lúc trời mưa', coins: 18, weight: 9, grows: (look) => look.raining },
  { id: 'nightBloom', name: 'hoa quỳnh', when: 'Gieo ban đêm, hiếm', coins: 40, weight: 3, grows: (look) => look.light < 0.5 },
  { id: 'kumquat', name: 'cây quất', when: 'Gieo dịp Tết', coins: 30, weight: 12, grows: (look) => look.holiday === 'tet' },
] as const satisfies readonly Plant[];
export type PlantId = (typeof PLANT_KINDS)[number]['id'];
export type PlantKind = Plant & { id: PlantId };

export function plantOf(id: PlantId): PlantKind {
  return PLANT_KINDS.find((kind) => kind.id === id)!;
}

/** What comes up from a seed that is sown now. Kinds not grown before come sooner. */
export function pickPlant(look: Look, known: (id: PlantId) => boolean, random: () => number): PlantKind {
  const kinds: readonly PlantKind[] = PLANT_KINDS;
  const growing = kinds.filter((kind) => kind.grows(look));
  const weights = growing.map(({ id, weight }) => (known(id) ? weight : weight * 2));
  let at = random() * weights.reduce((sum, weight) => sum + weight, 0);
  return growing.find((_, i) => (at -= weights[i]!) < 0) ?? growing[0]!;
}
