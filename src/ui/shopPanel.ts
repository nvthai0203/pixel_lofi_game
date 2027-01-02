import { DECORATION_PAINTERS } from '../art/decorations';
import { paintCatFood } from '../art/pets';
import { paint, type Painter } from '../art/room';
import { CAT_FOOD_PRICE, type Wallet } from '../shop/Wallet';
import { SHOP_ITEMS, type ShopItemId } from '../world/decorations';
import { byId } from './dom';
import { bindPanel } from './panel';

/** How long the coins that just came in are shown next to the total. */
const GAIN_MS = 8000;
const PICTURE = 56;

/** Connects the list in the grocery to the wallet. Returns a function that opens it. */
export function bindShopPanel(wallet: Wallet, onBuy: (id: ShopItemId) => void): () => void {
  const show = bindPanel('shop');
  const balance = byId('shop-balance', HTMLElement);
  const list = byId('shop-list', HTMLUListElement);

  const addRow = (title: string, picture: HTMLCanvasElement, buy: () => void) => {
    const frame = document.createElement('div');
    frame.className = 'picture';
    frame.append(picture);
    const name = document.createElement('span');
    name.textContent = title;
    const button = document.createElement('button');
    button.type = 'button';
    button.addEventListener('click', () => {
      buy();
      // A focused button that is off swallows the keys for walking.
      if (button.disabled) byId('shop-close', HTMLButtonElement).focus();
    });
    const row = document.createElement('li');
    row.append(frame, name, button);
    list.append(row);
    return { name, button };
  };

  const food = addRow('Thức ăn cho mèo', drawn(paintCatFood, 20, 24), () => wallet.buyFood());
  const stock = document.createElement('small');
  food.name.append(stock);
  food.button.textContent = `${CAT_FOOD_PRICE} xu`;
  food.button.setAttribute('aria-label', `Mua thức ăn cho mèo, ${CAT_FOOD_PRICE} xu`);

  const buttons = SHOP_ITEMS.map(
    ({ id, name, w, h }) =>
      addRow(name, drawn(DECORATION_PAINTERS[id], w, h), () => {
        if (wallet.buyDecoration(id)) onBuy(id);
      }).button,
  );

  wallet.subscribe(({ balance: coins, owned, food: portions }) => {
    balance.textContent = `${coins} xu`;
    stock.textContent = `Còn ${portions} phần`;
    food.button.disabled = CAT_FOOD_PRICE > coins;
    SHOP_ITEMS.forEach((item, i) => {
      const button = buttons[i]!;
      const bought = owned.includes(item.id);
      button.textContent = bought ? 'Đã có' : `${item.price} xu`;
      button.setAttribute('aria-label', bought ? `${item.name}: đã có` : `Mua ${item.name}, ${item.price} xu`);
      button.disabled = bought || item.price > coins;
    });
  });
  return show;
}

/** Shows the coins next to the timer, and for a moment how many a session brought in. */
export function bindCoins(wallet: Wallet): void {
  const element = byId('coins', HTMLSpanElement);
  let last = wallet.balance;
  let gain = 0;
  let timeout = 0;
  const render = () => {
    const total = last > 0 || wallet.save.spent > 0 ? `${last} xu` : '';
    element.textContent = gain > 0 ? `${total} (+${gain})` : total;
  };
  wallet.subscribe(({ balance }) => {
    if (balance !== last) {
      gain = Math.max(0, balance - last);
      last = balance;
      clearTimeout(timeout);
      timeout = window.setTimeout(() => {
        gain = 0;
        render();
      }, GAIN_MS);
    }
    render();
  });
}

function drawn(painter: Painter, w: number, h: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const zoom = Math.max(1, Math.floor(PICTURE / Math.max(w, h)));
  canvas.style.width = `${w * zoom}px`;
  paint(canvas.getContext('2d')!, painter, w, h);
  return canvas;
}
