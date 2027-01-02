import type { Moment, NeighbourId } from '../neighbours/people';

/** One at daytime, one at night. */
export type HostId = 'nang' | 'may';

export interface RadioMoment extends Moment {
  /** A focus session is running: the host keeps it short. */
  focusing: boolean;
  /** The neighbours the player knows by name. Only they send greetings. */
  met: readonly NeighbourId[];
}

/** Something to talk about between two tracks. */
export interface Segment {
  lines: readonly string[];
  when?: (moment: RadioMoment) => boolean;
}

export interface Host {
  name: string;
  /** Of the voice, in Hz. */
  pitch: number;
  /** When the radio is switched on. */
  openings: readonly string[];
  /** When the player begins or ends a focus session. */
  quiet: string;
  breaks: readonly string[];
  /** When the power goes, and when it is back. */
  powerCut: string;
  powerBack: string;
  talks: readonly Segment[];
}

export const STATION = 'Đài Cửa Sổ';

export const hostAt = (hour: number): HostId => (hour >= 5 && hour < 18 ? 'nang' : 'may');

const raining = ({ look }: Moment) => look.raining;
const snowing = ({ look }: Moment) => look.snowing;
const dry = ({ look }: Moment) => !look.raining && !look.snowing;
const market = ({ look }: Moment) => look.market;
const late = ({ look }: Moment) => look.hour >= 23 || look.hour < 4;
const early = ({ look }: Moment) => look.hour >= 5 && look.hour < 9;
const noon = ({ look }: Moment) => look.hour >= 11 && look.hour < 14;
const blackout = ({ look }: Moment) => look.blackout;
const tet = ({ look }: Moment) => look.holiday === 'tet';
const christmas = ({ look }: Moment) => look.holiday === 'christmas';
const knows =
  (id: NeighbourId) =>
  ({ met }: RadioMoment) =>
    met.includes(id);

