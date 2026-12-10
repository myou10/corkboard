# Thiết kế giao diện – CorkBoard MVP

> Phiên bản 0.1 · 2026-12-02 · Trạng thái: **ĐÃ DUYỆT** (2026-12-02) · Bản mẫu bấm thử: [`mockup.html`](mockup.html)

## 1. Phong cách

**Từ khóa:** pastel, giấy, scrapbook, dễ thương nhưng gọn gàng. Bảng là nhân vật chính, công cụ chỉ là phần nền phía sau.

| Vai trò | Màu | Mã |
|---|---|---|
| Nền giao diện | Kem | `#FFF8F0` |
| Chính (nút, điểm nhấn) | Hồng đào đậm | `#D4789B` |
| Phụ | Hồng phấn | `#F6D3DC` |
| Phụ | Xanh bạc hà | `#CFE6D4` |
| Phụ | Vàng bơ | `#FBE7A6` |
| Phụ | Tím oải hương | `#DCD3F2` |
| Chữ | Nâu hồng đậm | `#5B4A4F` |
| Viền nhẹ | | `#EADBD3` |

**Font** (đều miễn phí, giấy phép OFL, có tiếng Việt):
- **Be Vietnam Pro** (400/500/600/700): toàn bộ chữ giao diện – nút, menu, thanh công cụ, nhãn, mô tả. Thiết kế cho dấu tiếng Việt, rõ ở cỡ nhỏ (tối thiểu 12px, line-height 1.45–1.55).
- **Lora** (600): chỉ cho tiêu đề lớn mang tính nhận diện (chữ 'corkboard', tiêu đề khối bảng trống).
- Giao diện chỉ dùng 2 font này (đổi 10/12/2026, trước đây trộn Quicksand + Patrick Hand + Lora + Cormorant). Patrick Hand / Quicksand vẫn dùng cho chữ VẼ TRÊN BẢNG (chữ mặc định, tiêu đề thẻ mục tiêu, khung photobooth) – nằm trong 44 font trang trí.

**Hình khối:** bo góc 14–20px; bóng đổ mềm như giấy dán; nút to tối thiểu 44px để bấm vừa ngón tay.

## 2. Luồng màn hình

```
[Bắt đầu] ──chọn tỷ lệ, kiểu bảng, nền──► [Trang trí] ◄──► [Xem]
    ▲                                         │
    └── "Tiếp tục bảng của bạn" (đã có bảng)   └──► [Xuất hình nền] ──► tải PNG
                                              └──► [Menu ⋯]: Sao lưu · Khôi phục · Ngôn ngữ · Bảng mới
```

## 3. Các màn hình

### 3.1 Bắt đầu
- Logo kèm một câu giới thiệu ngắn.
- Nếu đã có bảng: hiện thẻ "Tiếp tục bảng của bạn" ở trên cùng.
- 3 bước chọn: **Tỷ lệ** (Điện thoại / Máy tính) → **Kiểu bảng** (2) → **Nền** (3). Mỗi lựa chọn có hình xem trước nhỏ.
- Nút lớn: **Bắt đầu trang trí**.
- Góc trên có nút đổi ngôn ngữ VI / EN.

### 3.2 Trang trí
**Điện thoại:**
- **Thanh trên:** ← quay lại · ↶ hoàn tác · ↷ làm lại · nút gạt **Trang trí / Xem** · **Xuất**.
- **Giữa:** bảng, tự co cho vừa màn hình.
- **Thanh dưới:** 4 nút **Ảnh · Đồ trang trí · Chữ · Mục tiêu**. Bấm vào thì một ngăn kéo trượt lên từ dưới.
- **Khi chọn một vật:** vật có khung xoay/kéo góc, kèm thanh nhỏ phía trên vật gồm: Lên trên cùng · Sửa (ghi chú / chữ / checklist) · Xóa.

**Máy tính:**
- Bốn nút công cụ đặt dọc bên trái. Bấm vào thì mở bảng chọn rộng bên cạnh, không che bảng.
- Phím tắt: `Ctrl+Z` hoàn tác, `Ctrl+Y` làm lại, `Delete` xóa.

### 3.3 Xem
- Ẩn công cụ, chỉ còn bảng và thanh trên (nút quay lại Trang trí).
- Chạm vào polaroid thì ảnh lật 3D, mặt sau hiện ghi chú và ngày.
- Chạm vào thẻ mục tiêu để tích checklist. Tích hết thì tem **DONE ✓** đóng xuống kèm pháo giấy.
- Lần đầu vào chế độ Xem có gợi ý: "Chạm vào ảnh để lật ✨".

### 3.4 Xuất hình nền
- Chọn kích thước: điện thoại 1080×2340 / 1170×2532; máy tính 1920×1080 / 2560×1440.
- Nút gạt **Hiện vùng an toàn**: hiện vùng đồng hồ màn hình khóa, thanh icon (điện thoại) hoặc thanh tác vụ (máy tính). Vùng này chỉ để xem, không có trong ảnh xuất ra.
- Nút **Tải ảnh PNG**.

### 3.5 Menu ⋯
Sao lưu bảng (tải file) · Khôi phục từ file · Ngôn ngữ · Tạo bảng mới (hỏi lại vì sẽ thay bảng hiện tại; MVP chỉ có 1 bảng) · Nguồn hình ảnh (CREDITS).

## 4. Trạng thái đặc biệt

| Trạng thái | Hiển thị |
|---|---|
| Bảng trống | Hình minh họa nhỏ giữa bảng kèm dòng "Chạm **Ảnh** hoặc **Đồ trang trí** để bắt đầu" |
| Đang xử lý ảnh | Ô ảnh mờ có vòng xoay "Đang nén ảnh…" |
| Ảnh lỗi / không đọc được | Thông báo nổi: "Không mở được ảnh này. Thử ảnh JPG hoặc PNG nhé" |
| Bộ nhớ trình duyệt đầy | Hộp thoại: "Máy hết chỗ lưu. Hãy sao lưu bảng ra file rồi xóa bớt ảnh" |
| Đang xuất ảnh | Nút Xuất có vòng xoay, không bấm được lần nữa |
| Xuất xong | Thông báo "Đã lưu hình nền 🎉" |
| Đã lưu tự động | Chữ nhỏ "Đã lưu" cạnh tiêu đề, mờ dần sau 2 giây |
| Nhắc sao lưu | Thông báo nhẹ mỗi 7 ngày: "Sao lưu bảng để không mất nhé" |

## 5. Responsive
- **Dưới 768px (điện thoại):** thanh công cụ dưới, ngăn kéo trượt lên.
- **Từ 768px (máy tính bảng / máy tính):** thanh công cụ dọc bên trái, bảng chọn mở cạnh bên.
- Bảng luôn giữ đúng tỷ lệ đã chọn và co cho vừa vùng trống.
