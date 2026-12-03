// Dựng hình Konva cho từng loại vật trên bảng.
// Mỗi vật là một Konva.Group, tâm nhóm = (item.x, item.y) để xoay quanh tâm.
// Loại vật: photo (có mặt trước/mặt sau), sticker, text, goal (thẻ mục tiêu).
import Konva from 'konva';
import { getImage } from '../store/images.js';
import { getSticker, getStickerImage } from './stickers.js';

export const PHOTO = {
  polaroidW: 360,
  pad: 20,
  bottom: 84,
  plainLong: 380, // cạnh dài của ảnh thường / ảnh trong polaroid vừa ảnh
};

/** Các kiểu khung: polaroid (ô vuông, cắt ảnh), fit (polaroid theo đúng tỷ lệ ảnh, không cắt), plain. */
export const FRAMES = ['polaroid', 'fit', 'plain'];

export const FONTS = {
  hand: { family: 'Patrick Hand', style: 'normal', size: 96 },
  round: { family: 'Quicksand', style: 'bold', size: 80 },
};
export const TEXT_COLORS = ['#5b4a4f', '#d4789b', '#6ea882', '#8f7dc9', '#a0714f', '#ffffff'];

const INK = '#5b4a4f';
const PINK = '#d4789b';
const STAMP = '#d04a74';

const SOFT_SHADOW = {
  shadowColor: '#3d2f33',
  shadowBlur: 14,
  shadowOffsetY: 6,
  shadowOpacity: 0.28,
};

/** Gắn ảnh vào Konva.Image ngay nếu đã tải, nếu chưa thì chờ tải xong. */
function attachImage(node, entry, onReady) {
  if (!entry) return;
  if (entry.el) {
    node.image(entry.el);
    onReady?.(entry.el);
  } else {
    entry.ready
      .then((el) => {
        node.image(el);
        onReady?.(el);
        node.getLayer()?.batchDraw();
      })
      .catch(() => {});
  }
}

/** Cắt ảnh cho vừa khung (giống object-fit: cover). */
function coverCrop(img, boxW, boxH) {
  const k = Math.max(boxW / img.width, boxH / img.height);
  const cw = boxW / k;
  const ch = boxH / k;
  return { x: (img.width - cw) / 2, y: (img.height - ch) / 2, width: cw, height: ch };
}

// ---------- Ảnh ----------
function photoSize(item) {
  if (item.frame === 'polaroid') {
    const inner = PHOTO.polaroidW - PHOTO.pad * 2;
    return { w: PHOTO.polaroidW, h: PHOTO.pad + inner + PHOTO.bottom, innerW: inner, innerH: inner, bottom: PHOTO.bottom };
  }
  const a = item.aspect || 1;
  const box = a >= 1
    ? { w: PHOTO.plainLong, h: Math.round(PHOTO.plainLong / a) }
    : { w: Math.round(PHOTO.plainLong * a), h: PHOTO.plainLong };
  if (item.frame === 'fit') {
    // viền trắng quanh toàn bộ ảnh; mép dưới dày theo bề ngang (ảnh dải photobooth hẹp → mép mỏng hơn)
    const bottom = Math.round(Math.min(PHOTO.bottom, Math.max(44, box.w * 0.26)));
    return { w: box.w + PHOTO.pad * 2, h: PHOTO.pad + box.h + bottom, innerW: box.w, innerH: box.h, bottom };
  }
  return box;
}

function photoFront(item, size) {
  const { w, h } = size;
  const front = new Konva.Group({ name: 'front' });
  const entry = getImage(item.imageId);
  if (item.frame === 'polaroid' || item.frame === 'fit') {
    const { innerW, innerH } = size;
    front.add(new Konva.Rect({ width: w, height: h, fill: '#fff', cornerRadius: 3, ...SOFT_SHADOW }));
    front.add(new Konva.Rect({ x: PHOTO.pad, y: PHOTO.pad, width: innerW, height: innerH, fill: '#efe6e1' }));
    const pic = new Konva.Image({ x: PHOTO.pad, y: PHOTO.pad, width: innerW, height: innerH });
    front.add(pic);
    attachImage(pic, entry, (el) => pic.crop(coverCrop(el, innerW, innerH)));
  } else {
    front.add(new Konva.Rect({ width: w, height: h, fill: '#efe6e1', ...SOFT_SHADOW }));
    const pic = new Konva.Image({ width: w, height: h });
    front.add(pic);
    attachImage(pic, entry);
  }
  return front;
}

