# CorkBoard

Web trang trí cork board / vision board và xuất hình nền cho điện thoại, máy tính.
Chạy trên trình duyệt; ảnh chỉ rời máy khi người dùng tự bấm tạo link chia sẻ (máy chủ nhỏ `../share-worker/`).

**Web đang chạy:** https://corkboard-studio.pages.dev/ (Cloudflare Pages)
Địa chỉ cũ https://myou10.github.io/corkboard/ vẫn chạy (GitHub Pages).

Tài liệu: `../docs/` (PRD, ARCHITECTURE, UI_DESIGN, TEST_REPORT, mockup.html).

## Chạy thử trên máy
Cần Node.js 20 trở lên.

```
npm install
npm run dev      # mở http://localhost:5180
```
`npm run dev` và `npm run build` tự chạy trước `scripts/setup-cutout.mjs`: chép bộ chạy MediaPipe
(WebAssembly) vào `public/cutout/` và tải lại mô hình tách nền `magic_touch.tflite` nếu bị thiếu.

## Lệnh chuẩn
| Lệnh | Làm gì |
|---|---|
| `npm run dev` | chạy thử trên máy (http://localhost:5180) |
| `npm run build` | đóng gói vào `dist/` |
| `npm run check:secrets` | quét `dist/` tìm khóa bí mật |
| `npm run deploy` | build + quét khóa + đưa lên Cloudflare Pages + kiểm tra web |

## Đóng gói và đưa lên mạng
```
npm run build    # thử đóng gói trên máy; kết quả nằm trong dist/
```
**Cloudflare Pages (địa chỉ chính) – một lệnh** (máy đã `npx wrangler login` một lần):
```
npm run deploy
```
Script `scripts/deploy.mjs`: (1) dừng nếu `code/` còn thay đổi chưa commit (`--allow-dirty` để bỏ qua),
(2) build, (3) quét khóa bí mật trong `dist/` – thấy là dừng, (4) tải lên dự án Pages `corkboard-studio`
(kiểu tải thư mục, không nối GitHub), (5) kiểm tra web đã chạy bản mới. Bước nào lỗi là dừng, không đưa gì lên.
Chỉ quét khóa: `npm run check:secrets` (sau khi build).
Lưu ý: không thêm `--force` cho lệnh wrangler pages (chỉ cần một lần lúc tạo dự án); `wrangler pages project create`
bản mới tự chuyển sang tạo **Worker** nếu không có `--force`, và đọc cấu hình ở thư mục đang đứng.

**GitHub Pages (địa chỉ cũ, tự chuyển hướng sang địa chỉ mới) – tự động:** mỗi lần đẩy code lên `main`, GitHub Actions
(`../.github/workflows/deploy.yml`) build lại và đưa lên sau khoảng 1–2 phút.

**Quay lại bản cũ khi bản mới bị lỗi:** Cloudflare: trang dự án → Deployments → bản trước → *Rollback*.
GitHub: `git revert <mã commit lỗi>` rồi `git push`.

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
