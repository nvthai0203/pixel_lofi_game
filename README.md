# pixel_lofi_game

Game pixel art thư giãn: một căn phòng nhìn ra thành phố, nhạc lofi và một con mèo thích nằm cạnh bạn lúc làm việc.
Chạy trên trình duyệt, cả máy tính lẫn điện thoại.

Bầu trời đổi theo giờ thật: sáng có nắng, chiều hoàng hôn, tối lên đèn, lúc mưa lúc tạnh.

Ngán ở trong phòng thì ra phố đi dạo: quán cà phê, hiệu sách, công viên, tiệm phở và bờ sông.
Mỗi phút tập trung còn được một xu để ăn uống và mua đồ mới cho phòng.

Bấm hẹn giờ tập trung là nhân vật ngồi vào bàn làm việc cùng bạn. Hết giờ có chuông báo và
nhân vật đứng dậy nghỉ.

Mỗi phiên xong góp phần mở khóa đồ trang trí cho căn phòng.

Phiên đang chạy, số phiên đã xong, cách bày phòng, thống kê theo ngày, âm lượng, bài đang chọn,
việc cần làm và bầu trời được lưu trong trình duyệt.

## Cài như một ứng dụng

Mở [trang game](https://nvthai0203.github.io/pixel_lofi_game/) rồi:

- **Android (Chrome):** menu ba chấm, chọn **Thêm vào màn hình chính** hoặc **Cài đặt ứng dụng**.
- **iPhone, iPad (Safari):** nút **Chia sẻ**, chọn **Thêm vào MH chính**.
- **Máy tính (Chrome, Edge):** biểu tượng cài đặt ở cuối thanh địa chỉ.

Mở một lần có mạng là những lần sau chơi được cả khi mất mạng. Có bản mới thì game tự cập nhật ở lần mở
có mạng tiếp theo, còn trang đang mở sẵn sẽ hiện nút **Có bản mới** để tải lại.
Trên iPhone, bản đã cài lưu xu và số phiên riêng với Safari.

## Chạy thử

Cần Node.js 22.12 trở lên (hoặc 20.19+).

```bash
npm install
```

```bash
npm run dev
```

## Điều khiển

| Hành động | Máy tính | Điện thoại |
| --- | --- | --- |
| Di chuyển | WASD, phím mũi tên, nhấp chuột hoặc giữ chuột rồi rê | Cần xoay ở góc trái, rê ngón tay trên hình, hoặc chạm vào chỗ muốn tới |
| Dùng đồ vật (bàn, đèn, máy hát, mèo, cửa, ghế đá...) | Lại gần rồi bấm `E`, hoặc nhấp vào đồ vật | Lại gần rồi bấm nút ở góc phải, hoặc chạm vào đồ vật |
| Nhạc, hẹn giờ | Thanh điều khiển bên dưới | Thanh điều khiển bên dưới |

Khi cầm điện thoại dọc, hình được phóng to và cuộn theo nhân vật. Cầm ngang thì thấy cả căn phòng.

## Ra phố

- Tấm thảm có mũi tên ở mép dưới căn phòng là lối ra. Muốn về thì vào lại cửa nhà.
- Con phố rộng hơn ba màn hình, màn hình cuộn theo nhân vật. Đi sang phải để tới quán cà phê, hiệu sách,
  tiệm phở, công ty và bờ sông.
- Xe buýt chạy giữa nhà và công ty: lại gần biển xanh ở mép vỉa hè rồi bấm `E`, hoặc chạm vào biển.
- Ăn phở ở xe đẩy, mua đồ trang trí ở tiệm tạp hóa, vuốt ve mèo đen, ngồi ghế ở công viên hoặc bờ sông. Nhạc vẫn phát khi đi dạo.
- Bắt đầu phiên tập trung khi đang ở ngoài phố thì nhân vật về nhà ngồi vào bàn, trừ khi đang ngồi câu cá.

## Sân thượng

- Cái thang cạnh giường dẫn lên sân thượng. Ở đó có bàn làm việc nhìn ra thành phố, ghế nằm, giàn phơi đồ và thùng rau.
- Đêm tạnh ráo thì nhìn được qua **kính thiên văn**: xoay bằng phím di chuyển, cần xoay hoặc rê ngón tay, rồi giữ một chòm sao ở
  giữa một chút để nối các ngôi sao lại. Có 13 chòm, mỗi mùa thấy bốn, năm chòm. Mỗi chòm tìm thấy lần đầu được 12 xu.
- Chòm nào tìm thấy rồi thì nhìn từ sân thượng cũng thấy. **Sổ sao** nằm trong **Thống kê**.
- Thỉnh thoảng có sao băng, nằm trên ghế thì gặp nhiều hơn. Bấm `E` hoặc nút **Ước một điều** trong vài giây sau đó. Điều ước
  đầu tiên được 20 xu.

## Chợ đêm

- Tối thứ bảy và chủ nhật, từ 17 giờ đến nửa đêm, con hẻm bên phải nhà sáng đèn và có cổng **CHỢ ĐÊM**. Muốn tối nào
  cũng có chợ thì mở **Trang trí**, ở **Chợ đêm** chọn **Mỗi tối**.
- **Ném vòng:** 5 xu được ba vòng. Vòng chạy qua chạy lại, bấm `E`, nút **Ném!** hoặc chạm vào hình khi nó ngang cổ chai.
  Trúng hai vòng là được một con thú bông để trên giường, có bốn con. Hết quà mới thì trúng được trả lại 5 xu.
- Ăn chè, ăn bánh tráng nướng, mua đèn ông sao 120 xu về treo trong phòng.
- Ngồi nghe người chơi đàn: tiếng guitar theo hợp âm của bài nhạc đang chọn.
- Bàn nhựa dưới cây dù là chỗ làm việc. Chợ tan giữa phiên thì bạn vẫn ngồi được tới khi xong.

## Hòm thư

- Hòm thư đỏ nằm cạnh cửa nhà, ngoài phố. Khi có thư, một phong bì hiện phía trên nó. Lại gần rồi bấm `E` để lấy.
- Cứ hai, ba ngày có một lá, từ bác đưa thư, Đài Cửa Sổ hoặc hàng xóm đã quen. Trong phong bì có vài đồng xu. Vắng nhà lâu
  thì cũng chỉ có một lá chờ, không dồn lại.
- **Viết cho chính mình:** chọn tuần sau, tháng sau, ba tháng sau hoặc năm sau. Chưa tới ngày thì không đọc lại được.
- Thư đã nhận nằm trong **Thống kê**, nút **Thư**. Thư chỉ lưu trong trình duyệt này và trong bản sao.

## Hàng xóm

- Sáu người có tên: Linh ở quầy quán cà phê, chú Tư ở bếp tiệm phở, ông Sáu ở hiệu sách, Trang ở bàn họp công ty, chị Hạnh
  trên tàu đêm và Khoa chơi đàn ở chợ đêm. Lại gần rồi bấm `E`, hoặc chạm vào họ. Chạm vào khung lời thoại để nghe tiếp.
- Mỗi người có năm mẩu chuyện, kể dần: sang ngày mới hoặc xong thêm một phiên tập trung thì có chuyện tiếp. Ai đang có chuyện
  thì thỉnh thoảng có bóng thoại trên đầu. Bỏ đi giữa chừng thì lần sau họ kể lại.
- Họ nhớ bạn: lâu không ghé, hôm nay làm nhiều phiên, hay đã ghé bao nhiêu lần. Lúc không có chuyện mới thì họ nói về thời tiết,
  ngày lễ, món bạn vừa ăn.
- Nghe hết chuyện của một người thì được 30 xu và một tấm ảnh treo trong phòng. Xem lại chuyện cũ ở **Thống kê**, nút **Hàng xóm**.

## Câu cá

- Ngồi vào thùng gỗ ở bờ sông là thả câu. Xong một phiên tập trung thì có cá cắn câu: bấm `E` hoặc nút **Kéo cần lên**.
  Kéo xong tự thả lại.
- Bấm **Bắt đầu** lúc đang ngồi câu là nhân vật làm việc luôn ở bờ sông. Cũng có thể để cần ở đó rồi đi nơi khác, cá
  vẫn chờ tới khi quay lại. Mỗi lần thả chỉ được một con.
- Có 13 món, tùy giờ, thời tiết, mùa và dịp Tết, tính theo khung cảnh lúc kéo cần. Mỗi món được 1 đến 15 xu. **Sổ câu cá** nằm
  trong **Thống kê**, món chưa gặp có gợi ý khi nào câu được.

## Trồng cây

- Lại gần bệ cửa sổ trong phòng rồi bấm `E`, hoặc chạm vào chậu cây để gieo hạt. Cứ xong một phiên tập trung, ở đâu cũng
  được, là cây lớn thêm một chút. Đủ năm phiên thì nở hoa hoặc ra quả.
- Gieo rồi chưa biết là cây gì, lúc sắp nở mới thấy màu. Cây nở cứ để đó ngắm bao lâu cũng được, khi nào thích thì
  thu hoạch lấy 12 đến 40 xu. Chậu tự có hạt mới.
- Có 10 loại, tùy mùa, trời mưa, ban đêm và dịp Tết, tính theo khung cảnh lúc gieo. **Sổ trồng cây** nằm trong **Thống kê**.

## Quán cà phê

- Vào bằng cửa quán ở ngoài phố, ra bằng tấm thảm ở mép dưới.
- Bàn dài bên cửa sổ dùng như bàn ở nhà: bấm **Bắt đầu** lúc đang trong quán là nhân vật ngồi làm việc
  tại đó, không phải về nhà.
- Gọi cà phê ở quầy thì có ly nóng trên bàn cho tới khi xong một phiên. Còn có ghế sofa
  để ngồi nghỉ và một con mèo trắng.
- Quán rộng gần hai màn hình, màn hình cuộn theo nhân vật. Đi sang phải là phòng trong, tường gạch và yên
  hơn, có bàn làm việc thứ hai bên cửa sổ.
- Đàn piano ở phòng trong chơi được: nhân vật đàn theo hợp âm của bài nhạc đang chọn, cho tới khi đứng dậy.
- Tải lại trang giữa phiên thì đồng hồ vẫn chạy tiếp, nhưng nhân vật ngồi ở bàn trong phòng.

## Hiệu sách và tiệm phở

- Vào bằng cửa ở ngoài phố, ra bằng tấm thảm, như quán cà phê. Cả hai nơi đều có bàn để làm việc: bấm
  **Bắt đầu** lúc đang ở trong là nhân vật ngồi vào bàn tại đó.
- Hiệu sách yên tĩnh, chỉ có tiếng đồng hồ tích tắc. Kệ sách có thang để đọc một câu tục ngữ, bấm tiếp thì
  ra câu khác. Còn có ghế bành để ngồi nghỉ và một chú cún.
- Tiệm phở có nồi nước dùng sôi, khách quen và trà đá miễn phí. Gọi phở ở quầy thì có tô nóng trên bàn
  cho tới khi xong một phiên.

## Chuyến tàu đêm

- Ga tàu nằm ngay bên trái nhà. Trên tàu có bàn làm việc cạnh cửa sổ: bấm **Bắt đầu** là tàu rời ga.
- Mỗi phiên tập trung là một chuyến: qua thành phố, đồng lúa, rồi ra biển. Hết phiên thì tàu tới ga Cát Vàng,
  phiên sau chạy ngược về phố. Dải đèn phía trên cửa sổ giữa cho biết tàu đang ở đâu.
- Tạm dừng thì tàu dừng giữa đường. Bỏ phiên thì tàu quay lại ga vừa đi.
- Cảnh bên ngoài theo giờ, thời tiết và mùa như mọi nơi khác. Đêm đến, đèn đường lướt qua sàn tàu.
- Mua cà phê ở xe đẩy, bắt chuyện với người đứng bên cửa sổ hoặc ngồi ghế ngắm cảnh. Xuống tàu lúc nào
  cũng về lại con phố.

## Công ty

- Tòa nhà kính nằm giữa tiệm tạp hóa và bờ sông. Vào bằng cửa chính, ra bằng tấm thảm ở mép dưới.
- Bàn hai màn hình ở giữa là bàn của bạn: bấm **Bắt đầu** lúc đang ở công ty là nhân vật làm việc tại đó.
- Bảng "Hôm nay" có một mảnh giấy cho mỗi phiên đã xong trong ngày, làm ở đâu cũng tính. Bảng chứa
  tối đa 18 mảnh.
- Mua nước ngọt, chào đồng nghiệp ở bàn họp hoặc ngồi nghỉ trên ghế lười.
- Công ty rộng hai màn hình. Đi sang phải có phòng họp kính, ghế sofa, góc pha trà (miễn phí), bàn bóng bàn
  và một bàn yên tĩnh cạnh cửa sổ.
- Quán và công ty có hai bàn làm việc: bấm **Bắt đầu** là nhân vật ngồi vào bàn gần nhất.

## Hẹn giờ tập trung

- Chọn 15/3, 25/5 hoặc 50/10 phút (tập trung/nghỉ), hoặc **Tự đặt…** số phút riêng, rồi bấm **Bắt đầu** hoặc dùng bàn làm việc.
- Trong phiên, nhân vật ngồi yên ở bàn nên không lỡ tay làm gián đoạn. Muốn đứng dậy thì bấm
  **Tạm dừng** hoặc `E`; giờ dừng theo.
- Cứ xong bốn phiên trong ngày thì giờ nghỉ dài gấp ba (tối đa một tiếng).
- Giờ nghỉ tự bắt đầu sau mỗi phiên. Nghỉ xong, bạn tự bấm khi sẵn sàng cho phiên mới.
- Tải lại hay lỡ đóng trang không làm mất phiên. Đồng hồ vẫn chạy trong lúc trang đóng, nên phiên
  hết giờ khi đó vẫn được tính là xong, chỉ là không có chuông. Phiên đang tạm dừng thì giữ nguyên.
- Mở nhiều tab thì các tab dùng chung một đồng hồ.
- Tổng số phiên đã xong hiện dưới thanh điều khiển và được lưu trong trình duyệt, không đồng bộ
  giữa các máy. Xóa dữ liệu trang web là về 0.
- Chuông báo kêu cả khi không bật nhạc, to theo thanh lớn hơn trong hai thanh **Nhạc** và **Mưa**. Tiêu đề tab hiện thời gian còn lại.

## Thống kê

Nút **Thống kê** ở góc trên cho biết số phút tập trung hôm nay, bảy ngày gần nhất và chuỗi ngày liên tiếp.

- Chỉ tính phiên đã xong, theo thời lượng đã chọn. Phiên bỏ giữa chừng không tính.
- Phiên qua nửa đêm thuộc về ngày nó kết thúc.
- Chuỗi ngày vẫn còn cho đến hết hôm nay, kể cả khi hôm nay chưa xong phiên nào.
- Các phiên làm trước khi có tính năng này chỉ nằm trong tổng số, vì khi đó game chưa ghi lại ngày.

## Nhật ký

- Trong **Thống kê**, bấm **Nhật ký**. Game tự viết mỗi ngày một trang: xong bao nhiêu phiên và ngồi ở đâu, đã ghé những nơi
  nào, nói chuyện với ai, ăn uống gì, câu được, trồng được, nhặt được gì, việc nào đã xong, hôm đó trời ra sao.
- Trang hôm nay viết thêm dần trong ngày. Bấm `<` và `>` để lật lại 90 ngày gần nhất.
- Những ngày trước khi có nhật ký chỉ ghi số phiên và số phút.

## Chuyển sang máy khác

- Trong **Thống kê**, bấm **Lưu bản sao** để tải một file có số phiên, xu, đồ đã mua, đồ trang trí, mèo và quà của mèo, băng cassette, sổ cá, sổ cây, sổ sao,
  hàng xóm, thư, nhật ký và việc cần làm. Ở máy kia, bấm **Mở bản sao** rồi chọn file đó.
- Bản sao **thay** toàn bộ dữ liệu ở máy mở nó, không cộng dồn. Game hỏi lại trước khi thay.
- Phiên đang chạy và âm lượng không nằm trong bản sao. Hai máy không tự đồng bộ với nhau.

## Cửa sổ thu nhỏ

Nút **Thu nhỏ** mở một cửa sổ nhỏ luôn nổi trên các cửa sổ khác, có khung cảnh đang xem, đồng hồ, nút hẹn giờ và
nút nhạc. Chỉ có trên Chrome và Edge ở máy tính. Trình duyệt khác không hiện nút này. Tab của game phải còn mở.

## Việc hôm nay

- Nút **Việc** mở danh sách việc cần làm. Việc đang chọn hiện cạnh đồng hồ, và mỗi phiên tập trung xong được
  tính cho việc đó. Xong một việc thì việc kế tiếp tự được chọn.
- Việc đã xong biến mất vào ngày hôm sau, việc chưa xong thì ở lại.
- Ở công ty, chạm vào bảng "Hôm nay" cũng mở danh sách này.

## Bầu trời và thời tiết

- Ánh sáng đổi dần theo đồng hồ trên máy: sáng lên từ 5 giờ, hoàng hôn khoảng 17 giờ rưỡi, tối hẳn lúc gần
  19 giờ. Ban ngày nắng rọi qua cửa sổ, tối có trăng sao, và đom đóm trong công viên nếu trời tạnh.
- Cứ ba tiếng trời có thể đổi giữa mưa và tạnh. Bật tiếng mưa thì trong game cũng mưa.
- Bốn mùa theo lịch Việt Nam, mùa xuân bắt đầu từ tháng hai: hoa đào, cây xanh, lá vàng rồi tuyết. Mùa đông thì
  tuyết rơi thay cho mưa.
- Giáng sinh (10/12 đến 5/1) và Tết (từ mười ngày trước tới hết mùng bảy) có đồ trang trí riêng trong phòng và ngoài
  phố. Đêm Tết trời tạnh có pháo hoa. Ngày Tết đã tính sẵn tới năm 2040.
- Muốn lấy cảnh đang xem làm ảnh nền thì mở **Trang trí**, ở **Lưu ảnh nền** chọn **Máy tính** (3840x2160) hoặc
  **Điện thoại** (1079x2340, lấy phần quanh nhân vật). Trên điện thoại, chọn lưu ảnh trong bảng chia sẻ hiện ra.
- Muốn giữ một khung cảnh thì mở **Trang trí**, chọn ở **Bầu trời**, **Thời tiết**, **Mùa và lễ**, **Chợ đêm** và **Cúp điện**.

### Đêm cúp điện

- Lâu lâu, vào đêm mưa hoặc tuyết, cả phố cúp điện khoảng sáu phút: đèn chập chờn rồi tắt, trong quán và công ty có
  người thắp nến, đom đóm bay ra khắp phố. Chuyến tàu đêm có điện riêng nên vẫn sáng.
- Trong phòng thì bạn tự thắp nến: lại gần đèn bàn rồi bấm `E`. Đang trong phiên tập trung thì nến tự được thắp.
- Đồng hồ và nhạc vẫn chạy tiếp. Trời tạnh mà cúp điện thì thấy nhiều sao hơn.
- Muốn xem ngay thì mở **Trang trí**, ở **Cúp điện** chọn **Cúp ngay**, và **Bầu trời** chọn **Ban đêm**.

## Nhạc và tiếng mưa

- Có sẵn sáu bài, đổi bằng nút trước/sau. Ba bài đầu và "Chuyến tàu cuối" có nhịp đều, "Thư viện vắng"
  chậm rãi hơn, "Ngủ quên" gần như không có trống.
- Thanh **Mưa** bật tiếng mưa và chỉnh độ to, độc lập với nhạc. Kéo về 0 là tắt.
- Thanh **Nền** chỉnh tiếng của nơi bạn đang đứng: chim ban ngày, dế ban đêm, rì rầm và tiếng ly tách
  ở quán, tiếng gõ phím ở công ty, sóng ở bờ sông, xe chạy qua, lò sưởi nổ lách tách, mèo gừ gừ.
  Tiếng nền chỉ kêu khi nhạc hoặc mưa đang bật.
- Nút **Radio**, hoặc chiếc radio trên kệ sách trong phòng, bật **Đài Cửa Sổ**: bài nhạc tự chuyển sau khoảng hai phút rưỡi,
  và có người dẫn nói vài câu ở giữa. Nắng dẫn từ 5 giờ đến 18 giờ, Mây dẫn buổi tối và đêm. Giọng nói là tiếng ngân nga
  theo dấu tiếng Việt, lời thật nằm trong khung chữ; chạm vào khung để bỏ qua.
- Lúc bạn đang trong phiên tập trung, đài chỉ nói một câu ngắn khi đổi bài. Hàng xóm đã quen thì hay gửi lời nhắn tới đài.
- Lần mở sau, âm lượng, bài đang chọn và radio vẫn như cũ. Nhạc đợi bạn bấm phát. Mưa nếu đang bật thì kêu
  lại ở lần chạm hoặc bấm phím đầu tiên, vì trình duyệt chặn âm thanh trước đó.

## Băng cassette

- Ngoài sáu bài có sẵn, tám bài nữa nằm trong **băng cassette** ai đó để quên khắp nơi: quán cà phê, hiệu sách, bờ sông,
  sân thượng, tiệm phở, công ty, tàu đêm và chợ đêm. Đi tới gần là nhặt được.
- Mỗi lúc chỉ có một cuộn. Nhặt xong, làm thêm một phiên tập trung thì có cuộn tiếp theo.
- Mở **Thống kê**, bấm **Băng cassette** để biết cuộn tiếp theo ở đâu và nghe lại các cuộn đã có. Bài đã nhặt cũng nằm trong
  nút trước/sau và trên radio.

## Xu và cửa hàng

- Mỗi phút tập trung được 1 xu, cộng khi xong phiên. Các phiên đã xong từ trước cũng được tính; phiên
  không rõ thời lượng tính là 25 phút.
- Tiệm tạp hóa ngoài phố bán đồ trang trí cho căn phòng:

| Món | Giá |
| --- | --- |
| Cuộn len | 30 xu |
| Đồng hồ | 60 xu |
| Dây leo | 90 xu |
| Đèn mặt trăng | 150 xu |
| Ghế bành | 220 xu |
| Kính thiên văn | 300 xu |
| Lò sưởi | 400 xu |

- Đồ ăn uống giúp phiên tiếp theo được thêm xu. Mỗi lần chỉ dùng một món, xong phiên mới mua tiếp được.
  Chạm lần đầu thì nhân vật đi tới và hiện giá, chạm lần nữa mới mua:

| Món | Ở đâu | Giá | Phiên tới được thêm |
| --- | --- | --- | --- |
| Nước ngọt | Công ty | 3 xu | 6 xu |
| Chè | Chợ đêm | 4 xu | 8 xu |
| Cà phê | Quán cà phê | 5 xu | 10 xu |
| Bánh tráng nướng | Chợ đêm | 7 xu | 13 xu |
| Phở | Tiệm phở, xe phở | 10 xu | 18 xu |

- Xu và đồ đã mua lưu trong trình duyệt, không đồng bộ giữa các máy.

## Nuôi mèo

- Mua thức ăn ở tiệm tạp hóa, 6 xu một phần. Lại gần mèo thì bấm `E`, hoặc chạm vào mèo để cho ăn.
- Mỗi con ăn một lần một ngày. Ngày không cho ăn cũng không sao, mèo không buồn hay bỏ đi.
- Ở nhà, mèo tự đi dạo, ngồi ngó nghiêng rồi về chỗ ngủ. Lúc bạn đang trong phiên tập trung, mèo vàng nhảy
  lên bàn nằm cạnh đèn. Chạm vào để vuốt ve mà không phải đứng dậy.
- Mua **Cuộn len** ở tiệm tạp hóa (30 xu) thì mèo vờn cuộn len khắp phòng.
- Mèo đen trước hiệu sách được cho ăn đủ năm ngày, không cần liên tiếp, thì đi theo bạn về nhà và ngủ
  ở bệ cửa sổ.
- Mèo ở nhà được cho ăn thì có khi đi một lúc (20 đến 90 phút) rồi **tha quà về**, để gần cửa phòng. Có 18 món, tùy con mèo,
  mùa và ngày lễ, mỗi món được 2 đến 20 xu. Xem lại ở **Thống kê**, bấm **Quà của mèo**.

## Ngoại hình

- Chạm vào gương đứng cạnh bàn trong phòng để đổi màu tóc, áo, tai nghe và ô. Mỗi phần có một hoặc hai màu miễn
  phí, các màu khác giá từ 20 đến 50 xu, tai nghe có tai mèo giá 80 xu.
- Chạm vào màu chưa có để xem thử trong gương trước khi mua. Món đã mua thì đổi qua lại thoải mái.
- Ô chỉ thấy khi ra phố lúc trời mưa.

## Đồ trang trí

| Món | Số phiên cần xong |
| --- | --- |
| Xương rồng | 1 |
| Tranh núi | 2 |
| Thảm xanh | 4 |
| Đèn lồng | 7 |
| Đàn guitar | 10 |
| Bể cá | 15 |
| Mèo xám | 20 |

Món mới tự xuất hiện trong phòng. Nút **Trang trí** ở góc trên mở danh sách để xem còn thiếu bao
nhiêu phiên, cất món không thích hoặc bày lại. Đồ mua ở tiệm tạp hóa và mang từ chợ đêm về cũng nằm trong danh sách này.

## Các lệnh

| Lệnh | Tác dụng |
| --- | --- |
| `npm run dev` | Chạy khi phát triển, tự tải lại khi sửa code |
| `npm run build` | Kiểm tra kiểu và đóng gói vào `dist/` |
| `npm run preview` | Xem thử bản đã đóng gói |
| `npm test` | Chạy test |
| `npm run lint` | Kiểm tra code bằng ESLint |

CI trên GitHub chạy lint, test và build cho mỗi pull request.

## Đưa lên web

Mỗi lần `main` có thay đổi, CI tự đưa bản mới lên GitHub Pages sau khi lint, test và build qua:
<https://nvthai0203.github.io/pixel_lofi_game/>

Cần bật một lần: **Settings → Pages → Build and deployment → Source: GitHub Actions**.

Bước này được bỏ qua nếu repo riêng tư, vì khi đó Pages cần gói GitHub trả phí. Nếu có gói trả phí
và muốn giữ repo riêng tư, bỏ điều kiện `!github.event.repository.private` trong
`.github/workflows/ci.yml`.

## Cấu trúc

```
src/
  main.ts       Khởi tạo game, nối nhạc và giao diện
  config.ts     Độ phân giải (320x180), tốc độ đi
  world/        Dữ liệu căn phòng (room.ts), sân thượng (roof.ts), con phố (street.ts), chợ đêm (market.ts), quán cà phê (cafe.ts), hiệu sách
                (bookshop.ts), tiệm phở (phoShop.ts), công ty (office.ts) và toa tàu
                (train.ts, trainTrip.ts tính tàu đang ở đâu), người ở mỗi nơi (people.ts), tìm đường và hàm tính toán, không phụ thuộc Phaser
  scenes/       BootScene tạo texture, RoomScene là căn phòng, RoofScene là sân thượng, StarScope là kính thiên văn, StreetScene là con phố,
                MarketScene là chợ đêm, RingBooth là trò ném vòng,
                CafeScene là quán cà phê, BookshopScene là hiệu sách, PhoScene là tiệm phở,
                OfficeScene là công ty, TrainScene là tàu đêm, PassingView là cảnh trôi ngoài cửa sổ tàu, Player là nhân vật, BusRide là chuyến xe buýt. WalkScene là
                phần đi lại chung, WorkScene thêm phần ngồi vào bàn làm việc, RoomCat là mèo
                trong phòng, InteriorScene thêm cửa sổ, đồ đạc và ánh sáng cho các nơi trong nhà
                ngoài phố
  focus/        FocusTimer.ts (đồng hồ, không phụ thuộc giao diện), chime.ts (chuông),
                focusStorage.ts (lưu phiên đang chạy và số phiên), history.ts (thống kê theo ngày)
  scenery/      look.ts (màu trời và ánh sáng theo giờ, thời tiết), calendar.ts (mùa, ngày lễ), Scenery.ts (giờ thật hay giờ bạn
                chọn), sceneryStorage.ts (lưu lựa chọn)
  tasks/        Tasks.ts (việc cần làm, số phiên của từng việc), taskStorage.ts (lưu lại)
  shop/         Wallet.ts (xu, đồ ăn uống, đồ đã mua), walletStorage.ts (lưu lại)
  pets/         Cats.ts (mèo đã ăn chưa, mèo đen quen tới đâu), catStorage.ts (lưu lại),
                CatGifts.ts và giftKinds.ts (quà mèo tha về), giftStorage.ts (lưu lại),
                catPlans.ts (mèo ở nhà làm gì tiếp, đi đâu)
  outfit/       styles.ts (màu tóc, áo, tai nghe, ô và giá), Outfit.ts (đang mặc gì), outfitStorage.ts (lưu lại)
  backup/       backup.ts (đóng gói và mở bản sao dữ liệu)
  fishing/      fish.ts (các loài, khi nào cắn câu, giá), Fishing.ts (cần câu, số đã câu), fishingStorage.ts (lưu lại)
  garden/       plants.ts (các loại cây, khi nào gieo được, giá), Garden.ts (chậu cây), gardenStorage.ts (lưu lại)
  stars/        constellations.ts (các chòm sao, mùa nào thấy), Stargazing.ts (đã tìm thấy gì), starStorage.ts (lưu lại)
  neighbours/   people.ts (từng người, chuyện kể, câu chào), Neighbours.ts (đã kể tới đâu, nhớ gì về bạn), neighbourStorage.ts (lưu lại)
  mail/         letters.ts (lời thư), Mailbox.ts (khi nào có thư, thư viết cho mình), mailStorage.ts (lưu lại)
  tapes/        tapeKinds.ts (băng cassette: ở đâu, bài gì), Tapes.ts (cuộn nào đang chờ), tapeStorage.ts (lưu lại)
  diary/        Diary.ts (trong ngày có gì), story.ts (viết thành lời), diaryStorage.ts (lưu lại)
  radio/        script.ts (người dẫn, lời dẫn), Radio.ts (chọn bài, khi nào nói gì)
  market/       ringToss.ts (luật trò ném vòng, giá, độ khó)
  photo/        format.ts (cỡ ảnh nền, phần cảnh được lấy)
  decor/        Decor.ts (món nào đã mở, đang bày), decorStorage.ts (lưu lựa chọn)
  art/          Hình vẽ bằng code: sprites.ts (từng pixel), person.ts (nhân vật theo
                màu đã chọn), sky.ts (trời, mây, nắng), room.ts (đồ đạc, ánh sáng),
                street.ts (nhà cửa, xe, ô), market.ts và lanterns.ts (chợ đêm, đèn lồng), cafe.ts (quán cà phê), bookshop.ts (hiệu sách),
                phoShop.ts (tiệm phở), office.ts (công ty), train.ts (tàu và cảnh dọc đường), decorations.ts (đồ trang trí),
                holidays.ts (Tết, Giáng sinh), portraits.ts (chân dung, ảnh hàng xóm)
  audio/        tracks.ts (bài nhạc), pattern.ts (nhịp, giai điệu), MusicPlayer.ts (phát),
                Rain.ts (tiếng mưa), babble.ts (giọng người dẫn radio), Ambience.ts (tiếng nền), soundscape.ts (nơi nào có
                tiếng gì), musicStorage.ts (lưu âm lượng, bài đang chọn)
  offline/      sw.js (giữ bản sao để chơi khi mất mạng; `vite.config.ts` điền danh sách file), register.ts
  ui/           Thanh điều khiển nhạc, hẹn giờ, bảng thống kê và trang trí (HTML/CSS)
tests/          Test cho phần logic
```

Toàn bộ hình và nhạc trong game được tạo bằng code. File ảnh duy nhất là biểu tượng ứng dụng trong
`public/`, ghép từ chính hình vẽ của game, nên không có gì cần xin phép.

## Mở rộng

- **Dời đồ đạc:** sửa tọa độ trong `src/world/room.ts`. Hình và va chạm đi theo; riêng vùng
  tương tác (`INTERACTABLES`) và nguồn sáng (`src/art/room.ts`) có tọa độ riêng.
- **Thêm đồ vật tương tác:** thêm vào `InteractableId` và `INTERACTABLES`, rồi TypeScript sẽ
  báo chỗ cần bổ sung nhãn trong `RoomScene.ts`. Hành động viết trong `interact()`.
- **Sửa con phố:** lô đất, ghế, đèn đường và chỗ tương tác nằm trong `src/world/street.ts`, mặt tiền
  từng nhà vẽ trong `src/art/street.ts`. Bảng hiệu (`SIGNS`) chỉ viết được các chữ có trong `GLYPHS`.
- **Thêm loại cây:** thêm một dòng vào `PLANT_KINDS` trong `src/garden/plants.ts` và hình hoa vào `BLOOMS` trong `src/art/plants.ts`.
- **Thêm loài cá:** thêm một dòng vào `FISH_KINDS` trong `src/fishing/fish.ts` và hình vào `FISH_PICTURES` trong `src/art/fish.ts`.
- **Thêm chòm sao:** thêm một mục vào `CONSTELLATIONS` trong `src/stars/constellations.ts`, hình tự vẽ theo tọa độ các ngôi sao.
- **Thêm chuyện cho hàng xóm:** thêm vào `stories` (kể lần lượt) hoặc `topics` (nói chơi, có thể kèm điều kiện) trong
  `src/neighbours/people.ts`. Mỗi câu tối đa 120 ký tự để vừa khung trên điện thoại.
- **Thêm thư:** thêm vào `LETTERS` trong `src/mail/letters.ts`. `told` là số chuyện người đó phải kể trước khi viết.
- **Thêm lời cho radio:** thêm vào `talks` của từng người dẫn hoặc `GREETINGS` trong `src/radio/script.ts`, mỗi câu tối đa 110 ký tự.
- **Thêm màu tóc, áo, tai nghe, ô:** thêm một dòng vào `STYLES` trong `src/outfit/styles.ts`.
- **Thêm một nơi để vào:** làm theo `src/world/bookshop.ts`, `src/art/bookshop.ts` và `BookshopScene.ts`, rồi
  thêm cửa vào `DOOR_STEPS` và `STREET_INTERACTABLES` trong `src/world/street.ts`.
- **Thêm đồ trang trí:** món mở khóa bằng phiên thì thêm vào `RewardId` và `REWARDS`, món bán ở tạp hóa thì
  thêm vào `ShopItemId` và `SHOP_ITEMS`, quà ném vòng thì thêm vào `PrizeId` và `PRIZES`, đều trong `src/world/decorations.ts`, rồi vẽ nó trong
  `src/art/decorations.ts`. TypeScript báo nếu thiếu hình.
- **Đổi giá và xu thưởng của đồ ăn uống:** sửa `TREATS` trong `src/shop/Wallet.ts`.
- **Đổi màu trời, giờ mọc và lặn:** sửa `TIMETABLE` và các cảnh `DAWN`, `DAY`, `DUSK` trong
  `src/scenery/look.ts`. Tỉ lệ mưa nằm ở `rainsAt`.
- **Đổi độ khó trò ném vòng:** sửa `TOLERANCE` và `SPEEDS` trong `src/market/ringToss.ts`.
- **Đổi số ngày để mèo đen về nhà:** sửa `MEALS_TO_TRUST` trong `src/pets/Cats.ts`.
- **Đổi thời lượng hẹn giờ:** sửa `PRESETS` trong `src/focus/FocusTimer.ts`.
- Thêm người: thêm vào `BYSTANDERS` (người đứng yên) hoặc `PASSERSBY` (người đi bộ) trong `src/world/street.ts`. Trong nhà thì
  là `CAFE_GUESTS`, `OFFICE_CROWD`, `PASSENGERS` và các danh sách `…_WANDERERS` (người đi loanh quanh). Tóc, áo, mũ và khăn
  nằm trong `TOWNSFOLK` của `src/art/sprites.ts`. Test sẽ báo nếu có ai chắn lối đi.
- **Thêm bài nhạc:** thêm một mục vào `src/audio/tracks.ts` với kiểu nhịp
  (`groove`), hợp âm, thang âm và `seed`, và lời giới thiệu vào `INTROS` trong `src/radio/script.ts`. Bài nằm trong
  băng cassette thì thêm vào `src/tapes/tapeKinds.ts`, kèm nơi để băng.
- **Dùng ảnh thật:** nạp ảnh trong `preload()` của `BootScene` với cùng tên texture, rồi bỏ
  phần vẽ tương ứng.
