# CorkBoard

Web trang trí cork board / vision board và xuất hình nền cho điện thoại, máy tính.
Chạy hoàn toàn trên trình duyệt: không có máy chủ, ảnh của người dùng không rời khỏi máy họ.

**Web đang chạy:** https://myou10.github.io/corkboard/

Tài liệu: `../docs/` (PRD, ARCHITECTURE, UI_DESIGN, TEST_REPORT, mockup.html).

## Chạy thử trên máy
Cần Node.js 20 trở lên.

```
npm install
npm run dev      # mở http://localhost:5180
```
`npm run dev` và `npm run build` tự chạy trước `scripts/setup-cutout.mjs`: chép bộ chạy MediaPipe
(WebAssembly) vào `public/cutout/` và tải lại mô hình tách nền `magic_touch.tflite` nếu bị thiếu.

## Đóng gói và đưa lên mạng
```
npm run build    # thử đóng gói trên máy; kết quả nằm trong dist/
```
Triển khai là **tự động**: mỗi lần đẩy code lên nhánh `main`, GitHub Actions
(`../.github/workflows/deploy.yml`) build lại và đưa lên GitHub Pages sau khoảng 1–2 phút.
Theo dõi ở tab **Actions** của repo; có thể chạy tay bằng nút *Run workflow*.

**Quay lại bản cũ khi bản mới bị lỗi:** `git revert <mã commit lỗi>` rồi `git push`
→ Pages tự triển khai lại bản trước đó.

## Cấu trúc
- `src/main.js` – khởi động app
- `src/screens/` – các màn hình: Bắt đầu, Trang trí, Xem
- `src/ui/` – thông báo, hộp thoại Xuất hình nền, khôi phục
- `src/board/` – bộ vẽ bảng (Konva), các loại vật, xuất ảnh
- `src/store/` – lưu trên máy (IndexedDB), sao lưu / file bảng gửi người khác, hoàn tác
- `src/share/` + `src/ui/shareDialog.js` – link chia sẻ 7 ngày (gọi máy chủ `../share-worker/`; địa chỉ máy chủ ở `src/share/config.js`, để trống = ẩn tính năng)
- `public/privacy.html` – trang Chính sách quyền riêng tư
- `src/ui/guest.js` – xem bảng người khác gửi (chế độ khách: không ghi đè bảng của mình, “Giữ bảng này” mới lưu)
- `src/cutout/` – tách nền ảnh: nạp mô hình (`segmenter.js`), màn hình chạm chọn + cọ (`cutoutEditor.js`)
- `public/cutout/` – mô hình tách nền (đã commit) + bộ chạy MediaPipe (chép từ node_modules, không commit)
- `src/i18n/` – song ngữ Việt / Anh
- `src/styles/` – CSS
- `public/assets/` – vật trang trí, nền, font (ghi nguồn trong `CREDITS.md`)

## Quy ước
- Tên file, biến: tiếng Anh, kiểu `camelCase`; chú thích trong code: tiếng Việt.
- Mỗi file một việc, không dồn tất cả vào một file lớn.
- Không đưa ảnh/sticker có bản quyền vào `public/assets/`.
