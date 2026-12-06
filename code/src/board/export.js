// Xuất bảng thành ảnh PNG đúng kích thước hình nền.
// Vẽ lại bảng trên một khung Konva ẩn ở kích thước chuẩn → ảnh xuất không dính
// khung chọn, ảnh đang lật hay lớp "vùng an toàn".
import { createBoardStage } from './stage.js';
import { stageToCanvas } from './sunlight.js';
import { buildItemNode, itemImageIds } from './items.js';
import { getImage } from '../store/images.js';
import { getStickerImage, getSticker } from './stickers.js';
import { preloadBoothDecos } from './booths.js';
import { loadFontsFor } from './fonts.js';

/** Kích thước hình nền cho từng tỷ lệ (PRD mục "Kích thước xuất"). */
export const EXPORT_SIZES = {
  phone: [
    { w: 1080, h: 2340, label: '1080 × 2340' },
    { w: 1170, h: 2532, label: '1170 × 2532 (iPhone)' },
  ],
  desktop: [
    { w: 1920, h: 1080, label: '1920 × 1080 (Full HD)' },
    { w: 2560, h: 1440, label: '2560 × 1440 (2K)' },
  ],
};

/**
 * Vùng an toàn (tỉ lệ 0–1 của ảnh): nơi đồng hồ, biểu tượng hệ thống thường che mất.
 * Chỉ để xem trước – không vẽ vào ảnh xuất. Điện thoại có 2 kiểu: màn hình khóa / màn hình chính.
 */
export const SAFE_ZONES = {
  phone: {
    lock: [
      { key: 'status', x: 0, y: 0, w: 1, h: 0.055 },
      { key: 'clock', x: 0.1, y: 0.075, w: 0.8, h: 0.17 },
      { key: 'lockButtons', x: 0, y: 0.885, w: 1, h: 0.115 },
    ],
    home: [
      { key: 'status', x: 0, y: 0, w: 1, h: 0.055 },
      { key: 'apps', x: 0.05, y: 0.075, w: 0.9, h: 0.68 },
      { key: 'dock', x: 0.04, y: 0.855, w: 0.92, h: 0.11 },
    ],
  },
  desktop: {
    desktop: [
      { key: 'icons', x: 0, y: 0, w: 0.07, h: 0.93 },
      { key: 'taskbar', x: 0, y: 0.93, w: 1, h: 0.07 },
    ],
  },
};

/**
 * Bảng có ảnh động không (sticker nhóm 'anim', hoặc ảnh GIF nhiều khung – kể cả ảnh trong ô photobooth).
 * PNG chỉ giữ 1 khung hình tĩnh. GIF chỉ có 1 khung không tính.
 */
export async function boardHasMotion(board) {
  if (board.items.some((i) => i.type === 'sticker' && getSticker(i.assetId)?.cat === 'anim')) return true;
  const entries = board.items.flatMap((i) => itemImageIds(i)).map(getImage).filter(Boolean);
  await Promise.all(entries.map((e) => e.ready?.catch(() => {})));
  return entries.some((e) => !!e.anim);
}

/** Chờ mọi ảnh / sticker trên bảng tải xong (ảnh lỗi thì bỏ qua). */
async function waitForAssets(board) {
  const waits = [];
  for (const item of board.items) {
    const entries = item.type === 'sticker' ? [getStickerImage(item.assetId, item.tint)] : itemImageIds(item).map(getImage);
    for (const entry of entries) if (entry && !entry.el) waits.push(entry.ready.catch(() => {}));
  }
  if (board.items.some((i) => i.type === 'booth')) waits.push(preloadBoothDecos());
  waits.push(loadFontsFor(board.items)); // font của chữ trên bảng (chỉ font đang dùng)
  await Promise.all(waits);
}

/**
 * Vẽ bảng ra canvas kích thước target {w,h}.
 * preview: true → ảnh xem trước, không cần đúng từng điểm ảnh.
 */
export async function renderBoardCanvas(board, target, { labels, preview = false } = {}) {
  await waitForAssets(board);
  const host = document.createElement('div'); // không gắn vào trang → không bị co lại
  const view = createBoardStage(host, board, { animate: false });
  try {
    for (const item of board.items) view.layerFor(item).add(buildItemNode(item, { labels, draggable: false }));
    view.stage.draw();
    const { size } = view;
    const ratio = target.w / size.width;
    const raw = stageToCanvas(view.stage, ratio);
    if (preview || (raw.width === target.w && raw.height === target.h)) return raw;
    // Tỷ lệ hơi lệch (vd. 1170×2535 → 1170×2532): cắt đều trên dưới / hai bên
    const out = document.createElement('canvas');
    out.width = target.w;
    out.height = target.h;
    const k = Math.max(target.w / raw.width, target.h / raw.height);
    const dw = raw.width * k;
    const dh = raw.height * k;
    out.getContext('2d').drawImage(raw, (target.w - dw) / 2, (target.h - dh) / 2, dw, dh);
    raw.width = raw.height = 0; // trả bộ nhớ sớm (quan trọng trên iPhone)
    return out;
  } finally {
    view.destroy();
  }
}

/** Canvas → Blob PNG; báo lỗi nếu trình duyệt không tạo được (thường do thiếu bộ nhớ). */
export const canvasToPng = (canvas) =>
  new Promise((resolve, reject) => {
    try {
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('png-failed'))), 'image/png');
    } catch (err) {
      reject(err);
    }
  });
