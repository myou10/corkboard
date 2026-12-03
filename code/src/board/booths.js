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

// ---------- Hình trang trí lấy từ sticker Fluent Emoji 3D (MIT) ----------
const BASE = import.meta.env.BASE_URL;
const DECO_FILES = ['ribbon', 'sparkles', 'camera', 'red_heart', 'pink_heart', 'heart_with_ribbon', 'teddy_bear', 'rabbit_face', 'paw_prints', 'star', 'love_letter'];
const decoCache = new Map();
function decoImage(file) {
  if (!decoCache.has(file)) {
    const entry = { el: null, ready: null };
    entry.ready = new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve((entry.el = img));
      img.onerror = reject;
      img.src = `${BASE}assets/stickers/fluent3d/${file}.png`;
    });
    decoCache.set(file, entry);
  }
  return decoCache.get(file);
}
/** Tải trước hình trang trí (để ảnh xem trước + hình nền xuất ra có đủ hình). */
export const preloadBoothDecos = () => Promise.all(DECO_FILES.map((f) => decoImage(f).ready.catch(() => {})));

/** Đặt 1 hình trang trí, tâm tại (x, y). flip: lật ngang (vd. cánh bên trái). */
function deco(g, file, x, y, size, { rotation = 0, flip = false, opacity = 1 } = {}) {
  const node = new Konva.Image({
    x, y, width: size, height: size, offsetX: size / 2, offsetY: size / 2,
    rotation, scaleX: flip ? -1 : 1, opacity, listening: false,
  });
  const e = decoImage(file);
  if (e.el) node.image(e.el);
  else e.ready.then((el) => { node.image(el); node.getLayer()?.batchDraw(); }).catch(() => {});
  g.add(node);
}

/**
 * Cánh thiên thần kiểu hoạt hình vẽ bằng code (theo phong cách ảnh mẫu người dùng gửi, tự vẽ lại):
 * cánh trắng phồng, đầu cánh tròn vểnh lên, mép dưới 3 múi mây, quầng sáng hồng như đèn neon,
 * đường viền hồng song song mép, 2 đường chia lớp lông từ khe giữa các múi, xoắn ốc ở gốc, 3 ngôi sao.
 * Gốc cánh ở (x, y), cánh xòe sang phải; flip: true → xòe sang trái. size: bề ngang (cao ≈ 0.8 × size).
 */
const WING_PATH = new Path2D(
  'M0.02 0.3 C0.25 0.12 0.6 0.02 0.86 0.03 C1 0.04 1.04 0.2 0.94 0.27 ' +
  'C0.98 0.36 0.86 0.42 0.78 0.36 C0.8 0.5 0.64 0.58 0.56 0.48 ' +
  'C0.56 0.7 0.3 0.78 0.16 0.7 C0.02 0.64 -0.02 0.45 0.02 0.3 Z',
);
// đường chia lớp lông: từ khe giữa 2 múi chạy vào trong
const WING_FEATHERS = new Path2D(
  'M0.84 0.33 Q0.66 0.3 0.5 0.36 M0.62 0.46 Q0.52 0.42 0.44 0.46',
);
function wingStar(c, x, y, r) {
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const rr = i % 2 ? r * 0.42 : r;
    const ang = -Math.PI / 2 + (i * Math.PI) / 5;
    c.lineTo(x + Math.cos(ang) * rr, y + Math.sin(ang) * rr);
  }
  c.closePath();
  c.fill();
}
function angelWing(g, x, y, size, { flip = false, rotation = 0, fill = '#ffffff', line = '#f3a9c2', glow = 'rgba(243,140,178,0.85)' } = {}) {
  const S = size;
  g.add(new Konva.Shape({
    x, y, rotation, scaleX: flip ? -1 : 1, listening: false,
    sceneFunc(ctx) {
      const c = ctx._context;
      c.save();
      c.scale(S, S);
      c.translate(0, -0.42); // gốc cánh (giữa mép trái) nằm tại (x, y)
      c.lineJoin = 'round';
      c.lineCap = 'round';
      // thân cánh trắng + quầng sáng hồng (vẽ 2 lần cho sáng đậm hơn)
      c.shadowColor = glow;
      c.shadowBlur = S * 0.09;
      c.fillStyle = fill;
      c.fill(WING_PATH);
      c.fill(WING_PATH);
      c.shadowBlur = 0;
      // đường hồng song song mép: cắt theo hình cánh, tô nét hồng dày rồi nét trắng mỏng hơn
      c.save();
      c.clip(WING_PATH);
      c.strokeStyle = line;
      c.lineWidth = 0.175;
      c.stroke(WING_PATH);
      c.strokeStyle = fill;
      c.lineWidth = 0.14;
      c.stroke(WING_PATH);
      c.restore();
      // đường chia lớp lông + xoắn ốc
      c.strokeStyle = line;
      c.lineWidth = 0.022;
      c.stroke(WING_FEATHERS);
      c.beginPath();
      for (let i = 0; i <= 80; i++) {
        const t = i / 80;
        const ang = Math.PI * 0.95 + t * Math.PI * 3;
        const r = 0.11 * (1 - t * 0.78);
        const px = 0.3 + Math.cos(ang) * r;
        const py = 0.55 + Math.sin(ang) * r;
        if (i) c.lineTo(px, py);
        else c.moveTo(px, py);
      }
      c.stroke();
      // 3 ngôi sao nhỏ
      c.fillStyle = line;
      wingStar(c, 0.8, 0.16, 0.05);
      wingStar(c, 0.7, 0.21, 0.028);
      wingStar(c, 0.47, 0.64, 0.026);
      c.restore();
    },
  }));
}

