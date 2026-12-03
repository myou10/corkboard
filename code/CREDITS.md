# Nguồn hình ảnh và font

Mọi vật trang trí, nền và font dùng trong web phải được ghi ở đây: tên, nguồn (link), tác giả, giấy phép.
Chỉ dùng: tự vẽ, CC0, hoặc giấy phép cho phép dùng thương mại (font: OFL).

| Tài nguyên | Loại | Nguồn | Tác giả | Giấy phép |
|---|---|---|---|---|
| Quicksand | Font | Google Fonts, gói npm @fontsource/quicksand | Andrew Paglinawan | SIL OFL 1.1 |
| Patrick Hand | Font | Google Fonts, gói npm @fontsource/patrick-hand | Patrick Wagesreiter | SIL OFL 1.1 |
| Hoa văn bần, giấy kẻ ô, sọc, caro | Nền | Tự vẽ bằng code (src/board/patterns.js) | Dự án CorkBoard | Thuộc dự án |
| 5 vật trang trí (3 băng washi, 2 giấy note) | Sticker SVG | Tự vẽ bằng code (src/board/stickers.js). Các sticker tự vẽ khác (ghim, nơ, tim, sao, thỏ…) đã được thay bằng Fluent Emoji 3D từ 03/12/2026 | Dự án CorkBoard | Thuộc dự án |
| Mali (font "Mềm mại") | Font | Google Fonts, gói npm @fontsource/mali – https://github.com/cadsondemak/Mali | The Mali Project Authors (Cadson Demak) | SIL OFL 1.1 |
| Baloo 2 (font "Tròn mập") | Font | Google Fonts, gói npm @fontsource/baloo-2 – https://github.com/EkType/Baloo2 | The Baloo 2 Project Authors (Ek Type) | SIL OFL 1.1 |
| Space Mono (font "Máy đánh chữ") | Font | Google Fonts, gói npm @fontsource/space-mono – https://github.com/googlefonts/spacemono | The Space Mono Project Authors (Colophon Foundry) | SIL OFL 1.1 |
| Pacifico (font "Bút lông") | Font | Google Fonts, gói npm @fontsource/pacifico – https://github.com/googlefonts/Pacifico | The Pacifico Project Authors (Vernon Adams) | SIL OFL 1.1 |
| 14 khung photobooth (dải chấm bi, dải pastel, lưới 2×2 "Photo studio", dải trái tim, 4 khung lá thư, 2 khung cánh thiên thần, thẻ nghe nhạc, thẻ bài đăng, mặt mèo, donut) + 4 khung màu trơn | Khung vẽ bằng code | Tự vẽ bằng code (src/board/booths.js), lấy cảm hứng phong cách từ ảnh người dùng gửi, KHÔNG sao chép hình, nhân vật (vd. nhân vật Sanrio), tên tài khoản hay logo nào. Hình trang trí nhỏ trên khung (nơ, tim, gấu, thỏ, cánh, máy ảnh…) là Fluent Emoji 3D – xem bên dưới | Dự án CorkBoard | Thuộc dự án |
| 64 sticker Fluent Emoji 3D (xem danh sách bên dưới) | Sticker PNG | Microsoft Fluent Emoji – https://github.com/microsoft/fluentui-emoji (bản "3D") | Microsoft Corporation | MIT |
| 27 sticker động Noto Animated Emoji (xem danh sách bên dưới) | Sticker GIF | Google Noto Emoji Animation – https://googlefonts.github.io/noto-emoji-animation/ | Google | CC BY 4.0 |

## Chi tiết sticker lấy từ nguồn ngoài

### Microsoft Fluent Emoji – giấy phép MIT

- Nguồn: https://github.com/microsoft/fluentui-emoji (thư mục `assets/<Tên>/3D/<tên>_3d.png`, nhánh `main`, tải ngày 03/12/2026).
  Từ 03/12/2026 web dùng bản "3D" (ảnh PNG 256×256) thay cho bản "Flat" (SVG) trước đó; thư mục `fluent/` cũ đã xóa.
- Giấy phép: MIT – Copyright (c) Microsoft Corporation. Văn bản giấy phép: https://github.com/microsoft/fluentui-emoji/blob/main/LICENSE
  (MIT cho phép dùng, sửa, phát hành, kể cả mục đích thương mại; chỉ cần giữ thông báo bản quyền + giấy phép – chính là mục này).
