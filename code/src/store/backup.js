// Sao lưu / khôi phục bảng bằng một file .json duy nhất (bảng + ảnh mã hóa bên trong).
import { getImage, putImage } from './images.js';
import { cleanBoard } from './validate.js';

const APP = 'corkboard';
const MAX_FILE = 200 * 1024 * 1024; // 200MB

const blobToDataUrl = (blob) =>
  new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });

async function dataUrlToBlob(url) {
  if (typeof url !== 'string' || !/^data:image\/(jpeg|png|webp);base64,/.test(url)) throw new Error('bad-image');
  return (await fetch(url)).blob();
}

/** Tải file sao lưu về máy người dùng. */
export async function downloadBackup(board) {
  const images = {};
  for (const item of board.items) {
    if (item.type === 'photo' && !images[item.imageId]) {
      const entry = getImage(item.imageId);
      if (entry) images[item.imageId] = await blobToDataUrl(entry.blob);
    }
  }
  const data = { app: APP, format: 1, exportedAt: new Date().toISOString(), board, images };
  const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `corkboard-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  localStorage.setItem('cb-last-backup', String(Date.now()));
}

/**
 * Đọc file sao lưu. Trả về bảng đã làm sạch; ảnh được đưa vào kho và lưu xuống máy.
 * Ném lỗi 'bad-file' nếu file không phải bản sao lưu CorkBoard hợp lệ.
 */
export async function readBackup(file) {
  if (file.size > MAX_FILE) throw new Error('bad-file');
  let data;
  try {
    data = JSON.parse(await file.text());
  } catch {
    throw new Error('bad-file');
  }
  if (data?.app !== APP || data.format !== 1) throw new Error('bad-file');
  const board = cleanBoard(data.board);
  if (!board) throw new Error('bad-file');

  const images = data.images && typeof data.images === 'object' ? data.images : {};
  const saves = [];
  const kept = [];
  for (const item of board.items) {
    if (item.type !== 'photo') {
      kept.push(item);
      continue;
    }
    try {
      if (!getImage(item.imageId)) {
        const blob = await dataUrlToBlob(images[item.imageId]);
        putImage(blob, { id: item.imageId });
        saves.push(getImage(item.imageId).saved);
      }
      kept.push(item);
    } catch {
      /* ảnh thiếu / hỏng → bỏ vật ảnh đó */
    }
  }
  await Promise.all(saves);
  board.items = kept;
  return board;
}
