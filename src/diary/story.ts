import { FISH_KINDS } from '../fishing/fish';
import type { DayTotal } from '../focus/history';
import { PLANT_KINDS } from '../garden/plants';
import { NEIGHBOURS } from '../neighbours/people';
import { GIFTS } from '../pets/giftKinds';
import type { PlaceKey } from '../scenes/WalkScene';
import type { TreatId } from '../shop/Wallet';
import { CONSTELLATIONS } from '../stars/constellations';
import { TAPES } from '../tapes/tapeKinds';
import { formatMinutes } from '../ui/format';
import { DECORATIONS } from '../world/decorations';
import type { DayEntry, Mark } from './Diary';

type Names = Readonly<Partial<Record<string, string>>>;

const VISITS: Partial<Record<PlaceKey, string>> = {
  roof: 'sân thượng',
  market: 'chợ đêm',
  cafe: 'quán cà phê',
  books: 'hiệu sách',
  pho: 'tiệm phở',
  office: 'công ty',
  train: 'ga tàu đêm',
};
const WORKPLACES: Record<PlaceKey, string> = {
  room: 'trong phòng',
  roof: 'trên sân thượng',
  street: 'ngoài phố',
  market: 'giữa chợ đêm',
  cafe: 'ở quán cà phê',
  books: 'ở hiệu sách',
  pho: 'ở tiệm phở',
  office: 'ở công ty',
  train: 'trên tàu đêm',
};
const MEALS: Record<TreatId, string> = {
  soda: 'uống nước ngọt',
  che: 'ăn chè',
  coffee: 'uống cà phê',
  banhTrang: 'ăn bánh tráng nướng',
  pho: 'ăn phở',
};
const CATS: Names = { home: 'mèo vàng', black: 'mèo đen' };
const WRITERS: Names = {
  ...Object.fromEntries(NEIGHBOURS.map(({ id, name }) => [id, name])),
  nang: 'Nắng ở Đài Cửa Sổ',
  may: 'Mây ở Đài Cửa Sổ',
  nam: 'bác Năm đưa thư',
  cat: 'một người không ghi tên',
  self: 'chính mình ngày trước',
};

const namesOf = (kinds: readonly { id: string; name: string }[]): Names =>
  Object.fromEntries(kinds.map(({ id, name }) => [id, name]));
const NEIGHBOUR_NAMES = namesOf(NEIGHBOURS);
const FISH_NAMES = namesOf(FISH_KINDS);
const PLANT_NAMES = namesOf(PLANT_KINDS);
const GIFT_NAMES = namesOf(GIFTS);
const STAR_NAMES = namesOf(CONSTELLATIONS);
const TAPE_NAMES: Names = Object.fromEntries(TAPES.map(({ id, track }) => [id, `“${track.title}”`]));
const DECOR_NAMES = namesOf(DECORATIONS.map(({ id, name }) => ({ id, name: name.charAt(0).toLowerCase() + name.slice(1) })));

/** "a", "a và b", "a, b và c" */
function listed(items: readonly string[]): string {
  return items.length < 2 ? (items[0] ?? '') : `${items.slice(0, -1).join(', ')} và ${items.at(-1)}`;
}

/** Blank names for the places where the player sat down to focus. */
const workedAt = (marks: readonly string[]): Names =>
  Object.fromEntries(marks.flatMap((mark) => (mark.startsWith('work:') ? [[mark.slice('work:'.length), '']] : [])));

/** The same day always reads the same. */
function choose<T>(options: readonly [T, ...T[]], day: string, salt: number): T {
  let hash = salt;
  for (const char of day) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return options[hash % options.length] ?? options[0];
}

/**
 * The page of one day, as paragraphs the player might have written. Marks that are
 * not known, such as those of a newer version of the game, are passed over.
 */
