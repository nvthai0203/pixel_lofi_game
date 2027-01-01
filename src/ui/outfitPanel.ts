import { drawPlayer, PERSON_ROWS, PERSON_SHEET } from '../art/person';
import { paint } from '../art/room';
import { PLAYER_SIZE } from '../art/sprites';
import { UMBRELLA_SIZE, umbrellaPainter } from '../art/street';
import type { Outfit } from '../outfit/Outfit';
import { PART_NAMES, PARTS, STYLES, type Part, type Style } from '../outfit/styles';
import type { Wallet } from '../shop/Wallet';
import { byId } from './dom';
import { bindPanel } from './panel';

/** Connects the panel at the mirror to the outfit. Returns a function that opens it. */
export function bindOutfitPanel(outfit: Outfit, wallet: Wallet): () => void {
  /** Something not bought yet, seen only in the mirror. */
  let trying: { part: Part; style: Style } | null = null;
  const show = bindPanel('outfit', () => {
    trying = null;
    render();
  });
  const mirror = byId('outfit-mirror', HTMLCanvasElement);
  const buy = byId('outfit-buy', HTMLButtonElement);
  const balance = byId('outfit-balance', HTMLElement);
  const parts = byId('outfit-parts', HTMLElement);

  const swatches = PARTS.flatMap((part) => {
    const title = document.createElement('h3');
    title.textContent = PART_NAMES[part];
    title.id = `outfit-${part}`;
    const group = document.createElement('div');
    group.setAttribute('role', 'group');
    group.setAttribute('aria-labelledby', title.id);
    parts.append(title, group);
    return STYLES[part].map((style) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.title = `${PART_NAMES[part]} ${style.name}`;
      const color = document.createElement('span');
      color.style.background = style.color;
      color.classList.toggle('has-ears', style.ears === true);
      const price = document.createElement('small');
      button.append(color, price);
      button.addEventListener('click', () => {
        trying = outfit.owns(part, style) ? null : { part, style };
        outfit.wear(part, style);
        render();
      });
      group.append(button);
      return { part, style, button, price };
    });
  });

  buy.addEventListener('click', () => {
    if (!trying) return;
    const { part, style } = trying;
    if (!outfit.buy(part, style)) return;
    trying = null;
    render();
    // The button is gone, and with it the focus.
    swatches.find((s) => s.part === part && s.style === style)!.button.focus();
  });

  const render = () => {
    const seen = trying ? { ...outfit.worn, [trying.part]: trying.style } : outfit.worn;
    drawMirror(mirror.getContext('2d')!, seen);
    balance.textContent = `${wallet.balance} xu`;
    for (const { part, style, button, price } of swatches) {
      const owned = outfit.owns(part, style);
      button.setAttribute('aria-pressed', String(seen[part] === style));
      button.setAttribute('aria-label', owned ? button.title : `${button.title}, ${style.price} xu`);
      price.textContent = owned ? '' : `${style.price}`;
    }
    buy.hidden = !trying;
    if (!trying) return;
    const { part, style } = trying;
    const missing = style.price - wallet.balance;
    buy.disabled = missing > 0;
    buy.textContent =
      missing > 0
        ? `${PART_NAMES[part]} ${style.name}: còn thiếu ${missing} xu`
        : `Mua ${PART_NAMES[part].toLowerCase()} ${style.name}, ${style.price} xu`;
  };
  outfit.subscribe(render);
  wallet.subscribe(render);
  return show;
}

/** Seen from the front, and from the side with the umbrella. */
function drawMirror(ctx: CanvasRenderingContext2D, worn: Outfit['worn']): void {
  const sheet = document.createElement('canvas');
  sheet.width = PERSON_SHEET.w;
  sheet.height = PERSON_SHEET.h;
  drawPlayer(sheet.getContext('2d')!, worn);

  const { width, height } = ctx.canvas;
  ctx.clearRect(0, 0, width, height);
  const { w, h } = PLAYER_SIZE;
  const top = height - h - 2;
  const stand = (row: (typeof PERSON_ROWS)[number], x: number) =>
    ctx.drawImage(sheet, 0, PERSON_ROWS.indexOf(row) * h, w, h, x, top, w, h);
  stand('down', 6);
  stand('side', 34);
  ctx.save();
  ctx.translate(34 + w / 2 - UMBRELLA_SIZE.w / 2, top + h - 6 - UMBRELLA_SIZE.h);
  paint(ctx, umbrellaPainter(worn.umbrella.color, worn.umbrella.second), UMBRELLA_SIZE.w, UMBRELLA_SIZE.h);
  ctx.restore();
}