export const HOSTS: Record<HostId, Host> = {
  nang: {
    name: 'Nắng',
    pitch: 135,
    openings: [
      `${STATION} xin chào! Mình là Nắng, ngồi với bạn tới lúc mặt trời về nhà.`,
      `Bạn đang nghe ${STATION}. Nắng đây, cà phê còn nóng, nhạc đã sẵn sàng.`,
      `Chào bạn, Nắng của ${STATION} đây. Hôm nay mình làm việc từ từ thôi nhé.`,
    ],
    quiet: 'Bạn vào phiên rồi hả? Vậy mình nói ít lại nhé.',
    breaks: [
      'Hết phiên rồi! Đứng dậy vươn vai một cái đi bạn.',
      'Xong một phiên! Nhìn ra xa một chút cho mắt nghỉ nhé.',
      'Nghỉ tay thôi bạn ơi. Uống miếng nước đi, mình đợi.',
    ],
    powerCut: 'Ơ, cúp điện rồi! Đài mình còn bình ắc quy nha, nhạc vẫn chạy tiếp.',
    powerBack: 'Có điện rồi! Bạn nào đang mở tủ lạnh thì đóng lại giùm mình.',
    talks: [
      {
        lines: ['Có bạn nghe đài nhắn: “Em đang dọn bàn trước khi làm việc.”', 'Một tiếng sau bạn ấy nhắn tiếp: “Em dọn xong cả nhà rồi.”'],
      },
      {
        lines: ['Mẹo nhỏ của Nắng: việc nào ngại nhất thì làm đúng năm phút thôi.', 'Hết năm phút mà vẫn ngại thì đi pha trà. Thường thì quên luôn ấm trà.'],
      },
      {
        lines: ['Sáng nay có con chim đậu ngay cửa sổ phòng thu.', 'Nó nghe hết một bài rồi bay đi. Mình chưa kịp hỏi có thích không.'],
      },
      {
        lines: ['Phòng thu có chậu sen đá mình quên tưới cả tháng.', 'Nó vẫn sống khỏe. Chắc nó cũng thích được để yên.'],
      },
      {
        lines: ['Hỏi vui: danh sách việc của bạn hôm nay dài không?', 'Gạch thử một dòng đi. Dòng “viết danh sách” cũng tính nhé.'],
      },
      {
        lines: ['Một bạn hỏi: “Nghe lofi cả ngày có sao không ạ?”', 'Dạ không sao. Mình nghe ba năm rồi, chỉ bị gật gù theo nhịp thôi.'],
      },
      { lines: ['Sáng sớm đường còn vắng, xe phở cót két đi qua là biết một ngày bắt đầu.'], when: early },
      { lines: ['Trưa rồi đó, bạn ăn gì chưa?', 'Mình hỏi thiệt. Ăn đi rồi nghe tiếp, nhạc không nguội đâu.'], when: noon },
      { lines: ['Mưa giữa ban ngày. Ai phơi đồ thì chạy ra rút ngay nhé!', 'Ai không kịp thì coi như giặt thêm lần nữa.'], when: raining },
      { lines: ['Tuyết rơi trắng cả bậu cửa sổ. Có ai nặn người tuyết chưa?', 'Con của mình nhỏ quá, mèo đi qua là mất cái đầu.'], when: snowing },
      { lines: ['Trời hôm nay quang lắm. Lát nghỉ bạn ra bờ sông một vòng cho thoáng.'], when: dry },
      { lines: ['Chúc mừng năm mới! Nhà mình sáng nay thơm nức mùi bánh chưng rán.', 'Năm nay mình chúc bạn việc ít, mà việc nào cũng xong.'], when: tet },
      { lines: ['Giáng sinh tới rồi. Phòng thu treo đúng một quả châu.', 'Tại con mèo của đài chỉ chừa lại có vậy.'], when: christmas },
    ],
  },
  may: {
    name: 'Mây',
    pitch: 205,
    openings: [
      `Đây là ${STATION}, mình là Mây. Khuya rồi mà vẫn có người thức cùng, vui ghê.`,
      `Chào bạn, Mây của ${STATION} đây. Vặn nhỏ đèn lại, mình cùng nghe nhạc nhé.`,
      `${STATION} vẫn sáng đèn. Mây ngồi đây với bạn tới khi trời hửng sáng.`,
    ],
    quiet: 'Bạn bắt đầu làm rồi à? Mình nói khẽ thôi nhé.',
    breaks: [
      'Hết phiên rồi đó bạn. Thả vai xuống, thở một hơi thật dài nào.',
      'Xong thêm một phiên. Ngoài cửa sổ vẫn còn mấy ô đèn thức cùng bạn đấy.',
      'Nghỉ chút đi bạn. Để Mây trông đồng hồ cho.',
    ],
    powerCut: 'Cả phố vừa tắt đèn. Đài chạy bằng ắc quy, nên Mây vẫn ở đây với bạn.',
    powerBack: 'Đèn sáng lại rồi. Tự nhiên mình thấy hơi tiếc.',
    talks: [
      { lines: ['Phòng thu giờ chỉ còn một cây nến và cái đèn đỏ bé xíu trên bàn máy.', 'Bạn nhìn ra cửa sổ thử xem. Có khi thấy đom đóm đấy.'], when: blackout },
      {
        lines: ['Từ phòng thu mình nhìn thấy một ô cửa tối nào cũng sáng tới khuya.', 'Hôm nào ô đó tắt sớm, mình mừng thầm: chắc bạn ấy làm xong rồi.'],
      },
      {
        lines: ['Có bạn viết: “Chị Mây ơi, em sợ ngày mai quá.”', 'Ngày mai cũng mới tới lần đầu mà em. Chắc nó cũng run.'],
      },
      {
        lines: ['Hồi mới vào nghề, mình nói vào micro cả tiếng mà quên bật.', 'Vậy mà có bác bảo vệ ngồi ngoài cửa nghe hết. Thính giả đầu tiên của mình đó.'],
      },
      {
        lines: ['Tối nay phòng thu có khách, một con thằn lằn trên trần.', 'Nó chép miệng đúng nhịp luôn. Mình đang tính ký hợp đồng.'],
      },
      {
        lines: ['Một bạn lái xe đêm nhắn: “Đường dài, có đài, đỡ buồn.”', 'Mây gửi bạn một bài chậm. Chạy cẩn thận nhé.'],
      },
      {
        lines: ['Có bạn hỏi vì sao đài tên là Cửa Sổ.', 'Vì hồi đầu chưa có tiền mua ăng-ten, tụi mình mở cửa sổ ra rồi vặn loa thật to.'],
      },
      {
        lines: ['Mẹo cho người khó ngủ: nghĩ xem hôm nay có chuyện gì nho nhỏ mà vui.', 'Của mình là cái bánh bao cuối cùng trong nồi.'],
      },
      { lines: ['Khuya lắm rồi. Việc nào để mai được thì cho nó ngủ trước đi.', 'Rồi tới lượt bạn. Mây không giận đâu, hứa đó.'], when: late },
      { lines: ['Mưa đêm nghe như có ai gõ cửa rất khẽ.', 'Mình ra mở thử rồi. Là mưa thật.'], when: raining },
      { lines: ['Tuyết rơi, cả phố im như đang nghe đài.', 'Mình cũng nói khẽ lại cho hợp.'], when: snowing },
      { lines: ['Đêm nay trời trong. Ai có sân thượng thì leo lên đi, biết đâu gặp sao băng.'], when: dry },
      { lines: ['Chợ đêm đang mở đó. Mình ngửi thấy mùi bánh tráng nướng bay tới tận đây.', 'Ai đi ngang đài thì treo giùm một cái lên tay nắm cửa nhé.'], when: market },
      { lines: ['Đêm đầu năm, đài không đóng cửa. Ai xa nhà thì ngồi đây với Mây.', 'Năm mới bình an bạn nhé.'], when: tet },
      { lines: ['Giáng sinh an lành. Ai chưa có quà thì nhận tạm của mình một bài hát.'], when: christmas },
    ],
  },
};