export function storyOf(day: string, { marks }: DayEntry, { sessions, minutes }: DayTotal, isToday: boolean): string[] {
  const has = (mark: Mark) => marks.includes(mark);
  const named = (kind: string, names: Names): string[] =>
    marks.flatMap((mark) => {
      const [of, id] = mark.split(':');
      const name = of === kind && id !== undefined && Object.hasOwn(names, id) ? names[id] : undefined;
      return name === undefined ? [] : [name];
    });
  const say = (names: readonly string[], sentence: (list: string) => string): string[] =>
    names.length > 0 ? [sentence(listed(names))] : [];
  const vary = (salt: number, ...options: [string, ...string[]]) => choose(options, day, salt);

  const worked = sessions > 0 ? named('work', WORKPLACES) : [];
  // Where the player worked is told already.
  const visits = named('at', sessions > 0 ? { ...VISITS, ...workedAt(marks) } : VISITS).filter((place) => place !== '');
  const wentOut = marks.some((mark) => mark.startsWith('at:') && mark !== 'at:room');

  const sky = [
    ...(has('sky:rain') ? [vary(1, 'Trời mưa.', 'Mưa rơi lách tách ngoài cửa sổ.', 'Lại một ngày mưa.')] : []),
    ...(has('sky:snow') ? [vary(2, 'Tuyết rơi trắng cả phố.', 'Trời có tuyết, lạnh mà đẹp.')] : []),
    ...(has('sky:dark') ? [vary(3, 'Có lúc cả phố cúp điện, tối om mà yên.', 'Cúp điện một lúc, mình ngồi nhìn nến cháy.')] : []),
  ];

  const work =
    sessions > 0
      ? [
          `Mình xong ${sessions} phiên tập trung, cả thảy ${formatMinutes(minutes)}${worked.length > 0 ? `, ngồi ${listed(worked)}` : ''}.`,
          ...(sessions >= 6 ? [vary(4, 'Một ngày chăm chỉ thật.', 'Mệt nhưng vui.')] : []),
        ]
      : [];

  const out = [
    ...say(visits, (list) => `Mình ghé ${list}.`),
    ...(visits.length === 0 && worked.length === 0 && has('at:street') ? ['Mình ra phố đi dạo một vòng.'] : []),
    ...(has('trip:sea') ? [vary(5, 'Tàu đêm đưa mình ra tới biển.', 'Mình đi tàu một mạch ra tới biển.')] : []),
    ...(has('trip:city') ? ['Mình ngồi tàu từ biển về lại phố.'] : []),
    ...say(named('treat', MEALS), (list) => `Mình ${list}.`),
    ...(has('piano') ? ['Mình ngồi đàn piano ở quán.'] : []),
    ...(has('guitar') ? ['Mình ngồi nghe đàn guitar giữa chợ.'] : []),
    ...(has('pingPong') ? ['Mình đánh bóng bàn với đồng nghiệp.'] : []),
  ];

  const people = [
    ...say(named('talk', NEIGHBOUR_NAMES), (list) => `Mình nói chuyện với ${list}.`),
    ...say(named('friend', NEIGHBOUR_NAMES), (list) => `Mình và ${list} giờ là bạn thân.`),
    ...say(named('letter', WRITERS), (list) => `Hòm thư có thư của ${list}.`),
    ...(has('wrote') ? ['Mình viết một lá thư gửi cho mình sau này.'] : []),
  ];

  const finds = [
    ...say(named('fish', FISH_NAMES), (list) => `Ra bờ sông câu được ${list}.`),
    ...say(named('plant', PLANT_NAMES), (list) => `Chậu cây trên bệ cửa sổ cho mình ${list}.`),
    ...say(named('star', STAR_NAMES), (list) => `Qua kính thiên văn, mình thấy chòm ${list}.`),
    ...(has('wish') ? ['Có sao băng bay qua, mình đã ước một điều.'] : []),
    ...say(named('tape', TAPE_NAMES), (list) => `Mình nhặt được băng ${list}.`),
    ...say(named('decor', DECOR_NAMES), (list) => `Phòng có thêm ${list}.`),
  ];

  const pets = [
    ...say(named('fed', CATS), (list) => `Mình cho ${list} ăn.`),
    ...(has('adopted') ? ['Mèo đen theo mình về nhà ở luôn!'] : []),
    ...say(named('gift', GIFT_NAMES), (list) => `Mèo tha về tặng mình ${list}.`),
  ];

  const told = [work, out, people, finds, pets].filter((part) => part.length > 0);
  const quiet =
    told.length > 0
      ? []
      : isToday
        ? [vary(6, 'Trang giấy còn trống, ngày còn dài.', 'Hôm nay chưa có gì để kể.')]
        : wentOut || has('at:room')
          ? [vary(7, 'Mình ở trong phòng, chẳng làm gì cả. Vậy cũng hay.', 'Một ngày yên ắng trong phòng.')]
          : [];
  const [first = quiet, ...rest] = told;
  return [[...sky, ...first], ...rest].filter((part) => part.length > 0).map((part) => part.join(' '));
}

/** "2027-01-02" as "Thứ bảy, 2/1/2027" */
export function dayTitle(day: string): string {
  const [year, month, date] = day.split('-').map(Number) as [number, number, number];
  const weekday = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'];
  return `${weekday[new Date(year, month - 1, date).getDay()]}, ${date}/${month}/${year}`;
}
