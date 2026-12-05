# Kiến trúc – CorkBoard MVP (Đợt 1)

> Phiên bản 0.1 · 2026-12-02 · Trạng thái: **ĐÃ DUYỆT** (2026-12-02) · Dựa trên PRD v0.3 (đã duyệt)

## 1. Tóm tắt

MVP là một **trang web tĩnh, chạy hoàn toàn trên trình duyệt**. Không có máy chủ riêng, database hay tài khoản. Hệ quả:

- Chi phí **0đ**: host miễn phí, không có dịch vụ trả tiền.
- Ảnh và ghi chú của người dùng **không rời khỏi máy họ**, nên chưa có nghĩa vụ pháp lý về dữ liệu cá nhân trên máy chủ.
- Đơn giản, làm kịp trong 1 tuần.

## 2. Sơ đồ

```
┌────────────────────── Trình duyệt của người dùng ───────────────────────┐
│                                                                          │
│  Giao diện (HTML/CSS)                                                    │
│   ├─ Màn hình Bắt đầu: chọn tỷ lệ, kiểu bảng, nền                        │
│   ├─ Màn hình Trang trí: thanh công cụ, thư viện vật, ô chữ              │
│   └─ Chế độ Xem: lật polaroid, tích checklist, tem DONE                  │
│              │                                                           │
│              ▼                                                           │
│  Bộ vẽ bảng (Konva.js – canvas)                                          │
│   ├─ kéo / xoay / phóng to / sắp lớp                                     │
│   ├─ hiệu ứng lật ảnh, pháo giấy                                         │
│   └─ xuất PNG đúng kích thước                                            │
│              │                                                           │
│              ▼                                                           │
│  Dữ liệu bảng (JSON) ──► Lịch sử hoàn tác                                │
│              │                                                           │
│      ┌───────┴────────┐                                                  │
│      ▼                ▼                                                  │
│  IndexedDB        File sao lưu (.json)                                   │
│  (tự lưu)         (người dùng tải về / mở lại)                           │
└──────────────────────────────────────────────────────────────────────────┘
        ▲
        │ tải 1 lần: code, font, vật trang trí (SVG/PNG)
┌───────┴─────────┐
│ Host web tĩnh   │  GitHub Pages hoặc Cloudflare Pages (miễn phí)
└─────────────────┘
```

## 3. Công nghệ đề xuất

| Phần | Chọn | Lý do |
|---|---|---|
| Ngôn ngữ | **JavaScript thuần** (không dùng React/Vue) | Ít thứ phải học và cài; dễ đọc, dễ sửa; đủ cho quy mô MVP |
| Công cụ build | **Vite** | Chạy thử nhanh trên máy, đóng gói web gọn để đưa lên mạng |
| Bộ vẽ bảng | **Konva.js** (miễn phí, giấy phép MIT) | Có sẵn khung chọn để kéo/xoay/phóng to, hỗ trợ cảm ứng, xuất PNG ở độ phân giải cao. Tự viết phần này sẽ mất hơn 1 tuần |
| Lưu trên máy | **IndexedDB** (qua thư viện nhỏ `idb-keyval`) | Lưu được ảnh dung lượng lớn. `localStorage` chỉ chứa khoảng 5MB, không đủ |
| Pháo giấy | **canvas-confetti** (MIT) | Nhỏ gọn, dùng ngay |
| Song ngữ | 2 file từ điển `vi.json` / `en.json` | Không cần thư viện |
| Font | Font Google có giấy phép OFL, có tiếng Việt; tải kèm theo web | Miễn phí. Chữ không bị lỗi khi xuất ảnh |
| Vật trang trí | Tự vẽ SVG phong cách pastel và nguồn CC0 | Không lo bản quyền; ghi nguồn trong `CREDITS.md` |
| Host | **GitHub Pages** (bạn đã dùng cho dự án trước) | Miễn phí, đã quen quy trình. Dự phòng: Cloudflare Pages |
| Quản lý code | Git + GitHub (repo mới, khi bạn cho phép) | Có lịch sử, quay lại được bản cũ |

**Không dùng:** máy chủ, database, đăng nhập, dịch vụ AI, dịch vụ trả phí.

