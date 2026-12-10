// Dựng hình Konva cho từng loại vật trên bảng.
// Mỗi vật là một Konva.Group, tâm nhóm = (item.x, item.y) để xoay quanh tâm.
// Loại vật: photo (có mặt trước/mặt sau), sticker, text, goal (thẻ mục tiêu).
import Konva from 'konva';
import { getImage } from '../store/images.js';
import { getSticker, getStickerImage } from './stickers.js';
import { BOOTHS, slotPath, slotShape, addFrameImage } from './booths.js';
import { addPaperGrain, shadowedRect, syncShadowTwin, addSlotDepth, rectShape } from './material.js';
import { FONTS, fontReady, loadFont } from './fonts.js';
import { buildCalendarLike } from './calendar.js';

export const PHOTO = {
  polaroidW: 360,
  pad: 20,
  bottom: 84,
  plainLong: 380, // cạnh dài của ảnh thường / ảnh trong polaroid vừa ảnh
};

/** Các kiểu khung: polaroid (ô vuông, cắt ảnh), fit (polaroid theo đúng tỷ lệ ảnh, không cắt), plain. */
export const FRAMES = ['polaroid', 'fit', 'plain'];

export { FONTS } from './fonts.js';

/** Bảng màu chữ có sẵn; ngoài ra người dùng tự chọn màu bất kỳ (#rrggbb). */
export const TEXT_COLORS = [
  '#5b4a4f', '#000000', '#ffffff', '#d4789b', '#e8507a', '#c0392b',
  '#f08a5d', '#f6c453', '#6ea882', '#2e8b57', '#5fa8d3', '#2f5d9e',
  '#8f7dc9', '#6b3fa0', '#a0714f', '#f7b6c8', '#b8e0d2', '#c9b6f2',
];
export const isHexColor = (c) => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c);

/** Kiểu uốn chữ: thẳng, cong lên, cong xuống, lượn sóng, vòng tròn. */
export const TEXT_CURVES = ['none', 'arc', 'smile', 'wave', 'circle'];

const INK = '#5b4a4f';
const PINK = '#d4789b';
const STAMP = '#d04a74';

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

/**
 * Nhóm có cắt (clip) chứa ảnh phóng to tràn ra ngoài: Konva vẫn tính cả phần bị cắt vào khung bao
 * → khung chọn, đường gióng bị to. Cho nhóm chỉ báo khung bao bằng vùng nhìn thấy (w × h).
 */
function clipBounds(group, w, h) {
  group.getClientRect = function (config = {}) {
    const rect = { x: 0, y: 0, width: w, height: h };
    return config.skipTransform ? rect : this._transformedRect(rect, config.relativeTo);
  };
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
  if (item.frame === 'cutout') return { w: natural.w, h: natural.h, innerW: natural.w, innerH: natural.h };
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
  if (framed) {
    // giấy ảnh: trắng ngà, bóng đổ 2 lớp, vân giấy
    shadowedRect(front, { width: w, height: h, fill: '#fffefb', cornerRadius: 3 });
    addPaperGrain(front, { w, h, cornerRadius: 3 });
    front.add(new Konva.Rect({ x, y: x, width: innerW, height: innerH, fill: '#efe6e1' }));
  } else shadowedRect(front, { x, y: x, width: innerW, height: innerH, fill: '#efe6e1' });
  // ảnh nằm trong "cửa sổ" cắt theo vùng ảnh → dời / phóng to ảnh bên trong được (item.view)
  const win = new Konva.Group({ name: 'photo-win', x, y: x, clip: { x: 0, y: 0, width: innerW, height: innerH } });
  const pic = new Konva.Image({ name: 'pic', width: innerW, height: innerH });
  win.add(pic);
  clipBounds(win, innerW, innerH);
  front.add(win);
  attachImage(pic, getImage(item.imageId), (el) => placeSlotPic(pic, el, { w: innerW, h: innerH }, item.view));
  if (framed) {
    // ô ảnh lồng vào khung giấy: bóng trong + viền cắt
    const depth = new Konva.Group({ x, y: x, listening: false, clip: { x: 0, y: 0, width: innerW, height: innerH } });
    addSlotDepth(depth, rectShape(innerW, innerH), { w: innerW, h: innerH });
    front.add(depth);
  }
  return front;
}

