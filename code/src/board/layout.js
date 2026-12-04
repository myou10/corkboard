// Đổi cỡ bảng (điện thoại ↔ máy tính) và đặt vật theo tỉ lệ mặt bảng.
// Vị trí vật được tính theo tỉ lệ trong mặt bảng (0–1) rồi đặt sang mặt bảng của cỡ mới.
// Cỡ vật nhân với căn bậc 2 tỉ lệ diện tích 2 mặt bảng → đổi qua rồi đổi lại thì về gần như cũ.
import { RATIOS, boardRects } from './styles.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/** Chuyển danh sách vật của bảng sang tỷ lệ mới (trả về mảng mới, không sửa mảng cũ). */
export function convertItems(board, toRatio) {
  const from = boardRects(board).surface;
  const to = boardRects(board, toRatio).surface;
  const size = RATIOS[toRatio];
  const k = Math.sqrt((to.width * to.height) / (from.width * from.height));
  return board.items.map((it) => ({
    ...it,
    x: Math.round(clamp(to.x + ((it.x - from.x) / from.width) * to.width, 0, size.width)),
    y: Math.round(clamp(to.y + ((it.y - from.y) / from.height) * to.height, 0, size.height)),
    scale: Math.round(clamp((it.scale ?? 1) * k, 0.25, 4) * 1000) / 1000,
  }));
}

/** Vị trí [u, v] (tỉ lệ 0–1 trong mặt bảng) → tọa độ chuẩn của bảng. */
export function placeOnSurface(board, u, v) {
  const s = boardRects(board).surface;
  return { x: Math.round(s.x + u * s.width), y: Math.round(s.y + v * s.height) };
}
