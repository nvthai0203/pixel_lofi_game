import { MAX_LENGTH, MAX_TASKS, type Task, type Tasks } from '../tasks/Tasks';
import { byId } from './dom';
import { bindPanel } from './panel';

/** Connects the to-do list. Returns a function that opens it. */
export function bindTasksPanel(tasks: Tasks): () => void {
  const form = byId('tasks-form', HTMLFormElement);
  const input = byId('tasks-text', HTMLInputElement);
  const list = byId('tasks-list', HTMLUListElement);
  const hint = byId('tasks-hint', HTMLParagraphElement);
  const current = byId('focus-task', HTMLSpanElement);

  input.maxLength = MAX_LENGTH;
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (tasks.add(input.value)) input.value = '';
    input.focus();
  });

  const row = (task: Task, isCurrent: boolean) => {
    const done = document.createElement('input');
    done.type = 'checkbox';
    done.checked = task.doneOn !== null;
    done.setAttribute('aria-label', `Xong: ${task.text}`);
    done.addEventListener('change', () => tasks.setDone(task.id, done.checked));

    const choose = document.createElement('button');
    choose.type = 'button';
    choose.className = 'text';
    choose.disabled = done.checked;
    choose.setAttribute('aria-pressed', String(isCurrent));
    const details = [isCurrent && 'Đang làm', task.sessions > 0 && `${task.sessions} phiên`].filter(Boolean).join(' · ');
    const small = document.createElement('small');
    small.textContent = details;
    choose.append(task.text, small);
    choose.addEventListener('click', () => tasks.choose(task.id));

    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'remove';
    remove.textContent = '×';
    remove.setAttribute('aria-label', `Xóa: ${task.text}`);
    remove.addEventListener('click', () => {
      tasks.remove(task.id);
      input.focus();
    });

    const item = document.createElement('li');
    item.classList.toggle('is-done', done.checked);
    item.classList.toggle('is-current', isCurrent);
    item.append(done, choose, remove);
    return item;
  };

  let shown: readonly Task[] | null = null;
  let shownCurrent: Task | null = null;
  tasks.subscribe((state) => {
    if (state.list === shown && state.current === shownCurrent) return;
    shown = state.list;
    shownCurrent = state.current;
    current.textContent = state.current?.text ?? '';
    // Rebuilding the rows would drop keyboard focus, so put it back in the same place.
    const rows = [...list.children];
    const at = rows.findIndex((item) => item.contains(document.activeElement));
    const part = at < 0 ? -1 : [...rows[at]!.children].indexOf(document.activeElement!);
    list.replaceChildren(...state.list.map((task) => row(task, task === state.current)));
    (list.children[at]?.children[part] as HTMLElement | undefined)?.focus();
    const full = state.list.length >= MAX_TASKS;
    input.disabled = full;
    if (full) hint.textContent = 'Danh sách đã đầy. Xóa bớt để thêm việc mới.';
    else if (state.list.length === 0) hint.textContent = 'Ghi việc bạn muốn làm hôm nay.';
    else hint.textContent = 'Bấm vào một việc để chọn làm trước.';
  });
  return bindPanel('tasks');
}
