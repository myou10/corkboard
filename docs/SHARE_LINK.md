# Link chia sẻ bảng (phương án 4)

Duyệt ngày 2026-12-10. Bổ sung cho PRD và ARCHITECTURE.

## 1. Mục tiêu
Người dùng bấm **Tạo link chia sẻ** → nhận một đường link. Ai mở link thấy bảng ở chế độ Xem
(lật ảnh, đánh dấu mục tiêu, sticker động) mà không cần chọn file. Link tự hết hạn sau **7 ngày**.

## 2. Tính năng (MVP)
- Người gửi: nút Tạo link chia sẻ (màn Xem + menu ⋯) → hộp đồng ý → tải lên → Sao chép / Chia sẻ.
- Menu ⋯ → **Link đã tạo**: ngày hết hạn, Sao chép, Xóa link.
- Người nhận: mở `…/corkboard/#s=<mã>` → bảng mở ở chế độ khách (không ghi đè bảng của họ),
  có nút Giữ bảng này.
- Link hết hạn / đã xóa / sai mã → thông báo dễ hiểu, về màn Bắt đầu.

## 3. Tiêu chí nghiệm thu
1. Tạo link trên máy A, mở được trên máy B (trình duyệt khác, không có dữ liệu).
2. Bấm Xóa link → mở lại link báo "đã xóa hoặc hết hạn".
3. Link quá 7 ngày bị chặn ngay cả khi file chưa bị dọn.
4. Bảng > 15 MB, mất mạng, máy chủ không phản hồi (hết 30 giây) → thông báo, web không treo.
5. Người dùng chưa đồng ý thì không có gì được tải lên.

## 4. Kiến trúc
```
Web (GitHub Pages) ──POST/GET/DELETE──► Cloudflare Worker (share-worker/) ──► kho R2 "corkboard-shares"
```
- `POST /s` – thân là file bảng (.json, cùng định dạng file sao lưu). Kiểm tra: đến từ đúng trang web,
  ≤ 15 MB, bắt đầu bằng `{"app":"corkboard"`. Trả `{ id, deleteKey, expiresAt }`.
- `GET /s/:id` – trả file bảng; quá 7 ngày → 410.
- `DELETE /s/:id` – header `X-Delete-Key`; máy chủ chỉ lưu **mã băm SHA-256** của chìa khóa.
- Mã link: 16 byte ngẫu nhiên (base64url, 22 ký tự) → không đoán được. Chìa khóa xóa: 32 byte ngẫu nhiên.
- Kiểm tra nội dung kỹ (ảnh, vật trên bảng) do web người nhận làm bằng `cleanBoard` như file sao lưu.
- Giới hạn tần suất: 6 lần tạo link / phút / địa chỉ (Rate Limiting binding; không lưu địa chỉ).
- CORS: chỉ `https://corkboard-studio.pages.dev`, `https://myou10.github.io` (địa chỉ cũ) và `http://localhost:5180`.
- Dọn dẹp: quy tắc vòng đời R2 xóa file sau 7 ngày (Cloudflare có thể dọn trễ tới 24 giờ).
- Không có khóa bí mật trong code: Worker nối thẳng với R2 qua binding.

## 5. Chi phí (giá Cloudflare tháng 12/2026)
R2 miễn phí 10 GB-tháng, 1 triệu lượt ghi, 10 triệu lượt đọc / tháng, tải về miễn phí.
Workers miễn phí 100.000 lượt / ngày (vượt → ngừng tới hôm sau, không tính tiền).
Rủi ro phát sinh phí: kho vượt 10 GB (~$0.015/GB-tháng; Cloudflare báo tăng lên $0.0185 – tài khoản này áp dụng từ
15/03/2027) – bật thông báo thanh toán của Cloudflare.

## 6. Quyền riêng tư và rủi ro còn tồn tại
- Ảnh (có thể có mặt người = dữ liệu cá nhân) lưu ở máy chủ Cloudflare ngoài Việt Nam tối đa 7 ngày (+ trễ dọn ≤ 24h).
- Ai có link đều xem được; người nhận có thể tải file về và giữ lâu hơn 7 ngày.
- Chỉ tải lên khi người dùng bấm đồng ý; có trang Chính sách quyền riêng tư; xóa được bất cứ lúc nào.
- Chưa rà soát pháp lý chuyên sâu (quy định bảo vệ dữ liệu cá nhân, chuyển dữ liệu ra nước ngoài) – cần
  người dùng / luật sư xem lại nếu web có nhiều người dùng.
- Kẻ xấu có thể dùng kho để chứa file rác ≤ 15 MB trong 7 ngày (đã giới hạn tần suất, định dạng, nguồn gửi).

## 7. Triển khai
1. Chạy thử trên máy: `cd share-worker && npm run dev` (giả lập Worker + R2), web `npm run dev`.
2. Chủ dự án: tạo tài khoản Cloudflare, bật R2, `npx wrangler login` (trong cửa sổ lệnh của mình).
3. `npm run setup` (tạo kho + quy tắc 7 ngày) → `npm run deploy` → điền địa chỉ Worker vào
   `code/src/share/config.js` → đưa web lên.

Trạng thái 2026-12-12: đã bật R2, tạo kho `corkboard-shares` + quy tắc `expire-7d`, deploy Worker
(`https://corkboard-share.myou-lab.workers.dev`). Thử máy chủ thật: CORS, chặn nguồn lạ / file sai / >15 MB,
tạo–đọc–xóa, chìa sai, giới hạn tần suất (chặn sau 7 lần; vài giây đầu bộ đếm chưa đồng bộ nên có thể lọt thêm vài lần)
– đạt. Web dev nối máy chủ thật: tạo link → tab mới mở chế độ khách → xóa link → 404. Subdomain tài khoản đổi
thành `myou-lab` (mặc định Cloudflare lấy tên email → lộ công khai); `PRODUCTION_API` đã điền địa chỉ mới.
Subdomain dùng chung cho mọi Worker của tài khoản: dự án sau đặt `<tên-worker>.myou-lab.workers.dev`.
