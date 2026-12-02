# CorkBoard

Web trang trí cork board / vision board và xuất hình nền cho điện thoại, máy tính.
Chạy hoàn toàn trên trình duyệt: không có máy chủ, ảnh của người dùng không rời khỏi máy họ.

Tài liệu: `../docs/` (PRD, ARCHITECTURE, UI_DESIGN, mockup.html).

## Chạy thử trên máy
Cần Node.js 20 trở lên.

```
npm install
npm run dev      # mở http://localhost:5180
```

## Đóng gói để đưa lên mạng
```
npm run build    # kết quả nằm trong thư mục dist/
```

## Cấu trúc
- `src/main.js` – khởi động app
- `src/screens/` – các màn hình: Bắt đầu, Trang trí, Xem, Xuất
- `src/board/` – bộ vẽ bảng (Konva), các loại vật, xuất ảnh
- `src/store/` – lưu trên máy (IndexedDB), sao lưu, hoàn tác
- `src/i18n/` – song ngữ Việt / Anh
- `src/styles/` – CSS
- `public/assets/` – vật trang trí, nền, font (ghi nguồn trong `CREDITS.md`)

## Quy ước
- Tên file, biến: tiếng Anh, kiểu `camelCase`; chú thích trong code: tiếng Việt.
- Mỗi file một việc, không dồn tất cả vào một file lớn.
- Không đưa ảnh/sticker có bản quyền vào `public/assets/`.
