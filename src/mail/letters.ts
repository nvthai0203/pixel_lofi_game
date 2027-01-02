import type { Moment, NeighbourId } from '../neighbours/people';
import type { HostId } from '../radio/script';

/** Besides the neighbours: the postman, the radio station, the cat, and the player from some time ago. */
export type Sender = NeighbourId | HostId | 'nam' | 'cat' | 'self';

export interface LetterText {
  /** Saved, so it must not change. */
  id: string;
  from: Exclude<Sender, 'self'>;
  /** Stories this neighbour must have told before. */
  told?: number;
  /** Only sent while this holds, and then before all others. */
  when?: (moment: Moment) => boolean;
  text: string;
  /** Coins in the envelope. */
  coins: number;
}

export const SENDER_NAMES: Record<Sender, string> = {
  linh: 'Linh ở quán cà phê',
  tu: 'Chú Tư bán phở',
  sau: 'Ông Sáu ở hiệu sách',
  trang: 'Trang ở công ty',
  khoa: 'Khoa chơi đàn',
  hanh: 'Chị Hạnh trên tàu',
  nang: 'Nắng, Đài Cửa Sổ',
  may: 'Mây, Đài Cửa Sổ',
  nam: 'Bác Năm đưa thư',
  cat: 'Không ghi người gửi',
  self: 'Chính bạn',
};

/** Always the first one. */
export const WELCOME = 'nam-1';

