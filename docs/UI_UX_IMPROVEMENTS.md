# Đề xuất tối ưu UI & UX – CorkBoard

> Tài liệu tổng hợp các điểm cần chỉnh sửa để tối ưu giao diện (UI) và trải nghiệm người dùng (UX) cho **CorkBoard** (`code/src/`), sắp xếp theo mức độ ưu tiên.
> Mọi thay đổi cần giữ nguyên nguyên tắc của dự án: chạy hoàn toàn trên trình duyệt (0đ máy chủ), hỗ trợ song ngữ `vi`/`en` (`src/i18n/`), tương thích mobile-first (`<768px`) lẫn desktop (`>=768px`), và cập nhật `MEMORY.md` sau khi kiểm thử.

---

## Nhóm 1: Bố cục & Thao tác trên Mobile (Ưu tiên cao)

### 1.1. Thanh công cụ dưới `.toolbar` bị chật / có nguy cơ tràn ngang
- **Hiện trạng:** `TOOLS` trong `code/src/screens/editor.js` có 7 mục (`photo`, `booth`, `deco`, `text`, `goal`, `look`, `tpl`), trong khi `.toolbar` ở `code/src/styles/editor.css` dùng `display: flex; justify-content: space-around;` không cuộn ngang và `.tool` đặt `min-width: 52px`. Trên màn `360px–375px`, các nhãn tiếng Việt dài như `"Đồ trang trí"` hoặc `"Photobooth"` dễ ép sát hoặc tràn khung.
- **Đề xuất chỉnh sửa:**
  - Trên mobile (`<768px`), cho `.toolbar` hỗ trợ cuộn ngang mượt (`overflow-x: auto; justify-content: flex-start; scrollbar-width: none; gap: 4px; padding-inline: 8px`) hoặc rút gọn nhãn ngắn hơn (`Sticker`, `Khung`, `Mẫu`).
  - Hoặc tinh gọn số lượng tab dưới đáy bằng cách gom hợp lý nếu cần, đồng thời giữ vùng chạm tối thiểu `44×44px`.

### 1.2. Ngăn kéo `.sheet` trên iPhone có thể lệch với `safe-area-inset-bottom`
- **Hiện trạng:** `.sheet` đặt cố định `bottom: 64px` (`code/src/styles/editor.css`), trong khi `.toolbar` có `padding-bottom: max(10px, env(safe-area-inset-bottom))`. Trên thiết bị có thanh Home (iOS), chiều cao `.toolbar` lớn hơn `64px` nên `.sheet` có thể đè lên phần trên của thanh công cụ.
- **Đề xuất chỉnh sửa:**
  - Chuyển bố cục `.sheet` và `.toolbar` để `.sheet` luôn nằm sát mép trên của `.toolbar` (dùng biến CSS `--toolbar-h` hoặc cấu trúc flex/wrapper chung cho vùng canvas + sheet phía trên `.toolbar`), đảm bảo không đè lẫn nhau ở mọi `safe-area-inset-bottom`.

### 1.3. Ngăn kéo tự đóng sau mỗi lần thêm 1 sticker
- **Hiện trạng:** Trong `addAndSelect(item)` (`code/src/screens/editor.js`), khi `!isDesktop()`, mỗi lần chạm thêm sticker/washi đều gọi `setPanel(null)` đóng ngăn kéo. Nếu người dùng muốn dán liên tiếp nhiều sticker hoặc băng washi, phải mở lại ngăn kéo nhiều lần.
- **Đề xuất chỉnh sửa:**
  - Với ngăn `deco` (Đồ trang trí) trên mobile, cân nhắc giữ ngăn kéo mở ở chế độ gọn hơn (ví dụ giảm nhẹ `max-height` khi đang ở `deco`, có nút đóng `✕` / `Xong` rõ ràng ở đầu ngăn kéo, hoặc chạm ra vùng bảng để đóng). Với `photo`, `booth`, `text`, `goal` có thể giữ hành vi đóng ngăn để nhìn rõ vật vừa đặt.

### 1.4. Kích thước nút kéo góc & Cử chỉ 2 ngón trên cảm ứng
- **Hiện trạng:** `Konva.Transformer` trong `code/src/board/editorCanvas.js` đặt `anchorSize: 18`, hơi nhỏ cho thao tác ngón tay trên điện thoại; hiện chưa có cử chỉ **chụm 2 ngón (pinch-to-zoom / xoay)** trực tiếp trên vật hoặc zoom vào vùng bảng (`1080×2340`) để căn chỉnh chi tiết nhỏ.
- **Đề xuất chỉnh sửa:**
  - Tăng kích thước hiển thị/vùng hit của `anchor` trên thiết bị cảm ứng (`matchMedia('(pointer: coarse)')`).
  - Bổ sung thao tác 2 ngón (pinch scale / two-finger rotate) cho vật đang chọn, hoặc hỗ trợ zoom/pan vùng làm việc `#wallwrap` với nút `100% / Đặt lại góc nhìn`.

