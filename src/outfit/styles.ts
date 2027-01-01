/** What the player can wear. The first style of each part is what they start with. */

export type Part = 'hair' | 'shirt' | 'headphones' | 'umbrella';

export interface Style {
  id: string;
  name: string;
  /** In coins. Nothing for those everybody has. */
  price: number;
  /** Main colour, and its highlight or shade. */
  color: string;
  second: string;
  /** Headphones with cat ears on top. */
  ears?: true;
}

export const PART_NAMES: Record<Part, string> = { hair: 'Tóc', shirt: 'Áo', headphones: 'Tai nghe', umbrella: 'Ô' };
export const PARTS = Object.keys(PART_NAMES) as Part[];

export const STYLES: Record<Part, readonly Style[]> = {
  hair: [
    { id: 'brown', name: 'nâu', price: 0, color: '#5b3a3a', second: '#7d5148' },
    { id: 'black', name: 'đen', price: 0, color: '#35304a', second: '#575074' },
    { id: 'blond', name: 'vàng', price: 25, color: '#d9a04e', second: '#f6d184' },
    { id: 'red', name: 'đỏ hung', price: 25, color: '#a8482f', second: '#d8714a' },
    { id: 'pink', name: 'hồng', price: 50, color: '#d9769a', second: '#f7aec4' },
    { id: 'blue', name: 'xanh biển', price: 50, color: '#4470a8', second: '#74a5d6' },
  ],
  shirt: [
    { id: 'mustard', name: 'vàng mù tạt', price: 0, color: '#e5a23f', second: '#bf7a32' },
    { id: 'green', name: 'xanh lá', price: 0, color: '#5fa777', second: '#3f8060' },
    { id: 'red', name: 'đỏ', price: 30, color: '#d8604f', second: '#a8403f' },
    { id: 'sky', name: 'xanh da trời', price: 30, color: '#6fa9d6', second: '#4b7fb0' },
    { id: 'lilac', name: 'tím', price: 30, color: '#a487cf', second: '#7c62a8' },
    { id: 'cream', name: 'kem', price: 30, color: '#efe3cf', second: '#c9b59c' },
  ],
  headphones: [
    { id: 'white', name: 'trắng', price: 0, color: '#e8e3f2', second: '' },
    { id: 'black', name: 'đen', price: 20, color: '#575074', second: '' },
    { id: 'mint', name: 'xanh bạc hà', price: 20, color: '#8be0c4', second: '' },
    { id: 'red', name: 'đỏ', price: 20, color: '#e8695f', second: '' },
    { id: 'catWhite', name: 'tai mèo trắng', price: 80, color: '#e8e3f2', second: '', ears: true },
    { id: 'catPink', name: 'tai mèo hồng', price: 80, color: '#ff9fc0', second: '', ears: true },
  ],
  umbrella: [
    { id: 'yellow', name: 'vàng', price: 0, color: '#f2c46a', second: '#ffe2a0' },
    { id: 'red', name: 'đỏ', price: 20, color: '#cf5a4a', second: '#f08a6a' },
    { id: 'blue', name: 'xanh biển', price: 20, color: '#4f78b0', second: '#8fb4dc' },
    { id: 'green', name: 'xanh lá', price: 20, color: '#4f9468', second: '#8ccf9c' },
    { id: 'pink', name: 'hồng', price: 20, color: '#ee8fb0', second: '#ffc4d6' },
    { id: 'black', name: 'đen', price: 20, color: '#4a4363', second: '#77709a' },
  ],
};

/** The name a style is saved under once it was bought: "hair:pink". */
export type StyleKey = `${Part}:${string}`;
export const styleKey = (part: Part, { id }: Style): StyleKey => `${part}:${id}`;
/** Everything that has to be bought. */
export const SOLD_STYLES: ReadonlyMap<string, Style> = new Map(
  PARTS.flatMap((part) => STYLES[part].filter((s) => s.price > 0).map((s) => [styleKey(part, s), s] as const)),
);
