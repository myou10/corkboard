// Tự lưu bảng xuống máy mỗi khi có thay đổi (chờ 0,6 giây cho gộp nhiều thay đổi liên tiếp).
// Báo kết quả qua sự kiện trên window: 'cb:saved' hoặc 'cb:save-error' (detail = lỗi).
import { onBoardChange } from './boardState.js';
import { saveBoard, askPersistentStorage } from './db.js';

let timer = null;
let askedPersist = false;

async function flush(board) {
  try {
    await saveBoard(JSON.parse(JSON.stringify(board)));
    window.dispatchEvent(new CustomEvent('cb:saved'));
    if (!askedPersist) {
      askedPersist = true;
      askPersistentStorage();
    }
  } catch (err) {
    window.dispatchEvent(new CustomEvent('cb:save-error', { detail: err }));
  }
}

export function startAutosave() {
  onBoardChange((board) => {
    clearTimeout(timer);
    timer = setTimeout(() => flush(board), 600);
  });
}
