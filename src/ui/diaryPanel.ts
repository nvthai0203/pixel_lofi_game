import { CASSETTE, cassetteColors } from '../art/cassette';
import { FISH_PICTURES } from '../art/fish';
import { GIFT_PICTURES } from '../art/gifts';
import { drawMap } from '../art/person';
import { PLANT_SIZE, plantPainter } from '../art/plants';
import { drawPortrait, PORTRAIT } from '../art/portraits';
import { paint } from '../art/room';
import { MAX_DAYS, type Diary } from '../diary/Diary';
import { dayTitle, storyOf } from '../diary/story';
import { FISH_KINDS } from '../fishing/fish';
import type { FocusTimer } from '../focus/FocusTimer';
import { dayKey } from '../focus/history';
import { PLANT_KINDS } from '../garden/plants';
import { NEIGHBOURS } from '../neighbours/people';
import { GIFTS } from '../pets/giftKinds';
import { TAPES } from '../tapes/tapeKinds';
import { byId } from './dom';
import { bindPanel } from './panel';

/** As many as fit on two rows. */
const MAX_PICTURES = 10;
const NO_TOTAL = { sessions: 0, minutes: 0 };

/** A day's page of the diary, with buttons to leaf through the others. */
export function bindDiaryPanel(diary: Diary, timer: FocusTimer): void {
  const panel = byId('diary-panel', HTMLElement);
  const title = byId('diary-day', HTMLHeadingElement);
  const pictures = byId('diary-pictures', HTMLDivElement);
  const story = byId('diary-story', HTMLDivElement);
  const tasks = byId('diary-tasks', HTMLUListElement);
  const previous = byId('diary-previous', HTMLButtonElement);
  const next = byId('diary-next', HTMLButtonElement);
  const close = byId('diary-close', HTMLButtonElement);
  /** The page that is open, or null for that of today, also after midnight. */
  let open: string | null = null;
  /** What the page was made from, so that it is not read out again without need. */
  let shown = '';

  /** Every day with something on it, and today. */
  const daysUntil = (today: string) =>
    [...new Set([...Object.keys(diary.save), ...Object.keys(timer.state.history), today])]
      .filter((day) => day <= today)
      .sort()
      .slice(-MAX_DAYS);

  const render = () => {
    if (panel.hidden) return;
    const today = dayKey(new Date());
    const days = daysUntil(today);
    const at = open === null ? days.length - 1 : Math.max(0, days.indexOf(open));
    const day = days[at]!;
    const entry = diary.entry(day);
    const total = timer.state.history[day] ?? NO_TOTAL;
    previous.disabled = at === 0;
    next.disabled = at === days.length - 1;
    const source = JSON.stringify([day, day === today, entry, total]);
    if (source === shown) return;
    shown = source;
    title.textContent = day === today ? `Hôm nay, ${dayTitle(day).toLowerCase()}` : dayTitle(day);
    pictures.replaceChildren(...picturesOf(entry.marks));
    story.replaceChildren(
      ...storyOf(day, entry, total, day === today).map((text) => {
        const paragraph = document.createElement('p');
        paragraph.textContent = text;
        return paragraph;
      }),
    );
    tasks.replaceChildren(
      ...entry.tasks.map((text) => {
        const item = document.createElement('li');
        item.textContent = text;
        return item;
      }),
    );
  };

  const turn = (button: HTMLButtonElement, by: number) =>
    button.addEventListener('click', () => {
      const today = dayKey(new Date());
      const days = daysUntil(today);
      const at = open === null ? days.length - 1 : days.indexOf(open);
      const day = days[Math.min(Math.max(at + by, 0), days.length - 1)]!;
      open = day === today ? null : day;
      render();
      panel.scrollTop = 0;
      // A focused button that is off swallows the keys for walking.
      if (button.disabled) close.focus();
    });
  turn(previous, -1);
  turn(next, 1);

  bindPanel('diary', () => (open = null));
  byId('diary-open', HTMLButtonElement).addEventListener('click', render);
  diary.subscribe(render);
  timer.subscribe(render);
}

/** Small pictures of who was met and what was found, in that order. */
function picturesOf(marks: readonly string[]): HTMLCanvasElement[] {
  return marks
    .flatMap((mark) => {
      const [kind, id] = mark.split(':');
      const picture = drawingOf(kind!, id);
      return picture ? [picture] : [];
    })
    .slice(0, MAX_PICTURES);
}

function drawingOf(kind: string, id: string | undefined): HTMLCanvasElement | null {
  const canvas = (w: number, h: number, draw: (context: CanvasRenderingContext2D) => void) => {
    const element = document.createElement('canvas');
    Object.assign(element, { width: w, height: h });
    element.style.width = `${w * 2}px`;
    draw(element.getContext('2d')!);
    return element;
  };
  switch (kind) {
    case 'talk': {
      const who = NEIGHBOURS.find((one) => one.id === id);
      return who ? canvas(PORTRAIT.w, PORTRAIT.h, (context) => drawPortrait(context, who.id)) : null;
    }
    case 'plant': {
      const plant = PLANT_KINDS.find((one) => one.id === id);
      const { w, h } = PLANT_SIZE;
      return plant ? canvas(w, h, (context) => paint(context, plantPainter(plant.id), w, h)) : null;
    }
    case 'fish':
    case 'gift':
    case 'tape': {
      const fish = kind === 'fish' && FISH_KINDS.find((one) => one.id === id);
      const gift = kind === 'gift' && GIFTS.find((one) => one.id === id);
      const tape = kind === 'tape' && TAPES.find((one) => one.id === id);
      const picture = fish
        ? FISH_PICTURES[fish.id]
        : gift
          ? GIFT_PICTURES[gift.id]
          : tape
            ? { map: CASSETTE, colors: cassetteColors(tape) }
            : null;
      if (!picture) return null;
      const { map, colors } = picture;
      return canvas(map[0]!.length, map.length, (context) => drawMap(context, map, 0, 0, colors));
    }
    default:
      return null;
  }
}