---

## Nhóm 2: Kiến trúc thông tin & Khả năng khám phá tính năng (Ưu tiên cao)

### 2.1. Đưa "Rèm & mái che" (`drape`) và "Bóng nắng" (`sunlight`) ra khỏi menu `⋯`
- **Hiện trạng:** Hai tính năng thẩm mỹ nổi bật là `drape` và `sunlight` đang nằm chung trong menu tràn `⋯` (`#menu` ở `code/src/screens/editor.js`) cùng với Sao lưu / Khôi phục / Ngôn ngữ / Nguồn. Ngoài ra, mỗi lần chọn rèm/bóng nắng lại gọi `go('editor')` dựng lại toàn bộ màn hình và đóng luôn menu, khiến việc bấm thử qua lại giữa các kiểu nắng rất bất tiện.
- **Đề xuất chỉnh sửa:**
  - Chuyển mục chọn `Rèm & mái che` và `Bóng nắng` sang ngăn `look` (`🎨 Nền`, có thể đổi tên tab thành `Nền & Ánh sáng` hoặc giữ `Nền` và chia tiểu mục rõ ràng).
  - Cập nhật trực tiếp layer `drape` và `sunlight` trên `stage` hiện tại (hoặc vẽ lại layer nền/phủ tương ứng) mà không phá hủy DOM và `Konva.Stage` bằng `go('editor')`, giúp người dùng xem trước tức thì khi bấm chuyển qua lại.
  - Giữ menu `⋯` chỉ cho các tác vụ quản lý bảng, cỡ bảng, ngôn ngữ và thông tin nguồn.

### 2.2. Nâng cấp Màn Bắt đầu (`code/src/screens/start.js` & `code/src/styles/start.css`)
- **Hiện trạng:**
  1. Card **"Tiếp tục bảng của bạn"** dùng `.continue .thumb` với icon CSS tĩnh (`<i>`), không thể hiện bảng thật của người dùng.
  2. Lưới mẫu `.tpl-grid.ratio-phone` chia 4 cột (`repeat(4, 1fr)`) nên trên màn điện thoại nhỏ, mỗi thẻ mẫu quá hẹp và chữ tên mẫu bị bó.
  3. Phần chọn màu viền khung (`.frame-colors`, gồm 10 ô màu + custom + ô hex `#RRGGBB`) luôn mở sẵn ở Bước 2, đẩy nút CTA chính `Bắt đầu trang trí ✨` xuống khá sâu.
- **Đề xuất chỉnh sửa:**
  - Render thumbnail thật cho card **"Tiếp tục bảng của bạn"** từ dữ liệu bảng đang lưu (cache `dataURL` tương tự `drawTemplateThumbs` trong `code/src/ui/templatePicker.js`).
  - Trên màn hình hẹp (`<520px`), đổi `.tpl-grid.ratio-phone` thành lưới 2 cột hoặc hàng cuộn ngang có snap (`scroll-snap-type: x mandatory`) để nhìn rõ bố cục từng mẫu.
  - Thu gọn phần chọn màu nâng cao/ô hex ở Màn Bắt đầu (ví dụ: mặc định ẩn sau nút `"Tùy chỉnh màu viền"` hoặc chỉ giữ các preset phổ biến, vì người dùng đã có đầy đủ bảng màu trong ngăn `Nền` khi vào màn Trang trí).

---

## Nhóm 3: Trải nghiệm biên tập trên Canvas (Ưu tiên trung bình – cao)

### 3.1. Bổ sung điều khiển lớp, nhân bản và khóa vị trí trong `.minibar`
- **Hiện trạng:** `.minibar` (`code/src/screens/editor.js`) mới chỉ có `⬆ Lên trên` (`bringToFront`). Khi xếp nhiều lớp (giấy note, ảnh, washi tape đè góc, sticker), người dùng không thể đẩy một vật xuống dưới, nhân bản nhanh hay khóa vật nền.
- **Đề xuất chỉnh sửa:**
  - Bổ sung hàm trong `code/src/store/boardState.js` và nút trên `.minibar` (hoặc menu phụ gọn khi không đủ chỗ ngang trên mobile):
    - `⬇ Xuống dưới` (`sendToBack` hoặc lùi 1 lớp).
    - `⧉ Nhân bản` (`duplicateItem`, giữ cùng style/font/màu/scale, lệch tọa độ một chút).
    - `🔒 Khóa / Mở khóa` (thuộc tính `locked: true` trên item; vật bị khóa vẫn hiển thị nhưng không bị kéo/transformer khi chạm nhầm, chạm vào hiện nút mở khóa nhanh).