// ---------- Nhân vật đã tách nền ----------
const OUTLINE_PX = 7; // bề dày viền trắng nhìn trên bảng (điểm ảnh bảng)
const outlineCache = new WeakMap(); // ảnh → { [bán kính]: canvas có viền }

/** Ảnh nền trong suốt + viền trắng bao quanh dáng nhân vật (vẽ ảnh lệch theo vòng tròn rồi tô trắng). */
function outlinedCanvas(el, r) {
  let byR = outlineCache.get(el);
  if (!byR) outlineCache.set(el, (byR = {}));
  if (byR[r]) return byR[r];
  const w = el.naturalWidth || el.width;
  const h = el.naturalHeight || el.height;
  const c = document.createElement('canvas');
  c.width = w + r * 2;
  c.height = h + r * 2;
  const ctx = c.getContext('2d');
  const steps = 24;
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    ctx.drawImage(el, r + Math.cos(a) * r, r + Math.sin(a) * r);
  }
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.globalCompositeOperation = 'source-over';
  ctx.drawImage(el, r, r);
  byR[r] = c;
  return c;
}

function cutoutFront(item, size) {
  const front = new Konva.Group({ name: 'front' });
  const pic = new Konva.Image({
    name: 'cutout-pic', width: size.w, height: size.h,
    // bóng đổ theo đúng dáng nhân vật (canvas đổ bóng theo độ trong suốt của ảnh)
    shadowColor: '#3d2f33', shadowBlur: 10, shadowOffsetY: 4, shadowOpacity: 0.28,
  });
  front.add(pic);
  attachImage(pic, getImage(item.imageId), (el) => {
    if (!item.cutout?.outline) return;
    const k = size.w / (el.naturalWidth || el.width); // điểm ảnh gốc → điểm trên bảng
    const r = Math.max(2, Math.round(OUTLINE_PX / k));
    pic.setAttrs({ image: outlinedCanvas(el, r), x: -r * k, y: -r * k, width: size.w + 2 * r * k, height: size.h + 2 * r * k });
  });
  clipBounds(front, size.w, size.h); // khung chọn ôm sát ảnh, không tính viền / bóng
  return front;
}