export const LETTERS: readonly LetterText[] = [
  {
    id: WELCOME,
    from: 'nam',
    coins: 10,
    text: `Chào cháu,
Bác là Năm, đưa thư khu này. Hòm thư đỏ cạnh cửa là của cháu đấy, bác vừa lau bụi cho xong.
Vài hôm bác lại ghé một lần. Cháu quen thêm ai trong phố thì người đó sẽ viết cho cháu.
Nếu muốn, cháu viết cho chính mình một lá. Bác giữ hộ, tới đúng ngày cháu dặn bác mới bỏ vào hòm. Bác không đọc trộm đâu.`,
  },
  {
    id: 'nam-2',
    from: 'nam',
    coins: 8,
    text: `Cháu này,
Hôm nay không có thư của ai, mà bác đi ngang thấy đèn phòng cháu còn sáng nên viết vài chữ.
Hai mươi năm đưa thư, bác để ý: nhà nào đèn sáng khuya thì sáng hôm sau ra lấy thư muộn.
Ngủ sớm đi cháu. Thư không chạy mất.`,
  },
  {
    id: 'linh-1',
    from: 'linh',
    told: 1,
    coins: 12,
    text: `Bạn ơi,
Mình viết thư này bằng bút của quán nên mực hơi lem, tại tay dính sữa.
Hôm nay vắng khách, mình ngồi đếm: trong một tiếng có mười một chiếc ô đi qua, chín cái màu đen. Cái của bạn nhìn là nhận ra liền.
Mình gửi kèm tiền thối hôm trước, bạn đi nhanh quá mình chạy theo không kịp.`,
  },
  {
    id: 'linh-2',
    from: 'linh',
    told: 3,
    coins: 12,
    text: `Báo cáo khẩn về Bông:
Chín giờ sáng, Bông nằm lên máy tính tiền. Mười giờ, Bông vẫn nằm trên máy tính tiền. Mười một giờ, mình tính tiền bằng giấy.
Khách ai cũng vui, chỉ có phép cộng của mình là không vui.
Bạn ghé thì xem giùm mình tờ giấy, hình như mình tính lộn cho bạn đó.`,
  },
  {
    id: 'linh-3',
    from: 'linh',
    told: 5,
    coins: 20,
    text: `Bạn thân mến,
Tối qua mình ghi sổ tới trang hai mươi. Nhìn lại trang một thấy chữ mình run ghê, chắc lúc đó sợ.
Giờ hết sợ rồi, chỉ còn mỏi tay.
Mình chưa nghĩ ra tên quán. Bạn có ý gì thì cứ viết ra giấy, kẹp dưới ly cà phê cho mình nha.`,
  },
  {
    id: 'linh-noel',
    from: 'linh',
    told: 1,
    when: ({ look }) => look.holiday === 'christmas',
    coins: 20,
    text: `Giáng sinh vui vẻ!
Mình định gửi bạn một cái bánh gừng mà bưu điện không nhận, nói là dễ vỡ.
Nên mình ăn hộ bạn rồi. Ngon lắm.
Tiền mua bánh mình gửi lại đây, để công bằng.`,
  },
  {
    id: 'tu-1',
    from: 'tu',
    told: 1,
    coins: 12,
    text: `Con,
Chú viết thư dở lắm, viết ngắn thôi nghen.
Bữa nay trời đẹp. Nước dùng trong.
Con nhớ ăn sáng.
Chú Tư.`,
  },
  {
    id: 'tu-2',
    from: 'tu',
    told: 3,
    coins: 12,
    text: `Con,
Ông khách không hành thắng chú hai ván cờ liền. Chú nghi ổng giả bệnh để ở nhà tập.
Bữa sau chú bỏ hành vô tô ổng cho biết.
Nói vậy thôi chứ chú đâu có nỡ.
Con làm việc thì nhớ uống nước. Chú Tư.`,
  },
  {
    id: 'tu-3',
    from: 'tu',
    told: 5,
    coins: 20,
    text: `Con,
Hôm qua có đứa nhỏ xin chú dạy nấu phở. Nó mở nắp nồi bốn lần trong mười phút.
Chú tính la, rồi nhớ hồi đó chú cũng mở nắp, má đâu có la.
Nên chú đưa nó cái vá, biểu nó canh. Nó canh tới sáng thiệt con ơi.
Chú kể con nghe cho vui. Chú Tư.`,
  },
  {
    id: 'sau-1',
    from: 'sau',
    told: 1,
    coins: 12,
    text: `Cháu thân mến,
Ông dạy học trò viết thư bốn mươi năm, hôm nay mới lại có người để gửi.
Một lá thư cần ba phần: mở đầu, nội dung, và lời chào. Phần nội dung ông nghĩ mãi chưa ra.
Thôi thì ông chúc cháu một ngày đọc được một trang hay.
Chào cháu, ông Sáu.`,
  },
  {
    id: 'sau-2',
    from: 'sau',
    told: 2,
    coins: 12,
    text: `Cháu thân mến,
Ông báo tin buồn: Bưởi vừa gặm thêm một cuốn nữa. Lần này là sách dạy nấu ăn.
Ông cũng báo tin vui: nó chỉ ăn đúng chương món chay, còn chương thịt nó để dành.
Ông bắt đầu nghi là nó biết đọc.
Chào cháu, ông Sáu.`,
  },
  {
    id: 'sau-3',
    from: 'sau',
    told: 5,
    coins: 20,
    text: `Cháu thân mến,
Cuốn sách của ông đã được bốn mươi trang. Nhân vật đeo tai nghe vừa đi lạc vào một con phố lúc nào cũng mưa.
Ông không biết cho cháu ấy đi đâu tiếp. Ông bèn để cháu ấy ngồi xuống uống trà.
Đôi khi nhân vật cũng cần nghỉ, cháu ạ. Người thật lại càng cần.
Chào cháu, ông Sáu.`,
  },
  {
    id: 'sau-tet',
    from: 'sau',
    told: 1,
    when: ({ look }) => look.holiday === 'tet',
    coins: 30,
    text: `Cháu thân mến,
Năm mới ông mừng tuổi cháu, để trong phong bì này.
Ngày xưa học trò tới chúc Tết, ông tặng mỗi đứa một chữ. Năm nay ông tặng cháu chữ “Thong”.
Chữ “Thả” cháu tự tìm lấy nhé.
Chào cháu, ông Sáu.`,
  },
  {
    id: 'trang-1',
    from: 'trang',
    told: 1,
    coins: 12,
    text: `Kính gửi bạn,
Đây là biên bản cuộc họp năm phút. Thời lượng: chưa xác định.
Kết luận một: cần họp thêm. Kết luận hai: Phúc đặt trà sữa, sai hết phần đá.
Đề nghị bạn ký nhận và giữ bí mật vụ trà sữa.
Trang, thư ký bất đắc dĩ.`,
  },
  {
    id: 'trang-2',
    from: 'trang',
    told: 3,
    coins: 12,
    text: `Bạn ơi tin nóng!
Robot Tí vừa được bầu là nhân viên của tháng. Phúc thua đúng một phiếu, mà phiếu đó là của Phúc.
Phần thưởng là một gói pin. Tụi mình thấy cũng hợp lý.
Tháng sau mình đề cử bạn nhé. Trang.`,
  },
  {
    id: 'trang-3',
    from: 'trang',
    told: 5,
    coins: 20,
    text: `Gửi bạn,
Hôm nay người mới vào làm hư cái báo cáo, ngồi im thin thít ở đúng cái ghế ngày xưa mình ngồi.
Mình mang cốc trà tới, rồi nghe chính mình nói: “Hư thì sửa, có ai chết đâu.”
Tự dưng thấy mình lớn ghê. Muốn kể cho bạn đầu tiên.
Trang.`,
  },
  {
    id: 'khoa-1',
    from: 'khoa',
    told: 1,
    coins: 12,
    text: `Cậu ơi,
Tớ dọn nón cuối buổi thì thấy có hai cái nút áo, một viên kẹo và một tờ giấy ghi “hay lắm”.
Kẹo tớ ăn rồi, nút áo tớ giữ, tờ giấy tớ dán lên hộp đàn.
Mấy đồng này gửi cậu, coi như chia doanh thu cho khán giả ruột. Khoa.`,
  },
  {
    id: 'khoa-2',
    from: 'khoa',
    told: 3,
    coins: 12,
    text: `Cậu ơi,
Dây số ba đứt ngay giữa bài hôm qua. Tớ chơi tiếp bằng năm dây.
Không ai nhận ra, trừ một cô bé. Cô bé bảo: “Bài này hôm nay nghe như đang nhớ ai.”
Tớ định thay dây mới mà giờ tiếc quá. Khoa.`,
  },
  {
    id: 'khoa-3',
    from: 'khoa',
    told: 5,
    coins: 20,
    text: `Cậu ơi,
Hôm qua cả chợ hát theo bài “Hàng xóm”. Chú Ba nướng bánh tráng hát sai nhịp mà to nhất.
Tới câu cuối, câu có tiếng gõ phím của cậu, ai cũng lấy tay gõ xuống bàn.
Ước gì cậu nghe được. Mà chắc cậu nghe rồi, đêm nào cậu chẳng gõ. Khoa.`,
  },
  {
    id: 'hanh-1',
    from: 'hanh',
    told: 1,
    coins: 12,
    text: `Em thân mến,
Chị viết thư này lúc tàu đang chạy, chỗ nào chữ xiêu là lúc tàu vào cua.
Đêm nay toa chỉ có ba khách, ai cũng nhìn ra cửa sổ, chẳng ai nói gì. Vậy mà vui em ạ.
Chỗ của em vẫn còn trống. Chị Hạnh.`,
  },
  {
    id: 'hanh-2',
    from: 'hanh',
    told: 3,
    coins: 12,
    text: `Em thân mến,
Tối qua ngọn đèn giữa đồng nháy ba cái, không phải hai.
Chị nghĩ cả đêm không biết cái thứ ba là gì. Hay là bác ấy buồn ngủ, lỡ tay?
Chị nháy lại ba cái cho chắc. Chị Hạnh.`,
  },
  {
    id: 'hanh-3',
    from: 'hanh',
    told: 5,
    coins: 20,
    text: `Em thân mến,
Chị mới xin nghỉ thêm một ngày nữa. Lần này chị mang theo ghế xếp, mũ rộng vành và một cuốn sách của ông Sáu.
Chị đọc được hai trang thì ngủ. Ngủ ngon nhất mười hai năm nay.
Việc gì em định để dành thì nhớ xem lại hạn nhé. Chị Hạnh.`,
  },
  {
    id: 'nang-1',
    from: 'nang',
    coins: 10,
    text: `Gửi bạn nghe đài bên khung cửa sổ,
Đài Cửa Sổ vừa kiểm tra danh sách thính giả. Có bạn, có bác Năm đưa thư, và một số điện thoại gọi nhầm nhưng nghe luôn từ đó.
Nếu bạn chưa nghe bao giờ thì bấm nút Radio cạnh nút chuyển bài nhé. Ban ngày có mình.
Nắng.`,
  },
  {
    id: 'may-1',
    from: 'may',
    coins: 10,
    text: `Gửi bạn còn thức,
Ca đêm của Mây có một ô cửa nhỏ. Nhìn xuống phố, Mây hay đếm những cửa sổ còn sáng.
Đêm qua đếm được bảy. Tới hai giờ thì còn hai, một cái là của đài.
Cái kia nếu là của bạn thì chào bạn nhé. Mình thức cùng nhau mà không hay.
Mây.`,
  },
  {
    id: 'cat-1',
    from: 'cat',
    when: ({ adopted }) => adopted,
    coins: 5,
    text: `(Trong thư không có chữ nào. Chỉ có một dấu chân mèo bằng bùn, một sợi lông đen, và mấy đồng xu chắc là nhặt được.)`,
  },
];

export const letterText = (id: string): LetterText | undefined => LETTERS.find((letter) => letter.id === id);
