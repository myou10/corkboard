// Hoàn tác / làm lại: giữ tối đa 30 bản chụp danh sách vật, chỉ trong bộ nhớ.
// Cách dùng: gọi record(items) NGAY TRƯỚC khi thay đổi bảng.

const MAX = 30;
let past = [];
let future = [];

export function resetHistory() {
  past = [];
  future = [];
}

export function record(items) {
  past.push(JSON.stringify(items));
  if (past.length > MAX) past.shift();
  future = [];
}

export function undo(currentItems) {
  if (!past.length) return null;
  future.push(JSON.stringify(currentItems));
  return JSON.parse(past.pop());
}

export function redo(currentItems) {
  if (!future.length) return null;
  past.push(JSON.stringify(currentItems));
  return JSON.parse(future.pop());
}

export const canUndo = () => past.length > 0;
export const canRedo = () => future.length > 0;
