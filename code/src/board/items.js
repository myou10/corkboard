// Dựng hình Konva cho từng loại vật trên bảng.
// Mỗi vật là một Konva.Group, tâm nhóm = (item.x, item.y) để xoay quanh tâm.
import Konva from 'konva';
import { getImage } from '../store/images.js';
import { getSticker, getStickerImage } from './stickers.js';

export const PHOTO = {
  polaroidW: 360,
  pad: 20,
  bottom: 84,
  plainLong: 380, // cạnh dài của ảnh thường
};

const SOFT_SHADOW = {
  shadowColor: '#3d2f33',
  shadowBlur: 14,
  shadowOffsetY: 6,
  shadowOpacity: 0.28,
};

/** Kích thước (chưa nhân scale) của vật – dùng để đặt tâm. */
export function itemSize(item) {
  if (item.type === 'photo') {
    if (item.frame === 'polaroid') {
      const inner = PHOTO.polaroidW - PHOTO.pad * 2;
      return { w: PHOTO.polaroidW, h: PHOTO.pad + inner + PHOTO.bottom };
    }
    const a = item.aspect || 1;
    return a >= 1
      ? { w: PHOTO.plainLong, h: Math.round(PHOTO.plainLong / a) }
      : { w: Math.round(PHOTO.plainLong * a), h: PHOTO.plainLong };
  }
  if (item.type === 'sticker') {
    const s = getSticker(item.assetId);
    return s ? { w: s.w, h: s.h } : { w: 100, h: 100 };
  }
  return { w: 100, h: 100 };
}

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

/** Cắt ảnh cho vừa khung vuông (giống object-fit: cover). */
function coverCrop(img, boxW, boxH) {
  const k = Math.max(boxW / img.width, boxH / img.height);
  const cw = boxW / k;
  const ch = boxH / k;
  return { x: (img.width - cw) / 2, y: (img.height - ch) / 2, width: cw, height: ch };
}

function buildPhoto(group, item, w, h) {
  const entry = getImage(item.imageId);
  if (item.frame === 'polaroid') {
    const inner = w - PHOTO.pad * 2;
    group.add(new Konva.Rect({ width: w, height: h, fill: '#fff', cornerRadius: 3, ...SOFT_SHADOW }));
    group.add(new Konva.Rect({ x: PHOTO.pad, y: PHOTO.pad, width: inner, height: inner, fill: '#efe6e1' }));
    const pic = new Konva.Image({ x: PHOTO.pad, y: PHOTO.pad, width: inner, height: inner });
    group.add(pic);
    attachImage(pic, entry, (el) => pic.crop(coverCrop(el, inner, inner)));
  } else {
    group.add(new Konva.Rect({ width: w, height: h, fill: '#efe6e1', ...SOFT_SHADOW }));
    const pic = new Konva.Image({ width: w, height: h });
    group.add(pic);
    attachImage(pic, entry);
  }
}

function buildSticker(group, item, w, h) {
  const pic = new Konva.Image({
    width: w,
    height: h,
    shadowColor: '#3d2f33',
    shadowBlur: 6,
    shadowOffsetY: 3,
    shadowOpacity: 0.22,
  });
  group.add(pic);
  attachImage(pic, getStickerImage(item.assetId));
}

export function buildItemNode(item) {
  const { w, h } = itemSize(item);
  const group = new Konva.Group({
    id: item.id,
    name: 'item',
    x: item.x,
    y: item.y,
    offsetX: w / 2,
    offsetY: h / 2,
    rotation: item.rotation || 0,
    scaleX: item.scale || 1,
    scaleY: item.scale || 1,
    draggable: true,
  });
  group.setAttr('baseW', w); // bề rộng gốc, dùng giới hạn phóng to/thu nhỏ
  if (item.type === 'photo') buildPhoto(group, item, w, h);
  else if (item.type === 'sticker') buildSticker(group, item, w, h);
  return group;
}
