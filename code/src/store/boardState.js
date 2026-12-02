// Bảng đang mở (theo cấu trúc dữ liệu ở ARCHITECTURE.md mục 4).
// Ngày 1: chỉ giữ trong bộ nhớ. Ngày 3 sẽ tự lưu xuống IndexedDB.

let current = null;

export function newBoard({ ratio, boardStyle, background }) {
  current = {
    version: 1,
    id: `board-${Date.now().toString(36)}`,
    ratio,
    boardStyle,
    background,
    updatedAt: new Date().toISOString(),
    items: [],
  };
  return current;
}

export const getBoard = () => current;