/** Viền răng cưa tròn (kiểu ren / tem thư) dọc theo đoạn thẳng. */
function scallop(g, x1, y1, x2, y2, r, fill) {
  const len = Math.hypot(x2 - x1, y2 - y1);
  const n = Math.max(1, Math.round(len / (r * 2)));
  g.add(new Konva.Shape({
    listening: false, fill,
    sceneFunc(ctx, shape) {
      ctx.beginPath();
      for (let i = 0; i <= n; i++) {
        const x = x1 + ((x2 - x1) * i) / n;
        const y = y1 + ((y2 - y1) * i) / n;
        ctx.moveTo(x + r, y);
        ctx.arc(x, y, r, 0, Math.PI * 2);
      }
      ctx.fillShape(shape);
    },
  }));
}

/** Nhãn chữ trên nền khối màu (kiểu "angel" trong khung thiên thần). */
function tag(g, text, x, y, { bg, fg, size = 30 }) {
  const t = new Konva.Text({ x, y, text, fontFamily: 'Quicksand', fontStyle: 'bold', fontSize: size, fill: fg, padding: 8, listening: false });
  g.add(new Konva.Rect({ x, y, width: t.width(), height: t.height(), fill: bg, cornerRadius: 4, listening: false }));
  g.add(t);
}

/** Hoa văn caro quả trám (argyle). */
function argyle(g, w, h, a, b, size = 60) {
  g.add(new Konva.Rect({ width: w, height: h, fill: a, listening: false }));
  g.add(new Konva.Shape({
    listening: false, fill: b,
    sceneFunc(ctx, shape) {
      ctx.beginPath();
      for (let y = 0; y < h + size; y += size) {
        for (let x = (y / size) % 2 ? size / 2 : 0; x < w + size; x += size) {
          ctx.moveTo(x, y - size / 2);
          ctx.lineTo(x + size / 2, y);
          ctx.lineTo(x, y + size / 2);
          ctx.lineTo(x - size / 2, y);
          ctx.closePath();
        }
      }
      ctx.fillShape(shape);
    },
  }));
}

/** Phong bì: nắp tam giác + thân, nền chấm bi / kẻ ô, viền răng cưa. */
function envelope(g, t, { bg, pattern, dot, border }) {
  const W = t.w;
  const flapH = 190;
  const body = new Konva.Group({ listening: false });
  const shape = (ctx) => {
    ctx.beginPath();
    ctx.moveTo(0, flapH);
    ctx.lineTo(W / 2, 10);
    ctx.lineTo(W, flapH);
    ctx.lineTo(W, t.h);
    ctx.lineTo(0, t.h);
    ctx.closePath();
  };
  g.add(new Konva.Shape({ sceneFunc: (ctx, sh) => { shape(ctx); ctx.fillStrokeShape(sh); }, fill: bg, stroke: border, strokeWidth: 8, lineJoin: 'round', shadowColor: '#3d2f33', shadowBlur: 14, shadowOffsetY: 6, shadowOpacity: 0.22 }));
  const clip = new Konva.Group({ clipFunc: shape, listening: false });
  if (pattern === 'dots') dots(clip, W, t.h, { color: dot, gap: 20, r: 2.6 });
  else {
    clip.add(new Konva.Shape({
      listening: false, stroke: dot, strokeWidth: 1.5,
      sceneFunc(ctx, sh) {
        ctx.beginPath();
        for (let x = 0; x <= W; x += 24) { ctx.moveTo(x, 0); ctx.lineTo(x, t.h); }
        for (let y = 0; y <= t.h; y += 24) { ctx.moveTo(0, y); ctx.lineTo(W, y); }
        ctx.strokeShape(sh);
      },
    }));
  }
  g.add(clip);
  // viền răng cưa bên trong nắp và thân
  scallop(g, 24, flapH, W / 2, 30, 7, '#fff');
  scallop(g, W / 2, 30, W - 24, flapH, 7, '#fff');
  g.add(new Konva.Line({ points: [0, flapH, W, flapH], stroke: border, strokeWidth: 6, listening: false }));
  g.add(new Konva.Line({ points: [0, 470, W, 470], stroke: border, strokeWidth: 4, dash: [14, 8], listening: false }));
  scallop(g, 20, t.h - 16, W - 20, t.h - 16, 7, '#fff');
  g.add(body);
}