**Vì sao dùng canvas mà không xếp các khối HTML?** Hình nền xuất ra phải *giống hệt* những gì đang thấy trên màn hình. Konva vẽ tất cả lên cùng một canvas, nên xuất ảnh chính xác. Nếu xếp khối HTML rồi chụp lại thì hay lỗi font, lỗi bóng đổ và sai kích thước.

## 4. Cấu trúc dữ liệu (thay cho thiết kế database)

MVP không có database. Mỗi bảng là **một khối dữ liệu JSON**, lưu trong IndexedDB và chính là nội dung file sao lưu.

```jsonc
{
  "version": 1,                    // phiên bản định dạng, để nâng cấp về sau
  "id": "board-…",
  "ratio": "phone",               // "phone" | "desktop"
  "boardStyle": "wood-cork",       // "wood-cork" | "white-grid"
  "background": "stripe-pastel",   // "stripe-pastel" | "check-pastel" | "plain"
  "updatedAt": "2026-12-02T10:00:00Z",
  "items": [                       // thứ tự trong mảng = thứ tự lớp (cuối = trên cùng)
    { "id": "i1", "type": "photo", "frame": "polaroid",
      "imageId": "img1", "x": 120, "y": 300, "rotation": -4, "scale": 1,
      "back": { "note": "Đà Lạt cùng hội bạn", "date": "2026-11-20" } },
    { "id": "i2", "type": "sticker", "assetId": "pin-pink",
      "x": 160, "y": 290, "rotation": 0, "scale": 0.8 },
    { "id": "i3", "type": "text", "text": "2027 ✨", "font": "hand",
      "color": "#d4789b", "x": 300, "y": 120, "rotation": 0, "scale": 1 },
    { "id": "i4", "type": "goal", "title": "Học IELTS 7.0",
      "checklist": [ { "text": "Đăng ký khóa học", "done": true },
                     { "text": "Thi thử", "done": false } ],
      "x": 400, "y": 600, "rotation": 2, "scale": 1 }
  ]
}
```

- **Cập nhật khi lập trình (Ngày 2–3):** vật ảnh có thêm `aspect` (tỉ lệ rộng/cao, để vẽ khung "Ảnh thường" ngay cả khi ảnh chưa tải xong); vật chữ có `font` (`hand` | `round`) và `color` (một trong 6 màu cố định). Dữ liệu đọc từ máy hoặc từ file sao lưu luôn được kiểm tra và làm sạch (`src/store/validate.js`): bỏ vật lạ, giới hạn số, độ dài chữ.
- **Ảnh** được lưu riêng trong IndexedDB theo `imageId`, ở dạng đã nén (cạnh dài tối đa khoảng 1600px, JPEG/WebP). Bảng chỉ lưu mã tham chiếu tới ảnh.
- **File sao lưu** gồm bảng JSON và ảnh mã hóa sẵn bên trong, chỉ một file `.json` duy nhất.
- **Tọa độ** tính theo kích thước "chuẩn" của tỷ lệ đã chọn (ví dụ điện thoại 1080×2340). Nhờ vậy màn hình to hay nhỏ đều hiện giống nhau, và xuất ảnh luôn đúng.
- **Hoàn tác:** giữ khoảng 30 bản trạng thái gần nhất trong bộ nhớ, không lưu xuống máy.
- Trường `version` giúp các đợt sau (nhiều bảng, đăng nhập) chuyển đổi được dữ liệu cũ, không làm mất bảng của người dùng.

## 5. Cấu trúc thư mục code (dự kiến)

```
CorkBoard/
├─ docs/                 PRD, kiến trúc, thiết kế
├─ code/
│  ├─ index.html
│  ├─ src/
│  │  ├─ main.js         khởi động app
│  │  ├─ screens/        start.js, editor.js, viewer.js
│  │  ├─ board/          stage.js (Konva), items/ (photo, sticker, text, goal), export.js
│  │  ├─ store/          db.js (IndexedDB), backup.js, history.js (hoàn tác)
│  │  ├─ i18n/           vi.json, en.json, index.js
│  │  └─ styles/         các file CSS
│  ├─ public/assets/     stickers/, boards/, backgrounds/, fonts/
│  ├─ CREDITS.md         nguồn + giấy phép từng vật trang trí và font
│  ├─ package.json
│  └─ README.md
├─ CLAUDE.md
└─ MEMORY.md
```

