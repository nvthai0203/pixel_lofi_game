import {
  CUSTOM_PRESET,
  formatTime,
  LIMITS,
  PRESETS,
  type FocusState,
  type FocusTimer,
  type Preset,
} from '../focus/FocusTimer';
import { byId } from './dom';
import { bindPanel } from './panel';

/** Value of the menu entry that opens the panel. */
const SET_LENGTH = 'set';

const PHASE_LABEL = { idle: 'Tập trung', focus: 'Đang tập trung', break: 'Giờ nghỉ' };

export function phaseLabel({ phase, running, longBreak }: FocusState): string {
  if (phase === 'focus' && !running) return 'Đang dừng';
  return longBreak ? 'Nghỉ dài' : PHASE_LABEL[phase];
}

export function toggleLabel({ phase, running }: FocusState): string {
  if (phase === 'focus') return running ? 'Tạm dừng' : 'Tiếp tục';
  return phase === 'break' ? 'Làm tiếp' : 'Bắt đầu';
}

const lengthsText = ({ focusMinutes, breakMinutes }: Preset) => `${focusMinutes} / ${breakMinutes} phút`;

/** Connects the panel for the player's own lengths. Returns a function that opens it. */
function bindLengthPanel(timer: FocusTimer, onClose: () => void): () => void {
  const form = byId('length-form', HTMLFormElement);
  const focus = byId('length-focus', HTMLInputElement);
  const pause = byId('length-break', HTMLInputElement);
  const fields = [
    [focus, 'focusMinutes'],
    [pause, 'breakMinutes'],
  ] as const;
  for (const [input, name] of fields) {
    const [min, max] = LIMITS[name];
    input.min = String(min);
    input.max = String(max);
  }
  const close = byId('length-close', HTMLButtonElement);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    timer.setCustom({ focusMinutes: focus.valueAsNumber, breakMinutes: pause.valueAsNumber });
    close.click();
  });
  const show = bindPanel('length', onClose);
  // The lengths are fixed once a session runs. Does nothing while the panel is closed.
  timer.subscribe(({ phase }) => phase !== 'idle' && close.click());
  return () => {
    const { custom, preset } = timer.state;
    const lengths = custom ?? PRESETS[preset]!;
    for (const [input, name] of fields) input.value = String(lengths[name]);
    show();
    focus.select();
  };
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
  const own = new Option('', String(CUSTOM_PRESET));

  preset.replaceChildren(
    ...PRESETS.map((lengths, i) => new Option(lengthsText(lengths), String(i))),
    own,
    new Option('Tự đặt…', SET_LENGTH),
  );
  const openLengths = bindLengthPanel(timer, () => (preset.hidden ? toggle : preset).focus());
  preset.addEventListener('change', () => {
    if (preset.value === SET_LENGTH) {
      // Not a length itself, so show the current one again.
      preset.value = String(timer.state.preset);
      openLengths();
    } else {
      timer.choosePreset(Number(preset.value));
    }
  });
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
    const label = phaseLabel(state);
    const clock = formatTime(state.remainingMs);
    setText(phase, label);
    setText(count, state.completed > 0 ? `Xong ${state.completed} phiên` : '');
    setText(time, clock);
    setText(toggle, toggleLabel(state));
    own.hidden = own.disabled = state.custom === null;
    if (state.custom) setText(own, lengthsText(state.custom));
    preset.hidden = state.phase !== 'idle';
    preset.value = String(state.preset);
    // Hidden during a running session, so it can't be dropped by a stray click.
    reset.hidden = state.phase === 'idle' || (state.phase === 'focus' && state.running);

    const title = state.phase === 'idle' ? pageTitle : `${clock} · ${label}`;
    if (document.title !== title) document.title = title;
  });
}
