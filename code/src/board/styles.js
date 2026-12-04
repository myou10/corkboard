// Danh sách tỷ lệ, kiểu bảng, nền dùng trong MVP (PRD mục A1–A3).
// Tọa độ tính theo kích thước "chuẩn" của tỷ lệ; màn hình chỉ co lại khi hiển thị.

export const RATIOS = {
  phone: { width: 1080, height: 2340 },
  desktop: { width: 1920, height: 1080 },
};

// Vị trí bảng bần trên hình nền, theo tỉ lệ 0–1 của chiều rộng/cao.
export const BOARD_AREA = {
  phone: { x: 0.05, y: 0.2, w: 0.9, h: 0.62 },
  desktop: { x: 0.05, y: 0.07, w: 0.9, h: 0.84 },
};

export const BOARD_STYLES = ['wood-cork', 'white-grid'];
export const BACKGROUNDS = ['stripe-pastel', 'check-pastel', 'plain'];

// Màu gợi ý cho nền trơn (người dùng vẫn chọn được màu bất kỳ)
export const BG_COLORS = ['#fbeff2', '#fde2e4', '#fff1e6', '#fff8dc', '#e8f5e9', '#e0f2f1', '#e3f2fd', '#ede7f6', '#f5f5f5', '#ffffff', '#3b3a4a', '#1f2a44'];
export const DEFAULT_BG_COLOR = BG_COLORS[0];

// Màu viền khung bảng (khung tranh có gờ). '' = viền mặc định của kiểu bảng (gỗ / trắng).
export const FRAME_COLORS = ['#f4b8c8', '#ffffff', '#f3e6d3', '#e8c766', '#b8dcc6', '#a9cdec', '#d9c2f0', '#8a5a3c', '#3b3a4a', '#1c1c1c'];

export const DEFAULT_SETUP = { ratio: 'phone', boardStyle: 'wood-cork', background: 'stripe-pastel', bgColor: DEFAULT_BG_COLOR, frameColor: '' };
