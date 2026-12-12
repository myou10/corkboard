# share-worker – máy chủ link chia sẻ của CorkBoard

Cloudflare Worker + kho R2: nhận file bảng, cấp link, trả bảng, xóa link. Link sống **7 ngày**.
Thiết kế và rủi ro: `../docs/SHARE_LINK.md`.

## Chạy thử trên máy (không cần tài khoản)
```
npm install
npm run dev         # máy chủ giả lập ở http://localhost:8787 (cả kho R2, dữ liệu trong .wrangler/)
npm run dev:short   # như trên nhưng link chỉ sống 4 giây – để thử hết hạn
npm test            # chạy 13 phép thử (cần dev:short đang chạy)
```
Web (`../code`, `npm run dev`) tự gọi `http://localhost:8787` khi chạy thử.
Lưu ý Windows: dừng lệnh bằng Ctrl+C trong đúng cửa sổ; nếu cổng 8787 vẫn bị chiếm thì tắt tiến trình `workerd.exe`.

## Đưa lên Cloudflare (chủ dự án tự làm phần tài khoản)
1. Tạo tài khoản Cloudflare, vào **R2** bấm bật (cần thẻ thanh toán; dưới 10 GB không tính tiền).
   Nên bật thông báo phí: **Manage Account → Billing → Billing notifications**.
2. Trong thư mục này: `npx wrangler login` (mở trình duyệt để đăng nhập – không dán mật khẩu / khóa vào đâu cả).
3. `npm run setup` – tạo kho `corkboard-shares` + quy tắc tự xóa sau 7 ngày.
4. `npm run deploy` – in ra địa chỉ dạng `https://corkboard-share.<tên>.workers.dev`.
5. Điền địa chỉ đó vào `PRODUCTION_API` trong `../code/src/share/config.js`, đẩy code lên → web tự cập nhật.

## Gỡ bỏ
`npx wrangler delete` (xóa Worker) và xóa kho R2 trong trang Cloudflare. Web tự quay về chỉ "Gửi file bảng"
nếu `PRODUCTION_API` để trống.
