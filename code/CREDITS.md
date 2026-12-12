# Nguồn hình ảnh và font

Mọi vật trang trí, nền và font dùng trong web phải được ghi ở đây: tên, nguồn (link), tác giả, giấy phép.
Chỉ dùng: tự vẽ, CC0, hoặc giấy phép cho phép dùng thương mại (font: OFL).

| Tài nguyên | Loại | Nguồn | Tác giả | Giấy phép |
|---|---|---|---|---|
| 44 font chữ (xem danh sách bên dưới); chữ giao diện dùng Be Vietnam Pro (chữ thường) + Lora (tiêu đề lớn) – cả 2 nằm trong 44 font | Font | Google Fonts, cài qua gói npm @fontsource/* | Tác giả từng font (ghi trong file LICENSE của từng gói) | SIL OFL 1.1 |
| Hoa văn bần, giấy kẻ ô, sọc, caro | Nền | Tự vẽ bằng code (src/board/patterns.js) | Dự án CorkBoard | Thuộc dự án |
| 23 vật trang trí (21 mẫu băng washi, 2 giấy note) | Sticker SVG | Tự vẽ bằng code (src/board/stickers.js). Các sticker tự vẽ khác (ghim, nơ, tim, sao, thỏ…) đã được thay bằng Fluent Emoji 3D từ 03/12/2026 | Dự án CorkBoard | Thuộc dự án |
| 14 khung photobooth (dải chấm bi, dải pastel, lưới 2×2 "Photo studio", dải trái tim, 4 khung lá thư, 2 khung cánh thiên thần, thẻ nghe nhạc, thẻ bài đăng, mặt mèo, donut) + 4 khung màu trơn | Khung vẽ bằng code | Tự vẽ bằng code (src/board/booths.js), lấy cảm hứng phong cách từ ảnh người dùng gửi, KHÔNG sao chép hình, nhân vật (vd. nhân vật Sanrio), tên tài khoản hay logo nào. Cánh thiên thần trên 2 khung thiên thần: icon cánh từ Flaticon (https://www.flaticon.com), do chủ dự án chọn và duyệt dùng; đã đổi sang màu hồng, làm mỏng nét: public/assets/stickers/wings/angel_wing_pink.png. Chưa xác định tên tác giả (giấy phép Flaticon miễn phí yêu cầu ghi tên tác giả – cần bổ sung khi biết). Hình trang trí nhỏ khác (nơ, tim, gấu, thỏ, máy ảnh…) là Fluent Emoji 3D – xem bên dưới | Dự án CorkBoard | Thuộc dự án |
| 64 sticker Fluent Emoji 3D (xem danh sách bên dưới) | Sticker PNG | Microsoft Fluent Emoji – https://github.com/microsoft/fluentui-emoji (bản "3D") | Microsoft Corporation | MIT |
| 27 sticker động Noto Animated Emoji (xem danh sách bên dưới) | Sticker GIF | Google Noto Emoji Animation – https://googlefonts.github.io/noto-emoji-animation/ | Google | CC BY 4.0 |
| Thư viện đầy đủ: 1.531 sticker Fluent Emoji 3D còn lại (toàn bộ bộ 3D, trừ 64 hình ở trên) | Sticker WebP 256px (chuyển từ PNG gốc) | Microsoft Fluent Emoji – https://github.com/microsoft/fluentui-emoji (bản "3D"); danh sách + từ khóa trong src/board/emojiLib.js, file ở public/assets/stickers/fluent3d-all/ | Microsoft Corporation | MIT |
| Thư viện đầy đủ: 859 sticker động Noto Animated Emoji (toàn bộ bộ hình động Google cung cấp; 21 hình không tải/chuyển được) | Sticker GIF 160px + ảnh tĩnh 96px cho ngăn chọn (chuyển từ WebP động 512px gốc) | Google Noto Emoji Animation – https://googlefonts.github.io/noto-emoji-animation/ ; file ở public/assets/stickers/noto-anim/ | Google | CC BY 4.0 |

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


## Font chữ (44 font, đều có bộ chữ tiếng Việt)

- Nguồn: Google Fonts, cài bằng gói npm `@fontsource/<tên>` (cập nhật 03/12/2026). Mỗi gói kèm file LICENSE (SIL Open Font License 1.1) – cho phép dùng miễn phí, kể cả thương mại, nhúng vào web.
- Đã kiểm tra từng gói có file bộ chữ "vietnamese". Bỏ Playwrite VN vì bản đóng gói thiếu dấu tiếng Việt.
- Trình duyệt chỉ tải file font khi chữ dùng tới font đó.

| Font | Nhóm trên web | Nguồn | Giấy phép |
|---|---|---|---|
| Patrick Hand | Viết tay | https://fonts.google.com/specimen/Patrick+Hand – gói npm @fontsource/patrick-hand | SIL OFL 1.1 |
| Itim | Viết tay | https://fonts.google.com/specimen/Itim – gói npm @fontsource/itim | SIL OFL 1.1 |
| Pangolin | Viết tay | https://fonts.google.com/specimen/Pangolin – gói npm @fontsource/pangolin | SIL OFL 1.1 |
| Sriracha | Viết tay | https://fonts.google.com/specimen/Sriracha – gói npm @fontsource/sriracha | SIL OFL 1.1 |
| Mynerve | Viết tay | https://fonts.google.com/specimen/Mynerve – gói npm @fontsource/mynerve | SIL OFL 1.1 |
| Shantell Sans | Viết tay | https://fonts.google.com/specimen/Shantell+Sans – gói npm @fontsource/shantell-sans | SIL OFL 1.1 |
| Playpen Sans | Viết tay | https://fonts.google.com/specimen/Playpen+Sans – gói npm @fontsource/playpen-sans | SIL OFL 1.1 |
| Sedgwick Ave | Viết tay | https://fonts.google.com/specimen/Sedgwick+Ave – gói npm @fontsource/sedgwick-ave | SIL OFL 1.1 |
| Quicksand | Tròn dễ thương | https://fonts.google.com/specimen/Quicksand – gói npm @fontsource/quicksand | SIL OFL 1.1 |
| Mali | Tròn dễ thương | https://fonts.google.com/specimen/Mali – gói npm @fontsource/mali | SIL OFL 1.1 |
| Baloo 2 | Tròn dễ thương | https://fonts.google.com/specimen/Baloo+2 – gói npm @fontsource/baloo-2 | SIL OFL 1.1 |
| Grandstander | Tròn dễ thương | https://fonts.google.com/specimen/Grandstander – gói npm @fontsource/grandstander | SIL OFL 1.1 |
| Coiny | Tròn dễ thương | https://fonts.google.com/specimen/Coiny – gói npm @fontsource/coiny | SIL OFL 1.1 |
| Gluten | Tròn dễ thương | https://fonts.google.com/specimen/Gluten – gói npm @fontsource/gluten | SIL OFL 1.1 |
| Lemonada | Tròn dễ thương | https://fonts.google.com/specimen/Lemonada – gói npm @fontsource/lemonada | SIL OFL 1.1 |
| Comfortaa | Tròn dễ thương | https://fonts.google.com/specimen/Comfortaa – gói npm @fontsource/comfortaa | SIL OFL 1.1 |
| Kodchasan | Tròn dễ thương | https://fonts.google.com/specimen/Kodchasan – gói npm @fontsource/kodchasan | SIL OFL 1.1 |
| Pacifico | Uốn lượn, thư pháp | https://fonts.google.com/specimen/Pacifico – gói npm @fontsource/pacifico | SIL OFL 1.1 |
| Dancing Script | Uốn lượn, thư pháp | https://fonts.google.com/specimen/Dancing+Script – gói npm @fontsource/dancing-script | SIL OFL 1.1 |
| Lobster | Uốn lượn, thư pháp | https://fonts.google.com/specimen/Lobster – gói npm @fontsource/lobster | SIL OFL 1.1 |
| Great Vibes | Uốn lượn, thư pháp | https://fonts.google.com/specimen/Great+Vibes – gói npm @fontsource/great-vibes | SIL OFL 1.1 |
| Alex Brush | Uốn lượn, thư pháp | https://fonts.google.com/specimen/Alex+Brush – gói npm @fontsource/alex-brush | SIL OFL 1.1 |
| Allura | Uốn lượn, thư pháp | https://fonts.google.com/specimen/Allura – gói npm @fontsource/allura | SIL OFL 1.1 |
| Pinyon Script | Uốn lượn, thư pháp | https://fonts.google.com/specimen/Pinyon+Script – gói npm @fontsource/pinyon-script | SIL OFL 1.1 |
| Charm | Uốn lượn, thư pháp | https://fonts.google.com/specimen/Charm – gói npm @fontsource/charm | SIL OFL 1.1 |
| Pattaya | Uốn lượn, thư pháp | https://fonts.google.com/specimen/Pattaya – gói npm @fontsource/pattaya | SIL OFL 1.1 |
| Borel | Uốn lượn, thư pháp | https://fonts.google.com/specimen/Borel – gói npm @fontsource/borel | SIL OFL 1.1 |
| Nunito | Cơ bản | https://fonts.google.com/specimen/Nunito – gói npm @fontsource/nunito | SIL OFL 1.1 |
| Be Vietnam Pro | Cơ bản | https://fonts.google.com/specimen/Be+Vietnam+Pro – gói npm @fontsource/be-vietnam-pro | SIL OFL 1.1 |
| Montserrat | Cơ bản | https://fonts.google.com/specimen/Montserrat – gói npm @fontsource/montserrat | SIL OFL 1.1 |
| Lexend | Cơ bản | https://fonts.google.com/specimen/Lexend – gói npm @fontsource/lexend | SIL OFL 1.1 |
| Josefin Sans | Cơ bản | https://fonts.google.com/specimen/Josefin+Sans – gói npm @fontsource/josefin-sans | SIL OFL 1.1 |
| Chakra Petch | Cơ bản | https://fonts.google.com/specimen/Chakra+Petch – gói npm @fontsource/chakra-petch | SIL OFL 1.1 |
| Space Mono | Cơ bản | https://fonts.google.com/specimen/Space+Mono – gói npm @fontsource/space-mono | SIL OFL 1.1 |
| Playfair Display | Sang trọng | https://fonts.google.com/specimen/Playfair+Display – gói npm @fontsource/playfair-display | SIL OFL 1.1 |
| Lora | Sang trọng | https://fonts.google.com/specimen/Lora – gói npm @fontsource/lora | SIL OFL 1.1 |
| Cormorant Garamond | Sang trọng | https://fonts.google.com/specimen/Cormorant+Garamond – gói npm @fontsource/cormorant-garamond | SIL OFL 1.1 |
| Yeseva One | Sang trọng | https://fonts.google.com/specimen/Yeseva+One – gói npm @fontsource/yeseva-one | SIL OFL 1.1 |
| Prata | Sang trọng | https://fonts.google.com/specimen/Prata – gói npm @fontsource/prata | SIL OFL 1.1 |
| Bungee | Nổi bật | https://fonts.google.com/specimen/Bungee – gói npm @fontsource/bungee | SIL OFL 1.1 |
| Paytone One | Nổi bật | https://fonts.google.com/specimen/Paytone+One – gói npm @fontsource/paytone-one | SIL OFL 1.1 |
| Bangers | Nổi bật | https://fonts.google.com/specimen/Bangers – gói npm @fontsource/bangers | SIL OFL 1.1 |
| Anton | Nổi bật | https://fonts.google.com/specimen/Anton – gói npm @fontsource/anton | SIL OFL 1.1 |
| Oswald | Nổi bật | https://fonts.google.com/specimen/Oswald – gói npm @fontsource/oswald | SIL OFL 1.1 |

## Thư viện mã nguồn mở

| Thư viện | Dùng để | Tác giả | Giấy phép |
|---|---|---|---|
| Konva | Vẽ bảng, kéo / xoay / phóng to | Anton Lavrenov | MIT |
| idb-keyval | Lưu bảng và ảnh trên trình duyệt | Jake Archibald | Apache-2.0 |
| canvas-confetti | Hiệu ứng pháo giấy | Kiril Vatev | ISC |
| gifuct-js | Đọc ảnh GIF động (ảnh người dùng + sticker động) | Matt Way | MIT |
| MediaPipe Tasks Vision (@mediapipe/tasks-vision 1.3.0) | Tách nền ảnh: chạm vào nhân vật để tự khoanh vùng (chạy trên máy, WebAssembly) | Google | Apache-2.0 |

## Mô hình AI

| Mô hình | Dùng để | Nguồn | Giấy phép |
|---|---|---|---|
| magic_touch.tflite (Interactive Segmenter, float32 v1, 6,2 MB) | Tách nền ảnh theo điểm chạm | https://storage.googleapis.com/mediapipe-models/interactive_segmenter/magic_touch/float32/1/magic_touch.tflite – đặt trong `public/cutout/`, tải lại bằng `scripts/setup-cutout.mjs` | Apache-2.0 (bộ mô hình MediaPipe) |

## Dịch vụ & công cụ máy chủ (link chia sẻ)

| Tên | Dùng để | Nguồn | Giấy phép / điều khoản |
|---|---|---|---|
| Cloudflare Workers + R2 | Lưu bảng 7 ngày để chia sẻ bằng link (`share-worker/`) | https://developers.cloudflare.com/r2/ | Điều khoản dịch vụ Cloudflare |
| wrangler 4.173.0 | Chạy thử và đưa máy chủ lên Cloudflare (chỉ dùng khi phát triển) | https://github.com/cloudflare/workers-sdk | MIT / Apache-2.0 |