/** Mặt sau ảnh: giấy kẻ dòng, ghi chú viết tay và ngày (ẩn cho tới khi lật). */
function photoBack(item, w, h, emptyText) {
  if (item.type === 'booth' && BOOTHS[item.template]?.roundBack) return roundBack(item, w, h, emptyText);
  const back = new Konva.Group({ name: 'back', visible: false });
  shadowedRect(back, { width: w, height: h, fill: '#fffdf6', cornerRadius: 3 });
  addPaperGrain(back, { w, h, cornerRadius: 3 });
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

/**
 * Mặt sau hình tròn (khung đĩa CD): lật lên vẫn giữ dáng đĩa. Giấy tròn kẻ dòng cắt theo vòng,
 * chữ đặt trong vùng giữa để không chạm mép cong.
 */
function roundBack(item, w, h, emptyText) {
  const back = new Konva.Group({ name: 'back', visible: false });
  const cx = w / 2;
  const cy = h / 2;
  const R = Math.min(w, h) / 2 - 10;
  const circle = (ctx) => { ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.closePath(); };
  back.add(new Konva.Circle({
    x: cx, y: cy, radius: R, fill: '#fffdf6',
    shadowColor: '#3d2f33', shadowBlur: 16, shadowOffsetY: 6, shadowOpacity: 0.28,
  }));
  addPaperGrain(back, { x: cx - R, y: cy - R, w: R * 2, h: R * 2, clipFunc: circle });
  const lines = new Konva.Group({ clipFunc: circle, listening: false });
  for (let y = cy - R + 44; y < cy + R - 10; y += 40) {
    lines.add(new Konva.Line({ points: [cx - R, y, cx + R, y], stroke: '#f2d9e0', strokeWidth: 2 }));
  }
  back.add(lines);
  back.add(new Konva.Circle({ x: cx, y: cy, radius: R - 1, stroke: '#ead7cf', strokeWidth: 2, listening: false }));
  const note = item.back?.note?.trim();
  const tw = R * 1.36; // vùng chữ ~ hình vuông nội tiếp → không tràn ra mép tròn
  back.add(new Konva.Text({
    x: cx - tw / 2, y: cy - R * 0.62, width: tw, height: R * 1.08,
    text: note || emptyText || '', align: 'center', verticalAlign: 'middle',
    fontFamily: 'Patrick Hand', fontSize: note ? 32 : 26, lineHeight: 40 / (note ? 32 : 26),
    fill: note ? INK : '#b9a9ae', wrap: 'word', ellipsis: true,
  }));
  if (item.back?.date) {
    const [yy, mm, dd] = item.back.date.split('-');
    back.add(new Konva.Text({
      x: cx - tw / 2, y: cy + R * 0.56, width: tw, align: 'center',
      text: dd && mm ? `${dd}/${mm}/${yy}` : item.back.date,
      fontFamily: 'Patrick Hand', fontSize: 26, fill: PINK,
    }));
  }
  return back;
}

// ---------- Khung photobooth ----------
/**
 * Đặt ảnh trong 1 ô khung. view = { z, x, y }: z = độ phóng (1 = vừa phủ kín ô),
 * x, y = điểm của ảnh (0..1) nằm giữa ô. Ảnh luôn phủ kín ô, không để lộ khoảng trống.
 */
export function placeSlotPic(pic, el, s, view) {
  const iw = el.width || 1;
  const ih = el.height || 1;
  const z = Math.max(1, Math.min(SLOT_ZOOM_MAX, view?.z || 1));
  const k = Math.max(s.w / iw, s.h / ih) * z;
  const dw = iw * k;
  const dh = ih * k;
  const fx = Number.isFinite(view?.x) ? view.x : 0.5;
  const fy = Number.isFinite(view?.y) ? view.y : 0.5;
  pic.setAttrs({
    crop: undefined,
    width: dw,
    height: dh,
    x: Math.min(0, Math.max(s.w - dw, s.w / 2 - fx * dw)),
    y: Math.min(0, Math.max(s.h - dh, s.h / 2 - fy * dh)),
  });
}
export const SLOT_ZOOM_MAX = 4;

/**
 * Đang kéo cạnh khung ảnh: khung bị giãn tạm thời (sx, sy) → đặt ảnh theo kích thước vùng ảnh mới
 * rồi bù lại độ giãn để ảnh không méo, giữ nguyên vị trí / độ phóng người dùng đã chỉnh.
 */
export function placeStretchedPic(pic, el, inner, view, sx, sy) {
  placeSlotPic(pic, el, { w: inner.w * sx, h: inner.h * sy }, view);
  pic.setAttrs({ x: pic.x() / sx, y: pic.y() / sy, width: pic.width() / sx, height: pic.height() / sy });
}

/** Đọc lại view { z, x, y } từ vị trí/kích thước hiện tại của ảnh trong ô. */
export function readSlotView(pic, s) {
  const el = pic.image();
  if (!el) return null;
  const k0 = Math.max(s.w / el.width, s.h / el.height);
  const r = (v) => Math.round(v * 1000) / 1000;
  return {
    z: r(pic.width() / (el.width * k0)),
    x: r((s.w / 2 - pic.x()) / pic.width()),
    y: r((s.h / 2 - pic.y()) / pic.height()),
  };
}

/** editable: hiện dấu ＋ ở ô trống (màn Trang trí). Mọi thứ vẽ vào nhóm 'front' → chế độ Xem lật được như ảnh lẻ. */
function buildBooth(root, item, editable) {
  const t = BOOTHS[item.template] || BOOTHS['strip-dots'];
  const group = new Konva.Group({ name: 'front' });
  root.add(group);
  const body = new Konva.Group({ listening: true });
  t.draw?.(body, t, item); // khung chỉ dùng file ảnh (frameImage) có thể không có draw
  group.add(body);
  t.slots.forEach((s, i) => {
    const slot = new Konva.Group({ name: 'booth-slot', x: s.x, y: s.y, clipFunc: (ctx) => slotPath(ctx, s) });
    slot.setAttr('slotIndex', i);
    clipBounds(slot, s.w, s.h);
    slot.add(new Konva.Rect({ width: s.w, height: s.h, fill: '#fbf3f5' }));
    const imageId = item.slots?.[i];
    if (imageId) {
      const pic = new Konva.Image({ name: 'slot-pic', width: s.w, height: s.h });
      slot.add(pic);
      attachImage(pic, getImage(imageId), (el) => placeSlotPic(pic, el, s, item.views?.[i]));
    } else if (editable) {
      slot.add(new Konva.Text({
        width: s.w, height: s.h, align: 'center', verticalAlign: 'middle',
        text: '＋', fontFamily: 'Quicksand', fontStyle: 'bold', fontSize: Math.min(64, s.w / 3), fill: '#d9b8c2',
      }));
    }
    // ảnh như lồng vào khe khung: bóng trong + viền cắt (khung ảnh PNG tự lo phần này → bỏ qua)
    if (!t.frameImage && !s.flat && s.shape !== 'cd') addSlotDepth(slot, (ctx) => slotShape(ctx, s), s);
    group.add(slot);
  });
  // Lớp overlay trên ảnh – không chặn chạm vào ô ảnh:
  //  frameImage: file khung PNG/SVG có lỗ trong suốt; overlay(g, t, item): chi tiết vẽ đè lên ảnh
  //  (vd. lỗ giữa + ánh cầu vồng của đĩa CD). `over` là tên cũ của overlay.
  const overlay = t.overlay || t.over;
  if (t.frameImage || overlay) {
    const over = new Konva.Group({ name: 'booth-overlay', listening: false });
    if (t.frameImage) addFrameImage(over, t);
    overlay?.(over, t, item);
    group.add(over);
  }
  return { w: t.w, h: t.h };
}

// ---------- Sticker ----------
function buildSticker(group, item) {
  const s = getSticker(item.assetId);
  const w = s?.w || 100;
  const h = s?.h || 100;
  const pic = new Konva.Image({
    width: w, height: h,
    // băng keo trong (soft): bóng rất nhẹ, không thì trông như miếng nhựa đục
    shadowColor: '#3d2f33', shadowBlur: s?.soft ? 3 : 6, shadowOffsetY: s?.soft ? 1 : 3, shadowOpacity: s?.soft ? 0.08 : 0.22,
  });
  group.add(pic);
  attachImage(pic, getStickerImage(item.assetId, item.tint));
  return { w, h };
}

// ---------- Chữ ----------
/** Màu sáng (gần trắng) → thêm bóng nhẹ để đọc được trên nền sáng. */
function isLightColor(hex) {
  if (!isHexColor(hex)) return false;
  const n = parseInt(hex.slice(1), 16);
  const lum = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return lum > 0.82;
}

/**
 * Đường cong cho chữ uốn (SVG path) theo bề ngang chữ L và cỡ chữ fs.
 * Trả về { data, w, h }: đường đi và khung bao.
 */
export const BEND_DEFAULT = 50; // mức uốn mặc định (10 = uốn nhẹ … 100 = uốn mạnh)
export const BEND_MIN = 10;
export const BEND_MAX = 100;
/** Kiểu uốn có chỉnh được mức độ (vòng tròn thì không). */
export const BENDABLE = ['arc', 'smile', 'wave'];

export function curvePath(curve, L, fs, bend = BEND_DEFAULT) {
  const pad = fs * 0.75;
  const k = Math.max(BEND_MIN, Math.min(BEND_MAX, Number(bend) || BEND_DEFAULT));
  if (curve === 'arc' || curve === 'smile') {
    // góc cung: 50 → 140° (như cũ); 10 → 44°; 100 → 260°
    const th = ((20 + k * 2.4) * Math.PI) / 180;
    const R = (L * 1.06) / th;
    const C = 2 * R * Math.sin(th / 2);
    const sag = R * (1 - Math.cos(th / 2));
    const big = th > Math.PI ? 1 : 0; // cung lớn hơn nửa vòng
    const W = big ? 2 * R : C; // bề ngang thật của cung
    const x0 = pad + (W - C) / 2;
    const y = curve === 'arc' ? pad + sag : pad;
    return {
      data: `M ${x0} ${y} A ${R} ${R} 0 ${big} ${curve === 'arc' ? 1 : 0} ${x0 + C} ${y}`,
      w: W + pad * 2,
      h: sag + pad * 2,
    };
  }
  if (curve === 'wave') {
    const A = fs * 0.32 * (k / BEND_DEFAULT);
    const wl = fs * 2.6;
    const X = L * 1.02;
    const pts = [];
    for (let x = 0; x <= X + 0.1; x += 4) pts.push(`${(pad + x).toFixed(1)} ${(pad + A + A * Math.sin((2 * Math.PI * x) / wl)).toFixed(1)}`);
    return { data: `M ${pts.join(' L ')}`, w: X + pad * 2, h: A * 2 + pad * 2 };
  }
  // circle: chữ chạy vòng qua đỉnh, giữa chữ nằm ở đỉnh vòng tròn
  const R = Math.max((L * 1.12) / (2 * Math.PI), fs * 0.8);
  const c = R + pad;
  return {
    data: `M ${c} ${c + R} A ${R} ${R} 0 1 1 ${c} ${c - R} A ${R} ${R} 0 1 1 ${c} ${c + R}`,
    w: c * 2,
    h: c * 2,
  };
}

/** Nền giấy dưới chữ: 'label' = dải giấy trắng cắt kiểu tạp chí, 'tag' = thẻ ngày bo góc có lỗ xỏ dây. */
export const TEXT_PAPERS = ['label', 'tag'];
function paperText(group, node, paper, fs) {
  const px = paper === 'tag' ? fs * 0.55 : fs * 0.32;
  const py = paper === 'tag' ? fs * 0.28 : fs * 0.16;
  const hole = paper === 'tag' ? fs * 0.42 : 0;
  const w = node.width() + px * 2 + hole;
  const h = node.height() + py * 2;
  if (paper === 'label') {
    // mép cắt hơi xiên, không đều như cắt tay
    const j = fs * 0.06;
    group.add(new Konva.Line({
      points: [0, j, w * 0.5, 0, w, j * 0.6, w - j * 0.5, h, w * 0.45, h - j * 0.4, j * 0.6, h - j * 0.2],
      closed: true, fill: '#fffdf8', listening: true,
      shadowColor: '#3d2f33', shadowBlur: 5, shadowOffsetY: 2, shadowOpacity: 0.2,
    }));
  } else {
    group.add(new Konva.Rect({
      width: w, height: h, cornerRadius: h * 0.22, fill: '#f7ecd9',
      stroke: '#e2cfae', strokeWidth: 2,
      shadowColor: '#3d2f33', shadowBlur: 5, shadowOffsetY: 2, shadowOpacity: 0.2,
    }));
    group.add(new Konva.Rect({ x: 6, y: 6, width: w - 12, height: h - 12, cornerRadius: h * 0.18, stroke: '#d9c29b', strokeWidth: 1.5, dash: [5, 5], listening: false }));
    group.add(new Konva.Circle({ x: (px + hole) * 0.42, y: h / 2, radius: fs * 0.1, fill: '#d8c3a0', stroke: '#fffaf0', strokeWidth: 3, listening: false }));
  }
  node.position({ x: px + hole, y: py });
  group.add(node);
  return { w, h };
}

function drawText(group, item) {
  const f = FONTS[item.font] || FONTS.hand;
  const color = isHexColor(item.color) ? item.color : INK;
  const light = isLightColor(color);
  const look = {
    fontFamily: f.family, fontStyle: f.style, fontSize: f.size, fill: color,
    // chữ màu sáng cần bóng nhẹ để đọc được trên nền sáng
    shadowColor: '#3d2f33', shadowBlur: light ? 8 : 0, shadowOpacity: light ? 0.45 : 0, shadowOffsetY: light ? 2 : 0,
  };
  const curve = TEXT_CURVES.includes(item.curve) ? item.curve : 'none';
  if (curve === 'none') {
    const paper = TEXT_PAPERS.includes(item.paper) ? item.paper : null;
    const node = new Konva.Text({
      text: item.text || ' ', lineHeight: 1.15, align: 'center', padding: paper ? 0 : 8, ...look,
      ...(paper ? { shadowOpacity: 0, shadowBlur: 0 } : {}),
    });
    if (!paper) {
      group.add(node);
      return { w: node.width(), h: node.height() };
    }
    return paperText(group, node, paper, f.size);
  }
  // Chữ uốn: gộp các dòng thành 1 dòng, đặt chữ chạy theo đường cong
  const line = (item.text || ' ').replace(/\s*\n\s*/g, ' ').trim() || ' ';
  const L = new Konva.Text({ ...look, text: line }).measureSize(line).width;
  const path = curvePath(curve, L, f.size, item.bend);
  // nền trong suốt để bấm chọn được cả khoảng trống giữa các chữ
  group.add(new Konva.Rect({ width: path.w, height: path.h, fill: 'transparent' }));
  group.add(new Konva.TextPath({ data: path.data, text: line, align: 'center', ...look }));
  return { w: path.w, h: path.h };
}

function buildText(group, item) {
  const size = drawText(group, item);
  const f = FONTS[item.font] || FONTS.hand;
  if (!fontReady(f)) {
    // Font chưa tải → vẽ lại khi tải xong (kích thước chữ đổi theo font thật)
    loadFont(item.font).then(() => {
      if (!group.getParent()) return;
      group.destroyChildren();
      const s = drawText(group, item);
      group.offset({ x: s.w / 2, y: s.h / 2 });
      group.setAttr('baseW', s.w);
      group.setAttr('baseH', s.h);
      group.getStage()?.find('Transformer').forEach((tr) => tr.forceUpdate());
      group.getLayer()?.batchDraw();
    });
  }
  return size;
}

// ---------- Thẻ mục tiêu ----------
export const GOAL = { w: 480, pad: 28, box: 34, rowGap: 14 };
/** Icon đầu thẻ mục tiêu: vẽ nét phẳng (không dùng emoji → giống nhau trên mọi máy, hợp kiểu giấy). */
export const GOAL_ICONS = ['target', 'heart', 'star', 'sparkle', 'flower', 'none'];

function goalIcon(group, kind, cx, cy, col) {
  const add = (n) => group.add(n);
  if (kind === 'target') {
    add(new Konva.Circle({ x: cx, y: cy, radius: 18, stroke: col, strokeWidth: 3.5 }));
    add(new Konva.Circle({ x: cx, y: cy, radius: 10.5, stroke: col, strokeWidth: 3.5 }));
    add(new Konva.Circle({ x: cx, y: cy, radius: 4, fill: col }));
  } else if (kind === 'heart') {
    const s = 15;
    add(new Konva.Path({
      data: `M ${cx} ${cy + s * 1.05} C ${cx - s * 1.6} ${cy - s * 0.05}, ${cx - s * 0.8} ${cy - s * 1.35}, ${cx} ${cy - s * 0.4} C ${cx + s * 0.8} ${cy - s * 1.35}, ${cx + s * 1.6} ${cy - s * 0.05}, ${cx} ${cy + s * 1.05} Z`,
      fill: col,
    }));
  } else if (kind === 'star') {
    add(new Konva.Star({ x: cx, y: cy + 1, numPoints: 5, innerRadius: 8.5, outerRadius: 20, fill: col, lineJoin: 'round', stroke: col, strokeWidth: 2 }));
  } else if (kind === 'sparkle') {
    const r = 20;
    const k = 4;
    add(new Konva.Path({
      data: `M ${cx} ${cy - r} Q ${cx + k} ${cy - k} ${cx + r} ${cy} Q ${cx + k} ${cy + k} ${cx} ${cy + r} Q ${cx - k} ${cy + k} ${cx - r} ${cy} Q ${cx - k} ${cy - k} ${cx} ${cy - r} Z`,
      fill: col,
    }));
  } else if (kind === 'flower') {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
      add(new Konva.Circle({ x: cx + Math.cos(a) * 10, y: cy + Math.sin(a) * 10, radius: 8.5, fill: col, opacity: 0.85 }));
    }
    add(new Konva.Circle({ x: cx, y: cy, radius: 6, fill: '#f6d78b' }));
  }
}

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

