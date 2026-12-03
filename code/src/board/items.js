// Dựng hình Konva cho từng loại vật trên bảng.
// Mỗi vật là một Konva.Group, tâm nhóm = (item.x, item.y) để xoay quanh tâm.
// Loại vật: photo (có mặt trước/mặt sau), sticker, text, goal (thẻ mục tiêu).
import Konva from 'konva';
import { getImage } from '../store/images.js';
import { getSticker, getStickerImage } from './stickers.js';
import { BOOTHS, slotPath } from './booths.js';

export const PHOTO = {
  polaroidW: 360,
  pad: 20,
  bottom: 84,
  plainLong: 380, // cạnh dài của ảnh thường / ảnh trong polaroid vừa ảnh
};

/** Các kiểu khung: polaroid (ô vuông, cắt ảnh), fit (polaroid theo đúng tỷ lệ ảnh, không cắt), plain. */
export const FRAMES = ['polaroid', 'fit', 'plain'];

// weight: độ đậm dùng để tải trước font (main.js); style: cách Konva vẽ
export const FONTS = {
  hand: { family: 'Patrick Hand', style: 'normal', weight: 400, size: 96 },
  round: { family: 'Quicksand', style: 'bold', weight: 700, size: 80 },
  soft: { family: 'Mali', style: '600', weight: 600, size: 78 },
  chubby: { family: 'Baloo 2', style: 'bold', weight: 700, size: 86 },
  type: { family: 'Space Mono', style: 'normal', weight: 400, size: 70 },
  brush: { family: 'Pacifico', style: 'normal', weight: 400, size: 78 },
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
export function coverCrop(img, boxW, boxH) {
  const k = Math.max(boxW / img.width, boxH / img.height);
  const cw = boxW / k;
  const ch = boxH / k;
  return { x: (img.width - cw) / 2, y: (img.height - ch) / 2, width: cw, height: ch };
}

// ---------- Ảnh ----------
/**
 * Kích thước ảnh. item.box = kích thước vùng ảnh do người dùng kéo cạnh (nếu có),
 * ảnh luôn được cắt cho vừa (không méo).
 * Trả về { w, h, innerW, innerH }: khung ngoài và vùng ảnh bên trong.
 */
function photoSize(item) {
  const a = item.aspect || 1;
  const natural = a >= 1
    ? { w: PHOTO.plainLong, h: Math.round(PHOTO.plainLong / a) }
    : { w: Math.round(PHOTO.plainLong * a), h: PHOTO.plainLong };
  const sq = PHOTO.polaroidW - PHOTO.pad * 2;
  const inner = item.box?.w ? item.box : item.frame === 'polaroid' ? { w: sq, h: sq } : natural;
  if (item.frame === 'plain') return { w: inner.w, h: inner.h, innerW: inner.w, innerH: inner.h };
  // Polaroid: viền trắng; mép dưới dày theo bề ngang (ảnh hẹp như dải photobooth → mép mỏng hơn)
  const bottom = item.frame === 'polaroid' && !item.box?.w
    ? PHOTO.bottom
    : Math.round(Math.min(PHOTO.bottom, Math.max(44, inner.w * 0.26)));
  return { w: inner.w + PHOTO.pad * 2, h: PHOTO.pad + inner.h + bottom, innerW: inner.w, innerH: inner.h };
}

function photoFront(item, size) {
  const { w, h, innerW, innerH } = size;
  const front = new Konva.Group({ name: 'front' });
  const framed = item.frame !== 'plain';
  const x = framed ? PHOTO.pad : 0;
  if (framed) front.add(new Konva.Rect({ width: w, height: h, fill: '#fff', cornerRadius: 3, ...SOFT_SHADOW }));
  front.add(new Konva.Rect({ x, y: x, width: innerW, height: innerH, fill: '#efe6e1', ...(framed ? {} : SOFT_SHADOW) }));
  const pic = new Konva.Image({ name: 'pic', x, y: x, width: innerW, height: innerH });
  front.add(pic);
  attachImage(pic, getImage(item.imageId), (el) => pic.crop(coverCrop(el, innerW, innerH)));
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

// ---------- Khung photobooth ----------
/** editable: hiện dấu ＋ ở ô trống (màn Trang trí). */
function buildBooth(group, item, editable) {
  const t = BOOTHS[item.template] || BOOTHS['strip-dots'];
  const body = new Konva.Group({ listening: true });
  t.draw(body, t, item);
  group.add(body);
  t.slots.forEach((s, i) => {
    const slot = new Konva.Group({ name: 'booth-slot', x: s.x, y: s.y, clipFunc: (ctx) => slotPath(ctx, s) });
    slot.setAttr('slotIndex', i);
    slot.add(new Konva.Rect({ width: s.w, height: s.h, fill: '#fbf3f5' }));
    const imageId = item.slots?.[i];
    if (imageId) {
      const pic = new Konva.Image({ width: s.w, height: s.h });
      slot.add(pic);
      attachImage(pic, getImage(imageId), (el) => pic.crop(coverCrop(el, s.w, s.h)));
    } else if (editable) {
      slot.add(new Konva.Text({
        width: s.w, height: s.h, align: 'center', verticalAlign: 'middle',
        text: '＋', fontFamily: 'Quicksand', fontStyle: 'bold', fontSize: Math.min(64, s.w / 3), fill: '#d9b8c2',
      }));
    }
    group.add(slot);
  });
  return { w: t.w, h: t.h };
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
    group.setAttr('inner', { w: size.innerW, h: size.innerH }); // dùng khi kéo cạnh (editorCanvas.js)
    group.add(photoFront(item, size));
    group.add(photoBack(item, size.w, size.h, labels.noteEmpty));
  } else if (item.type === 'sticker') size = buildSticker(group, item);
  else if (item.type === 'text') size = buildText(group, item);
  else if (item.type === 'goal') size = buildGoal(group, item, labels);
  else if (item.type === 'booth') size = buildBooth(group, item, draggable);
  else size = { w: 100, h: 100 };

  group.offset({ x: size.w / 2, y: size.h / 2 });
  group.setAttr('baseW', size.w); // bề rộng gốc, dùng giới hạn phóng to/thu nhỏ
  group.setAttr('baseH', size.h);
  return group;
}

/** Mọi ảnh người dùng mà một vật dùng tới (ảnh thường, hoặc các ô của khung photobooth). */
export function itemImageIds(item) {
  if (item.type === 'photo') return [item.imageId];
  if (item.type === 'booth') return (item.slots || []).filter(Boolean);
  return [];
}
