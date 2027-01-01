# pixel_lofi_game

Game pixel art thư giãn: một căn phòng đêm mưa, nhạc lofi và một con mèo ngủ trên thảm.
Chạy trên trình duyệt, cả máy tính lẫn điện thoại.

Đây là bản khung ban đầu, chưa có mục tiêu chơi hay lưu tiến trình.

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
| Di chuyển | WASD, phím mũi tên hoặc nhấp chuột | Chạm vào sàn |
| Dùng đồ vật (đèn, máy hát, mèo) | Lại gần rồi bấm `E`, hoặc nhấp vào đồ vật | Chạm vào đồ vật |
| Nhạc | Thanh điều khiển bên dưới | Thanh điều khiển bên dưới |

## Các lệnh

| Lệnh | Tác dụng |
| --- | --- |
| `npm run dev` | Chạy khi phát triển, tự tải lại khi sửa code |
| `npm run build` | Kiểm tra kiểu và đóng gói vào `dist/` |
| `npm run preview` | Xem thử bản đã đóng gói |
| `npm test` | Chạy test |
| `npm run lint` | Kiểm tra code bằng ESLint |

CI trên GitHub chạy lint, test và build cho mỗi pull request.

## Cấu trúc

```
src/
  main.ts       Khởi tạo game, nối nhạc và giao diện
  config.ts     Độ phân giải (320x180), tốc độ đi
  world/        Dữ liệu căn phòng và hàm tính toán, không phụ thuộc Phaser
  scenes/       BootScene tạo texture, RoomScene là căn phòng, Player là nhân vật
  art/          Hình vẽ bằng code: sprites.ts (từng pixel), room.ts (đồ đạc, ánh sáng)
  audio/        tracks.ts (bài nhạc), pattern.ts (nhịp, giai điệu), MusicPlayer.ts (phát)
  ui/           Thanh điều khiển nhạc (HTML/CSS)
tests/          Test cho phần logic
```

Toàn bộ hình và nhạc được tạo bằng code, nên repo không có file ảnh hay âm thanh nào cần xin phép.

## Mở rộng

- **Dời đồ đạc:** sửa tọa độ trong `src/world/room.ts`. Hình và va chạm đi theo; riêng vùng
  tương tác (`INTERACTABLES`) và nguồn sáng (`src/art/room.ts`) có tọa độ riêng.
- **Thêm đồ vật tương tác:** thêm vào `InteractableId` và `INTERACTABLES`, rồi TypeScript sẽ
  báo chỗ cần bổ sung nhãn trong `RoomScene.ts`. Hành động viết trong `interact()`.
- **Thêm bài nhạc:** thêm một mục vào `src/audio/tracks.ts` với hợp âm, thang âm và `seed`.
- **Dùng ảnh thật:** nạp ảnh trong `preload()` của `BootScene` với cùng tên texture, rồi bỏ
  phần vẽ tương ứng.
