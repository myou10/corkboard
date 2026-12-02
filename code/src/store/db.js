// Lưu trên máy người dùng bằng IndexedDB (qua thư viện idb-keyval).
// - Kho "board": bảng đang mở (JSON)
// - Kho "images": ảnh đã nén (Blob), khóa = imageId
import { createStore, get, set, del, keys } from 'idb-keyval';

const boardStore = createStore('corkboard', 'board');
const imageStore = createStore('corkboard-images', 'images');

export const loadBoard = () => get('current', boardStore);
export const saveBoard = (board) => set('current', board, boardStore);

export const loadImageBlob = (id) => get(id, imageStore);
export const saveImageBlob = (id, blob) => set(id, blob, imageStore);

/** Xóa ảnh không còn vật nào dùng (chạy lúc mở web). */
export async function removeUnusedImages(usedIds) {
  const used = new Set(usedIds);
  const all = await keys(imageStore);
  await Promise.all(all.filter((k) => !used.has(k)).map((k) => del(k, imageStore)));
}

/** Xin trình duyệt giữ dữ liệu lâu dài (giảm nguy cơ bị tự xóa). Không bắt buộc. */
export async function askPersistentStorage() {
  try {
    if (navigator.storage?.persist && !(await navigator.storage.persisted())) {
      await navigator.storage.persist();
    }
  } catch {
    /* trình duyệt không hỗ trợ – bỏ qua */
  }
}

export const isQuotaError = (err) =>
  err && (err.name === 'QuotaExceededError' || /quota/i.test(String(err.message)));
