import { byId } from './dom';

const SHOWN_MS = 5000;

/** Short news over the picture that go away by themselves. */
export function bindNotice(): (text: string) => void {
  const notice = byId('notice', HTMLParagraphElement);
  let timer = 0;
  return (text) => {
    notice.textContent = text;
    clearTimeout(timer);
    timer = window.setTimeout(() => (notice.textContent = ''), SHOWN_MS);
  };
}
