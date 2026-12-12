# DECISIONS – CorkBoard

> Các quyết định quan trọng của dự án: **quyết định gì · vì sao · ngày**.
> Mỗi quyết định 1–2 dòng. Chi tiết cách làm xem `MEMORY.md` (nhật ký) và `docs/` (PRD, kiến trúc, giao diện).
> Khi đổi một quyết định cũ: không xóa dòng cũ, ghi dòng mới và đánh dấu dòng cũ là *(đã thay – xem ngày …)*.

## Sản phẩm & phạm vi
- **2026-12-02 · Không đăng nhập, không máy chủ:** bảng lưu ngay trên máy người dùng, sao lưu bằng file tải về. Vì sao: ngân sách tối đa 100k/năm (làm thử 0đ), không phải giữ dữ liệu cá nhân.
- **2026-12-02 · Không làm trong MVP:** hóa đơn receipt, 2 người cùng sửa, AI. Vì sao: giữ MVP gọn trong ~1 tuần (PRD v0.3 đã duyệt).
- **2026-12-02 · Song ngữ Việt/Anh:** tự chọn theo ngôn ngữ trình duyệt, đổi được. Vì sao: người dùng chính là Gen Z Việt, nhưng mở cho người nước ngoài.
- **2026-12-02 · 2 khổ bảng: điện thoại / máy tính.** Vì sao: hình nền xuất ra phải đúng tỷ lệ màn hình thật.

## Kiến trúc & công nghệ
- **2026-12-02 · Web tĩnh: JS thuần + Vite + Konva.js.** Vì sao: đơn giản, rẻ, chạy hoàn toàn trên trình duyệt. Vẽ bằng canvas để ảnh xuất ra giống hệt màn hình (xếp khối HTML rồi chụp lại hay lỗi font, bóng, kích thước).
- **2026-12-02 · Lưu bằng IndexedDB (idb-keyval):** dữ liệu bảng là JSON có trường `version`, ảnh nén lưu riêng. Vì sao: lưu được ảnh lớn hơn localStorage và đọc được dữ liệu cũ khi đổi phiên bản.
- **2026-12-02 · Ảnh nén ngay trên máy** (cạnh dài ≤1600px, JPEG 0.85). Vì sao: tiết kiệm bộ nhớ trình duyệt, ảnh không rời khỏi máy.
- **2026-12-02 · Mọi dữ liệu đọc vào đều qua `store/validate.js`.** Vì sao: file sao lưu có thể bị sửa tay hoặc hỏng, nên chỉ giữ trường hợp lệ và bỏ vật lạ.
- **2026-12-02 · Đăng web bằng GitHub Pages + GitHub Actions** (repo công khai `myou10/corkboard`, `base './'`). Vì sao: miễn phí, tự build và đăng mỗi lần đẩy code lên nhánh main.

## Tài nguyên & giấy phép
- **2026-12-02 · Chỉ dùng tài nguyên tự vẽ, CC0, hoặc giấy phép cho dùng thương mại (font: SIL OFL); ghi đủ trong `code/CREDITS.md`.** Không đưa hình nhân vật có bản quyền. Vì sao: web công khai, tránh rủi ro pháp lý.
- **2026-12-04 · Thêm thư viện sticker Fluent Emoji 3D (MIT) + Noto Animated Emoji (CC BY 4.0).** Vì sao: có sẵn hàng nghìn sticker hợp pháp, chỉ cần ghi nguồn.
- **2026-12-04 · Cánh thiên thần lấy từ Flaticon nhưng chưa có tên tác giả:** người dùng đã được báo rủi ro (giấy phép miễn phí của Flaticon bắt buộc ghi tên tác giả) và chấp nhận. *Việc tồn: bổ sung tên tác giả nếu tìm được.*
- **2026-12-04 · Giao diện dùng icon Lucide; emoji chỉ dùng cho đồ trang trí trên bảng.** Vì sao: emoji hiển thị khác nhau trên mỗi máy, trông thiếu đồng bộ.

