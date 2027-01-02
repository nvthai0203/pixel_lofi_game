import type { Rect } from './geometry';
import { RUG, type Light } from './room';

export type RewardId = 'cactus' | 'painting' | 'blueRug' | 'lantern' | 'guitar' | 'aquarium' | 'kitten';
export type ShopItemId = 'yarn' | 'clock' | 'vine' | 'moonLamp' | 'armchair' | 'telescope' | 'fireplace';
export type MarketItemId = 'starLantern';
export type PrizeId = 'teddy' | 'bunny' | 'duck' | 'shark';
export type GiftId = 'photos';
export type DecorationId = RewardId | ShopItemId | MarketItemId | PrizeId | GiftId;

interface Placed extends Rect {
  name: string;
  /** 'rug' replaces the normal rug, 'wall' hangs behind everything, 'floor' stands in the room. */
  layer: 'rug' | 'wall' | 'floor';
  /** How much of the picture's bottom blocks the player. Nothing when left out. */
  footprint?: number;
  /** For things lying on furniture: drawn in front of whatever stands above this y. */
  baseY?: number;
  light?: Light;
}

/** Given for finished focus sessions. */
export interface Reward extends Placed {
  id: RewardId;
  /** Finished focus sessions needed. */
  unlockAt: number;
}
/** Sold in the grocery. */
export interface ShopItem extends Placed {
  id: ShopItemId;
  /** In coins. */
  price: number;
}
/** Sold at the night market. */
export interface MarketItem extends Placed {
  id: MarketItemId;
  price: number;
  market: true;
}
/** Won with the rings at the night market. */
export interface Prize extends Placed {
  id: PrizeId;
  market: true;
}
/** From the neighbours, once one of them is a friend. */
export interface Gift extends Placed {
  id: GiftId;
  neighbours: true;
}
export type Decoration = Reward | ShopItem | MarketItem | Prize | Gift;

/** In the order they are unlocked. */
export const REWARDS: readonly Reward[] = [
  { id: 'cactus', name: 'Xương rồng', unlockAt: 1, layer: 'wall', x: 137, y: 38, w: 10, h: 13 },
  { id: 'painting', name: 'Tranh núi', unlockAt: 2, layer: 'wall', x: 34, y: 17, w: 32, h: 22 },
  { id: 'blueRug', name: 'Thảm xanh', unlockAt: 4, layer: 'rug', ...RUG },
  {
    id: 'lantern',
    name: 'Đèn lồng',
    unlockAt: 7,
    layer: 'wall',
    x: 223,
    y: 3,
    w: 16,
    h: 32,
    light: { x: 231, y: 22, radius: 92, color: [0.6, 0.34, 0.12], unplugged: 1 },
  },
  {
    id: 'guitar',
    name: 'Đàn guitar',
    unlockAt: 10,
    layer: 'floor',
    x: 300,
    y: 48,
    w: 14,
    h: 36,
    footprint: 6,
  },
  {
    id: 'aquarium',
    name: 'Bể cá',
    unlockAt: 15,
    layer: 'floor',
    x: 262,
    y: 142,
    w: 34,
    h: 32,
    // Deep enough that the player can't disappear behind it.
    footprint: 26,
    light: { x: 279, y: 150, radius: 46, color: [0.16, 0.46, 0.5] },
  },
  {
    id: 'kitten',
    name: 'Mèo xám',
    unlockAt: 20,
    layer: 'floor',
    x: 268,
    y: 97,
    w: 18,
    h: 10,
    baseY: 137,
  },
];

/** From cheap to expensive. */
export const SHOP_ITEMS: readonly ShopItem[] = [
  // The cats roll it around.
  { id: 'yarn', name: 'Cuộn len', price: 30, layer: 'floor', x: 140, y: 151, w: 11, h: 9 },
  { id: 'clock', name: 'Đồng hồ', price: 60, layer: 'wall', x: 72, y: 17, w: 15, h: 15 },
  // On top of the shelf.
  { id: 'vine', name: 'Dây leo', price: 90, layer: 'floor', x: 93, y: 15, w: 22, h: 28, baseY: 83 },
  {
    id: 'moonLamp',
    name: 'Đèn mặt trăng',
    price: 150,
    layer: 'wall',
    x: 292,
    y: 15,
    w: 18,
    h: 20,
    light: { x: 300, y: 25, radius: 56, color: [0.44, 0.34, 0.2] },
  },
  { id: 'armchair', name: 'Ghế bành', price: 220, layer: 'floor', x: 48, y: 136, w: 34, h: 34, footprint: 17 },
  { id: 'telescope', name: 'Kính thiên văn', price: 300, layer: 'floor', x: 182, y: 48, w: 22, h: 36, footprint: 6 },
  {
    id: 'fireplace',
    name: 'Lò sưởi',
    price: 400,
    layer: 'floor',
    x: 134,
    y: 54,
    w: 42,
    h: 30,
    footprint: 10,
    light: { x: 155, y: 76, radius: 66, color: [0.62, 0.3, 0.08], unplugged: 1 },
  },
];

export const MARKET_ITEMS: readonly MarketItem[] = [
  {
    id: 'starLantern',
    name: 'Đèn ông sao',
    price: 120,
    market: true,
    layer: 'wall',
    x: 201,
    y: 9,
    w: 21,
    h: 32,
    light: { x: 211, y: 25, radius: 58, color: [0.5, 0.24, 0.1], unplugged: 1 },
  },
];

/** All on the bed. In the order they are won. */
export const PRIZES: readonly Prize[] = [
  { id: 'teddy', name: 'Gấu bông', market: true, layer: 'floor', x: 255, y: 117, w: 12, h: 13, baseY: 137 },
  { id: 'duck', name: 'Vịt bông', market: true, layer: 'floor', x: 282, y: 119, w: 13, h: 11, baseY: 137 },
  { id: 'bunny', name: 'Thỏ bông', market: true, layer: 'floor', x: 269, y: 114, w: 10, h: 16, baseY: 137 },
  { id: 'shark', name: 'Cá mập bông', market: true, layer: 'floor', x: 262, y: 81, w: 26, h: 10, baseY: 137 },
];

/** Gets a photo for every friend. */
export const GIFTS: readonly Gift[] = [
  { id: 'photos', name: 'Ảnh hàng xóm', neighbours: true, layer: 'wall', x: 4, y: 11, w: 26, h: 41 },
];

/** What is kept in the wallet, because it was bought, won or given. */
export const OWNABLE: readonly Decoration[] = [...SHOP_ITEMS, ...MARKET_ITEMS, ...PRIZES, ...GIFTS];

export const DECORATIONS: readonly Decoration[] = [...REWARDS, ...OWNABLE];

/** Floor area the decoration blocks, or null when it can't be bumped into. */
export function blockedArea(d: Decoration): Rect | null {
  return d.footprint ? { x: d.x, y: d.y + d.h - d.footprint, w: d.w, h: d.footprint } : null;
}
