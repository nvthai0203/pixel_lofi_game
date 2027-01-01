import type { Decor, DecorItem } from '../decor/Decor';
import { byId } from './dom';

/** Connects the list of decorations, and the button that opens it, to the collection. */
export function bindDecorPanel(decor: Decor): void {
  const open = byId('decor-open', HTMLButtonElement);
  const close = byId('decor-close', HTMLButtonElement);
  const panel = byId('decor-panel', HTMLElement);
  const list = byId('decor-list', HTMLUListElement);

  const rows = decor.items.map(({ decoration }) => {
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.addEventListener('change', () => decor.setVisible(decoration.id, checkbox.checked));
    const name = document.createElement('span');
    name.textContent = decoration.name;
    const note = document.createElement('small');
    const label = document.createElement('label');
    label.append(checkbox, name, note);
    const row = document.createElement('li');
    row.append(label);
    list.append(row);
    return { row, checkbox, note };
  });

  const noteFor = ({ unlocked, isNew, decoration }: DecorItem): string => {
    if (!unlocked) return `${decoration.unlockAt} phiên`;
    return isNew ? 'Mới' : '';
  };

  decor.subscribe((items) => {
    items.forEach((item, i) => {
      const { row, checkbox, note } = rows[i]!;
      row.classList.toggle('is-locked', !item.unlocked);
      checkbox.disabled = !item.unlocked;
      checkbox.checked = item.visible;
      note.textContent = noteFor(item);
    });
    const fresh = items.filter((item) => item.isNew);
    open.textContent = fresh.length > 0 ? `Mới: ${fresh.at(-1)!.decoration.name}` : 'Trang trí';
    open.classList.toggle('has-new', fresh.length > 0);
  });

  const show = (visible: boolean) => {
    if (panel.hidden === !visible) return;
    panel.hidden = !visible;
    open.hidden = visible;
    // "Mới" stays readable while the list is open.
    if (!visible) decor.markSeen();
    (visible ? close : open).focus();
  };
  open.addEventListener('click', () => show(true));
  close.addEventListener('click', () => show(false));
  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') show(false);
  });
}
