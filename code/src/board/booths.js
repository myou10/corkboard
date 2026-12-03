// Khung photobooth nhiều ô – tự vẽ bằng Konva (hình + màu cơ bản, không nhân vật / logo có bản quyền).
// Mỗi mẫu: kích thước (w, h), các ô ảnh (slots) và hàm vẽ nền/trang trí.
// Dữ liệu trên bảng: { type: 'booth', template, slots: [imageId | null, ...] }.
import Konva from 'konva';

const INK = '#3d2f33';

// ---------- Hình dạng ô ----------
function heartPath(ctx, x, y, w, h) {
  ctx.moveTo(x + w / 2, y + h);
  ctx.bezierCurveTo(x - w * 0.05, y + h * 0.62, x - w * 0.02, y + h * 0.06, x + w * 0.27, y + h * 0.02);
  ctx.bezierCurveTo(x + w * 0.4, y, x + w * 0.48, y + h * 0.1, x + w / 2, y + h * 0.2);
  ctx.bezierCurveTo(x + w * 0.52, y + h * 0.1, x + w * 0.6, y, x + w * 0.73, y + h * 0.02);
  ctx.bezierCurveTo(x + w * 1.02, y + h * 0.06, x + w * 1.05, y + h * 0.62, x + w / 2, y + h);
}

/** Vẽ đường viền ô (dùng để cắt ảnh theo hình). */
export function slotPath(ctx, s) {
  ctx.beginPath();
  if (s.shape === 'heart') heartPath(ctx, 0, 0, s.w, s.h);
  else if (s.shape === 'circle') ctx.ellipse(s.w / 2, s.h / 2, s.w / 2, s.h / 2, 0, 0, Math.PI * 2);
  else if (s.r) {
    const r = Math.min(s.r, s.w / 2, s.h / 2);
    ctx.moveTo(r, 0);
    ctx.arcTo(s.w, 0, s.w, s.h, r);
    ctx.arcTo(s.w, s.h, 0, s.h, r);
    ctx.arcTo(0, s.h, 0, 0, r);
    ctx.arcTo(0, 0, s.w, 0, r);
  } else ctx.rect(0, 0, s.w, s.h);
  ctx.closePath();
}

// ---------- Họa tiết dùng chung ----------
/** Chấm bi phủ một vùng. */
function dots(g, w, h, { color, gap = 18, r = 2.2 }) {
  g.add(new Konva.Shape({
    listening: false,
    sceneFunc(ctx, shape) {
      ctx.beginPath();
      for (let y = gap / 2, row = 0; y < h; y += gap, row++) {
        for (let x = (row % 2 ? gap : gap / 2); x < w; x += gap) {
          ctx.moveTo(x + r, y);
          ctx.arc(x, y, r, 0, Math.PI * 2);
        }
      }
      ctx.fillShape(shape);
    },
    fill: color,
  }));
}

function bow(g, cx, cy, color, size = 1) {
  const k = size;
  g.add(new Konva.Path({
    x: cx, y: cy, scaleX: k, scaleY: k, listening: false,
    data: 'M0 0 C-14 -22 -40 -18 -34 0 C-30 14 -10 8 0 0 C10 8 30 14 34 0 C40 -18 14 -22 0 0 M0 0 L-14 30 M0 0 L14 30',
    stroke: color, strokeWidth: 5, lineCap: 'round', lineJoin: 'round',
  }));
}

function label(g, text, { x = 0, y, w, size = 30, color = INK, font = 'Quicksand', style = 'bold', align = 'center' }) {
  g.add(new Konva.Text({ x, y, width: w, text, fontFamily: font, fontStyle: style, fontSize: size, fill: color, align, listening: false }));
}

/** Dải ô vuông màu xen kẽ (ngăn cách giữa các ô của dải pastel). */
function checker(g, x, y, w, h, a, b, step = 16) {
  for (let i = 0; i * step < w; i++) {
    g.add(new Konva.Rect({ x: x + i * step, y, width: Math.min(step, w - i * step), height: h, fill: i % 2 ? a : b, listening: false }));
  }
}

const icon = (g, data, x, y, opts) => g.add(new Konva.Path({ x, y, data, listening: false, ...opts }));

// ---------- Các mẫu ----------
const column = (n, { x, y0, w, h, gap, ...rest }) =>
  Array.from({ length: n }, (_, i) => ({ x, y: y0 + i * (h + gap), w, h, ...rest }));

