import { beforeEach, describe, expect, it } from 'vitest';
import { Diary, MAX_DAYS, NO_ENTRY, type DayEntry, type Mark } from '../src/diary/Diary';
import { bindDiaryStorage, DIARY_KEY } from '../src/diary/diaryStorage';
import { dayTitle, storyOf } from '../src/diary/story';
import { Tasks } from '../src/tasks/Tasks';

let items: Map<string, string>;
let now: Date;
const open = () => {
  const diary = new Diary(() => now);
  const storage = () => ({
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
  });
  return { diary, ...bindDiaryStorage(diary, storage) };
};
beforeEach(() => {
  items = new Map();
  now = new Date(2027, 0, 2, 21);
});

describe('Diary', () => {
  it('writes down each thing once a day, in the order in which it happened', () => {
    const { diary } = open();
    diary.note('at:room', 'at:street');
    diary.note('fish:koi', 'at:room', 'fish:koi');
    expect(diary.entry('2027-01-02').marks).toEqual(['at:room', 'at:street', 'fish:koi']);
    now = new Date(2027, 0, 3, 0, 1);
    diary.note('at:room');
    expect(diary.entry('2027-01-03').marks).toEqual(['at:room']);
    expect(diary.entry('2027-01-04')).toBe(NO_ENTRY);
  });

  it('tells nobody when there is nothing new', () => {
    const { diary } = open();
    diary.note('at:room');
    let calls = 0;
    diary.subscribe(() => calls++);
    diary.note('at:room');
    diary.note();
    diary.followTasks([]);
    expect(calls).toBe(1);
  });

  it('keeps what was ticked off, but not what was unticked', () => {
    const { diary } = open();
    const tasks = new Tasks(() => now);
    tasks.subscribe(({ list }) => diary.followTasks(list));
    const done = () => diary.entry('2027-01-02').tasks;
    tasks.add('Viết báo cáo');
    tasks.add('Trả lời thư');
    tasks.setDone(1, true);
    tasks.setDone(2, true);
    expect(done()).toEqual(['Viết báo cáo', 'Trả lời thư']);
    tasks.remove(1);
    tasks.setDone(2, false);
    expect(done()).toEqual(['Viết báo cáo']);
    tasks.setDone(2, true);
    now = new Date(2027, 0, 3, 9);
    tasks.tidy();
    expect(done()).toEqual(['Viết báo cáo', 'Trả lời thư']);
    expect(diary.entry('2027-01-03')).toBe(NO_ENTRY);
  });

  it('tears out the oldest pages', () => {
    const { diary } = open();
    for (let i = 0; i < MAX_DAYS + 5; i++) {
      now = new Date(2027, 0, 1 + i, 12);
      diary.note('at:room');
    }
    const days = Object.keys(diary.save);
    expect([days.length, days[0]]).toEqual([MAX_DAYS, '2027-01-06']);
  });

  it('is kept between visits, and takes over what another tab wrote', () => {
    const { diary, reload } = open();
    const other = open();
    other.diary.note('wish');
    reload();
    expect(diary.entry('2027-01-02').marks).toEqual(['wish']);
    diary.note('piano');
    expect(open().diary.save).toEqual(diary.save);
  });

  it.each(['{', '[]', 'null', '3', '{"2027-01-02":null,"x":{"marks":["wish"]}}'])('starts afresh from %s', (text) => {
    items.set(DIARY_KEY, text);
    expect(open().diary.save).toEqual({});
  });

  it('leaves out damaged parts of a day', () => {
    items.set(DIARY_KEY, '{"2027-01-02":{"marks":["wish",3,"wish",null],"tasks":"x"}}');
    expect(open().diary.entry('2027-01-02')).toEqual({ marks: ['wish'], tasks: [] });
  });
});

describe('storyOf', () => {
  const day = '2027-01-02';
  const tell = (marks: readonly (Mark | string)[], sessions = 0, isToday = false) =>
    storyOf(day, { marks, tasks: [] } satisfies DayEntry, { sessions, minutes: sessions * 25 }, isToday).join('\n');

  it('tells of work, and where the player sat', () => {
    expect(tell(['at:room', 'work:room', 'at:street', 'at:cafe', 'work:cafe'], 3)).toBe(
      'Mình xong 3 phiên tập trung, cả thảy 1 giờ 15 phút, ngồi trong phòng và ở quán cà phê.',
    );
  });

  it('tells of a place that was only visited, or where nothing got finished', () => {
    expect(tell(['at:cafe', 'at:books', 'work:cafe', 'at:roof'])).toBe('Mình ghé quán cà phê, hiệu sách và sân thượng.');
    expect(tell(['at:cafe', 'at:books', 'work:cafe'], 1)).toContain('Mình ghé hiệu sách.');
    expect(tell(['at:room', 'at:street'])).toBe('Mình ra phố đi dạo một vòng.');
  });

  it('tells whom the player met and what was found', () => {
    const text = tell(['talk:linh', 'talk:tu', 'friend:linh', 'fish:koi', 'gift:button', 'decor:starLantern', 'letter:nam', 'tape:cafe']);
    for (const part of ['với Linh và chú Tư.', 'Mình và Linh giờ là bạn thân', 'câu được cá koi.', 'tặng mình chiếc nút áo.', 'có thêm đèn ông sao.', 'thư của bác Năm đưa thư.', 'nhặt được băng “'])
      expect(text).toContain(part);
  });

  it('works for a day before there was a diary', () => {
    expect(tell([], 2)).toBe('Mình xong 2 phiên tập trung, cả thảy 50 phút.');
  });

  it('has a word for quiet days too, and always the same one', () => {
    expect(tell(['at:room'], 0, true)).toMatch(/trống|chưa có gì/);
    expect(tell(['at:room'])).toMatch(/trong phòng/);
    expect(tell(['at:room', 'sky:rain'])).toBe(tell(['at:room', 'sky:rain']));
    expect(tell(['at:room', 'sky:rain']).split('\n')).toHaveLength(1);
  });

  it('passes over marks it does not know', () => {
    expect(tell(['fish:dragon', 'at:moon', 'fish:constructor', 'dance', 'wish'])).toBe('Có sao băng bay qua, mình đã ước một điều.');
  });

  it('names the day', () => {
    expect(dayTitle(day)).toBe('Thứ bảy, 2/1/2027');
  });
});