/** Messages from the people on the street. */
export const GREETINGS: readonly Segment[] = [
  { lines: ['Linh ở quán cà phê nhắn: tặng bài này cho người hay ngồi bàn cạnh cửa sổ.'], when: knows('linh') },
  { lines: ['Linh nhờ đài hỏi: ai để quên cây dù xanh ở quán thì ghé lấy.', 'Con Bông đang nằm trong đó, nên từ từ hẵng lấy.'], when: knows('linh') },
  { lines: ['Chú Tư bán phở nhắn: nồi nước dùng hôm nay ngon lắm.', 'Ngày nào chú cũng nhắn vậy. Mà ngày nào cũng đúng.'], when: knows('tu') },
  { lines: ['Chú Tư dặn người hay làm việc khuya: nhớ ăn cho no rồi hẵng làm.'], when: knows('tu') },
  { lines: ['Ông Sáu hiệu sách gửi một tấm thiệp viết tay, chữ đẹp như in.', 'Ông viết: “Mở nhỏ thôi, con Bưởi đang ngủ.” Dạ, tụi cháu vặn nhỏ rồi ạ.'], when: knows('sau') },
  { lines: ['Ông Sáu khuyên tối nay đọc một trang thôi cũng được.', 'Ông bảo một trang mỗi ngày là hết được cả tủ.'], when: knows('sau') },
  { lines: ['Trang ở công ty nhắn: cuộc họp năm phút vẫn chưa xong.', 'Xin gửi cả phòng họp một bài thật kiên nhẫn.'], when: knows('trang') },
  { lines: ['Trang gửi lời khen robot Tí: hôm nay không kẹt dưới ghế lần nào.'], when: knows('trang') },
  { lines: ['Khoa chơi đàn xin gửi lời chào tới vị khán giả ngồi ghế nhựa đỏ.', 'Bạn biết là bạn mà, đúng không?'], when: knows('khoa') },
  { lines: ['Khoa gửi đài một bản thu. Nghe kỹ thì có tiếng mèo ngáy ở cuối bài.'], when: knows('khoa') },
  { lines: ['Chị Hạnh nhắn từ tàu đêm: qua cánh đồng nhớ nhìn bên trái, có ngọn đèn nhỏ.'], when: knows('hanh') },
  { lines: ['Chị Hạnh báo tàu hôm nay chạy đúng giờ.', 'Đúng giờ tới mức bác lái tàu phải đợi cái đồng hồ nhà ga.'], when: knows('hanh') },
];

/** By title. What is said after the name of the track. */
export const INTROS: Readonly<Record<string, readonly string[]>> = {
  'Mưa đêm': ['Nghe xong nhớ kiểm tra cửa sổ nhé.', 'Bài này viết lúc đợi mưa tạnh. Mà mưa không tạnh.'],
  'Phố khuya': ['Dành cho ai đang đi bộ về nhà.', 'Nhắm mắt lại là thấy đèn đường.'],
  'Cà phê sáng': ['Uống lúc nào cũng được, kể cả buổi tối.', 'Cẩn thận, còn nóng đấy.'],
  'Thư viện vắng': ['Nghe khẽ thôi, kẻo bị nhắc.', 'Bài này đi chậm lắm, đừng giục nó.'],
  'Chuyến tàu cuối': ['Ai chưa lên tàu thì nhanh chân nhé.', 'Bài nhanh nhất của đài, chân tự nhịp theo luôn.'],
  'Ngủ quên': ['Ai đang làm việc thì đừng làm theo tên bài.', 'Gần như không có trống, cho đầu óc nghỉ một chút.'],
  'Bàn cạnh cửa sổ': ['Băng của một thính giả nhặt được, nghe như có nắng.', 'Chỗ ngồi đẹp nhất quán đấy.'],
  'Trang sách cũ': ['Lật nhẹ tay thôi, giấy giòn lắm.', 'Nghe như hộp nhạc để quên trên kệ.'],
  'Gió bờ sông': ['Ai ở gần sông thì mở cửa sổ ra nhé.', 'Tiếng sáo này thu lúc chiều, gió hơi to.'],
  'Mái nhà đầy sao': ['Không có trống, chỉ có trời.', 'Ngả lưng một chút rồi hãy nghe.'],
  'Nồi nước lèo': ['Nghe là thấy đói, mình xin lỗi trước.', 'Ninh nhỏ lửa, nghe cũng nên nhỏ tiếng.'],
  'Đèn văn phòng': ['Dành cho người về sau cùng.', 'Nhớ tắt đèn trước khi về nhé.'],
  'Ga Cát Vàng': ['Nghe xong là ngửi thấy mùi biển.', 'Bài này đi đúng bằng tốc độ con tàu.'],
  'Đèn lồng đỏ': ['Nghe như cả chợ đang rủ mình xuống phố.', 'Ai mua đèn rồi thì thắp lên nhé.'],
};

/** After the name of the track, while the player works. */
export const WORKING: readonly string[] = ['Bạn cứ làm tiếp nhé.', 'Mình không nói gì thêm đâu.', 'Cố lên bạn nhé.', 'Chúc bạn vào mạch.'];
