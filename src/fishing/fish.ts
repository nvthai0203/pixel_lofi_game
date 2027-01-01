import type { Look } from '../scenery/look';

export interface Fish {
  id: string;
  name: string;
  /** When it can be caught, in a few words. */
  when: string;
  /** Coins for every catch. */
  coins: number;
  /** How often it bites compared to the others. */
  weight: number;
  bites: (look: Look) => boolean;
}

const isNight = ({ light }: Look) => light < 0.5;
const isDry = ({ raining, snowing }: Look) => !raining && !snowing;
const isTwilight = ({ hour }: Look) => (hour >= 5 && hour < 7.5) || (hour >= 16.5 && hour < 19);

export const FISH_KINDS = [
  { id: 'perch', name: 'cá rô', when: 'Lúc nào cũng có', coins: 2, weight: 10, bites: () => true },
  { id: 'carp', name: 'cá chép', when: 'Lúc nào cũng có', coins: 2, weight: 10, bites: () => true },
  { id: 'catfish', name: 'cá trê', when: 'Ban đêm', coins: 3, weight: 8, bites: isNight },
  { id: 'snakehead', name: 'cá lóc', when: 'Trời mưa', coins: 3, weight: 8, bites: (look) => look.raining },
  { id: 'featherback', name: 'cá thát lát', when: 'Bình minh, hoàng hôn', coins: 4, weight: 8, bites: isTwilight },
  { id: 'goby', name: 'cá bống', when: 'Mùa xuân', coins: 3, weight: 7, bites: (look) => look.season === 'spring' },
  { id: 'prawn', name: 'tôm càng', when: 'Mùa hạ', coins: 4, weight: 7, bites: (look) => look.season === 'summer' },
  { id: 'mudCarp', name: 'cá linh', when: 'Mùa thu', coins: 3, weight: 7, bites: (look) => look.season === 'autumn' },
  { id: 'salmon', name: 'cá hồi', when: 'Mùa đông', coins: 4, weight: 7, bites: (look) => look.season === 'winter' },
  { id: 'koi', name: 'cá koi', when: 'Ban ngày trời tạnh, hiếm', coins: 12, weight: 2, bites: (look) => !isNight(look) && isDry(look) },
  { id: 'moonfish', name: 'cá ánh trăng', when: 'Đêm trời tạnh, hiếm', coins: 15, weight: 2, bites: (look) => isNight(look) && isDry(look) },
  { id: 'kitchenCarp', name: 'cá chép ông Táo', when: 'Dịp Tết', coins: 10, weight: 5, bites: (look) => look.holiday === 'tet' },
  { id: 'boot', name: 'chiếc ủng cũ', when: 'Lúc nào cũng có, thỉnh thoảng', coins: 1, weight: 3, bites: () => true },
] as const satisfies readonly Fish[];
export type FishId = (typeof FISH_KINDS)[number]['id'];
export type FishKind = Fish & { id: FishId };

/** What bites right now. Kinds not caught before come a little sooner. */
export function pickFish(look: Look, known: (id: FishId) => boolean, random: () => number): FishKind {
  const kinds: readonly FishKind[] = FISH_KINDS;
  const biting = kinds.filter((kind) => kind.bites(look));
  const weights = biting.map(({ id, weight }) => (known(id) ? weight : weight * 1.5));
  let at = random() * weights.reduce((sum, weight) => sum + weight, 0);
  return biting.find((_, i) => (at -= weights[i]!) < 0) ?? biting[0]!;
}