## Giao diện
- **2026-12-02 · Font giao diện Quicksand + Patrick Hand.** *(đã thay – xem 2026-12-10)*
- **2026-12-06 · Trang đầu phong cách Cozy Vintage** (bảng vải lanh viền ren treo dây thừng, thẻ giấy thư). Thiết kế theo brief người dùng gửi.
- **2026-12-06 · Khổ bảng mặc định tự chọn theo thiết bị:** cạnh ngắn màn hình < 600px thì chọn Điện thoại, còn lại chọn Máy tính.
- **2026-12-06 · Đổi mẫu trong trình chỉnh sửa thì rèm luôn theo mẫu mới**, còn bóng nắng chỉ đổi khi mẫu mới có nắng. Vì sao: bố cục mẫu được canh theo rèm của mẫu, giữ rèm cũ sẽ lệch so với ảnh mẫu.
- **2026-12-10 · Giao diện chỉ dùng 2 font: Be Vietnam Pro (mọi chữ) + Lora (chỉ tiêu đề lớn).** Vì sao: 4 font trộn lẫn trông rườm rà; Quicksand quá mảnh ở cỡ nhỏ làm dấu tiếng Việt rối. 44 font trang trí trên bảng giữ nguyên để bảng cũ không bị hỏng.
- **2026-12-10 · Chữ giao diện tối thiểu 12px, khoảng cách dòng 1.45–1.55.** Vì sao: dấu tiếng Việt cần khoảng thoáng trên dưới để dễ đọc trên điện thoại.
- **2026-12-10 · "Câu có sẵn" là một mục riêng trên thanh công cụ** (không nằm trong ngăn Chữ). Theo yêu cầu người dùng.

## Tính năng
- **2026-12-10 · Lịch và đồng hồ là món kéo thả trên bảng** (không phải dải lịch cố định). Vì sao: người dùng chọn, cho phép đặt ở bất kỳ đâu.
- **2026-12-10 · Lịch chọn được mọi tháng/năm (1900–2100), mặc định tháng hiện tại;** ngôn ngữ chữ trên lịch lưu theo từng lịch, không theo ngôn ngữ giao diện. Vì sao: hình nền là ảnh tĩnh, đổi ngôn ngữ giao diện không được làm đổi ảnh.
- **2026-12-10 · Đồng hồ kim có giờ cố định do người dùng đặt.** Vì sao: hình nền là ảnh tĩnh, kim không chạy được.
- **2026-12-10 · Xuất ảnh 3 kiểu: cả hình nền / chỉ bảng (có khung) / chỉ phần trong khung;** đồ thò ra ngoài vùng chọn bị cắt. Vì sao: người dùng chọn cắt theo khung thay vì làm nền trong suốt.
- **2026-12-10 · Có bước xem thử trên khung laptop / điện thoại trước khi tải.** Vì sao: giúp người dùng hình dung thực tế và thấy trước chỗ bị giờ hoặc biểu tượng che.