## 6. Kế hoạch 1 tuần (dự kiến)

| Ngày | Việc |
|---|---|
| 1 | Khởi tạo dự án (Git, Vite, Konva), màn hình Bắt đầu, vẽ bảng và nền |
| 2 | Thêm ảnh (nén) và vật trang trí, kéo/xoay/phóng to/xóa, hoàn tác |
| 3 | Chữ + font tiếng Việt, tự lưu IndexedDB, sao lưu/khôi phục |
| 4 | Chế độ Xem: lật polaroid, thẻ mục tiêu + tem DONE + pháo giấy |
| 5 | Xuất PNG + vùng an toàn, song ngữ, vẽ/chọn đủ 15 vật trang trí |
| 6 | Kiểm thử máy tính + điện thoại, sửa lỗi |
| 7 | Đưa lên GitHub Pages, bạn dùng thử và nghiệm thu |

## 7. Rủi ro kỹ thuật

| Rủi ro | Cách xử lý |
|---|---|
| Safari/iPhone giới hạn bộ nhớ canvas khi xuất ảnh lớn | Thử sớm vào ngày 5; nếu lỗi thì xuất theo kích thước nhỏ hơn cho iPhone |
| Safari có thể xóa dữ liệu web không dùng một thời gian | Nhắc người dùng sao lưu; xin quyền "lưu trữ bền vững" của trình duyệt |
| Font viết tay thiếu dấu tiếng Việt | Chỉ chọn font đã kiểm tra hiển thị đủ dấu |
| Thiếu vật trang trí đẹp, đồng bộ | Tự vẽ SVG đơn giản, cùng một bảng màu pastel |

## 8. Khung photobooth: các lớp vẽ và khung bằng file ảnh (bổ sung 2026-12-05)

Mỗi khung trong `src/board/booths.js` (`BOOTHS[id]`) được dựng theo thứ tự lớp (dưới → trên):

1. `draw(g, t, item)` – thân khung vẽ bằng code (giấy, hoa văn, chữ, hình trang trí). Có thể bỏ trống nếu khung dùng file ảnh.
2. Ô ảnh (`slots`) – mỗi ô là nhóm `booth-slot` cắt theo hình ô; trong ô có nền, ảnh `slot-pic`, rồi **bóng trong + viền cắt 1px** (`material.js` → `addSlotDepth`) để ảnh như được lồng vào khe giấy. Ô có `flat: true` (hoặc ô đĩa CD) không có bóng trong.
3. Lớp overlay `booth-overlay` (không nhận chạm, nên vẫn bấm / kéo được ảnh bên dưới):
   - `frameImage: 'ten-file.png'` – file PNG/SVG đặt trong `code/public/assets/frames/`, được kéo phủ đúng `t.w × t.h`. Các **lỗ trong suốt** của file phải trùng toạ độ `slots`. Khi có `frameImage`, app không vẽ bóng trong ô (file ảnh tự có bóng / viền).
   - `overlay(g, t, item)` – chi tiết vẽ đè lên ảnh (tên cũ: `over`, vẫn dùng được).

Thay thiết kế khung bằng ảnh thật: thiết kế file PNG cùng tỷ lệ `w × h` (nên xuất gấp 2–3 lần để nét), khoét lỗ trong suốt đúng vị trí ô, bỏ vào `public/assets/frames/` và thêm `frameImage` vào mẫu – **giữ nguyên id và `slots`** để bảng đã lưu vẫn mở đúng. Ghi nguồn + giấy phép file vào `CREDITS.md`.

Chất liệu dùng chung (`src/board/material.js`): `paperGrainTile()` / `addPaperGrain()` (vân giấy), `shadowedRect()` (bóng đổ 2 lớp: bóng môi trường rộng + bóng tiếp xúc sát mép), `addSlotDepth()` (bóng trong ô ảnh).
