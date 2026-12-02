# Báo cáo kiểm thử – CorkBoard MVP (Đợt 1)

- **Ngày kiểm thử:** 02/12/2026 (Ngày 6 trong kế hoạch 7 ngày)
- **Phiên bản:** commit `01cfcc0` trên https://github.com/myou10/corkboard
- **Người kiểm thử:** Claude (tự động hóa trên trình duyệt), chờ người dùng nghiệm thu
- **Trạng thái:** CHỜ XÁC NHẬN

## 1. Môi trường thử

| Mục | Chi tiết |
|---|---|
| Trình duyệt | Trình duyệt Chromium tích hợp trong ứng dụng Claude (máy chủ dev Vite, `localhost:5180`) |
| Màn hình | Khung điện thoại 375×812 và máy tính 1280×800 |
| Thao tác | Bấm chuột thật trên giao diện; kéo / xoay / phóng to bằng sự kiện chuột giả lập; kéo bằng sự kiện cảm ứng giả lập |
| Dữ liệu | Bắt đầu từ trình duyệt trống (như người dùng mới). Bảng có sẵn của người dùng được cất sang kho tạm trước khi thử và trả lại nguyên vẹn sau đó |
| Tải file | Chặn lại trong trình duyệt để kiểm tra nội dung; không file nào được lưu xuống máy |

**Chưa thử:** điện thoại thật (Android, iPhone), Safari, Firefox, Edge. Sẽ thử ở Ngày 7 sau khi đưa web lên GitHub Pages.

## 2. Kết quả theo tiêu chí nghiệm thu (PRD mục 4)

| # | Tiêu chí | Kết quả | Cách kiểm tra |
|---|---|---|---|
| N1 | Mở web, chọn tỷ lệ và kiểu bảng là vào được màn trang trí | ✅ Đạt | Bấm Điện thoại → Trắng + kẻ ô → Caro → Bắt đầu; màn trang trí hiện đúng kiểu đã chọn |
| N2 | Thêm ảnh, vật trang trí, chữ; kéo, xoay, phóng to/thu nhỏ, xóa | ✅ Đạt trên Chrome máy tính · ⏳ chưa thử điện thoại thật | Thêm ảnh 2000×1500 (2MB) → nén còn 1600×1200 JPEG; kéo sticker bằng chuột; xoay bằng nút xoay (tự bắt góc 90°); phóng to bằng góc (×1,2); kéo chữ bằng cảm ứng giả lập; xóa bằng thanh nhỏ |
| N3 | Hoàn tác / làm lại ít nhất 20 bước | ✅ Đạt | Làm 33 thao tác → hoàn tác được 30 bước (giới hạn thiết kế); làm lại 5 bước ra đúng trạng thái |
| N4 | Tải lại trang thì bảng còn nguyên | ✅ Đạt | So sánh từng vật (vị trí, góc xoay, độ phóng) trước và sau khi tải lại: giống hệt; ảnh và ghi chú mặt sau còn nguyên |
| N5 | Ảnh xuất đúng kích thước, không có lớp vùng an toàn, chữ tiếng Việt đúng | ✅ Đạt | Thử ở Ngày 5: 1080×2340, 1170×2532, 1920×1080, 2560×1440 đều đúng số điểm ảnh, đúng PNG; xem bằng mắt: không dính khung chọn / vùng an toàn, chữ có dấu đúng font |
| N6 | Sao lưu ra file rồi khôi phục cho bảng giống hệt | ✅ Đạt | Sao lưu → xóa sạch dữ liệu trình duyệt → khôi phục → tải lại: dữ liệu bảng giống hệt bản gốc, ảnh được lưu lại vào máy |
| N7 | Lật polaroid, tích checklist, tem DONE ở chế độ Xem | ✅ Đạt | Vật không kéo được ở chế độ Xem; chạm ảnh → lật; tích hết việc → tem DONE + pháo giấy + thông báo; bỏ tích → tem biến mất |
| N8 | Đổi Việt ↔ Anh thì mọi chữ đổi theo | ✅ Đạt | Quét tự động mọi màn hình, ngăn kéo, thanh nhỏ, menu, các hộp thoại và chữ vẽ trên bảng khi ở tiếng Anh: không còn chữ tiếng Việt (trừ nút "Tiếng Việt" – đúng ý). Hai file ngôn ngữ cùng có 119 câu |
| N9 | Mọi vật trang trí có nguồn và giấy phép trong CREDITS | ✅ Đạt | 20/20 sticker và hoa văn nền tự vẽ bằng code; 2 font OFL; bổ sung 3 thư viện (Konva – MIT, idb-keyval – Apache-2.0, canvas-confetti – ISC) |
| N10 | Chi phí vận hành 0đ | ✅ Đạt | Web chạy hoàn toàn trên trình duyệt, không gọi tới máy chủ nào khác; hosting dự kiến GitHub Pages miễn phí |

