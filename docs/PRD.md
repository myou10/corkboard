# PRD – CorkBoard (tên tạm)

> Tài liệu yêu cầu sản phẩm · Phiên bản 0.3 · 2026-12-02 · Trạng thái: **ĐÃ DUYỆT** (2026-12-02)

## 1. Tổng quan

**Vấn đề:** Gen Z thích trang trí cork board / vision board kiểu pastel (polaroid, photobooth, sticker, washi tape) để làm hình nền điện thoại, máy tính hoặc đăng mạng xã hội. Hiện tại họ phải ghép ảnh bằng app chỉnh ảnh chung chung. Kết quả chỉ là một tấm ảnh tĩnh, không tương tác được.

**Giải pháp:** Một website miễn phí, nơi người dùng:
1. Tự trang trí cork board hoặc vision board bằng ảnh của mình và vật trang trí có sẵn.
2. Xuất ra hình nền đúng kích thước điện thoại hoặc máy tính.
3. Dùng bảng như một "nhật ký sống": lật ảnh xem ghi chú, mở phong bì, đánh dấu mục tiêu hoàn thành…

**Người dùng chính:** Gen Z (khoảng 15–28 tuổi), dùng điện thoại là chủ yếu, thích phong cách dễ thương, pastel, K-pop, scrapbook.

**Ngôn ngữ giao diện:** tiếng Việt và tiếng Anh, có nút chuyển.

## 2. Ràng buộc

| Mục | Ràng buộc |
|---|---|
| Ngân sách | Tối đa **100.000đ/năm**. Giai đoạn làm và thử: 0đ |
| Thời gian | Có **bản dùng thử (MVP) sau khoảng 1 tuần** |
| Tài khoản | MVP **không có đăng nhập**: dữ liệu lưu trên máy người dùng, người dùng tải ảnh về |
| Không làm | Tạo hóa đơn (receipt); 2 người cùng sửa 1 bảng; dùng AI (dịch vụ AI tính phí) |
| Tài nguyên | Chỉ dùng nguồn miễn phí có giấy phép rõ ràng (CC0 / cho phép dùng thương mại) hoặc tự vẽ. Ghi nguồn trong file `CREDITS` |
| Bản quyền | Web không cung cấp hình nhân vật có bản quyền (Sanrio, Miffy, Rilakkuma…), cũng không có tính năng lấy ảnh từ web khác |

**Về 100k/năm:** MVP dùng địa chỉ miễn phí dạng `ten-web.vercel.app` hoặc `ten-web.pages.dev`. Khi công khai có thể mua tên miền giá rẻ (`.id.vn` / `.io.vn`) nếu giá dưới 100k/năm. Không đủ tiền cho tên miền `.com`.

## 3. Phạm vi theo đợt

### Đợt 1 – MVP (khoảng 1 tuần), không cần máy chủ

> Mục tiêu: có bản dùng thử để trang trí được một bảng, tương tác được và xuất ra hình nền. Mọi thứ khác dời sang Đợt 2.

**A. Tạo bảng**
- A1. Chọn tỷ lệ: Điện thoại (dọc) · Máy tính (ngang).
- A2. 2 kiểu bảng: khung gỗ + mặt bần; khung trắng + giấy kẻ ô.
- A3. 3 nền bao quanh bảng: sọc pastel, caro pastel, trơn.

**B. Trang trí**
- B1. Tải ảnh lên. Ảnh được nén ngay trên máy và chỉ lưu trên máy.
- B2. 2 kiểu khung ảnh: polaroid và ảnh thường.
- B3. Thư viện vật trang trí: ghim, washi tape, nơ, sticker, tờ note. Tối thiểu 15 món.
- B4. Thêm chữ: 2 font (1 font viết tay), có hỗ trợ tiếng Việt có dấu, đổi màu.
- B5. Thao tác: kéo thả, xoay, phóng to/thu nhỏ, đưa lên trên cùng, xóa, hoàn tác/làm lại.
- B6. Dùng được bằng chuột và cảm ứng.

