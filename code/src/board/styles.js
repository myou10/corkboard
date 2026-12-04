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

/** Độ dày viền khung: viền màu (khung có gờ) 40, gỗ 34, trắng 26. */
export const frameWidth = (board) => (board.frameColor ? 40 : board.boardStyle === 'wood-cork' ? 34 : 26);

/** Vùng khung bảng và mặt bảng (tọa độ chuẩn) của một bảng ở tỷ lệ cho trước. */
export function boardRects(board, ratio = board.ratio) {
  const size = RATIOS[ratio];
  const a = BOARD_AREA[ratio];
  const outer = { x: size.width * a.x, y: size.height * a.y, width: size.width * a.w, height: size.height * a.h };
  const f = frameWidth(board);
  return { outer, frame: f, surface: { x: outer.x + f, y: outer.y + f, width: outer.width - f * 2, height: outer.height - f * 2 } };
}
export const BACKGROUNDS = ['stripe-pastel', 'check-pastel', 'plain'];

// Màu gợi ý cho nền trơn (người dùng vẫn chọn được màu bất kỳ)
export const BG_COLORS = ['#fbeff2', '#fde2e4', '#fff1e6', '#fff8dc', '#e8f5e9', '#e0f2f1', '#e3f2fd', '#ede7f6', '#f5f5f5', '#ffffff', '#3b3a4a', '#1f2a44'];
export const DEFAULT_BG_COLOR = BG_COLORS[0];

// Màu kẻ cho nền caro (đậm hơn nền trơn vì vẽ mờ 55% trên nền kem)
export const CHECK_COLORS = ['#f6d3dc', '#f4a6bd', '#e8697d', '#c8303d', '#f7c59f', '#e8c766', '#b8dcc6', '#6fbf95', '#a9cdec', '#5b8fd6', '#d9c2f0', '#9a7fd1', '#c9b8a6', '#3b3a4a'];
export const DEFAULT_CHECK_COLOR = CHECK_COLORS[0];
/** Nền xem trước (CSS) của nền caro theo màu. */
export const checkPreviewCss = (c) => `repeating-linear-gradient(0deg, ${c}b3 0 7px, transparent 7px 14px), repeating-linear-gradient(90deg, ${c}b3 0 7px, transparent 7px 14px), #fff`;

// Màu viền khung bảng (khung tranh có gờ). '' = viền mặc định của kiểu bảng (gỗ / trắng).
export const FRAME_COLORS = ['#f4b8c8', '#ffffff', '#f3e6d3', '#e8c766', '#b8dcc6', '#a9cdec', '#d9c2f0', '#8a5a3c', '#3b3a4a', '#1c1c1c'];

export const DEFAULT_SETUP = { ratio: 'phone', boardStyle: 'wood-cork', background: 'stripe-pastel', bgColor: DEFAULT_BG_COLOR, checkColor: DEFAULT_CHECK_COLOR, frameColor: '' };
