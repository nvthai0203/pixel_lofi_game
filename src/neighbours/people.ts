import type { Look } from '../scenery/look';
import type { TreatId } from '../shop/Wallet';

export type NeighbourId = 'linh' | 'tu' | 'sau' | 'trang' | 'khoa' | 'hanh';

/** What is going on while two people talk. */
export interface Moment {
  now: Date;
  look: Pick<Look, 'hour' | 'raining' | 'snowing' | 'market' | 'holiday' | 'blackout'>;
  /** Sessions finished today. */
  sessions: number;
  /** What the player ate or drank last, until the next session is finished. */
  treat: TreatId | null;
  /** The black cat has moved in with the player. */
  adopted: boolean;
}

/** Something to say in passing. */
export interface Topic {
  text: string;
  when?: (moment: Moment) => boolean;
}

export interface Story {
  title: string;
  lines: readonly string[];
}

export interface Neighbour {
  id: NeighbourId;
  name: string;
  /** For someone who has not heard the name yet. */
  stranger: string;
  /** Where to meet them. */
  where: string;
  /** What they say when the player comes back: after some days, after much work, again and again, or just so. */
  missed: (days: number) => string;
  busy: (sessions: number) => string;
  regular: (visits: number) => string;
  hello: string;
  /** Told one by one, in this order. The first one is how they introduce themselves. */
  stories: readonly Story[];
  topics: readonly Topic[];
}

const raining = ({ look }: Moment) => look.raining;
const snowing = ({ look }: Moment) => look.snowing;
const dry = (moment: Moment) => !raining(moment) && !snowing(moment) && !late(moment);
const late = ({ look }: Moment) => look.hour >= 22 || look.hour < 4;
const morning = ({ look }: Moment) => look.hour >= 4 && look.hour < 10;
const market = ({ look }: Moment) => look.market;
const blackout = ({ look }: Moment) => look.blackout;
const tet = ({ look }: Moment) => look.holiday === 'tet';
const christmas = ({ look }: Moment) => look.holiday === 'christmas';
const adopted = (moment: Moment) => moment.adopted;
const rested = ({ sessions }: Moment) => sessions === 0;
const worked = ({ sessions }: Moment) => sessions > 0;
const had =
  (...treats: TreatId[]) =>
  ({ treat }: Moment) =>
    treat !== null && treats.includes(treat);

