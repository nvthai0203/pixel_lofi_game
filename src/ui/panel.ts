import { byId } from './dom';

/** There is room for one panel at a time. */
let closeCurrent = () => {};

/** Connects the panel #<name>-panel to the buttons #<name>-open and #<name>-close. */
export function bindPanel(name: string, onClose: () => void = () => {}): void {
  const open = byId(`${name}-open`, HTMLButtonElement);
  const close = byId(`${name}-close`, HTMLButtonElement);
  const panel = byId(`${name}-panel`, HTMLElement);

  const hide = () => {
    if (panel.hidden) return;
    panel.hidden = true;
    open.hidden = false;
    onClose();
    open.focus();
  };
  open.addEventListener('click', () => {
    closeCurrent();
    closeCurrent = hide;
    panel.hidden = false;
    open.hidden = true;
    close.focus();
  });
  close.addEventListener('click', hide);
  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') hide();
  });
}