### 3.2. Đường gióng căn lề (Snap Guides) & Kéo-thả / Dán ảnh từ clipboard
- **Đề xuất chỉnh sửa:**
  - Khi kéo vật trên `editorCanvas.js`, vẽ đường gióng mảnh màu hồng pastel khi tâm vật gần trùng với tâm mặt bảng (`surface.x + surface.width / 2`, `surface.y + surface.height / 2`) hoặc mép/tâm các vật lân cận.
  - Hỗ trợ kéo-thả file ảnh vào `#wallwrap` và sự kiện `paste` (`Ctrl+V` / `Cmd+V`) trên màn Trang trí để gọi `addPhotos(files)`.

### 3.3. Tinh chỉnh luồng Chữ, Ghi chú Polaroid & Photobooth
- **Panel Chữ (`code/src/screens/editor.js`):**
  - Sửa hành vi nút `＋ Thêm chữ mới` khi đang chọn 1 item chữ (`addText()`): hiện tại nếu đang chọn chữ cũ, bấm `＋ Thêm chữ mới` luôn bỏ qua `textInput.value` và sinh `"Chữ của bạn ✨"`. Nên tách rõ nút **Sửa chữ đang chọn** (live edit) và nút **Tạo chữ mới** (hoặc chuyển sang trạng thái tạo mới rõ ràng / nhân bản chữ đang chọn).
  - Trong `.font-box` (44 font), hiển thị thêm xem trước ngắn có dấu tiếng Việt (ví dụ dùng đoạn đầu chữ đang gõ trong `#textInput` nếu có, hoặc một cụm mẫu ngắn) để người dùng chọn đúng font hỗ trợ nét chữ ưng ý nhanh hơn.
- **Ghi chú mặt sau ảnh (`noteDialog`):**
  - Thêm dấu hiệu nhỏ ở chế độ Trang trí (ví dụ huy hiệu/icon nhỏ trên `.minibar` nút `📝 Ghi chú` hoặc góc khung Polaroid khi được chọn) để người dùng nhận biết ảnh nào đã viết ghi chú mặt sau và ảnh nào chưa.
- **Photobooth (`code/src/board/editorCanvas.js`):**
  - Hiện tại `click tap` vào ô photobooth chỉ mở chọn/chỉnh ảnh nếu `wasSelected === true` (bắt buộc chạm lần 1 chọn khung, lần 2 mới vào ô). Nên cho phép chạm thẳng vào ô trống có dấu `＋` để vừa chọn khung vừa mở bộ chọn ảnh ngay lập tức (nhất là sau khi vừa áp dụng mẫu dựng sẵn).

---

## Nhóm 4: Đồng bộ thẩm mỹ, Hộp thoại & Xuất hình nền (Ưu tiên trung bình)

### 4.1. Thay `window.confirm()` bằng `<dialog>` đồng bộ phong cách pastel
- **Hiện trạng:** Có 3 nơi dùng `confirm()` mặc định của trình duyệt:
  - `code/src/screens/start.js` (`start.replaceConfirm`)
  - `code/src/screens/editor.js` (`tpl.replaceConfirm`)
  - `code/src/ui/restore.js` (`restore.confirm`)
- **Đề xuất chỉnh sửa:**
  - Tạo helper `confirmDialog({ title, message, confirmText, danger })` dùng `<dialog class="dialog">` chung style với `noteDialog` / `exportDialog`.
  - Khi áp dụng Mẫu mới (`tpl`) trong `editor.js`, cân nhắc dùng `commit(...)` thay vì `resetHistory()` (nếu ảnh cũ vẫn giữ trong `images.js` đến khi dọn dẹp lúc boot), để người dùng có thể `Hoàn tác` nếu đổi ý sau khi chọn mẫu.

### 4.2. Đồng bộ icon giao diện (UI chrome) & cải thiện độ tương phản chữ
- **Hiện trạng:**
  - Các nút điều hướng & thanh công cụ (`←`, `↶`, `↷`, `⬇`, `⋯`, `🖼️`, `📸`, `🎀`, `🔤`, `🎯`, `🎨`, `🧩`, `⬆`, `📝`, `🗑`) dùng emoji hệ thống nên hiển thị thiếu đồng nhất giữa Windows, Android và iOS.
  - Nhiều chữ phụ dùng `opacity: 0.6–0.7` trên nền kem/trắng (`code/src/styles/start.css`, `code/src/styles/editor.css`), làm độ tương phản giảm thấp khi xem dưới ánh sáng mạnh.