## 3. Kiểm thử dữ liệu xấu và bảo mật

| Tình huống | Kết quả |
|---|---|
| Gõ mã độc (`<img onerror>`, `<script>`) vào tên mục tiêu, việc cần làm, ghi chú ảnh | ✅ Không mã nào chạy; hiện ra như chữ thường |
| Tải lên file chữ (.txt) và file giả đuôi .jpg | ✅ Bị từ chối, báo "Không mở được ảnh này" |
| Khôi phục file không phải JSON / file của ứng dụng khác | ✅ Bị từ chối, bảng hiện tại giữ nguyên |
| File sao lưu sửa tay: ảnh SVG chứa mã, link `javascript:`, id lạ, loại vật lạ, sticker không có thật, kiểu bảng lạ, tọa độ 1 tỷ, chữ 5.000 ký tự, 100 việc | ✅ Vật xấu bị bỏ, số liệu bị kẹp vào giới hạn (chữ ≤300, tên mục tiêu ≤120, ≤12 việc, phóng ≤4×), không mã nào chạy |
| Dữ liệu có rời khỏi máy người dùng không | ✅ Không: chỉ tải file từ chính web |

## 4. Lỗi tìm thấy và đã sửa

| # | Lỗi | Mức độ | Cách sửa | Kiểm tra lại |
|---|---|---|---|---|
| 1 | Chạm ảnh rồi tích việc trong lúc ảnh đang lật (<0,4 giây) → từ đó không lật được ảnh nào nữa cho đến khi rời màn Xem | Trung bình | Cờ "đang lật" gắn vào từng hình thay vì dùng chung | ✅ Logic đúng; hiệu ứng lật chưa xem lại bằng mắt sau khi sửa (khung trình duyệt bị ẩn) |
| 2 | Nút thanh trên quá nhỏ cho ngón tay trên điện thoại (36px; nút gạt Trang trí/Xem cao 27px) | Thấp | Nới vùng chạm vô hình lên khoảng 44px, giao diện giữ nguyên | ✅ Chạm cách tâm nút 20px vẫn trúng |

## 5. Rủi ro và việc còn tồn tại

| Việc | Ghi chú |
|---|---|
| Chưa thử điện thoại thật, Safari, Firefox | Thử ở Ngày 7 (cần web có link thật). Rủi ro lớn nhất: Safari giới hạn bộ nhớ khi xuất ảnh lớn |
| Chưa thử máy hết dung lượng lưu trữ | Code đã có thông báo lỗi; chưa giả lập được |
| Chưa thử file sao lưu >200MB | Code đã chặn theo kích thước file; chưa chạy thật |
| Hiệu năng trên mạng 4G | Gói code 267KB (84KB nén) + font; ước tính mở dưới 3 giây, chưa đo thực tế |
| Ngôn ngữ mặc định theo ngôn ngữ trình duyệt | Đúng thiết kế; máy để tiếng Anh sẽ thấy tiếng Anh |

## 6. Kết luận

10/10 tiêu chí đạt trên trình duyệt Chrome máy tính (khung điện thoại và máy tính). **Đủ điều kiện sang Ngày 7** (triển khai GitHub Pages), với điều kiện thử lại N2, N5, N7 trên điện thoại thật ngay sau khi triển khai.

## 7. Kiểm tra sau triển khai (Ngày 7)

- **Link:** https://myou10.github.io/corkboard/ (GitHub Pages, HTTPS, miễn phí)
- **Triển khai:** GitHub Actions `deploy.yml`, lần chạy đầu thành công (commit `7b44177`)

| Kiểm tra trên bản thật | Kết quả |
|---|---|
| Mở trang qua HTTPS | ✅ Trang tải xong khoảng 1,9 giây (mạng có dây, chưa đo trên 4G) |
| Tạo bảng, thêm sticker / chữ / thẻ mục tiêu, vào chế độ Xem | ✅ |
| Xuất ảnh 1080×2340 | ✅ đúng kích thước (đã chặn tải file thật) |
| Font Quicksand + Patrick Hand tải được | ✅ |
| Tải lại trang, bảng còn nguyên | ✅ |
| Lỗi trong console | ✅ không có |
| Chỉ tải tài nguyên từ chính web | ✅ chỉ `myou10.github.io` |

Dữ liệu thử đã được xóa khỏi trình duyệt kiểm thử sau khi thử xong.

**Còn chờ người dùng thử trên điện thoại thật:** N2 (kéo/xoay bằng ngón tay), N5 (xuất ảnh trên Safari iPhone), N7 (lật ảnh, tem DONE).