- Thay đổi: không chỉnh sửa hình; chỉ đổi tên file (bỏ đuôi `_3d`).
- File trong dự án: `public/assets/stickers/fluent3d/`. Cùng các file này được dùng làm hình trang trí trên khung photobooth (src/board/booths.js).

| Nhóm trên web | File (tên emoji gốc) |
|---|---|
| Ghim | round_pushpin, pushpin, paperclip |
| Dễ thương | ribbon, red_heart, pink_heart, heart_with_ribbon, star, sparkles, teddy_bear, rabbit_face, cat_face, dog_face, bear, hatching_chick, wing, smiling_face_with_halo, butterfly, four_leaf_clover, blossom, hibiscus, bouquet, wrapped_gift, mushroom, camera, paw_prints, envelope |
| Học tập | books, notebook, pencil, laptop, hot_beverage, spiral_calendar, light_bulb, graduation_cap |
| Thiên nhiên | sun_with_face, cloud, sun_behind_cloud, rainbow, crescent_moon, cherry_blossom, tulip, seedling |
| Đồ ăn | bubble_tea, shortcake, soft_ice_cream, rice_ball, doughnut, strawberry, peach, cookie, custard, cherries, lollipop, candy |
| Cảm xúc | smiling_face_with_hearts, star-struck, sparkling_heart, two_hearts, speech_balloon, love_letter, party_popper, hundred_points, glowing_star |

### Google Noto Animated Emoji – giấy phép CC BY 4.0

- Nguồn: https://googlefonts.github.io/noto-emoji-animation/ – file GIF tải từ `https://fonts.gstatic.com/s/e/notoemoji/latest/<mã>/512.gif` (ngày 03/12/2026).
- Giấy phép: Creative Commons Attribution 4.0 (CC BY 4.0) – https://creativecommons.org/licenses/by/4.0/
  Xác nhận giấy phép: bài blog chính thức của Google Developers https://developers.googleblog.com/updates-to-emoji-new-characters-new-animation-new-color-customization-and-more ("the artwork is available under the CC BY 4.0 license").
- Ghi công (bắt buộc theo CC BY): "Noto Animated Emoji" © Google, CC BY 4.0. Hiển thị trong menu ⋯ → Nguồn hình ảnh của web.
- Thay đổi (CC BY yêu cầu ghi rõ): thu nhỏ từ 512×512 xuống 160×160; GIF dài thì bỏ bớt khung hình (8 file đầu: trên 60 khung thì bỏ 1/2; 19 file thêm ngày 03/12/2026: tối đa 48 khung), thời gian các khung bị bỏ được cộng dồn; viền trong suốt làm tròn về trong suốt/đục hoàn toàn.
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
| smiling-hearts.gif | 1f970 🥰 |
| blow-kiss.gif | 1f618 😘 |
| blush.gif | 1f60a 😊 |
| pleading.gif | 1f97a 🥺 |
| hug.gif | 1f917 🤗 |
| cat-heart-eyes.gif | 1f63b 😻 |
| cat-kiss.gif | 1f63d 😽 |
| glowing-star.gif | 1f31f 🌟 |
| pink-heart.gif | 1fa77 🩷 |
| beating-heart.gif | 1f493 💓 |
| revolving-hearts.gif | 1f49e 💞 |
| love-letter.gif | 1f48c 💌 |
| heart-hands.gif | 1faf6 🫶 |
| finger-heart.gif | 1faf0 🫰 |
| bouquet.gif | 1f490 💐 |
| birthday-cake.gif | 1f382 🎂 |
| gift.gif | 1f381 🎁 |
| balloon.gif | 1f388 🎈 |
| butterfly.gif | 1f98b 🦋 |


## Thư viện mã nguồn mở

| Thư viện | Dùng để | Tác giả | Giấy phép |
|---|---|---|---|
| Konva | Vẽ bảng, kéo / xoay / phóng to | Anton Lavrenov | MIT |
| idb-keyval | Lưu bảng và ảnh trên trình duyệt | Jake Archibald | Apache-2.0 |
| canvas-confetti | Hiệu ứng pháo giấy | Kiril Vatev | ISC |
| gifuct-js | Đọc ảnh GIF động (ảnh người dùng + sticker động) | Matt Way | MIT |