/** Font thẻ mục tiêu: tiêu đề mặc định viết tay (hand), dòng việc Be Vietnam Pro (beviet) – đổi được trong ngăn Mục tiêu. */
export const GOAL_FONT_DEFAULT = { title: 'hand', row: 'beviet' };
const goalFonts = (item) => ({
  title: FONTS[item.titleFont] ? item.titleFont : GOAL_FONT_DEFAULT.title,
  row: FONTS[item.rowFont] ? item.rowFont : GOAL_FONT_DEFAULT.row,
});

function buildGoal(group, item, labels) {
  const size = drawGoal(group, item, labels);
  const fk = goalFonts(item);
  if (![fk.title, fk.row].every((k) => fontReady(FONTS[k]))) {
    // Font chưa tải → vẽ lại khi xong (chiều cao thẻ đổi theo font thật)
    Promise.all([loadFont(fk.title), loadFont(fk.row)]).then(() => {
      if (!group.getParent()) return;
      const stampOn = group.findOne('.stamp')?.visible();
      group.destroyChildren();
      const s = drawGoal(group, item, labels);
      group.findOne('.stamp')?.visible(!!stampOn);
      group.offset({ x: s.w / 2, y: s.h / 2 });
      group.setAttr('baseW', s.w);
      group.setAttr('baseH', s.h);
      group.getStage()?.find('Transformer').forEach((tr) => tr.forceUpdate());
      group.getLayer()?.batchDraw();
    });
  }
  return size;
}

