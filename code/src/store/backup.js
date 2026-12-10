// Sao lưu / khôi phục bảng bằng một file .json duy nhất (bảng + ảnh mã hóa bên trong).
import { getImage, putImage } from './images.js';
import { cleanBoard } from './validate.js';
import { itemImageIds } from '../board/items.js';
import { downloadBlob, today } from '../utils/download.js';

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
  if (typeof url !== 'string' || !/^data:image\/(jpeg|png|webp|gif);base64,/.test(url)) throw new Error('bad-image');
  return (await fetch(url)).blob();
}

/** Tải file sao lưu về máy người dùng. */
export async function downloadBackup(board) {
  const images = {};
  for (const id of board.items.flatMap(itemImageIds)) {
    if (images[id]) continue;
    const entry = getImage(id);
    if (entry) images[id] = await blobToDataUrl(entry.blob);
  }
  const data = { app: APP, format: 1, exportedAt: new Date().toISOString(), board, images };
  const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
  downloadBlob(blob, `corkboard-${today()}.json`);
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
  const load = async (id) => {
    try {
      if (!getImage(id)) {
        const blob = await dataUrlToBlob(images[id]);
        putImage(blob, { id });
        saves.push(getImage(id).saved);
      }
      return true;
    } catch {
      return false; // ảnh thiếu / hỏng
    }
  };
  for (const item of board.items) {
    if (item.type === 'photo') {
      if (await load(item.imageId)) {
        if (item.cutout?.orig && !(await load(item.cutout.orig))) delete item.cutout.orig; // ảnh gốc của ảnh tách nền
        kept.push(item);
      } // ảnh hỏng → bỏ vật ảnh đó
    } else if (item.type === 'booth') {
      for (let i = 0; i < item.slots.length; i++) if (item.slots[i] && !(await load(item.slots[i]))) item.slots[i] = null;
      kept.push(item);
    } else kept.push(item);
  }
  await Promise.all(saves);
  board.items = kept;
  return board;
}