export const NEIGHBOURS: readonly Neighbour[] = [
  {
    id: 'linh',
    name: 'Linh',
    stranger: 'cô pha chế',
    where: 'Ở quầy quán cà phê',
    missed: (days) => `Ơ, ${days} ngày rồi mới thấy bạn! Cái bàn bên cửa sổ cứ hỏi bạn đâu.`,
    busy: (sessions) => `Hôm nay bạn làm ${sessions} phiên rồi đó. Ngồi thở chút đi, mình không tính tiền thở đâu.`,
    regular: (visits) => `Hôm nay là lần thứ ${visits} mình nói chuyện với bạn. Mình có gạch vào sổ hẳn hoi.`,
    hello: 'A, bạn ghé! Mình vừa lau xong cái máy.',
    stories: [
      {
        title: 'Cô pha chế mới',
        lines: [
          'Chào bạn! Mình là Linh, pha cà phê ở đây. Mình thấy bạn đi ngang cửa mấy lần rồi.',
          'Tuần đầu đi làm, mình làm đổ nguyên một bình sữa lên người khách.',
          'Khách đó giờ là khách quen. Bạn cứ ghé nhiều vào, chắc không ướt đâu.',
        ],
      },
      {
        title: 'Con thiên nga',
        lines: [
          'Mình đang tập vẽ thiên nga trên mặt ly. Vẽ cả tháng rồi.',
          'Hôm qua có bác khách khen: “Con vịt dễ thương quá!”',
          'Thôi thì từ nay quán mình có món cà phê con vịt.',
        ],
      },
      {
        title: 'Mèo Bông',
        lines: [
          'Con mèo trắng tên Bông. Nó không phải mèo của quán đâu.',
          'Một đêm mưa nó đi vào, ngồi đúng chỗ đó, rồi không về nữa.',
          'Mình dán giấy tìm chủ suốt ba tháng. Đến giờ thì mình lại sợ có người gọi.',
        ],
      },
      {
        title: 'Cô em song sinh',
        lines: [
          'Bạn đi chợ đêm chưa? Người bán chè ngoài đó không phải mình đâu, là Lan, em sinh đôi của mình.',
          'Hồi nhỏ hai đứa hay đổi lớp cho nhau. Cô giáo biết hết, chỉ giả vờ không biết thôi.',
          'Nó nấu chè ngon hơn mình. Bạn đừng nói lại với nó là mình công nhận nhé.',
        ],
      },
      {
        title: 'Cuốn sổ nhỏ',
        lines: [
          'Mình để dành tiền mở một quán riêng. Tính ra chắc còn hai năm nữa.',
          'Nhìn bạn ngồi làm từng phiên một, mình bắt chước: mỗi tối ghi sổ đúng hai mươi lăm phút.',
          'Trang đầu mình vẽ sơ đồ quán. Có sẵn một bàn cạnh cửa sổ, đề tên bạn rồi.',
        ],
      },
    ],
    topics: [
      { text: 'Mưa thế này là quán đông lắm. Ai cũng vào trú rồi quên mất đường về.', when: raining },
      { text: 'Tuyết rơi kìa! Mình thêm chút quế vào ly cho ấm nhé.', when: snowing },
      { text: 'Khuya rồi, mình pha loãng cho bạn dễ ngủ nha.', when: late },
      { text: 'Máy pha nghỉ rồi, mình pha phin bằng ánh nến. Chậm hơn, mà thơm hơn thì phải.', when: blackout },
      { text: 'Ly vừa nãy uống được không? Mình rang hạt mới đó.', when: had('coffee') },
      { text: 'Mèo đen ngoài phố về ở với bạn rồi hả? Bông nghe xong ghen lắm.', when: adopted },
      { text: 'Chúc mừng năm mới! Quán mở suốt Tết, mình thích mùi cà phê với mùi hoa đào.', when: tet },
      { text: 'Cái cây ở phòng trong là mình treo đèn đó. Ngã thang một lần, không sao hết.', when: christmas },
      { text: 'Phòng trong có đàn piano. Bạn đàn thì mình giảm tiếng máy xay lại cho.' },
      { text: 'Bàn cạnh cửa sổ vẫn còn trống đó.' },
      { text: 'Hai người bạn ở phòng trong nói chuyện từ chiều tới giờ, một ly cà phê thôi.' },
    ],
  },
  {
    id: 'tu',
    name: 'chú Tư',
    stranger: 'chú bán phở',
    where: 'Ở bếp tiệm phở',
    missed: (days) => `Trời, ${days} ngày rồi mới thấy con ghé! Chú tưởng con bỏ phở theo bún rồi.`,
    busy: (sessions) => `Làm ${sessions} phiên rồi hả? Người ta chứ có phải nồi nước dùng đâu mà sôi hoài vậy con.`,
    regular: (visits) => `Lần thứ ${visits} con nói chuyện với chú rồi. Khách ruột rồi đó nghen.`,
    hello: 'Vô đi con, đứng ngoài gió lạnh.',
    stories: [
      {
        title: 'Nồi nước dùng',
        lines: [
          'Chào con, cứ kêu chú là chú Tư. Cái nồi này chú canh từ ba giờ sáng.',
          'Người ta hỏi bí quyết là gì. Chú nói: đừng có mở nắp hoài.',
          'Nấu phở hay làm việc gì cũng vậy. Để yên cho nó sôi.',
        ],
      },
      {
        title: 'Cái xe đẩy',
        lines: [
          'Cái xe phở ngoài phố là của chú hồi mới lên đây. Hồi đó chưa có tiệm này đâu.',
          'Chú đẩy nó đi bộ từ bến xe về. Bánh bên trái kêu cót két suốt đường.',
          'Giờ vẫn kêu. Chú không chịu sửa, nghe quen rồi.',
        ],
      },
      {
        title: 'Tô không hành',
        lines: [
          'Có ông khách hai chục năm nay chỉ gọi đúng một tô: không hành, nhiều nước.',
          'Bữa nọ ổng không tới. Chú để phần tới khuya, rồi bưng qua tận nhà.',
          'Ổng bệnh thiệt. Giờ tuần nào hai ông già cũng đánh cờ với nhau một bữa.',
        ],
      },
      {
        title: 'Anh Ba',
        lines: [
          'Người nướng bánh tráng ngoài chợ đêm là anh Ba của chú. Giống như đúc, ai cũng lộn.',
          'Hai anh em giận nhau mười năm vì cãi coi bỏ quế trước hay bỏ hồi trước.',
          'Rồi má kêu về ăn cơm, ngồi cạnh nhau, hết giận. Bỏ cái nào trước cũng được, con ạ.',
        ],
      },
      {
        title: 'Công thức của má',
        lines: [
          'Công thức phở này má chú không viết ra. Bả nói: “Nấu cho người thương ăn thì tự biết.”',
          'Hôm trước chú ngồi viết lại hết ra giấy, để dành cho đứa nào chịu học.',
          'Con chịu khó vậy, chú đưa con giữ một bản. Nhớ là đừng mở nắp hoài.',
        ],
      },
    ],
    topics: [
      { text: 'Cúp điện thì cúp, bếp chú đỏ lửa từ bốn giờ sáng tới giờ. Ngồi đi con.', when: blackout },
      { text: 'Mưa vầy mà có tô phở nóng thì hết ý. Chú nói thiệt, không phải quảng cáo đâu.', when: raining },
      { text: 'Lạnh dữ thần! Lại gần bếp đứng cho ấm đi con.', when: snowing },
      { text: 'Khuya rồi còn thức hả con? Ăn rồi về ngủ nghen.', when: late },
      { text: 'Sáng sớm nước dùng trong nhất. Con tới đúng lúc đó.', when: morning },
      { text: 'Tô hồi nãy đủ no chưa con? Chưa thì chú thêm miếng nước.', when: had('pho') },
      { text: 'Bữa nay chưa làm phiên nào hả? Ăn no cái đã, tính sau.', when: rested },
      { text: 'Tết con nhớ về thăm nhà nghen. Tiệm chú mở cho mấy đứa không về được.', when: tet },
      { text: 'Con ngồi bàn cạnh cửa sổ làm việc thoải mái. Trà đá chú không tính tiền.' },
      { text: 'Cái quạt trần đó chạy từ hồi mở tiệm tới giờ. Kêu vậy chứ bền lắm.' },
      { text: 'Chanh với ớt để sẵn trên bàn đó, lấy thêm thì nói chú.' },
    ],
  },
  {
    id: 'sau',
    name: 'ông Sáu',
    stranger: 'ông bán sách',
    where: 'Ở quầy hiệu sách',
    missed: (days) => `À, cháu đây rồi. ${days} ngày không gặp, ông đọc xong thêm được một cuốn.`,
    busy: (sessions) => `${sessions} phiên trong một ngày cơ à? Đọc sách còn phải gấp lại cho mắt nghỉ đấy cháu.`,
    regular: (visits) => `Cháu ghé chuyện trò với ông lần này là lần thứ ${visits}. Ông ghi bằng thẻ thư viện cả đấy.`,
    hello: 'Chào cháu. Khẽ thôi nhé, con Bưởi đang ngủ.',
    stories: [
      {
        title: 'Thầy giáo về hưu',
        lines: [
          'Chào cháu, ông là Sáu. Trước kia ông dạy Văn, giờ ông trông sách.',
          'Học trò ngày xưa hay ngủ gật trong giờ ông. Sách thì không bao giờ ngủ gật.',
          'Nhưng nói thật, ông vẫn nhớ mấy đứa ngủ gật hơn.',
        ],
      },
      {
        title: 'Con Bưởi',
        lines: [
          'Con chó này tên Bưởi. Nó gặm mất chương cuối của một cuốn trinh thám.',
          'Ông bán rẻ cuốn đó, ghi rõ: “Chó ăn mất hung thủ”. Có người mua ngay.',
          'Tuần sau người ta quay lại, nhìn Bưởi rồi bảo: “Hóa ra là mày.”',
        ],
      },
      {
        title: 'Lá thư trong sách',
        lines: [
          'Trong sách cũ hay có đồ bỏ quên. Vé tàu, lá khô, có lần là một lá thư chưa gửi.',
          'Thư viết: “Nếu em đọc tới trang này thì mình cưới nhau nhé.” Ông tìm theo địa chỉ mà trả.',
          'Bà cụ mở cửa, đọc xong cười mãi. Hóa ra hai cụ cưới nhau năm mươi năm rồi.',
        ],
      },
      {
        title: 'Người làm đèn',
        lines: [
          'Người bán đèn ngoài chợ đêm là chú Bảy, em trai ông. Tay chú ấy khéo lắm.',
          'Ngày bé nhà mất điện, hai anh em vót tre làm đèn ông sao để ông có ánh sáng mà đọc.',
          'Thế nên cháu thấy đấy: chú ấy thành người làm đèn, còn ông thành người đọc sách.',
        ],
      },
      {
        title: 'Cuốn sách viết dở',
        lines: [
          'Ông có viết một cuốn, ba mươi năm rồi chưa xong. Cứ hẹn bao giờ rảnh.',
          'Từ hôm thấy cháu cứ xong phiên này lại tới phiên kia, ông thôi đợi rảnh. Mỗi sáng viết một trang.',
          'Chương mới có một nhân vật đeo tai nghe, hay ngồi cạnh cửa sổ. Cháu đoán xem là ai.',
        ],
      },
    ],
    topics: [
      { text: 'Hồi xưa ông đọc hết nửa tủ sách này bằng đèn dầu đấy. Cháu đưa cây nến lại gần đây.', when: blackout },
      { text: 'Trời mưa thì nên đọc truyện dài. Trời tạnh thì ông cũng khuyên y như thế.', when: raining },
      { text: 'Tuyết rơi êm thật. Nghe như ai đang lật trang rất chậm.', when: snowing },
      { text: 'Khuya thế này chỉ có người yêu sách với người sắp trễ hạn là còn thức.', when: late },
      { text: 'Buổi sáng đầu óc còn trống, nên đọc một trang trước khi xem điện thoại.', when: morning },
      { text: 'Chú Bảy đang bán đèn ngoài chợ đấy. Cháu ghé nói là ông Sáu giới thiệu nhé.', when: market },
      { text: 'Xong việc rồi hẵng đọc, hay đọc rồi hẵng làm, đều được cả. Miễn là có làm.', when: rested },
      { text: 'Đầu năm cháu rút thử một cuốn trên kệ. Câu đầu tiên đọc được là lời chúc đấy.', when: tet },
      { text: 'Kệ cao có thang. Cháu cứ leo, ông giữ cho.' },
      { text: 'Đồng hồ kêu tích tắc thế thôi chứ nó chạy chậm năm phút. Ở đây không ai vội.' },
      { text: 'Có cô bé đứng đọc hết nửa cuốn ở kệ kia rồi. Ông giả vờ không thấy.' },
    ],
  },
  {
    id: 'trang',
    name: 'Trang',
    stranger: 'cô đồng nghiệp',
    where: 'Ở bàn họp trong công ty',
    missed: (days) => `${days} ngày không thấy bạn lên công ty! Tụi mình tưởng bạn nghỉ phép không báo.`,
    busy: (sessions) => `${sessions} phiên rồi á? Bảng giấy nhớ sắp hết chỗ vì bạn đó.`,
    regular: (visits) => `Lần thứ ${visits} bạn ghé bàn tụi mình rồi. Hay dời bàn bạn qua đây luôn?`,
    hello: 'Ê, lại đây! Tụi mình đang bí, cần người ngoài cho ý kiến.',
    stories: [
      {
        title: 'Cuộc họp năm phút',
        lines: [
          'Chào bạn, mình là Trang. Còn đây là Phúc. Tụi mình họp nhanh năm phút thôi.',
          'À thì, năm phút bắt đầu từ sáng thứ hai.',
          'Nếu ai hỏi thì bạn nói là tụi mình sắp xong nhé.',
        ],
      },
      {
        title: 'Robot Tí',
        lines: [
          'Con robot hút bụi bên kia tên Tí. Phòng nhân sự làm thẻ nhân viên cho nó thật.',
          'Có lần nó kẹt dưới ghế sofa từ thứ sáu tới thứ hai.',
          'Nghe kể sếp ghi nhận Tí tăng ca cuối tuần. Tụi mình thì không.',
        ],
      },
      {
        title: 'Máy bán nước',
        lines: [
          'Máy bán nước có lúc nuốt tiền. Phúc từng đứng thương lượng với nó cả giờ nghỉ trưa.',
          'Cuối cùng nó nhả ra ba lon một lúc. Phúc chia cho cả phòng.',
          'Từ đó trước mỗi lần ra sản phẩm, tụi mình đều ra chào cái máy một câu.',
        ],
      },
      {
        title: 'Lỗi lúc nửa đêm',
        lines: [
          'Hồi mới vào, mình làm sập trang web công ty lúc nửa đêm. Ngồi khóc ngay cái ghế này.',
          'Cô lao công đưa mình cốc trà rồi nói: “Hư thì sửa, con ơi, có ai chết đâu.”',
          'Mình sửa xong lúc bốn giờ sáng. Câu đó mình dán trên màn hình tới giờ.',
        ],
      },
      {
        title: 'Mảnh giấy vàng',
        lines: [
          'Bạn biết mấy mảnh giấy trên bảng “Hôm nay” không? Cuối ngày người ta gỡ đi hết.',
          'Còn mình thì nhặt lại. Hôm nào oải, mình lôi ra đếm: hóa ra cả phòng đã đi xa vậy.',
          'Có nguyên một xấp của bạn đó. Nhìn là biết bạn lì cỡ nào. Mình nể thật.',
        ],
      },
    ],
    topics: [
      { text: 'Mất mạng, mất điện, mất luôn cớ để họp. Đêm đẹp nhất tháng này!', when: blackout },
      { text: 'Mưa to quá, chắc tụi mình phải họp tiếp tới khi tạnh.', when: raining },
      { text: 'Khuya rồi, về đi bạn. Deadline không biết chạy đâu.', when: late },
      { text: 'Hôm nay bạn có giấy trên bảng rồi kìa. Oách!', when: worked },
      { text: 'Chưa có mảnh giấy nào hôm nay hả? Dán mảnh đầu là khó nhất thôi.', when: rested },
      { text: 'Lon nước đó lấy từ máy hả? Nó ngoan với bạn ghê.', when: had('soda') },
      { text: 'Giáng sinh công ty chơi tặng quà bí mật. Ai cũng biết Phúc tặng vớ.', when: christmas },
      { text: 'Hôm nay tạnh ráo, tan làm đi bờ sông không? Có người câu được cả chiếc ủng đó.', when: dry },
      { text: 'Muốn yên tĩnh thì ra cái bàn cuối phòng, cạnh cửa sổ. Tụi mình hơi ồn.' },
      { text: 'Bạn bóng bàn bên kia chưa thua ai bao giờ. Tại toàn đánh một mình.' },
      { text: 'Phòng họp kính kia họp từ trước khi mình vào làm. Không ai dám hỏi.' },
    ],
  },
  {
    id: 'khoa',
    name: 'Khoa',
    stranger: 'người chơi đàn',
    where: 'Ở chợ đêm, tối cuối tuần',
    missed: (days) => `${days} ngày rồi đó! Tớ chơi bài buồn vì cậu hơi nhiều.`,
    busy: (sessions) => `Cậu làm ${sessions} phiên rồi mới ra chợ hả? Ngồi xuống đi, bài này tớ tặng.`,
    regular: (visits) => `Cậu ghé lần thứ ${visits} rồi. Nhạc sĩ nào cũng cần một khán giả ruột.`,
    hello: 'Tới đúng lúc ghê, tớ vừa lên dây xong.',
    stories: [
      {
        title: 'Khán giả đầu tiên',
        lines: [
          'Chào cậu, tớ là Khoa. Tuần đầu tớ ra đây chơi, người nghe duy nhất là một con mèo đen.',
          'Nó ngồi nghe hết bài, rồi đi vào trong nón ngủ.',
          'Tối đó tớ kiếm được đúng một con mèo. Lời chán.',
        ],
      },
      {
        title: 'Cây đàn của bố',
        lines: [
          'Cây đàn này của bố tớ. Mặt đàn có vết xước vì bố đánh rơi hôm tớ ra đời.',
          'Bố cứ xin lỗi cây đàn mãi. Mẹ tớ thì bảo lẽ ra phải xin lỗi mẹ mới đúng.',
          'Tớ không bao giờ đánh bóng chỗ đó.',
        ],
      },
      {
        title: 'Bài hát không lời',
        lines: [
          'Bài tớ hay chơi chưa có lời đâu. Tớ viết mãi mà không ra.',
          'Có em bé đứng nghe rồi hát: “Bánh tráng, bánh tráng, thêm trứng, thêm trứng.”',
          'Nói thật, tới giờ đó vẫn là bản hay nhất.',
        ],
      },
      {
        title: 'Cuộc thi năm ngoái',
        lines: [
          'Năm ngoái tớ đi thi hát, quên sạch hợp âm ngay câu đầu. Đứng im mười giây.',
          'Khán giả tưởng đó là đoạn nghệ thuật nên vỗ tay rần rần.',
          'Tớ rớt. Nhưng từ đó tớ hết sợ im lặng. Cậu để ý xem, bài nào tớ cũng chừa một khoảng.',
        ],
      },
      {
        title: 'Bài viết cho con phố',
        lines: [
          'Tớ viết xong lời rồi! Tớ chép mấy thứ nghe được mỗi tối ở đây thôi.',
          'Có tiếng mưa trên dù, tiếng xe phở cót két, tiếng ai gõ phím tới khuya.',
          'Câu cuối là tiếng gõ phím của cậu đó. Tên bài là “Hàng xóm”.',
        ],
      },
    ],
    topics: [
      { text: 'Loa tắt rồi, tớ đàn mộc thôi. Cậu ngồi gần lại là nghe rõ mà.', when: blackout },
      { text: 'Mưa gõ trên bạt nghe như có thêm tay trống.', when: raining },
      { text: 'Lạnh cứng cả ngón tay! Tối nay tớ chỉ chơi được bài chậm thôi.', when: snowing },
      { text: 'Chè hả? Chừa tớ miếng thạch với.', when: had('che') },
      { text: 'Bánh tráng chú Ba nướng giòn lắm. Nghe tiếng cậu nhai là tớ bắt được nhịp luôn.', when: had('banhTrang') },
      { text: 'Con mèo đen ở với cậu rồi à? Vậy là tớ mất khán giả đầu tiên rồi.', when: adopted },
      { text: 'Tết tớ chơi toàn bài xuân. Chơi tới bài thứ mười thì ai cũng hát theo.', when: tet },
      { text: 'Ghế đó là ghế khán giả. Ngồi bao lâu cũng được, không thu vé.' },
      { text: 'Ném vòng thì nhìn cổ chai, đừng nhìn cái vòng. Tớ mất năm chục xu mới biết.' },
      { text: 'Cậu đổi bài trong máy thì tớ cũng đổi hợp âm theo. Tai tớ thính lắm.' },
    ],
  },
  {
    id: 'hanh',
    name: 'chị Hạnh',
    stranger: 'cô tiếp viên tàu',
    where: 'Ở xe đẩy trên tàu đêm',
    missed: (days) => `Em đi đâu mà ${days} ngày mới lên tàu lại? Chị giữ chỗ cạnh cửa sổ cho em đó.`,
    busy: (sessions) => `Hôm nay em làm ${sessions} phiên rồi à? Vậy lượt này em cứ ngắm cảnh thôi nhé.`,
    regular: (visits) => `Lần thứ ${visits} chị gặp em trên tàu rồi. Nhà ga nên phát thẻ khách quen cho em.`,
    hello: 'Chào em, mời em vào. Tàu chưa chạy đâu, cứ thong thả.',
    stories: [
      {
        title: 'Tiếp viên tàu đêm',
        lines: [
          'Chào em, chị là Hạnh, đi chuyến này mười hai năm rồi.',
          'Ngày đầu chị hô nhầm tên ga. Cả toa xuống hết, rồi lại lục tục leo lên.',
          'Giờ nhắm mắt chị cũng biết tàu tới đâu. Ngửi mùi lúa là còn nửa đường.',
        ],
      },
      {
        title: 'Ông khách ngủ quên',
        lines: [
          'Ông khách ngủ ở ghế dài kia, em đừng lo. Ông ấy không lỡ ga đâu.',
          'Ông bảo ở nhà yên quá không ngủ được, phải có tiếng bánh tàu mới ngon giấc.',
          'Nên tuần nào ông cũng mua vé đi, rồi mua vé về.',
        ],
      },
      {
        title: 'Ngọn đèn giữa đồng',
        lines: [
          'Lúc qua cánh đồng, em để ý có một ngọn đèn nhỏ trong căn chòi.',
          'Tối nào tàu qua, đèn cũng nháy hai cái. Chị lấy đèn pin nháy lại.',
          'Mười hai năm rồi, chị chưa gặp người đó lần nào. Vậy mà thân lắm.',
        ],
      },
      {
        title: 'Chiếc vé không dùng',
        lines: [
          'Chị mê biển từ nhỏ. Chạy tới ga Cát Vàng cả nghìn lần mà chưa lần nào xuống tắm.',
          'Lúc nào cũng bảo để chuyến sau. Trong túi chị có một vé nghỉ phép để lâu tới phai cả mực.',
          'Có những việc cứ để dành hoài thì nó cũng phai, em ạ.',
        ],
      },
      {
        title: 'Xuống biển',
        lines: [
          'Em ơi, hôm nghỉ vừa rồi chị xuống biển thật! Nước lạnh ngắt, chị hét lên một tiếng.',
          'Chị gặp luôn người ở căn chòi. Là một bác đi bắt ốc, bác nhận ra chị nhờ cái đèn pin.',
          'Chị nhặt cho em một vỏ ốc đây. Áp vào tai là nghe được biển, khỏi cần đợi tàu.',
        ],
      },
    ],
    topics: [
      { text: 'Ngoài kia tối hết rồi kìa em. Nhìn từ đây, cả thành phố như đang ngủ.', when: blackout },
      { text: 'Mưa chạy ngang cửa kính thế kia, nhìn hoài không chán em nhỉ.', when: raining },
      { text: 'Tuyết phủ trắng ruộng rồi. Tàu chạy chậm lại chút cho em ngắm.', when: snowing },
      { text: 'Khuya rồi, đèn toa chị vặn nhỏ lại cho dễ chịu nhé.', when: late },
      { text: 'Cà phê trên tàu hơi sánh ra ngoài, em cầm cẩn thận.', when: had('coffee') },
      { text: 'Hôm nay em làm được việc rồi, ngồi ghế dài ngắm cảnh một lát đi.', when: worked },
      { text: 'Tết toa nào cũng có người xách bánh chưng. Cả tàu thơm mùi lá dong.', when: tet },
      { text: 'Em bấm bắt đầu là tàu chạy, hết phiên là tới ga. Đúng giờ hơn cả đồng hồ nhà ga.' },
      { text: 'Bạn đứng bên cửa sổ kia hay chuyện lắm, em ra bắt chuyện thử xem.' },
      { text: 'Đêm trăng mà tàu ra tới biển thì đẹp không kể được. Em phải tự xem thôi.' },
    ],
  },
];

export const neighbour = (id: NeighbourId): Neighbour => NEIGHBOURS.find((person) => person.id === id)!;