function drawGoal(group, item, labels) {
  const { w, pad, box, rowGap } = GOAL;
  const fk = goalFonts(item);
  const tf = FONTS[fk.title];
  const rf = FONTS[fk.row];
  // cỡ chữ theo cỡ gốc của font (font nét nhỏ → to hơn), giữ đúng cỡ cũ với font mặc định
  const titleSize = Math.round((48 * tf.size) / FONTS.hand.size);
  const rowSize = Math.round((28 * rf.size) / FONTS.beviet.size);
  const card = shadowedRect(group, { width: w, height: 100, fill: '#fffefb', cornerRadius: 22 });
  const grain = addPaperGrain(group, { w, h: 100, cornerRadius: 22 });

  const kind = GOAL_ICONS.includes(item.icon) ? item.icon : 'target';
  const iw = kind === 'none' ? 0 : 54; // chỗ cho icon bên trái tiêu đề
  if (iw) goalIcon(group, kind, pad + 21, pad + 27, PINK);
  const title = new Konva.Text({
    x: pad + iw, y: pad, width: w - pad * 2 - iw,
    text: item.title || labels.goalUntitled,
    fontFamily: tf.family, fontStyle: tf.style, fontSize: titleSize, lineHeight: 1.1, fill: '#a86b80', wrap: 'word',
  });
  group.add(title);

  let y = pad + title.height() + 16;
  (item.checklist || []).forEach((row, index) => {
    const r = new Konva.Group({ name: 'goal-row', y });
    r.setAttr('rowIndex', index);
    const label = new Konva.Text({
      x: pad + box + 16, width: w - pad * 2 - box - 16,
      text: row.text || '…',
      fontFamily: rf.family, fontStyle: rf.style, fontSize: rowSize, lineHeight: 1.3,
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
    const hint = new Konva.Text({ x: pad, y, width: w - pad * 2, text: labels.goalEmpty, fontFamily: 'Be Vietnam Pro', fontStyle: '600', fontSize: 24, fill: '#b9a9ae', wrap: 'word' });
    group.add(hint);
    y += hint.height() + rowGap;
  }
  const h = y + pad - rowGap / 2;
  card.height(h);
  syncShadowTwin(card);
  grain.height(h);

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
  if (item.type === 'photo' && item.frame === 'cutout') {
    // nhân vật đã tách nền: không khung giấy, không mặt sau, không kéo cạnh (chỉ phóng to theo góc)
    size = photoSize(item);
    group.setAttr('cutout', true);
    group.add(cutoutFront(item, size));
  } else if (item.type === 'photo') {
    size = photoSize(item);
    group.setAttr('inner', { w: size.innerW, h: size.innerH }); // dùng khi kéo cạnh (editorCanvas.js)
    group.add(photoFront(item, size));
    group.add(photoBack(item, size.w, size.h, labels.noteEmpty));
  } else if (item.type === 'sticker') size = buildSticker(group, item);
  else if (item.type === 'text') size = buildText(group, item);
  else if (item.type === 'goal') size = buildGoal(group, item, labels);
  else if (item.type === 'booth') {
    size = buildBooth(group, item, draggable);
    group.add(photoBack(item, size.w, size.h, labels.noteEmpty)); // mặt sau: ghi chú + ngày, như ảnh lẻ
  }
  else if (item.type === 'calendar' || item.type === 'clock') size = buildCalendarLike(group, item);
  else size = { w: 100, h: 100 };

  group.offset({ x: size.w / 2, y: size.h / 2 });
  group.setAttr('baseW', size.w); // bề rộng gốc, dùng giới hạn phóng to/thu nhỏ
  group.setAttr('baseH', size.h);
  return group;
}

/** Mọi ảnh người dùng mà một vật dùng tới (ảnh thường, hoặc các ô của khung photobooth). */
export function itemImageIds(item) {
  if (item.type === 'photo') return item.cutout?.orig ? [item.imageId, item.cutout.orig] : [item.imageId]; // ảnh tách nền giữ cả ảnh gốc
  if (item.type === 'booth') return (item.slots || []).filter(Boolean);
  return [];
}
