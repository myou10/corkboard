// Kho ảnh người dùng (đã nén). Bảng chỉ lưu imageId, ảnh thật nằm ở đây
// và được lưu xuống IndexedDB (db.js) để mở lại sau.
import { newId } from './boardState.js';
import { saveImageBlob } from './db.js';

const store = new Map(); // imageId -> { blob, url, el, ready }

/**
 * Đưa ảnh vào kho. persist = true: lưu luôn xuống máy.
 * Trả về imageId; nếu lưu xuống máy lỗi (vd. hết chỗ) thì promise `saved` báo lỗi.
 */
export function putImage(blob, { id = newId('img'), persist = true } = {}) {
  const url = URL.createObjectURL(blob);
  const img = new Image();
  const entry = { blob, url, el: null, ready: null, saved: Promise.resolve() };
  entry.ready = new Promise((resolve, reject) => {
    img.onload = () => {
      entry.el = img;
      resolve(img);
    };
    img.onerror = reject;
  });
  img.src = url;
  if (persist) entry.saved = saveImageBlob(id, blob);
  store.set(id, entry);
  return id;
}

export const getImage = (id) => store.get(id);

export function clearImages() {
  store.forEach((e) => URL.revokeObjectURL(e.url));
  store.clear();
}
