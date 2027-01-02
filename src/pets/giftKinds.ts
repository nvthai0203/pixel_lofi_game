import type { Look } from '../scenery/look';
import type { CatId } from './Cats';

export interface Gift {
  id: string;
  name: string;
  /** When it is found and by whom, in a few words. */
  when: string;
  coins: number;
  /** How often it is found compared to the others. */
  weight: number;
  /** Only this cat finds it. The black one is the one that goes out at night. */
  by?: CatId;
  found?: (look: Look) => boolean;
}

export const GIFTS = [
  { id: 'button', name: 'chiếc nút áo', when: 'Mèo vàng', coins: 3, weight: 10, by: 'home' },
  { id: 'sock', name: 'chiếc tất lẻ', when: 'Mèo vàng', coins: 3, weight: 10, by: 'home' },
  { id: 'pencil', name: 'mẩu bút chì', when: 'Mèo vàng', coins: 4, weight: 9, by: 'home' },
  { id: 'bow', name: 'chiếc nơ đỏ', when: 'Mèo vàng', coins: 5, weight: 8, by: 'home' },
  { id: 'toyMouse', name: 'con chuột bông', when: 'Mèo vàng', coins: 6, weight: 7, by: 'home' },
  { id: 'key', name: 'chiếc chìa khóa cũ', when: 'Mèo vàng, hiếm', coins: 15, weight: 3, by: 'home' },
  { id: 'feather', name: 'chiếc lông chim', when: 'Mèo đen', coins: 4, weight: 10, by: 'black' },
  { id: 'driedFish', name: 'con cá khô', when: 'Mèo đen', coins: 5, weight: 9, by: 'black' },
  { id: 'ticket', name: 'tấm vé tàu', when: 'Mèo đen', coins: 6, weight: 8, by: 'black' },
  { id: 'shell', name: 'chiếc vỏ ốc', when: 'Mèo đen, hiếm', coins: 15, weight: 3, by: 'black' },
  { id: 'cap', name: 'chiếc nắp chai', when: 'Mèo nào cũng có', coins: 2, weight: 8 },
  { id: 'bell', name: 'chiếc chuông nhỏ', when: 'Mèo nào cũng có, hiếm', coins: 12, weight: 3 },
  { id: 'blossom', name: 'cành hoa đào', when: 'Mùa xuân', coins: 5, weight: 9, found: ({ season }) => season === 'spring' },
  { id: 'cicada', name: 'chiếc vỏ ve sầu', when: 'Mùa hạ', coins: 5, weight: 9, found: ({ season }) => season === 'summer' },
  { id: 'leaf', name: 'chiếc lá đỏ', when: 'Mùa thu', coins: 5, weight: 9, found: ({ season }) => season === 'autumn' },
  { id: 'pinecone', name: 'quả thông', when: 'Mùa đông', coins: 5, weight: 9, found: ({ season }) => season === 'winter' },
  { id: 'envelope', name: 'bao lì xì', when: 'Dịp Tết', coins: 20, weight: 12, found: ({ holiday }) => holiday === 'tet' },
  { id: 'bauble', name: 'quả châu', when: 'Dịp Giáng sinh', coins: 10, weight: 12, found: ({ holiday }) => holiday === 'christmas' },
] as const satisfies readonly Gift[];
export type GiftId = (typeof GIFTS)[number]['id'];
export type GiftKind = Gift & { id: GiftId };

export const giftKind = (id: GiftId): GiftKind => GIFTS.find((gift) => gift.id === id)!;

/** What this cat finds right now. Kinds that are not in the collection come a good deal sooner. */
export function pickGift(by: CatId, look: Look, known: (id: GiftId) => boolean, random: () => number): GiftKind {
  const kinds: readonly GiftKind[] = GIFTS;
  const possible = kinds.filter((kind) => (!kind.by || kind.by === by) && (!kind.found || kind.found(look)));
  const weights = possible.map(({ id, weight }) => (known(id) ? weight : weight * 3));
  let at = random() * weights.reduce((sum, weight) => sum + weight, 0);
  return possible.find((_, i) => (at -= weights[i]!) < 0) ?? possible[0]!;
}
