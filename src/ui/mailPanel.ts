import { drawStamp, PORTRAIT } from '../art/portraits';
import { SENDER_NAMES } from '../mail/letters';
import { DELAYS, MAX_LETTER, type Delay, type Letter, type Mailbox } from '../mail/Mailbox';
import { byId } from './dom';
import { bindPanel } from './panel';

/** "2027-01-31" as "31/01/2027" */
const dayText = (day: string) => day.split('-').reverse().join('/');

/** Connects the letters. Returns a function that opens them, with the ones just taken out unfolded. */
export function bindMailPanel(mailbox: Mailbox, onWrite: () => void): (fresh: readonly Letter[]) => void {
  const show = bindPanel('mail');
  const panel = byId('mail-panel', HTMLElement);
  const hint = byId('mail-hint', HTMLParagraphElement);
  const list = byId('mail-list', HTMLUListElement);
  const form = byId('mail-form', HTMLFormElement);
  const text = byId('mail-text', HTMLTextAreaElement);
  const delay = byId('mail-delay', HTMLSelectElement);
  const send = byId('mail-send', HTMLButtonElement);
  const status = byId('mail-status', HTMLParagraphElement);
  const underway = byId('mail-underway', HTMLUListElement);

  text.maxLength = MAX_LETTER;
  delay.append(...Object.entries(DELAYS).map(([id, { name }]) => new Option(name, id, id === 'month', id === 'month')));
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const due = mailbox.write(text.value, delay.value as Delay, new Date());
    if (!due) return;
    onWrite();
    text.value = '';
    status.textContent = `Bác Năm cầm thư đi rồi. Thư sẽ tới ngày ${dayText(due)}.`;
  });

  const item = ({ from, on, wrote, text: body, coins }: Letter): HTMLLIElement => {
    const stamp = document.createElement('canvas');
    Object.assign(stamp, { width: PORTRAIT.w, height: PORTRAIT.h });
    stamp.setAttribute('aria-hidden', 'true');
    drawStamp(stamp.getContext('2d')!, from);
    const sender = document.createElement('span');
    sender.textContent = SENDER_NAMES[from];
    const date = document.createElement('small');
    date.textContent = wrote ? `Viết ngày ${dayText(wrote)}` : dayText(on);
    const summary = document.createElement('summary');
    summary.append(stamp, sender, date);
    const paper = document.createElement('p');
    paper.textContent = body;
    const letter = document.createElement('details');
    letter.append(summary, paper);
    if (coins > 0) {
      const gift = document.createElement('small');
      gift.textContent = `Trong phong bì có ${coins} xu.`;
      paper.append(gift);
    }
    const row = document.createElement('li');
    row.append(letter);
    return row;
  };

  const rows = new Map<string, HTMLLIElement>();
  mailbox.subscribe(({ letters, underway: onTheWay, waiting, isFull }) => {
    // Rows stay the same elements, so that an open letter stays open.
    for (const letter of letters) if (!rows.has(letter.key)) rows.set(letter.key, item(letter));
    list.replaceChildren(...letters.map(({ key }) => rows.get(key)!));
    if (waiting > 0) hint.textContent = `Có ${waiting} lá thư đang chờ trong hòm thư đỏ trước nhà.`;
    else if (letters.length > 0) hint.textContent = 'Vài ngày bác đưa thư lại ghé một lần.';
    else hint.textContent = 'Chưa có lá thư nào.';
    send.disabled = text.disabled = isFull;
    if (isFull) status.textContent = 'Hòm thư đã đầy thư của bạn.';
    underway.replaceChildren(
      ...onTheWay.map(({ due, wrote }) => {
        const row = document.createElement('li');
        row.textContent = `Thư viết ngày ${dayText(wrote)}, tới ngày ${dayText(due)}`;
        return row;
      }),
    );
  });

  return (fresh) => {
    for (const [key, row] of rows) row.querySelector('details')!.open = fresh.some((letter) => letter.key === key);
    status.textContent = mailbox.isFull ? status.textContent : '';
    show();
    panel.scrollTop = 0;
  };
}
