import { formatTime, PRESETS, type FocusState, type FocusTimer } from '../focus/FocusTimer';
import { byId } from './dom';

const PHASE_LABEL = { idle: 'Tập trung', focus: 'Đang tập trung', break: 'Giờ nghỉ' };

function toggleLabel({ phase, running }: FocusState): string {
  if (phase === 'focus') return running ? 'Tạm dừng' : 'Tiếp tục';
  return phase === 'break' ? 'Làm tiếp' : 'Bắt đầu';
}

/** Connects the HTML focus controls, and the tab's title, to the timer. */
export function bindFocusBar(timer: FocusTimer): void {
  const phase = byId('focus-phase', HTMLSpanElement);
  const count = byId('focus-count', HTMLSpanElement);
  const preset = byId('focus-preset', HTMLSelectElement);
  const time = byId('focus-time', HTMLSpanElement);
  const toggle = byId('focus-toggle', HTMLButtonElement);
  const reset = byId('focus-reset', HTMLButtonElement);
  const pageTitle = document.title;

  preset.replaceChildren(
    ...PRESETS.map(
      ({ focusMinutes, breakMinutes }, i) => new Option(`${focusMinutes} / ${breakMinutes} phút`, String(i)),
    ),
  );
  preset.addEventListener('change', () => timer.choosePreset(Number(preset.value)));
  toggle.addEventListener('click', () => timer.toggle());
  reset.addEventListener('click', () => {
    timer.reset();
    // The button hides itself; keep keyboard focus nearby.
    toggle.focus();
  });

  /** Runs several times a second, so only touch the page when something changed. */
  const setText = (element: HTMLElement, text: string) => {
    if (element.textContent !== text) element.textContent = text;
  };

  timer.subscribe((state) => {
    const label = PHASE_LABEL[state.phase];
    const paused = state.phase === 'focus' && !state.running;
    const clock = formatTime(state.remainingMs);
    setText(phase, paused ? 'Đang dừng' : label);
    setText(count, state.completed > 0 ? `Xong ${state.completed} phiên` : '');
    setText(time, clock);
    setText(toggle, toggleLabel(state));
    preset.hidden = state.phase !== 'idle';
    preset.value = String(state.preset);
    // Hidden during a running session, so it can't be dropped by a stray click.
    reset.hidden = state.phase === 'idle' || (state.phase === 'focus' && state.running);

    const title = state.phase === 'idle' ? pageTitle : `${clock} · ${label}`;
    if (document.title !== title) document.title = title;
  });
}
