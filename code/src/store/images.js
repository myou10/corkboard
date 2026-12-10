// Kho ảnh người dùng (đã nén). Bảng chỉ lưu imageId, ảnh thật nằm ở đây
// và được lưu xuống IndexedDB (db.js) để mở lại sau.
import { newId } from './boardState.js';
import { saveImageBlob } from './db.js';
import { decodeGif, addAnimSource, removeAnimSource } from '../board/anim.js';

const GIF_MAX_SIDE = 480; // khung hình GIF được thu nhỏ để đỡ tốn bộ nhớ

const store = new Map(); // imageId -> { blob, url, el, ready }

/**
 * Đưa ảnh vào kho. persist = true: lưu luôn xuống máy.
 * Trả về imageId; nếu lưu xuống máy lỗi (vd. hết chỗ) thì promise `saved` báo lỗi.
 */
export function putImage(blob, { id = newId('img'), persist = true } = {}) {
  const url = URL.createObjectURL(blob);
  const entry = { blob, url, el: null, anim: null, ready: null, saved: Promise.resolve() };
  const loadStill = () =>
    new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = url;
    });
  // GIF động → canvas tự chuyển khung (board/anim.js); GIF 1 khung hoặc lỗi giải mã → ảnh tĩnh
  const load =
    blob.type === 'image/gif'
      ? blob.arrayBuffer()
          .then((buf) => decodeGif(buf, GIF_MAX_SIDE))
          .catch(() => null)
          .then((anim) => {
            if (!anim) return loadStill();
            entry.anim = anim;
            addAnimSource(anim);
            return anim.canvas;
          })
      : loadStill();
  entry.ready = load.then((el) => {
    entry.el = el;
    return el;
  });
  if (persist) entry.saved = saveImageBlob(id, blob);
  store.set(id, entry);
  return id;
}

export const getImage = (id) => store.get(id);

/** Bỏ các ảnh chỉ dùng tạm (bảng được gửi đã đóng) khỏi bộ nhớ – không xóa gì trên máy. */
export function dropImages(ids) {
  for (const id of ids) {
    const e = store.get(id);
    if (!e) continue;
    URL.revokeObjectURL(e.url);
    if (e.anim) removeAnimSource(e.anim);
    store.delete(id);
  }
}

export function clearImages() {
  store.forEach((e) => {
    URL.revokeObjectURL(e.url);
    if (e.anim) removeAnimSource(e.anim);
  });
  store.clear();
}