/** Mặt sau ảnh: giấy kẻ dòng, ghi chú viết tay và ngày (ẩn cho tới khi lật). */
function photoBack(item, w, h, emptyText) {
  const back = new Konva.Group({ name: 'back', visible: false });
  back.add(new Konva.Rect({ width: w, height: h, fill: '#fffdf6', cornerRadius: 3, ...SOFT_SHADOW }));
  const gap = 40;
  for (let y = 70; y < h - 20; y += gap) {
    back.add(new Konva.Line({ points: [18, y, w - 18, y], stroke: '#f2d9e0', strokeWidth: 2 }));
  }
  const note = item.back?.note?.trim();
  const pad = 26;
  back.add(new Konva.Text({
    x: pad, y: 34, width: w - pad * 2, height: h - 34 - 60,
    text: note || emptyText || '',
    fontFamily: 'Patrick Hand', fontSize: note ? 34 : 26, lineHeight: 40 / (note ? 34 : 26),
    fill: note ? INK : '#b9a9ae', wrap: 'word', ellipsis: true,
  }));
  if (item.back?.date) {
    const [yy, mm, dd] = item.back.date.split('-');
    back.add(new Konva.Text({
      x: pad, y: h - 50, width: w - pad * 2, align: 'right',
      text: dd && mm ? `${dd}/${mm}/${yy}` : item.back.date,
      fontFamily: 'Patrick Hand', fontSize: 26, fill: PINK,
    }));
  }
  return back;
}

// ---------- Sticker ----------
function buildSticker(group, item) {
  const s = getSticker(item.assetId);
  const w = s?.w || 100;
  const h = s?.h || 100;
  const pic = new Konva.Image({
    width: w, height: h,
    shadowColor: '#3d2f33', shadowBlur: 6, shadowOffsetY: 3, shadowOpacity: 0.22,
  });
  group.add(pic);
  attachImage(pic, getStickerImage(item.assetId));
  return { w, h };
}

// ---------- Chữ ----------
function buildText(group, item) {
  const f = FONTS[item.font] || FONTS.hand;
  const isLight = (item.color || '').toLowerCase() === '#ffffff';
  const node = new Konva.Text({
    text: item.text || ' ',
    fontFamily: f.family, fontStyle: f.style, fontSize: f.size, lineHeight: 1.15,
    align: 'center', fill: item.color || INK, padding: 8,
    // chữ trắng cần bóng nhẹ để đọc được trên nền sáng
    shadowColor: '#3d2f33', shadowBlur: isLight ? 8 : 0, shadowOpacity: isLight ? 0.45 : 0, shadowOffsetY: isLight ? 2 : 0,
  });
  group.add(node);
  return { w: node.width(), h: node.height() };
}

// ---------- Thẻ mục tiêu ----------
export const GOAL = { w: 480, pad: 28, box: 34, rowGap: 14 };

export const isGoalComplete = (item) =>
  item.checklist?.length > 0 && item.checklist.every((r) => r.done);

/** Tem DONE (tách riêng để màn Xem có thể làm hiệu ứng đóng tem). */
function makeStamp(w, label) {
  const stamp = new Konva.Group({ name: 'stamp', x: w - 70, y: 10, rotation: 14 });
  const text = new Konva.Text({ text: label, fontFamily: 'Quicksand', fontStyle: 'bold', fontSize: 40, fill: STAMP, padding: 10 });
  stamp.add(new Konva.Rect({
    width: text.width(), height: text.height(), cornerRadius: 12,
    stroke: STAMP, strokeWidth: 6, fill: 'rgba(255,255,255,0.82)',
  }));
  stamp.add(text);
  stamp.offset({ x: text.width() / 2, y: text.height() / 2 });
  return stamp;
}

