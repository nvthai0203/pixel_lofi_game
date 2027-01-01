import { byId } from './dom';

/** There is room for one panel at a time. */
let closeCurrent = () => {};

/**
 * Connects the panel #<name>-panel to its button #<name>-close and, if the page has one,
 * #<name>-open. Returns a function that opens it.
 */
export function bindPanel(name: string, onClose: () => void = () => {}): () => void {
  const open = document.getElementById(`${name}-open`);
  const close = byId(`${name}-close`, HTMLButtonElement);
  const panel = byId(`${name}-panel`, HTMLElement);

  const hide = () => {
    if (panel.hidden) return;
    panel.hidden = true;
    if (open) open.hidden = false;
    onClose();
    open?.focus();
  };
  const show = () => {
    if (!panel.hidden) return;
    closeCurrent();
    closeCurrent = hide;
    panel.hidden = false;
    if (open) open.hidden = true;
    close.focus();
  };
  open?.addEventListener('click', show);
  close.addEventListener('click', hide);
  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') hide();
  });
  return show;
}
