// Kho ảnh người dùng (đã nén). Ngày 2: chỉ trong bộ nhớ; Ngày 3 lưu xuống IndexedDB.
// Bảng chỉ lưu imageId, ảnh thật nằm ở đây.
import { newId } from './boardState.js';

const store = new Map(); // imageId -> { blob, url, el, ready }

export function putImage(blob, id = newId('img')) {
  const url = URL.createObjectURL(blob);
  const img = new Image();
  const entry = { blob, url, el: null, ready: null };
  entry.ready = new Promise((resolve, reject) => {
    img.onload = () => {
      entry.el = img;
      resolve(img);
    };
    img.onerror = reject;
  });
  img.src = url;
  store.set(id, entry);
  return id;
}

export const getImage = (id) => store.get(id);