/** Tem thư (viền răng cưa trắng) quanh ô ảnh. */
function stamp(g, s, color, labelText) {
  g.add(new Konva.Rect({ x: s.x - 14, y: s.y - 40, width: s.w + 28, height: s.h + 54, fill: '#fff', listening: false, shadowColor: '#3d2f33', shadowBlur: 6, shadowOpacity: 0.18 }));
  const x1 = s.x - 14, y1 = s.y - 40, x2 = s.x + s.w + 14, y2 = s.y + s.h + 14;
  scallop(g, x1, y1, x2, y1, 5, color); scallop(g, x1, y2, x2, y2, 5, color);
  scallop(g, x1, y1, x1, y2, 5, color); scallop(g, x2, y1, x2, y2, 5, color);
  label(g, labelText, { x: s.x, y: s.y - 34, w: s.w, size: 22, color: '#d13a5e', font: 'Baloo 2' });
}

/** Thân phong bì: đường kẻ địa chỉ + chữ "love of my life". */
function letterText(g, ink) {
  for (let i = 0; i < 4; i++) g.add(new Konva.Line({ points: [44, 250 + i * 26, 290, 250 + i * 26], stroke: ink, strokeWidth: 2.5, dash: [10, 6], listening: false }));
  label(g, 'love of\nmy life', { x: 40, y: 362, w: 280, size: 44, color: ink, font: 'Baloo 2', align: 'left' });
}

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
    w: 600, h: 780,
    slots: [
      { x: 44, y: 60, w: 240, h: 290 }, { x: 316, y: 60, w: 240, h: 290 },
      { x: 44, y: 376, w: 240, h: 290 }, { x: 316, y: 376, w: 240, h: 290 },
    ],
    draw(g, t) {
      g.add(new Konva.Rect({ width: t.w, height: t.h, fill: '#f2a7bb', cornerRadius: 10, shadowColor: '#3d2f33', shadowBlur: 14, shadowOffsetY: 6, shadowOpacity: 0.22 }));
      dots(g, t.w, t.h, { color: '#fbd3de', gap: 22, r: 3 });
      // viền trắng quanh từng ô (như ảnh in)
      t.slots.forEach((s) => g.add(new Konva.Rect({ x: s.x - 8, y: s.y - 8, width: s.w + 16, height: s.h + 16, fill: '#fff', cornerRadius: 6, listening: false })));
      label(g, 'Photo studio', { x: 40, y: 698, w: t.w - 80, size: 44, color: '#fff', font: 'Pacifico', style: 'normal' });
      deco(g, 'camera', 70, 716, 70, { rotation: -12 });
      deco(g, 'heart_with_ribbon', 532, 716, 62, { rotation: 10 });
      deco(g, 'ribbon', t.w / 2, 30, 96);
      deco(g, 'sparkles', 34, 40, 50, { rotation: -10 });
      deco(g, 'sparkles', 568, 360, 44, { rotation: 12 });
    },
  },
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
    w: 440, h: 690,
    slots: [{ x: 20, y: 76, w: 400, h: 400 }],
    draw(g, t) {
      g.add(new Konva.Rect({ width: t.w, height: t.h, fill: '#fff', cornerRadius: 6, shadowColor: '#3d2f33', shadowBlur: 14, shadowOffsetY: 6, shadowOpacity: 0.22 }));
      g.add(new Konva.Circle({ x: 42, y: 38, radius: 17, stroke: '#e98aa8', strokeWidth: 3 }));
      g.add(new Konva.Circle({ x: 42, y: 38, radius: 12, fill: '#fbd3de' }));
      label(g, 'my.day', { x: 70, y: 22, w: 200, size: 21, color: INK, align: 'left' });
      label(g, 'Đà Lạt, Việt Nam', { x: 70, y: 46, w: 240, size: 13, color: '#8a7a7f', align: 'left', style: 'normal' });
      label(g, '⋯', { x: 360, y: 20, w: 60, size: 28, color: INK, align: 'right' });
      // hàng biểu tượng + số lượt thích / bình luận / chia sẻ
      const y = 500;
      icon(g, 'M0 8 C-8 -2 -2 -10 4 -4 C10 -10 16 -2 8 8 L4 13 Z', 26, y, { fill: '#e0424e', scaleX: 1.6, scaleY: 1.6 });
      label(g, '12,4k', { x: 54, y: y - 2, w: 70, size: 17, color: INK, align: 'left' });
      g.add(new Konva.Circle({ x: 140, y: y + 9, radius: 11, stroke: INK, strokeWidth: 2.4 }));
      label(g, '865', { x: 158, y: y - 2, w: 60, size: 17, color: INK, align: 'left' });
      icon(g, 'M0 0 L24 -9 L15 15 Z M24 -9 L7 4', 214, y + 6, { stroke: INK, strokeWidth: 2.4, lineJoin: 'round' });
      label(g, '2,1k', { x: 246, y: y - 2, w: 60, size: 17, color: INK, align: 'left' });
      icon(g, 'M0 0 L18 0 L18 26 L9 19 L0 26 Z', 396, y - 4, { fill: INK });
      label(g, 'Được thích bởi bestie và 12.398 người khác', { x: 22, y: 540, w: 400, size: 14, color: INK, align: 'left' });
      label(g, 'my.day  hôm nay đẹp trời ghê ✨ #corkboard', { x: 22, y: 566, w: 400, size: 15, color: INK, align: 'left', style: 'normal' });
      label(g, 'Xem tất cả 865 bình luận', { x: 22, y: 596, w: 400, size: 14, color: '#9b8c91', align: 'left', style: 'normal' });
      label(g, '2 GIỜ TRƯỚC', { x: 22, y: 624, w: 300, size: 11, color: '#b3a6aa', align: 'left' });
      deco(g, 'sparkles', 405, 650, 40);
    },
  },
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

