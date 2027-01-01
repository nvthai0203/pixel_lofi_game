import { DECORATION_PAINTERS } from '../art/decorations';
import { paint } from '../art/room';
import type { Wallet } from '../shop/Wallet';
import { SHOP_ITEMS, type ShopItem } from '../world/decorations';
import { byId } from './dom';
import { bindPanel } from './panel';

/** How long the coins that just came in are shown next to the total. */
const GAIN_MS = 8000;
const PICTURE = 56;

/** Connects the list in the grocery to the wallet. Returns a function that opens it. */
export function bindShopPanel(wallet: Wallet): () => void {
  const show = bindPanel('shop');
  const balance = byId('shop-balance', HTMLElement);
  const list = byId('shop-list', HTMLUListElement);

  const buttons = SHOP_ITEMS.map((item) => {
    const name = document.createElement('span');
    name.textContent = item.name;
    const button = document.createElement('button');
    button.type = 'button';
    button.addEventListener('click', () => {
      // The button is now off, and a focused one that is off swallows the keys for walking.
      if (wallet.buyDecoration(item.id)) byId('shop-close', HTMLButtonElement).focus();
    });
    const row = document.createElement('li');
    const frame = document.createElement('div');
    frame.className = 'picture';
    frame.append(picture(item));
    row.append(frame, name, button);
    list.append(row);
    return button;
  });

  wallet.subscribe(({ balance: coins, owned }) => {
    balance.textContent = `${coins} xu`;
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

function picture({ id, w, h }: ShopItem): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const zoom = Math.max(1, Math.floor(PICTURE / Math.max(w, h)));
  canvas.style.width = `${w * zoom}px`;
  paint(canvas.getContext('2d')!, DECORATION_PAINTERS[id], w, h);
  return canvas;
}
