// Mẫu bảng trang trí sẵn: người dùng chỉ cần chạm vào ô ＋ để gắn ảnh của mình.
// Chỉ dùng sticker miễn phí có sẵn (Fluent Emoji – MIT, washi/giấy tự vẽ) và khung ảnh tự vẽ,
// không có nhân vật / logo có bản quyền.
// Mỗi vật có 2 bố cục: d (máy tính) và p (điện thoại) = [u, v, xoay, cỡ],
// u/v là vị trí tâm vật theo tỉ lệ 0–1 trong mặt bảng.
import { newId } from '../store/boardState.js';
import { BOOTHS } from './booths.js';
import { placeOnSurface } from './layout.js';

// Mặt bảng điện thoại hẹp nhưng cao → phóng các món to hơn một chút cho đỡ trống
const PHONE_BOOST = 1.15;

const S = (assetId, d, p) => ({ type: 'sticker', assetId, d, p });
const B = (template, boothColor, d, p) => ({ type: 'booth', template, boothColor, d, p });
const T = (text, font, color, d, p, curve) => ({ type: 'text', text, font, color, ...(curve ? { curve } : {}), d, p });

export const TEMPLATES = [
  {
    id: 'pink',
    setup: { boardStyle: 'wood-cork', background: 'stripe-pastel', frameColor: '#f4b8c8' },
    items: [
      S('washi-sakura', [0.975, 0.3, 90, 1.2], [0.04, 0.84, 90, 0.9]),
      B('plain-strip3', '#f4b1cf', [0.11, 0.5, -2, 0.82], [0.2, 0.35, -2, 0.75]),
      S('washi-pink', [0.11, 0.1, -8, 0.7], [0.2, 0.13, -8, 0.6]),
      B('letter-pink', null, [0.33, 0.54, 3, 0.66], [0.68, 0.3, 3, 0.55]),
      S('fe-lotus', [0.33, 0.1, 0, 1.1], [0.66, 0.1, 0, 0.9]),
      B('plain-landscape', '#ffffff', [0.565, 0.42, 0, 0.95], [0.32, 0.67, -2, 0.85]),
      S('pin-pink', [0.565, 0.24, 0, 1], [0.32, 0.565, 0, 0.9]),
      T('life can be lovely ♡', 'dancing', '#e8507a', [0.565, 0.8, -3, 1], [0.48, 0.92, -3, 0.85]),
      S('fl-butterfly', [0.46, 0.12, 10, 1.3], [0.44, 0.1, 10, 1.1]),
      S('note-pink', [0.8, 0.36, 4, 0.9], [0.76, 0.59, 4, 0.75]),
      T('pour yourself\na big cup of tea\n& remember ♡', 'hand', '#5b4a4f', [0.8, 0.36, 4, 0.62], [0.76, 0.59, 4, 0.52]),
      S('fe-teapot', [0.8, 0.66, -6, 1.2], [0.82, 0.74, -6, 1]),
      S('fl-bouquet', [0.92, 0.82, -10, 1.6], [0.86, 0.89, -10, 1.3]),
      S('fl-two-hearts', [0.21, 0.1, 0, 1], [0.48, 0.47, 0, 0.8]),
      S('fl-cherry-blossom', [0.68, 0.9, 0, 0.9], [0.13, 0.95, 0, 0.8]),
    ],
  },
  {
    id: 'sweet',
    setup: { boardStyle: 'wood-cork', background: 'check-pastel', frameColor: '#ffffff' },
    items: [
      S('washi-gingham', [0.04, 0.07, -40, 0.7], [0.06, 0.06, -40, 0.6]),
      B('plain-landscape', '#f0eee9', [0.33, 0.3, -3, 0.9], [0.38, 0.22, -3, 0.8]),
      S('washi-gingham', [0.33, 0.07, -6, 0.75], [0.38, 0.11, -6, 0.65]),
      S('note-pink', [0.17, 0.73, -4, 1], [0.27, 0.5, -4, 0.85]),
      T('always find time\nfor the things that\nmake you happy ♡', 'hand', '#5b4a4f', [0.17, 0.73, -4, 0.62], [0.27, 0.5, -4, 0.52]),
      B('plain-polaroid', '#ffffff', [0.55, 0.6, 4, 0.95], [0.7, 0.48, 4, 0.8]),
      S('pin-butter', [0.55, 0.34, 0, 1.1], [0.7, 0.38, 0, 1]),
      B('plain-polaroid', '#ffffff', [0.85, 0.32, -5, 0.8], [0.35, 0.77, -5, 0.8]),
      S('washi-dots-pink', [0.85, 0.08, 8, 0.6], [0.35, 0.665, 8, 0.55]),
      T('sweet', 'chubby', '#e8507a', [0.6, 0.12, -4, 1.4], [0.8, 0.11, -4, 1.1]),
      S('fl-shortcake', [0.95, 0.62, 0, 1], [0.86, 0.26, 0, 0.9]),
      S('fl-camera', [0.08, 0.28, -10, 1.3], [0.12, 0.33, -10, 1.1]),
      S('fl-cat-face', [0.42, 0.88, 0, 1.1], [0.8, 0.68, 0, 1]),
      S('fl-pink-heart', [0.93, 0.88, 10, 0.8], [0.88, 0.93, 10, 0.8]),
      S('fl-bear', [0.72, 0.86, 0, 1], [0.66, 0.89, 0, 0.95]),
      S('fe-cupcake', [0.78, 0.6, 0, 0.9], [0.12, 0.92, 0, 0.85]),
      S('sparkle', [0.41, 0.6, 0, 0.7], [0.58, 0.3, 0, 0.6]),
    ],
  },
  {
    id: 'polaroid',
    setup: { boardStyle: 'wood-cork', background: 'plain', bgColor: '#b3262e' },
    items: [
      S('fe-world_map', [0.29, 0.22, -4, 2.2], [0.5, 0.36, -4, 1.5]),
      B('plain-polaroid', '#ffffff', [0.11, 0.36, -6, 0.8], [0.25, 0.18, -6, 0.75]),
      S('pin-pink', [0.11, 0.14, 0, 1], [0.25, 0.085, 0, 0.9]),
      B('plain-landscape', '#ffffff', [0.36, 0.63, -2, 0.85], [0.5, 0.8, -2, 0.8]),
      S('pin-mint', [0.36, 0.45, 0, 1], [0.5, 0.705, 0, 0.9]),
      B('plain-polaroid', '#ffffff', [0.6, 0.68, 3, 0.85], [0.72, 0.5, 3, 0.75]),
      S('pin-pink', [0.6, 0.49, 0, 1], [0.72, 0.405, 0, 0.9]),
      B('plain-strip3', '#2b2326', [0.73, 0.38, 0, 0.6], [0.78, 0.2, 0, 0.45]),
      B('plain-polaroid', '#ffffff', [0.89, 0.34, 5, 0.8], [0.27, 0.5, 5, 0.72]),
      S('pin-mint', [0.89, 0.12, 0, 1], [0.27, 0.405, 0, 0.9]),
      S('fe-red_apple', [0.48, 0.18, 0, 1.2], [0.08, 0.33, 0, 1]),
      S('fl-spiral-calendar', [0.53, 0.33, 6, 1.4], [0.9, 0.37, 6, 1.1]),
      S('star', [0.05, 0.85, 0, 1.1], [0.08, 0.95, 0, 1]),
      S('star', [0.96, 0.75, 15, 0.9], [0.93, 0.66, 15, 0.8]),
      S('bow', [0.76, 0.06, 0, 0.9], [0.78, 0.04, 0, 0.8]),
      S('fe-film_frames', [0.18, 0.8, 10, 1.3], [0.12, 0.72, 10, 1.1]),
      S('bunny', [0.95, 0.55, 0, 0.9], [0.9, 0.92, 0, 0.9]),
      T("we don't have forever ♡", 'type', '#5b4a4f', [0.38, 0.92, -2, 0.8], [0.5, 0.96, -2, 0.62]),
    ],
  },
  {
    id: 'love',
    setup: { boardStyle: 'wood-cork', background: 'plain', bgColor: '#e3f2fd' },
    items: [
      T('Happy 9th Monthsary!', 'chubby', '#e8507a', [0.5, 0.1, -2, 1.3], [0.5, 0.11, -2, 0.85]),
      S('heart', [0.06, 0.1, -12, 0.9], [0.08, 0.2, -12, 0.8]),
      B('plain-duo', '#ffffff', [0.5, 0.5, -2, 0.9], [0.5, 0.34, -2, 0.8]),
      S('pin-pink', [0.5, 0.29, 0, 1], [0.5, 0.225, 0, 0.9]),
      B('plain-polaroid', '#ffffff', [0.18, 0.47, -6, 0.85], [0.27, 0.62, -6, 0.75]),
      S('washi-red-hearts', [0.18, 0.22, -8, 0.6], [0.27, 0.52, -8, 0.5]),
      B('plain-polaroid', '#ffffff', [0.82, 0.5, 5, 0.85], [0.73, 0.64, 5, 0.75]),
      S('washi-stars', [0.82, 0.24, 6, 0.6], [0.73, 0.54, 6, 0.5]),
      T("let's start the journey ♡", 'type', '#5b4a4f', [0.56, 0.8, 0, 0.75], [0.5, 0.47, 0, 0.62]),
      S('note-yellow', [0.16, 0.84, -5, 0.75], [0.27, 0.85, -5, 0.7]),
      T('grateful for\nevery little\nthing ♡', 'hand', '#5b4a4f', [0.16, 0.84, -5, 0.6], [0.27, 0.85, -5, 0.55]),
      S('fl-love-letter', [0.31, 0.86, 8, 1.3], [0.72, 0.84, 8, 1.2]),
      S('star', [0.75, 0.92, 0, 0.9], [0.9, 0.95, 0, 0.8]),
      S('star', [0.97, 0.12, -10, 0.8], [0.08, 0.45, 0, 0.8]),
      S('fl-two-hearts', [0.94, 0.32, 0, 1], [0.9, 0.2, 0, 0.9]),
      S('fl-bouquet', [0.86, 0.85, 0, 1.3], [0.55, 0.95, 0, 1]),
      S('sparkle', [0.3, 0.24, 0, 0.8], [0.3, 0.27, 0, 0.7]),
    ],
  },
];

