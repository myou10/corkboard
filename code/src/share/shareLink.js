// Gọi máy chủ chia sẻ: tạo link, đọc bảng từ link, xóa link. Danh sách link đã tạo giữ trên máy
// (localStorage) kèm "chìa khóa xóa" – chỉ máy tạo link mới xóa được link đó.
import { SHARE_API, SHARE_MAX_BYTES } from './config.js';
import { boardFileBlob } from '../store/backup.js';

const LIST_KEY = 'cb-share-links';
const UPLOAD_TIMEOUT = 90_000; // mạng điện thoại yếu + bảng vài MB
const READ_TIMEOUT = 30_000;
export const LINK_RE = /^#s=([A-Za-z0-9_-]{22})$/;

/** Gọi máy chủ có hạn chờ; lỗi mạng / hết giờ → Error('network'). */
async function call(path, init, timeout) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeout);
  try {
    return await fetch(`${SHARE_API}${path}`, { ...init, signal: ctrl.signal });
  } catch {
    throw new Error('network');
  } finally {
    clearTimeout(timer);
  }
}

export const linkUrl = (id) => `${location.origin}${location.pathname}#s=${id}`;

/** Link còn hạn mà máy này đã tạo (mới nhất trước); tự bỏ link đã hết hạn. */
export function listLinks() {
  let list = [];
  try {
    list = JSON.parse(localStorage.getItem(LIST_KEY) || '[]');
  } catch {
    list = [];
  }
  const alive = (Array.isArray(list) ? list : []).filter((l) => l && typeof l.id === 'string' && Date.parse(l.expiresAt) > Date.now());
  if (alive.length !== list.length) localStorage.setItem(LIST_KEY, JSON.stringify(alive));
  return alive.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

const saveList = (list) => localStorage.setItem(LIST_KEY, JSON.stringify(list));

/** Tải bảng lên, trả về { id, url, expiresAt }. Lỗi: 'too-large' | 'rate-limited' | 'network' | 'server'. */
export async function createShareLink(board) {
  const blob = await boardFileBlob(board);
  if (blob.size > SHARE_MAX_BYTES) throw new Error('too-large');
  const res = await call('/s', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: blob }, UPLOAD_TIMEOUT);
  if (res.status === 413) throw new Error('too-large');
  if (res.status === 429) throw new Error('rate-limited');
  if (!res.ok) throw new Error('server');
  const { id, deleteKey, expiresAt } = await res.json();
  saveList([{ id, deleteKey, expiresAt, createdAt: new Date().toISOString() }, ...listLinks()]);
  return { id, url: linkUrl(id), expiresAt };
}

/** Xóa link (trên máy chủ + khỏi danh sách). */
export async function deleteShareLink(id) {
  const link = listLinks().find((l) => l.id === id);
  if (!link) return;
  const res = await call(`/s/${id}`, { method: 'DELETE', headers: { 'X-Delete-Key': link.deleteKey } }, READ_TIMEOUT);
  if (!res.ok && res.status !== 404) throw new Error('server');
  saveList(listLinks().filter((l) => l.id !== id));
}

/** Đọc file bảng từ link. Lỗi: 'gone' (hết hạn / đã xóa / sai mã) | 'network' | 'server'. */
export async function fetchSharedBoard(id) {
  const res = await call(`/s/${id}`, { method: 'GET' }, READ_TIMEOUT);
  if (res.status === 404 || res.status === 410) throw new Error('gone');
  if (!res.ok) throw new Error('server');
  return res.blob();
}