**C. Tương tác (chế độ Xem)**
- C1. **Lật polaroid**: chạm vào thì lật ra mặt sau có ghi chú và ngày tháng.
- C2. **Thẻ mục tiêu**: tên mục tiêu và checklist. Tích hết thì đóng tem "DONE ✓" kèm hiệu ứng pháo giấy.

**D. Lưu và xuất**
- D1. Tự động lưu trên trình duyệt (1 bảng).
- D2. **Xuất hình nền PNG** đúng kích thước, có lớp hiển thị "vùng an toàn". Lớp này không có trong ảnh xuất ra.
- D3. **Sao lưu / khôi phục** bảng bằng file.
- D4. Song ngữ Việt / Anh.

### Đợt 2 – Mở rộng, vẫn không cần máy chủ (sau MVP)
**Ưu tiên làm trước (dời từ Đợt 1):**
- Tỷ lệ vuông; thêm kiểu bảng, nền, vật trang trí (lên ≥40 món), thêm font; tiêu đề chữ nghệ thuật.
- Khung ảnh: dải photobooth, ảnh dán băng keo, khung tim.
- Nhân bản, khóa vị trí, đưa xuống dưới; chụm 2 ngón để zoom/xoay.
- Nhiều bảng (tạo, đổi tên, nhân bản, xóa); mẫu bảng dựng sẵn (Soft pastel, Fan board, Vision board, Du lịch, Học tập).
- Phong bì mở được; sticker phản ứng khi chạm; ảnh hiện dần; thanh tiến độ cho thẻ mục tiêu.
- Sợi chỉ nối ghim; móc khóa / vật treo đung đưa.

**Sau đó:**
- Mặt sau polaroid có **lời nhắn ghi âm**.
- **Băng cassette / đĩa than** phát nhạc. Người dùng tự tải file nhạc của mình lên và chỉ lưu trên máy.
- **Photobooth**: chụp 4 tấm bằng camera rồi ghép thành dải ảnh.
- **Tạo sticker từ ảnh**: tách nền và thêm viền trắng. *Cần quyết định:* tách nền tự động dùng mô hình máy học chạy miễn phí trên trình duyệt. Nếu không muốn thì làm bản thủ công: người dùng tự khoanh vùng cắt.
- Lấy màu từ ảnh để gợi ý bảng màu; nút **"Sắp xếp gọn"** (thuật toán thường, không AI).
- **Hộp thời gian**: phong bì khóa, chỉ mở được từ ngày đã hẹn.
- **Nhắc nhở mục tiêu** khi mở web (ví dụ "7 ngày chưa cập nhật mục tiêu X").
- **Widget**: lịch, đếm ngược sự kiện, câu nói mỗi ngày, thời tiết (nguồn miễn phí).
- **Bảng đổi theo** sáng/tối, mùa, thời tiết thật.
- **Lắc điện thoại** thì vật treo lắc lư.
- **Xuất ảnh động / video ngắn**: đồ vật lần lượt bay vào bảng.
- **Nhìn lại theo năm**: lưu ảnh chụp bảng theo tháng, xem lại sự thay đổi.

### Đợt 3 – Cộng đồng, cần máy chủ và tài khoản (sau khi đợt 1–2 ổn định)
- Đăng nhập, lưu bảng lên mạng, mở trên nhiều thiết bị.
- **Chia sẻ link chỉ xem**. Mặc định bảng ở chế độ riêng tư.
- **Sổ lưu bút**: người xem để lại sticker hoặc lời nhắn, chủ bảng duyệt trước khi hiện. Đây không phải cùng sửa bảng.
- **Thư viện cộng đồng** và **remix** bảng: chỉ bảng đã được duyệt mới xuất hiện.
- Nút **Báo cáo vi phạm**, trang quản trị để gỡ nội dung.
- Điều khoản sử dụng, chính sách quyền riêng tư. Kiểm tra nghĩa vụ theo Nghị định 147/2024 và Luật Bảo vệ dữ liệu cá nhân (nên hỏi luật sư trước khi công khai).