function buildGoal(group, item, labels) {
  const { w, pad, box, rowGap } = GOAL;
  const card = new Konva.Rect({ width: w, height: 100, fill: '#fff', cornerRadius: 22, ...SOFT_SHADOW });
  group.add(card);

  const title = new Konva.Text({
    x: pad, y: pad, width: w - pad * 2,
    text: `🎯 ${item.title || labels.goalUntitled}`,
    fontFamily: 'Patrick Hand', fontSize: 48, lineHeight: 1.1, fill: '#a86b80', wrap: 'word',
  });
  group.add(title);

  let y = pad + title.height() + 16;
  (item.checklist || []).forEach((row, index) => {
    const r = new Konva.Group({ name: 'goal-row', y });
    r.setAttr('rowIndex', index);
    const label = new Konva.Text({
      x: pad + box + 16, width: w - pad * 2 - box - 16,
      text: row.text || '…',
      fontFamily: 'Quicksand', fontStyle: 'bold', fontSize: 30, lineHeight: 1.2,
      fill: INK, opacity: row.done ? 0.5 : 1, textDecoration: row.done ? 'line-through' : '', wrap: 'word',
    });
    const rowH = Math.max(box, label.height());
    // vùng chạm cả dòng (trong suốt) – dễ bấm trên điện thoại
    r.add(new Konva.Rect({ x: pad - 8, y: -rowGap / 2, width: w - pad * 2 + 16, height: rowH + rowGap, fill: 'rgba(0,0,0,0)' }));
    r.add(new Konva.Rect({
      x: pad, y: (rowH - box) / 2, width: box, height: box, cornerRadius: 8,
      stroke: row.done ? PINK : '#cdb9bf', strokeWidth: 3, fill: row.done ? PINK : '#fff',
    }));
    if (row.done) {
      r.add(new Konva.Text({ x: pad, y: (rowH - box) / 2 + 2, width: box, align: 'center', text: '✓', fontSize: 26, fontStyle: 'bold', fill: '#fff' }));
    }
    r.add(label);
    group.add(r);
    y += rowH + rowGap;
  });
  if (!item.checklist?.length) {
    const hint = new Konva.Text({ x: pad, y, width: w - pad * 2, text: labels.goalEmpty, fontFamily: 'Quicksand', fontSize: 26, fill: '#b9a9ae', wrap: 'word' });
    group.add(hint);
    y += hint.height() + rowGap;
  }
  const h = y + pad - rowGap / 2;
  card.height(h);

  const stamp = makeStamp(w, labels.done);
  stamp.visible(isGoalComplete(item));
  group.add(stamp);
  return { w, h };
}

const DEFAULT_LABELS = { goalUntitled: 'Mục tiêu', goalEmpty: '', done: 'DONE ✓', noteEmpty: '' };

/**
 * Dựng một vật. labels: chữ theo ngôn ngữ (tên mục tiêu mặc định, chữ DONE, ghi chú trống…).
 * draggable: false ở chế độ Xem.
 */
export function buildItemNode(item, { labels = DEFAULT_LABELS, draggable = true } = {}) {
  const group = new Konva.Group({
    id: item.id,
    name: 'item',
    x: item.x,
    y: item.y,
    rotation: item.rotation || 0,
    scaleX: item.scale || 1,
    scaleY: item.scale || 1,
    draggable,
  });
  group.setAttr('itemType', item.type);

  let size;
  if (item.type === 'photo') {
    size = photoSize(item);
    group.add(photoFront(item, size));
    group.add(photoBack(item, size.w, size.h, labels.noteEmpty));
  } else if (item.type === 'sticker') size = buildSticker(group, item);
  else if (item.type === 'text') size = buildText(group, item);
  else if (item.type === 'goal') size = buildGoal(group, item, labels);
  else size = { w: 100, h: 100 };

  group.offset({ x: size.w / 2, y: size.h / 2 });
  group.setAttr('baseW', size.w); // bề rộng gốc, dùng giới hạn phóng to/thu nhỏ
  return group;
}