## Quy trình
- **2026-12-02 · Chỉ đăng lên web thật khi người dùng đồng ý;** sau khi đăng phải kiểm tra lại web thật (đúng bản build, không ảnh lỗi, không lỗi console).
- **2026-12-10 · Xóa dữ liệu thử trên trình duyệt sau khi đã rời trang** (hoặc xóa từng kho thay vì xóa cả cơ sở dữ liệu). Vì sao: xóa khi trang còn mở bị chặn và làm kẹt lần mở sau.
- 2026-12-10 · Bóng nắng lưu thêm `sunX`/`sunY` (dời theo tỉ lệ bảng, ±0.6) và `sunScale` (0.4–2.5) trong diện mạo bảng: hoàn tác được, ảnh xuất giống màn hình. Chỉ dời/phóng phần "hình nắng", lớp ám màu + góc tối giữ nguyên để cả bảng vẫn đều màu.
- 2026-12-10 · Đổi mẫu: rèm và bóng nắng luôn theo mẫu mới; mẫu không có nắng thì tắt nắng (trước đây giữ nắng của bảng cũ) – theo yêu cầu người dùng.
- 2026-12-10 · Giao diện Trang trí chuyển sang phong cách phẳng kiểu giấy văn phòng phẩm: bo góc 6–8px (chỉ ô màu và ngày trong lịch còn tròn), bỏ viền hộp ở nút icon / chip, hàng danh mục thành tab gạch chân.
- 2026-12-10 · Mẫu bảng chỉ xếp theo tông màu, không hiện nhãn nhóm tông (người dùng thấy nhãn thừa). Ngăn Photobooth chia tab theo loại thay vì một danh sách dài.
- 2026-12-10 · Chữ người dùng tự điền trên khung photobooth (to/from) lưu trong item.names, vẽ bằng Konva.Text (chữ thuần, không HTML) → không có nguy cơ chèn mã.
- 2026-12-10 · Ghi chú sự kiện của lịch có 2 chỗ hiện: in dưới lịch (mặc định) hoặc mặt sau (lật ở chế độ Xem) – người dùng tự chọn, lưu `notesAt: 'back'`.
- 2026-12-10 · Thẻ mục tiêu chọn font riêng cho tiêu đề và dòng việc (`titleFont`, `rowFont`), dùng chung bộ 44 font của Chữ; mặc định giữ Patrick Hand + Be Vietnam Pro.
- 2026-12-10 · Quy tắc màu: chỗ đổi màu có nút ＋ (bảng màu + gõ mã #RRGGBB) trừ màu khung Photobooth và đinh ghim (giữ đúng số màu có sẵn) – người dùng chọn. Bảng nhỏ ＋ đặt position: fixed theo nút để cột công cụ có thanh cuộn không cắt mép.
- 2026-12-10 · Tách nền ảnh: MediaPipe Interactive Segmenter bản 1 (magic_touch 6,2 MB) thay vì bản 2 (30,5 MB) – giữ tổng tải lần đầu ~10 MB như đã hứa; phần 'bỏ bớt' do cọ Tẩy đảm nhận. Chạy CPU (không phụ thuộc WebGL), chỉ tải khi bấm Tách nền, file đặt trong web (không CDN). Ảnh đã tách lưu PNG riêng, ảnh gốc giữ trong item.cutout.orig để Sửa / Về ảnh gốc.
- 2026-12-10 · Chia sẻ bảng không cần máy chủ: 'Gửi bảng' dùng lại định dạng file sao lưu (.json chứa ảnh); người nhận mở ở chế độ khách – bảng giữ trong bộ nhớ, autosave bỏ qua, ảnh không lưu xuống máy cho tới khi bấm 'Giữ bảng này'. Giữ cam kết ảnh không rời máy; link chia sẻ thật (cần máy chủ lưu ảnh) để sau.
- 2026-12-10 · Link chia sẻ: Cloudflare Worker + R2 (không CDN/khác) vì tải về miễn phí, 10 GB miễn phí, không bị tạm dừng; link sống 7 ngày (người dùng chọn), chặn ở Worker theo thời điểm tạo + quy tắc R2 tự xóa. Chìa khóa xóa chỉ lưu mã băm trên máy chủ, bản gốc ở localStorage máy tạo link. Địa chỉ máy chủ trong src/share/config.js, để trống = ẩn tính năng (đưa web lên trước máy chủ vẫn an toàn). Phải bấm đồng ý mỗi lần tạo link.
- 2026-12-12 · Subdomain workers.dev của tài khoản Cloudflare đặt là `myou-lab` (thay tên mặc định lấy từ email, sẽ lộ trong code web công khai). Tên chung cho cả tài khoản, mỗi dự án đặt tên Worker riêng: `<tên-worker>.myou-lab.workers.dev`.
- 2026-12-12 · Địa chỉ chính chuyển sang Cloudflare Pages `corkboard-studio.pages.dev` (miễn phí, không có chữ github). Giao diện Cloudflare mới chỉ tạo Worker; dự án Pages kiểu cũ tạo bằng `wrangler pages project create --force` (kiểu tải thư mục, không nối GitHub) → đưa lên bằng `wrangler pages deploy`. Đánh đổi: chưa tự động khi push (có thể thêm GitHub Actions + khóa Cloudflare sau); Cloudflare đang dồn Pages sang Workers nên sau này có thể phải chuyển. github.io giữ tạm, chưa chuyển hướng.
- 2026-12-12 · github.io không chuyển hướng thẳng: vẫn chạy cùng bản web, tự sang pages.dev khi mở link chia sẻ hoặc khi máy chưa có bảng; có bảng thì nhắc tải bản sao lưu mang sang (IndexedDB không dùng chung giữa hai địa chỉ).