### Không làm
Tạo hóa đơn (receipt) · 2 người cùng sửa 1 bảng · dịch vụ AI tính phí.

## 4. Tiêu chí nghiệm thu MVP

| # | Tiêu chí |
|---|---|
| N1 | Mở web, chọn tỷ lệ và kiểu bảng là vào được màn hình trang trí |
| N2 | Thêm ảnh, vật trang trí, chữ; kéo, xoay, phóng to/thu nhỏ, xóa hoạt động trên Chrome máy tính và trên điện thoại (Android + iPhone) |
| N3 | Hoàn tác/làm lại hoạt động (ít nhất 20 bước) |
| N4 | Tải lại trang thì bảng vẫn còn nguyên |
| N5 | Ảnh xuất ra đúng kích thước, không chứa lớp "vùng an toàn", chữ tiếng Việt có dấu hiển thị đúng |
| N6 | Sao lưu ra file rồi khôi phục cho ra bảng giống hệt |
| N7 | Lật polaroid, tích checklist và đóng tem DONE hoạt động ở chế độ Xem |
| N8 | Đổi Việt ↔ Anh thì mọi chữ trên giao diện đổi theo |
| N9 | Mọi vật trang trí có nguồn và giấy phép ghi trong `CREDITS` |
| N10 | Chi phí vận hành 0đ |

## 5. Yêu cầu phi chức năng
- **Thiết bị:** ưu tiên điện thoại (dọc); máy tính và máy tính bảng dùng tốt. Trình duyệt: Chrome, Safari, Edge, Firefox bản mới.
- **Kích thước xuất (đề xuất):** điện thoại 1080×2340 và 1170×2532; máy tính 1920×1080 và 2560×1440; vuông 1080×1080.
- **Hiệu năng:** trang mở dưới 3 giây trên mạng 4G; ảnh được nén còn khoảng 1–2MB mỗi tấm.
- **Quyền riêng tư (MVP):** ảnh và ghi chú không rời khỏi máy người dùng. Không có tài khoản, không thu thập dữ liệu cá nhân.
- **Trợ năng cơ bản:** nút đủ to cho ngón tay, chữ có độ tương phản đọc được.

## 6. Rủi ro

| Rủi ro | Cách xử lý |
|---|---|
| 1 tuần rất gấp; người dùng thử có thể thấy MVP còn ít đồ | MVP chỉ giữ phần lõi + 2 tương tác; nếu trễ thì bỏ bớt theo thứ tự: song ngữ → sao lưu file → thẻ mục tiêu (không bỏ xuất hình nền và lật polaroid) |
| Người dùng mất bảng khi xóa dữ liệu trình duyệt | Có sao lưu/khôi phục (D4), nhắc sao lưu định kỳ |
| Thiếu vật trang trí miễn phí đẹp, đồng bộ phong cách | Tự vẽ SVG pastel kết hợp nguồn CC0; ghi nguồn đầy đủ |
| Safari trên iPhone giới hạn bộ nhớ/lưu trữ | Nén ảnh, kiểm thử riêng trên iPhone |
| Pháp lý khi mở cộng đồng (Đợt 3) | Bảng mặc định riêng tư, báo cáo/gỡ, điều khoản; hỏi luật sư trước khi công khai |

## 7. Câu hỏi còn mở
1. Tên chính thức của web?
2. Tạo sticker từ ảnh (Đợt 2): dùng tách nền tự động (mô hình miễn phí chạy trên máy) hay cắt thủ công?
3. Phong cách chủ đạo: một phong cách pastel thống nhất (giống ảnh tham khảo), hay nhiều phong cách (pastel, Y2K, vintage…)?
