// Hoàn tác / làm lại: giữ tối đa 30 bản chụp, chỉ trong bộ nhớ.
// Mỗi bản chụp gồm danh sách vật + "diện mạo" bảng (kiểu bảng, viền, nền, rèm, bóng nắng)
// → hoàn tác được cả lần đổi nền / rèm / nắng và lần chọn mẫu.
// Cách dùng: gọi record({ items, look }) NGAY TRƯỚC khi thay đổi bảng.

const MAX = 30;
let past = [];
let future = [];

export function resetHistory() {
  past = [];
  future = [];
}

export function record(snap) {
  past.push(JSON.stringify(snap));
  if (past.length > MAX) past.shift();
  future = [];
}

/** Trả về bản chụp { items, look } trước đó (hoặc null). current: bản chụp hiện tại. */
export function undo(current) {
  if (!past.length) return null;
  future.push(JSON.stringify(current));
  return JSON.parse(past.pop());
}

export function redo(current) {
  if (!future.length) return null;
  past.push(JSON.stringify(current));
  return JSON.parse(future.pop());
}

export const canUndo = () => past.length > 0;
export const canRedo = () => future.length > 0;
