import { beforeEach, describe, expect, it } from 'vitest';
import { MAX_LENGTH, MAX_TASKS, Tasks } from '../src/tasks/Tasks';
import { bindTaskStorage, TASKS_KEY } from '../src/tasks/taskStorage';

let now: Date;
let items: Map<string, string>;
const storage = {
  getItem: (key: string) => items.get(key) ?? null,
  setItem: (key: string, value: string) => void items.set(key, value),
};
const openTab = () => {
  const tasks = new Tasks(() => now);
  return { tasks, ...bindTaskStorage(tasks, () => storage) };
};
const texts = (tasks: Tasks) => tasks.list.map((task) => task.text);

beforeEach(() => {
  now = new Date(2027, 0, 15, 10);
  items = new Map();
});

describe('Tasks', () => {
  it('adds tidy text and starts with the first one', () => {
    const tasks = new Tasks();
    expect(tasks.add('  Viết   báo cáo ')).toBe(true);
    expect(tasks.add('   ')).toBe(false);
    tasks.add('x'.repeat(200));
    expect(tasks.list[0]!.text).toBe('Viết báo cáo');
    expect(tasks.list[1]!.text).toHaveLength(MAX_LENGTH);
    expect(tasks.current?.text).toBe('Viết báo cáo');
  });

  it('has a limit', () => {
    const tasks = new Tasks();
    for (let i = 0; i < MAX_TASKS; i++) expect(tasks.add(`${i}`)).toBe(true);
    expect(tasks.add('one more')).toBe(false);
  });

  it('counts sessions for the current task only', () => {
    const tasks = new Tasks();
    tasks.add('a');
    tasks.add('b');
    // Sessions from before the list existed belong to nothing.
    tasks.setCompleted(40);
    tasks.setCompleted(41);
    tasks.choose(tasks.list[1]!.id);
    tasks.setCompleted(43);
    tasks.setCompleted(43);
    expect(tasks.list.map((task) => task.sessions)).toEqual([1, 2]);
  });

  it('moves on to the next open task when one is done or removed', () => {
    const tasks = new Tasks();
    for (const text of ['a', 'b', 'c']) tasks.add(text);
    const [a, b, c] = tasks.list.map((task) => task.id) as [number, number, number];
    tasks.setDone(a, true);
    expect(tasks.current?.id).toBe(b);
    tasks.choose(a);
    expect(tasks.current?.id).toBe(b);
    tasks.remove(b);
    expect(tasks.current?.id).toBe(c);
    tasks.setDone(c, true);
    expect(tasks.current).toBeNull();
    tasks.setDone(a, false);
    expect(tasks.current?.id).toBe(a);
  });

  it('clears what was done the day before, and keeps the rest', () => {
    const tasks = new Tasks(() => now);
    tasks.add('done');
    tasks.add('open');
    tasks.setDone(tasks.list[0]!.id, true);
    tasks.tidy();
    expect(texts(tasks)).toEqual(['done', 'open']);
    now = new Date(2027, 0, 16, 0, 1);
    tasks.tidy();
    expect(texts(tasks)).toEqual(['open']);
  });
});

describe('bindTaskStorage', () => {
  it('remembers the list and counts a session that ended while the page was closed', () => {
    const first = openTab().tasks;
    first.setCompleted(3);
    first.add('a');
    const second = openTab().tasks;
    expect(second.current?.text).toBe('a');
    second.setCompleted(4);
    expect(second.current?.sessions).toBe(1);
  });

  it('counts a session once, however many tabs see it end', () => {
    const [one, two] = [openTab(), openTab()];
    one.tasks.setCompleted(0);
    one.tasks.add('a');
    two.reload();
    one.tasks.setCompleted(1);
    two.tasks.setCompleted(1);
    one.reload();
    two.reload();
    expect(one.tasks.current?.sessions).toBe(1);
    expect(two.tasks.current?.sessions).toBe(1);
  });

  it.each(['abc', 'null', '[]', '7', '{"list":5}', '{"list":[null,1,{"id":-1,"text":"x"},{"id":1,"text":" "}]}'])(
    'starts empty when the saved text is %s',
    (saved) => {
      items.set(TASKS_KEY, saved);
      expect(openTab().tasks.save).toEqual({ list: [], current: null, counted: null });
    },
  );

  it('keeps what is still readable', () => {
    items.set(TASKS_KEY, '{"list":[{"id":1,"text":"a","sessions":"x"},{"id":1,"text":"twin"},{"id":2,"text":"b","doneOn":5}],"current":9}');
    const { tasks } = openTab();
    expect(tasks.list).toEqual([
      { id: 1, text: 'a', sessions: 0, doneOn: null },
      { id: 2, text: 'b', sessions: 0, doneOn: null },
    ]);
    expect(tasks.current?.id).toBe(1);
  });
});