export const BOOTHS = {
  // Dải nâu chấm bi, 3 ô, nơ hồng
  'strip-dots': {
    w: 300, h: 800,
    slots: column(3, { x: 26, y0: 26, w: 248, h: 190, gap: 18 }),
    draw(g, t) {
      g.add(new Konva.Rect({ width: t.w, height: t.h, fill: '#3f3437', cornerRadius: 4 }));
      dots(g, t.w, t.h, { color: '#f6dbe3' });
      bow(g, t.w / 2, 712, '#f4a6bd', 1.3);
    },
  },
  // Dải pastel vàng – hồng, 4 ô
  'strip-pastel': {
    w: 300, h: 1060,
    slots: column(4, { x: 22, y0: 22, w: 256, h: 200, gap: 30 }),
    draw(g, t) {
      g.add(new Konva.Rect({ width: t.w, height: t.h, fill: '#fff1c1', cornerRadius: 4 }));
      for (let i = 1; i < 4; i++) checker(g, 22, 22 + i * 230 - 22, 256, 14, '#f7b9cb', '#fff8de');
      g.add(new Konva.Rect({ x: 22, y: 938, width: 256, height: 100, fill: '#f9d3df', cornerRadius: 10 }));
      const band = new Konva.Group({ x: 22, y: 938, clip: { x: 0, y: 0, width: 256, height: 100 } });
      dots(band, 256, 100, { color: '#fff', gap: 16, r: 2.4 });
      g.add(band);
      label(g, '♡ best day ♡', { y: 972, w: t.w, size: 32, color: '#c2577a', font: 'Patrick Hand', style: 'normal' });
    },
  },
  // Lưới 2×2 hồng, chữ "Photo studio"
  'grid-studio': {
    w: 600, h: 760,
    slots: [
      { x: 40, y: 40, w: 244, h: 296 }, { x: 316, y: 40, w: 244, h: 296 },
      { x: 40, y: 360, w: 244, h: 296 }, { x: 316, y: 360, w: 244, h: 296 },
    ],
    draw(g, t) {
      g.add(new Konva.Rect({ width: t.w, height: t.h, fill: '#f2a7bb' }));
      label(g, 'Photo studio', { y: 684, w: t.w, size: 40, color: '#2b2326', style: 'bold italic' });
      [[22, 60], [298, 60], [22, 380], [298, 380]].forEach(([x, y], i) =>
        g.add(new Konva.Text({ x: x + 10, y, text: `▲ ${12 + i}  REMEMBER THE MOMENT`, fontFamily: 'Quicksand', fontStyle: 'bold', fontSize: 9, fill: '#2b2326', rotation: 90, listening: false })),
      );
    },
  },
  // Dải đỏ rượu, 3 ô trái tim
  'strip-hearts': {
    w: 300, h: 900,
    slots: column(3, { x: 40, y0: 40, w: 220, h: 200, gap: 40, shape: 'heart' }),
    draw(g, t) {
      g.add(new Konva.Rect({ width: t.w, height: t.h, fill: '#b5454a' }));
      // nét vẽ tim nhỏ, máy bay giấy
      icon(g, 'M0 8 C-8 -2 -2 -10 4 -4 C10 -10 16 -2 8 8 L4 13 Z', 222, 520, { stroke: '#2a1c1e', strokeWidth: 2.2, scaleX: 1.4, scaleY: 1.4 });
      icon(g, 'M0 8 C-8 -2 -2 -10 4 -4 C10 -10 16 -2 8 8 L4 13 Z', 248, 548, { stroke: '#2a1c1e', strokeWidth: 2.2 });
      icon(g, 'M0 0 L44 -18 L26 14 Z M44 -18 L18 6 M-40 22 C-26 6 -12 30 0 8', 60, 262, { stroke: '#2a1c1e', strokeWidth: 2.2, lineJoin: 'round', lineCap: 'round' });
      label(g, 'love you', { y: 790, w: t.w, size: 46, color: '#f3dcc8', font: 'Pacifico', style: 'normal' });
    },
  },
  // Thẻ trình phát nhạc (vẽ chung chung, không logo)
  'card-music': {
    w: 420, h: 640,
    slots: [{ x: 30, y: 30, w: 360, h: 360, r: 22 }],
    draw(g, t) {
      g.add(new Konva.Rect({ width: t.w, height: t.h, fill: '#727277', cornerRadius: 46 }));
      label(g, 'now playing ♪', { x: 32, y: 408, w: 300, size: 18, color: '#d9d9de', align: 'left' });
      g.add(new Konva.Line({ points: [32, 462, 388, 462], stroke: '#a9a9ae', strokeWidth: 5, lineCap: 'round' }));
      g.add(new Konva.Line({ points: [32, 462, 230, 462], stroke: '#fff', strokeWidth: 5, lineCap: 'round' }));
      g.add(new Konva.Circle({ x: 230, y: 462, radius: 7, fill: '#fff' }));
      label(g, '1:53', { x: 32, y: 476, w: 80, size: 15, color: '#d9d9de', align: 'left' });
      label(g, '-1:20', { x: 308, y: 476, w: 80, size: 15, color: '#d9d9de', align: 'right' });
      const tri = 'M0 0 L18 12 L0 24 Z';
      icon(g, tri, 112, 528, { fill: '#fff', rotation: 180, offsetX: 18, offsetY: 24 });
      icon(g, tri, 94, 528, { fill: '#fff', rotation: 180, offsetX: 18, offsetY: 24 });
      g.add(new Konva.Rect({ x: 196, y: 516, width: 9, height: 32, fill: '#fff', cornerRadius: 2 }));
      g.add(new Konva.Rect({ x: 214, y: 516, width: 9, height: 32, fill: '#fff', cornerRadius: 2 }));
      icon(g, tri, 296, 520, { fill: '#fff' });
      icon(g, tri, 314, 520, { fill: '#fff' });
      g.add(new Konva.Line({ points: [70, 596, 350, 596], stroke: '#fff', strokeWidth: 4, lineCap: 'round' }));
      g.add(new Konva.Circle({ x: 330, y: 596, radius: 12, fill: '#fff' }));
    },
  },
  // Thẻ bài đăng mạng xã hội (vẽ chung chung, không logo)
  'card-post': {
    w: 440, h: 600,
    slots: [{ x: 20, y: 76, w: 400, h: 400 }],
    draw(g, t) {
      g.add(new Konva.Rect({ width: t.w, height: t.h, fill: '#fff' }));
      g.add(new Konva.Circle({ x: 42, y: 38, radius: 17, stroke: '#e98aa8', strokeWidth: 3 }));
      label(g, 'my.day', { x: 70, y: 26, w: 200, size: 22, color: INK, align: 'left' });
      label(g, '⋯', { x: 360, y: 20, w: 60, size: 28, color: INK, align: 'right' });
      icon(g, 'M0 8 C-8 -2 -2 -10 4 -4 C10 -10 16 -2 8 8 L4 13 Z', 30, 500, { fill: '#e0424e', scaleX: 1.7, scaleY: 1.7 });
      g.add(new Konva.Circle({ x: 82, y: 510, radius: 12, stroke: INK, strokeWidth: 2.5 }));
      icon(g, 'M0 0 L26 -10 L16 16 Z M26 -10 L8 4', 108, 506, { stroke: INK, strokeWidth: 2.5, lineJoin: 'round' });
      icon(g, 'M0 0 L20 0 L20 28 L10 20 L0 28 Z', 392, 496, { fill: INK });
      label(g, '♡ 1,234 likes', { x: 22, y: 548, w: 300, size: 18, color: INK, align: 'left' });
    },
  },
  // Mặt mèo, 1 ô tròn
  'cut-cat': {
    w: 360, h: 340,
    slots: [{ x: 80, y: 120, w: 200, h: 170, shape: 'circle' }],
    draw(g) {
      icon(g, 'M40 120 L60 10 L140 70 Z M320 120 L300 10 L220 70 Z', 0, 0, { fill: '#e9b27a', stroke: '#c98a52', strokeWidth: 4, lineJoin: 'round' });
      g.add(new Konva.Ellipse({ x: 180, y: 190, radiusX: 170, radiusY: 145, fill: '#f5c48a', stroke: '#c98a52', strokeWidth: 4 }));
      icon(g, 'M62 30 L130 72 L60 100 Z', 0, 0, { fill: '#f7a8b8', scaleX: 0.9, scaleY: 0.9, x: 10, y: 12 });
      icon(g, 'M298 30 L230 72 L300 100 Z', 0, 0, { fill: '#f7a8b8', scaleX: 0.9, scaleY: 0.9, x: 26, y: 12 });
      [[120, 92], [240, 92]].forEach(([x, y]) => g.add(new Konva.Ellipse({ x, y, radiusX: 9, radiusY: 12, fill: '#4a3530' })));
      g.add(new Konva.Line({ points: [20, 190, 76, 200, 20, 222, 78, 214], stroke: '#4a3530', strokeWidth: 3, lineCap: 'round' }));
      g.add(new Konva.Line({ points: [340, 190, 284, 200, 340, 222, 282, 214], stroke: '#4a3530', strokeWidth: 3, lineCap: 'round' }));
    },
  },
  // Bánh donut hồng, 1 ô tròn
  'cut-donut': {
    w: 340, h: 340,
    slots: [{ x: 75, y: 75, w: 190, h: 190, shape: 'circle' }],
    draw(g) {
      g.add(new Konva.Circle({ x: 170, y: 170, radius: 168, fill: '#e8b27c' }));
      g.add(new Konva.Path({
        x: 170, y: 170, fill: '#f6b6c8', listening: false,
        data: 'M0 -158 C40 -150 60 -170 90 -140 C120 -118 160 -110 150 -60 C160 -20 170 20 150 60 C150 110 110 130 70 145 C30 160 -20 170 -60 150 C-100 150 -130 120 -150 80 C-170 40 -160 -10 -150 -50 C-150 -100 -110 -140 -60 -150 C-40 -160 -20 -156 0 -158 Z',
      }));
      const colors = ['#fff', '#7fbf95', '#fbe08a', '#8f7dc9', '#e98aa8'];
      for (let i = 0; i < 26; i++) {
        const a = (i / 26) * Math.PI * 2 + 0.3;
        const rr = 118 + (i % 3) * 14;
        g.add(new Konva.Rect({
          x: 170 + Math.cos(a) * rr, y: 170 + Math.sin(a) * rr, width: 16, height: 5, cornerRadius: 2.5,
          fill: colors[i % colors.length], rotation: (i * 47) % 180, offsetX: 8, offsetY: 2.5, listening: false,
        }));
      }
    },
  },
};

