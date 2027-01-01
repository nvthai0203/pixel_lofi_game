import type { FocusTimer } from '../focus/FocusTimer';
import { dayKey, lastDays, streak, type History } from '../focus/history';
import { byId } from './dom';
import { bindPanel } from './panel';

const WEEKDAYS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

/** "50 phút", "1 giờ 15 phút", "2 giờ" */
export function formatMinutes(total: number): string {
  const [hours, minutes] = [Math.floor(total / 60), total % 60];
  if (hours === 0) return `${minutes} phút`;
  return minutes === 0 ? `${hours} giờ` : `${hours} giờ ${minutes} phút`;
}

function streakText(days: number, doneToday: boolean): string {
  if (days === 0) return 'Chưa có chuỗi ngày nào';
  return doneToday ? `Chuỗi ${days} ngày liên tiếp` : `Chuỗi ${days} ngày, giữ tiếp nhé!`;
}

/** Shows how much was focused today, over the last week and in total. */
export function bindStatsPanel(timer: FocusTimer): void {
  bindPanel('stats');
  const today = byId('stats-today', HTMLElement);
  const sessions = byId('stats-sessions', HTMLSpanElement);
  const streakLine = byId('stats-streak', HTMLParagraphElement);
  const week = byId('stats-week', HTMLOListElement);
  const total = byId('stats-total', HTMLParagraphElement);

  const render = (history: History, completed: number, now: Date) => {
    const days = lastDays(history, now, 7);
    const current = days.at(-1)!;
    today.textContent = formatMinutes(current.minutes);
    sessions.textContent = `${current.sessions} phiên hôm nay`;
    streakLine.textContent = streakText(streak(history, now), current.sessions > 0);
    total.textContent = `Từ trước đến nay: ${completed} phiên`;

    const most = Math.max(...days.map((d) => d.minutes), 1);
    week.replaceChildren(
      ...days.map((day) => {
        const value = document.createElement('span');
        value.textContent = String(day.minutes);
        const bar = document.createElement('div');
        bar.style.height = `${(day.minutes / most) * 100}%`;
        const track = document.createElement('div');
        track.className = 'bar';
        track.append(value, bar);
        const name = document.createElement('span');
        name.textContent = day === current ? 'Nay' : WEEKDAYS[day.date.getDay()]!;
        const item = document.createElement('li');
        item.title = `${day.date.getDate()}/${day.date.getMonth() + 1}: ${formatMinutes(day.minutes)}, ${day.sessions} phiên`;
        item.classList.toggle('is-today', day === current);
        item.append(track, name);
        return item;
      }),
    );
  };

  let shown: { history: History; completed: number; day: string } | null = null;
  const update = () => {
    const { history, completed } = timer.state;
    const now = new Date();
    const day = dayKey(now);
    if (shown?.history === history && shown.completed === completed && shown.day === day) return;
    shown = { history, completed, day };
    render(history, completed, now);
  };
  timer.subscribe(update);
  // An idle timer reports nothing, but a new day may begin.
  setInterval(update, 1000);
}
