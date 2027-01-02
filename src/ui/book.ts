export interface BookEntry {
  icon: HTMLCanvasElement;
  name: string;
  count: number;
  /** For each one. Left out where there is only one of a kind. */
  coins?: number;
  /** How to get it, in a few words. */
  when: string;
}

const capital = (text: string) => text[0]!.toUpperCase() + text.slice(1);

/** Shows a collection. What was not found yet keeps its name to itself. */
export function showBook(total: HTMLElement, list: HTMLUListElement, entries: readonly BookEntry[]): void {
  total.textContent = `${entries.filter(({ count }) => count > 0).length}/${entries.length}`;
  list.replaceChildren(
    ...entries.map(({ icon, name, count, coins, when }) => {
      icon.setAttribute('aria-hidden', 'true');
      const title = document.createElement('span');
      title.textContent = count > 0 ? `${capital(name)}${coins === undefined ? '' : ` x${count}`}` : 'Chưa gặp';
      const hint = document.createElement('small');
      hint.textContent = count > 0 && coins !== undefined ? `${when}. ${coins} xu` : when;
      const item = document.createElement('li');
      item.classList.toggle('is-unknown', count === 0);
      item.append(icon, title, hint);
      return item;
    }),
  );
}