// ---------- Khung màu trơn (người dùng chọn màu) ----------
// Bảng 15 màu pastel người dùng chọn (mã màu ước lượng từ ảnh mẫu) + trắng, đen + "Cloud Dancer" – màu của năm 2026 (PANTONE 11-4201, HEX gần đúng #F0EEE9).
export const BOOTH_COLORS = [
  { id: 'cloud', hex: '#f0eee9' },
  { id: 'white', hex: '#ffffff' },
  { id: 'black', hex: '#2b2326' },
  { id: 'pink', hex: '#f4b1cf' },
  { id: 'babyblue', hex: '#bad6f2' },
  { id: 'aqua', hex: '#b0dcd8' },
  { id: 'salmon', hex: '#ec967f' },
  { id: 'teal', hex: '#5f9b90' },
  { id: 'plum', hex: '#8a67a0' },
  { id: 'navy', hex: '#2d5287' },
  { id: 'wine', hex: '#832c3d' },
  { id: 'coral', hex: '#f2707d' },
  { id: 'green', hex: '#98cc6c' },
  { id: 'taupe', hex: '#8c7f7b' },
  { id: 'lavender', hex: '#8c74b6' },
  { id: 'butter', hex: '#f8eba5' },
  { id: 'periwinkle', hex: '#9a9bbd' },
  { id: 'rose', hex: '#c06a82' },
];
const PLAIN_DEFAULT = '#f0eee9';
const plainBody = (g, t, item, radius = 4) => {
  const fill = item?.color || PLAIN_DEFAULT;
  // màu rất sáng → thêm viền mảnh để khung không "chìm" vào nền sáng
  const light = ['#ffffff', '#f0eee9', '#f8eba5'].includes(fill);
  g.add(new Konva.Rect({
    width: t.w, height: t.h, fill, cornerRadius: radius,
    stroke: light ? '#e4ddd6' : undefined, strokeWidth: light ? 2 : 0,
    shadowColor: '#3d2f33', shadowBlur: 14, shadowOffsetY: 6, shadowOpacity: 0.22,
  }));
};

Object.assign(BOOTHS, {
  'plain-strip3': { plain: true, w: 300, h: 760, slots: column(3, { x: 24, y0: 24, w: 252, h: 196, gap: 16 }), draw: plainBody },
  'plain-strip4': { plain: true, w: 300, h: 960, slots: column(4, { x: 24, y0: 24, w: 252, h: 190, gap: 14 }), draw: plainBody },
  'plain-grid': {
    plain: true, w: 560, h: 680,
    slots: [
      { x: 28, y: 28, w: 244, h: 270 }, { x: 288, y: 28, w: 244, h: 270 },
      { x: 28, y: 314, w: 244, h: 270 }, { x: 288, y: 314, w: 244, h: 270 },
    ],
    draw: plainBody,
  },
  'plain-duo': { plain: true, w: 560, h: 380, slots: [{ x: 26, y: 26, w: 246, h: 300 }, { x: 288, y: 26, w: 246, h: 300 }], draw: plainBody },
});

export const BOOTH_IDS = Object.keys(BOOTHS).filter((id) => !BOOTHS[id].plain);
export const PLAIN_BOOTH_IDS = Object.keys(BOOTHS).filter((id) => BOOTHS[id].plain);
