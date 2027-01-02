import type { Decor, DecorItem } from '../decor/Decor';
import { byId } from './dom';
import { bindPanel } from './panel';

/** Connects the list of decorations, and the button that opens it, to the collection. */
export function bindDecorPanel(decor: Decor): void {
  // "Mới" stays readable while the list is open.
  bindPanel('decor', () => decor.markSeen());
  const open = byId('decor-open', HTMLButtonElement);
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
    if (unlocked) return isNew ? 'Mới' : '';
    if ('market' in decoration) return 'Chợ đêm';
    if ('neighbours' in decoration) return 'Hàng xóm';
    return 'unlockAt' in decoration ? `${decoration.unlockAt} phiên` : `${decoration.price} xu`;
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
}