export const getTemplate = (id) => TEMPLATES.find((t) => t.id === id);

/**
 * Bảng (chưa có id/ngày) từ mẫu ở tỷ lệ cho trước.
 * photos: ảnh đã có (khi đổi mẫu) → điền lần lượt vào các ô trống của mẫu mới.
 */
export function templateBoard(tpl, ratio, photos = []) {
  const board = { ratio, ...tpl.setup };
  const queue = [...photos];
  const items = tpl.items.map((src) => {
    const [u, v, rotation, s] = ratio === 'phone' ? src.p : src.d;
    const scale = Math.round(s * (ratio === 'phone' ? PHONE_BOOST : 1) * 1000) / 1000;
    const { d, p, boothColor, ...rest } = src;
    const item = { id: newId('i'), ...rest, ...placeOnSurface(board, u, v), rotation, scale };
    if (src.type === 'booth') {
      item.slots = BOOTHS[src.template].slots.map(() => queue.shift() ?? null);
      if (BOOTHS[src.template].plain) item.color = boothColor;
    }
    return item;
  });
  return { ...board, items };
}

/** Ảnh người dùng đã gắn trên bảng (theo thứ tự), để giữ lại khi đổi mẫu. */
export function boardPhotos(board) {
  const ids = [];
  for (const it of board.items) {
    if (it.type === 'booth') it.slots.forEach((s) => s && ids.push(s));
    else if (it.type === 'photo') ids.push(it.imageId);
  }
  return ids;
}