// ---------- Khung lá thư (phong bì) ----------
const LETTER_SLOT = { x: 344, y: 250, w: 140, h: 170 };
const letter = (bg, pattern, dot, border, ink, friend) => ({
  w: 520, h: 720,
  slots: [LETTER_SLOT],
  draw(g, t) {
    envelope(g, t, { bg, pattern, dot, border });
    stamp(g, LETTER_SLOT, border, 'my love');
    letterText(g, ink);
    deco(g, 'ribbon', t.w / 2, 128, 96);
    deco(g, friend, 390, 600, 150, { rotation: -8 });
    label(g, 'happy\nday ♡', { x: 50, y: 520, w: 220, size: 42, color: ink, font: 'Baloo 2', align: 'left' });
    deco(g, 'pink_heart', 240, 530, 40, { rotation: 14 });
    deco(g, 'red_heart', 70, 660, 34, { rotation: -12 });
    deco(g, 'sparkles', 470, 470, 40);
  },
});
Object.assign(BOOTHS, {
  'letter-yellow': letter('#fbf0b8', 'dots', '#f5a8bf', '#e0457b', '#c8264f', 'teddy_bear'),
  'letter-pink': letter('#fbd5e0', 'dots', '#ffffff', '#d83a6c', '#b8214a', 'rabbit_face'),
  'letter-blue': letter('#e5f0fb', 'grid', '#c6dbf2', '#e0457b', '#c8264f', 'teddy_bear'),
  // Phong bì caro quả trám, khung ren trắng
  'letter-lace': {
    w: 520, h: 760,
    slots: [{ x: 70, y: 200, w: 380, h: 300 }],
    draw(g, t) {
      const outline = (ctx) => {
        ctx.beginPath();
        ctx.moveTo(0, 150); ctx.lineTo(t.w / 2, 30); ctx.lineTo(t.w, 150);
        ctx.lineTo(t.w, t.h); ctx.lineTo(0, t.h); ctx.closePath();
      };
      g.add(new Konva.Shape({ sceneFunc: (ctx, sh) => { outline(ctx); ctx.fillShape(sh); }, fill: '#6e5560', shadowColor: '#3d2f33', shadowBlur: 14, shadowOffsetY: 6, shadowOpacity: 0.25 }));
      const clip = new Konva.Group({ clipFunc: outline, listening: false });
      argyle(clip, t.w, t.h, '#6e5560', '#5d4651', 64);
      g.add(clip);
      // khung ren trắng có tim nhỏ
      const s = { x: 70, y: 200, w: 380, h: 300 };
      g.add(new Konva.Rect({ x: s.x - 26, y: s.y - 26, width: s.w + 52, height: s.h + 52, fill: '#fff', listening: false }));
      [[s.x - 26, s.y - 26, s.x + s.w + 26, s.y - 26], [s.x - 26, s.y + s.h + 26, s.x + s.w + 26, s.y + s.h + 26],
        [s.x - 26, s.y - 26, s.x - 26, s.y + s.h + 26], [s.x + s.w + 26, s.y - 26, s.x + s.w + 26, s.y + s.h + 26]]
        .forEach(([a, b, c, d]) => scallop(g, a, b, c, d, 9, '#fff'));
      g.add(new Konva.Rect({ x: s.x - 10, y: s.y - 10, width: s.w + 20, height: s.h + 20, stroke: '#3d2f33', strokeWidth: 1.5, dash: [2, 5], listening: false }));
      g.add(new Konva.Line({ points: [0, 560, t.w, 560], stroke: '#8a6f7b', strokeWidth: 2, dash: [10, 8], listening: false }));
      scallop(g, 0, t.h, t.w, t.h, 9, '#fff');
      deco(g, 'ribbon', 86, 186, 90, { rotation: -18 });
      deco(g, 'rabbit_face', t.w / 2, 60, 90);
      deco(g, 'paw_prints', 200, 620, 60, { rotation: -10 });
      deco(g, 'paw_prints', 320, 650, 60, { rotation: 12 });
      deco(g, 'pink_heart', 430, 600, 44, { rotation: 10 });
    },
  },
  // ---------- Khung cánh thiên thần ----------
  'angel-heart': {
    w: 640, h: 600,
    slots: [{ x: 110, y: 70, w: 420, h: 400, shape: 'heart' }],
    draw(g, t) {
      g.add(new Konva.Rect({ width: t.w, height: t.h, fill: '#f9e1ea', shadowColor: '#3d2f33', shadowBlur: 14, shadowOffsetY: 6, shadowOpacity: 0.2 }));
      dots(g, t.w, t.h, { color: '#fdf1f5', gap: 26, r: 3 });
      // Cánh vẽ bằng code, gốc nằm sau mép tim (ô ảnh vẽ đè lên gốc cánh)
      angelWing(g, 140, 200, 130, { flip: true, rotation: 8 });
      angelWing(g, 500, 200, 130, { rotation: -8 });
      angelWing(g, 316, 44, 56, { flip: true });
      angelWing(g, 324, 44, 56);
      tag(g, 'angel', 36, 500, { bg: '#5c4033', fg: '#fbe3ec', size: 34 });
      tag(g, 'baby', 494, 500, { bg: '#5c4033', fg: '#fbe3ec', size: 34 });
      deco(g, 'sparkles', 590, 50, 46);
      deco(g, 'sparkles', 50, 50, 36, { flip: true });
    },
  },
  'angel-strip': {
    w: 340, h: 1000,
    slots: column(3, { x: 30, y0: 70, w: 280, h: 240, gap: 60, shape: 'circle' }),
    draw(g, t) {
      g.add(new Konva.Rect({ width: t.w, height: t.h, fill: '#5c4033', shadowColor: '#3d2f33', shadowBlur: 14, shadowOffsetY: 6, shadowOpacity: 0.25 }));
      dots(g, t.w, t.h, { color: '#f9d7e3', gap: 48, r: 5 });
      tag(g, 'your', 10, 10, { bg: '#f9e1ea', fg: '#5c4033', size: 26 });
      tag(g, 'little', 240, 610, { bg: '#f9e1ea', fg: '#5c4033', size: 26 });
      tag(g, 'angel', 10, 940, { bg: '#f9e1ea', fg: '#5c4033', size: 26 });
      angelWing(g, 92, 340, 80, { flip: true });
      angelWing(g, 248, 340, 80);
      angelWing(g, 276, 966, 44, { flip: true });
      angelWing(g, 280, 966, 44);
    },
  },
});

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
// Nhóm hiển thị trong ngăn Photobooth
export const BOOTH_GROUPS = [
  ['strips', ['strip-dots', 'strip-pastel', 'grid-studio', 'strip-hearts']],
  ['letters', ['letter-yellow', 'letter-pink', 'letter-blue', 'letter-lace']],
  ['angel', ['angel-heart', 'angel-strip']],
  ['apps', ['card-music', 'card-post', 'cut-cat', 'cut-donut']],
];
export const PLAIN_BOOTH_IDS = Object.keys(BOOTHS).filter((id) => BOOTHS[id].plain);