- **Đề xuất chỉnh sửa:**
  - Thay icon điều hướng / toolbar / minibar bằng bộ SVG đơn sắc nét bo tròn (`stroke-linecap="round"`, `stroke-linejoin="round"`) đồng bộ với palette `--ink` / `--pink` (giữ nguyên emoji/3D cho nội dung trang trí trên bảng).
  - Thay `opacity: 0.6–0.7` ở chữ phụ bằng biến màu rõ nét hơn (ví dụ `--ink-muted: #7a666c`) đạt chuẩn tương phản dễ đọc.

### 4.3. Cải thiện hộp thoại Xuất hình nền (`code/src/ui/exportDialog.js` & `code/src/board/export.js`)
- **Đề xuất chỉnh sửa:**
  - Trong `SAFE_ZONES.phone`, thêm tùy chọn chuyển xem trước giữa **Màn hình khóa** (đồng hồ, nút khóa) và **Màn hình chính** (vùng lưới icon app + dock).
  - Trên thiết bị hỗ trợ Web Share API Level 2 (`navigator.canShare?.({ files: [file] })`), thêm nút **"Chia sẻ / Lưu vào Ảnh"** bên cạnh nút tải PNG truyền thống để người dùng iOS/Android lưu thẳng vào thư viện Ảnh dễ dàng hơn.
  - Nếu bảng có sticker động (`anim: true`) hoặc ảnh GIF, hiển thị 1 dòng ghi chú nhỏ trong hộp thoại xuất: ảnh PNG xuất ra sẽ giữ khung hình tĩnh.

---

## Nhóm 5: Tính năng giữ chân người dùng (Ưu tiên thấp / Mở rộng gần)

### 5.1. Hỗ trợ nhiều bảng & Cho phép đặt tên bảng
- **Hiện trạng:** `code/src/store/boardState.js` và `code/src/store/db.js` hiện lưu 1 bảng duy nhất; tiêu đề trên thanh trên (`editor.title`) là chuỗi tĩnh `"Bảng của tôi"` (và bị ẩn ở `@media (max-width: 420px)`).
- **Đề xuất chỉnh sửa:**
  - Cho phép lưu danh sách nhiều bảng trong IndexedDB (ít nhất tách được bảng Điện thoại / Máy tính hoặc theo chủ đề), kèm đặt tên bảng và hiển thị tên bảng ở cả Màn Bắt đầu lẫn tên file sao lưu/xuất ảnh.

---

## Checklist đề xuất thứ tự triển khai
- [x] **Đợt A (Quick wins – UI/UX ngay lập tức):**
  - [x] Cho `.toolbar` cuộn ngang / tinh chỉnh khoảng cách mobile + sửa `bottom` của `.sheet` theo chiều cao thật của `.toolbar` + `safe-area-inset-bottom`.
  - [x] Di chuyển `drape` & `sunlight` từ menu `⋯` sang ngăn `Nền` (`look`) và cập nhật live layer Konva không cần `go('editor')`.
  - [x] Thay 3 chỗ `window.confirm()` bằng `confirmDialog` pastel; cho phép hoàn tác sau khi chọn mẫu (`tpl`).
  - [x] Bổ sung `--ink-muted` cải thiện độ tương phản chữ phụ.
- [x] **Đợt B (Trải nghiệm biên tập cốt lõi):**
  - [x] Thêm `Xuống dưới`, `Nhân bản`, `Khóa vị trí` vào `.minibar` & `boardState.js`.
  - [x] Giữ ngăn `deco` mở khi dán nhiều sticker trên mobile + cho chạm thẳng ô trống `+` trên Photobooth.
  - [x] Thêm đường gióng căn giữa/căn lề + kéo-thả / dán `Ctrl+V` ảnh trên desktop.
  - [x] Hiển thị preview thumbnail thật ở card "Tiếp tục bảng của bạn" trên màn Bắt đầu.
- [x] **Đợt C (Hoàn thiện & Xuất ảnh):**
  - [x] Đồng bộ icon SVG nét bo tròn cho topbar / toolbar / minibar (Lucide, `ui/icons.js`).
  - [x] Phóng to / dời khung nhìn vùng làm việc: cụm nút `− / 100% (vừa khung) / +` + phím `+ - 0`, chụm / kéo 2 ngón, Ctrl + con lăn (chưa làm: xoay vật bằng 2 ngón).
  - [x] Bổ sung vùng an toàn Màn hình chính & Web Share API trong `exportDialog.js` + ghi chú PNG tĩnh khi bảng có GIF / sticker động.
