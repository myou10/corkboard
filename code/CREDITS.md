# Nguồn hình ảnh và font

Mọi vật trang trí, nền và font dùng trong web phải được ghi ở đây: tên, nguồn (link), tác giả, giấy phép.
Chỉ dùng: tự vẽ, CC0, hoặc giấy phép cho phép dùng thương mại (font: OFL).

| Tài nguyên | Loại | Nguồn | Tác giả | Giấy phép |
|---|---|---|---|---|
| Quicksand | Font | Google Fonts, gói npm @fontsource/quicksand | Andrew Paglinawan | SIL OFL 1.1 |
| Patrick Hand | Font | Google Fonts, gói npm @fontsource/patrick-hand | Patrick Wagesreiter | SIL OFL 1.1 |
| Hoa văn bần, giấy kẻ ô, sọc, caro | Nền | Tự vẽ bằng code (src/board/patterns.js) | Dự án CorkBoard | Thuộc dự án |
| 20 vật trang trí (ghim, washi, nơ, tim, sao, cỏ 4 lá, dâu, pudding, mây, hoa, thỏ, cherry, lấp lánh, note, phong bì) | Sticker SVG | Tự vẽ bằng code (src/board/stickers.js) | Dự án CorkBoard | Thuộc dự án |
| Mali (font "Mềm mại") | Font | Google Fonts, gói npm @fontsource/mali – https://github.com/cadsondemak/Mali | The Mali Project Authors (Cadson Demak) | SIL OFL 1.1 |
| Baloo 2 (font "Tròn mập") | Font | Google Fonts, gói npm @fontsource/baloo-2 – https://github.com/EkType/Baloo2 | The Baloo 2 Project Authors (Ek Type) | SIL OFL 1.1 |
| Space Mono (font "Máy đánh chữ") | Font | Google Fonts, gói npm @fontsource/space-mono – https://github.com/googlefonts/spacemono | The Space Mono Project Authors (Colophon Foundry) | SIL OFL 1.1 |
| Pacifico (font "Bút lông") | Font | Google Fonts, gói npm @fontsource/pacifico – https://github.com/googlefonts/Pacifico | The Pacifico Project Authors (Vernon Adams) | SIL OFL 1.1 |
| 8 khung photobooth (dải chấm bi, dải pastel, lưới 2×2, dải trái tim, thẻ nghe nhạc, thẻ bài đăng, mặt mèo, donut) | Khung vẽ bằng code | Tự vẽ bằng code (src/board/booths.js), lấy cảm hứng phong cách từ ảnh người dùng gửi, KHÔNG sao chép hình, nhân vật hay logo nào | Dự án CorkBoard | Thuộc dự án |
| 33 sticker Fluent Emoji (xem danh sách bên dưới) | Sticker SVG | Microsoft Fluent Emoji – https://github.com/microsoft/fluentui-emoji (bản "Flat") | Microsoft Corporation | MIT |
| 8 sticker động Noto Animated Emoji (xem danh sách bên dưới) | Sticker GIF | Google Noto Emoji Animation – https://googlefonts.github.io/noto-emoji-animation/ | Google | CC BY 4.0 |

## Chi tiết sticker lấy từ nguồn ngoài

### Microsoft Fluent Emoji – giấy phép MIT

- Nguồn: https://github.com/microsoft/fluentui-emoji (thư mục `assets/<Tên>/Flat/<tên>_flat.svg`, nhánh `main`, tải ngày 03/12/2026).
- Giấy phép: MIT – Copyright (c) Microsoft Corporation. Văn bản giấy phép: https://github.com/microsoft/fluentui-emoji/blob/main/LICENSE
  (MIT cho phép dùng, sửa, phát hành, kể cả mục đích thương mại; chỉ cần giữ thông báo bản quyền + giấy phép – chính là mục này).
- Thay đổi: chỉ đổi thuộc tính `width`/`height` của file từ 32 thành 256 để ảnh nét khi phóng to; hình vẽ giữ nguyên.
- File trong dự án: `public/assets/stickers/fluent/`.

| Nhóm trên web | File (tên emoji gốc) |
|---|---|
| Học tập | books, notebook, pencil, laptop, hot_beverage, spiral_calendar, light_bulb, graduation_cap |
| Thiên nhiên | sun_with_face, cloud, sun_behind_cloud, rainbow, crescent_moon, cherry_blossom, tulip, seedling |
| Đồ ăn | bubble_tea, shortcake, soft_ice_cream, rice_ball, doughnut, strawberry, peach, cookie |
| Cảm xúc | smiling_face_with_hearts, star-struck, sparkling_heart, two_hearts, speech_balloon, love_letter, party_popper, hundred_points, glowing_star |

### Google Noto Animated Emoji – giấy phép CC BY 4.0

- Nguồn: https://googlefonts.github.io/noto-emoji-animation/ – file GIF tải từ `https://fonts.gstatic.com/s/e/notoemoji/latest/<mã>/512.gif` (ngày 03/12/2026).
- Giấy phép: Creative Commons Attribution 4.0 (CC BY 4.0) – https://creativecommons.org/licenses/by/4.0/
  Xác nhận giấy phép: bài blog chính thức của Google Developers https://developers.googleblog.com/updates-to-emoji-new-characters-new-animation-new-color-customization-and-more ("the artwork is available under the CC BY 4.0 license").
- Ghi công (bắt buộc theo CC BY): "Noto Animated Emoji" © Google, CC BY 4.0. Hiển thị trong menu ⋯ → Nguồn hình ảnh của web.
- Thay đổi (CC BY yêu cầu ghi rõ): thu nhỏ từ 512×512 xuống 160×160; GIF có trên 60 khung hình thì bỏ bớt 1/2 số khung (cộng dồn thời gian); viền trong suốt làm tròn về trong suốt/đục hoàn toàn.
- File trong dự án: `public/assets/stickers/anim/`.

| File trên web | Mã emoji gốc |
|---|---|
| heart-eyes.gif | 1f60d 😍 |
| party-face.gif | 1f973 🥳 |
| sparkles.gif | 2728 ✨ |
| sparkling-heart.gif | 1f496 💖 |
| party-popper.gif | 1f389 🎉 |
| rainbow.gif | 1f308 🌈 |
| wave.gif | 1f44b 👋 |
| hundred.gif | 1f4af 💯 |


## Thư viện mã nguồn mở

| Thư viện | Dùng để | Tác giả | Giấy phép |
|---|---|---|---|
| Konva | Vẽ bảng, kéo / xoay / phóng to | Anton Lavrenov | MIT |
| idb-keyval | Lưu bảng và ảnh trên trình duyệt | Jake Archibald | Apache-2.0 |
| canvas-confetti | Hiệu ứng pháo giấy | Kiril Vatev | ISC |
| gifuct-js | Đọc ảnh GIF động (ảnh người dùng + sticker động) | Matt Way | MIT |
