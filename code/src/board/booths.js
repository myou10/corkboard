// Khung photobooth nhiều ô – tự vẽ bằng Konva (hình + màu cơ bản, không nhân vật / logo có bản quyền).
// Mỗi mẫu: kích thước (w, h), các ô ảnh (slots) và hàm vẽ nền/trang trí.
// Dữ liệu trên bảng: { type: 'booth', template, slots: [imageId | null, ...] }.
import Konva from 'konva';
import { shadowedRect, addPaperGrain, addAmbient, withContact } from './material.js';
import { cuteBow, bowColors, glossyHeart, sparkle, canvasShape, mix } from './ornaments.js';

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
  slotShape(ctx, s);
}

/** Đường viền ô dưới dạng đường con (không beginPath) – ghép được với đường khác (bóng trong ô). */
export function slotShape(ctx, s) {
  if (s.shape === 'heart') heartPath(ctx, 0, 0, s.w, s.h);
  else if (s.shape === 'circle') {
    ctx.moveTo(s.w, s.h / 2);
    ctx.ellipse(s.w / 2, s.h / 2, s.w / 2, s.h / 2, 0, 0, Math.PI * 2);
  } else if (s.shape === 'cd') {
    // mặt đĩa CD: hình tròn có lỗ giữa (vòng trong vẽ ngược chiều → khoét lỗ)
    ctx.moveTo(s.w, s.h / 2);
    ctx.arc(s.w / 2, s.h / 2, s.w / 2, 0, Math.PI * 2, false);
    ctx.moveTo(s.w / 2 + s.hole, s.h / 2);
    ctx.arc(s.w / 2, s.h / 2, s.hole, 0, Math.PI * 2, true);
  }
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

/** Font chữ trên khung: tải nếu chưa có, tải xong thì đo + vẽ lại chữ (canvas không tự tải font). */
const BOOTH_FONTS = [['Quicksand', 'bold'], ['Baloo 2', 'bold'], ['Patrick Hand', 'normal'], ['Pacifico', 'normal'], ['Space Mono', 'normal']];
const fontSpecOf = (font, style) => `${style === 'bold' ? 700 : 400} 40px "${font}"`;
export const preloadBoothFonts = () =>
  Promise.all(BOOTH_FONTS.map(([f, st]) => document.fonts?.load(fontSpecOf(f, st)).catch(() => {})));
function whenFont(node, font, style) {
  const spec = fontSpecOf(font, style);
  if (!document.fonts || document.fonts.check(spec)) return;
  document.fonts.load(spec).then(() => {
    const fs = node.fontSize();
    node.fontSize(fs + 0.01); // đổi tạm để Konva đo lại chữ theo font thật
    node.fontSize(fs);
    node.getLayer()?.batchDraw();
  }).catch(() => {});
}

function label(g, text, { x = 0, y, w, size = 30, color = INK, font = 'Quicksand', style = 'bold', align = 'center', spacing = 0, opacity = 1, shadow = false, wrap, ellipsis }) {
  const node = new Konva.Text({
    x, y, width: w, text, ...(wrap ? { wrap, ellipsis, height: size * 1.3 } : {}), fontFamily: font, fontStyle: style, fontSize: size, fill: color, align, letterSpacing: spacing, opacity, listening: false,
    ...(shadow ? { shadowColor: '#3d2f33', shadowBlur: 6, shadowOffsetY: 2, shadowOpacity: 0.25 } : {}),
  });
  g.add(node);
  whenFont(node, font, style);
  return node;
}
/** Chữ in nhỏ kiểu mã phim / dấu ngày (font đơn cách). */
const micro = (g, text, o) => label(g, text, { font: 'Space Mono', style: 'normal', ...o });

/** Giấy chữ nhật: chuyển màu dọc nhẹ, bóng đổ 2 lớp, vân giấy. */
function paper(g, t, { from, to, radius = 4 }) {
  shadowedRect(g, {
    width: t.w, height: t.h, cornerRadius: radius,
    fillLinearGradientStartPoint: { x: 0, y: 0 }, fillLinearGradientEndPoint: { x: 0, y: t.h },
    fillLinearGradientColorStops: [0, from, 1, to],
  });
  addPaperGrain(g, { w: t.w, h: t.h, cornerRadius: radius });
}

/** Dải giấy có 2 mép dọc lượn sóng mềm (kiểu tem / giấy cắt kéo răng cưa tròn). amp: độ lượn, period: bước sóng. */
function wavyStrip(ctx, w, h, amp, period) {
  const n = Math.max(2, Math.round(h / period));
  const step = h / n;
  ctx.beginPath();
  ctx.moveTo(amp, 0);
  ctx.lineTo(w - amp, 0);
  for (let i = 0; i < n; i++) ctx.quadraticCurveTo(w + amp * 0.6, i * step + step / 2, w - amp, (i + 1) * step);
  ctx.lineTo(amp, h);
  for (let i = n; i > 0; i--) ctx.quadraticCurveTo(-amp * 0.6, i * step - step / 2, amp, (i - 1) * step);
  ctx.closePath();
}

/** Lỗ đục phim 35mm hai bên dải (đường con, dùng với fillRule evenodd để khoét lỗ). */
function filmHoles(ctx, t) {
  const hw = 15, hh = 10, r = 2.6, gap = 24;
  for (let y = 12; y + hh < t.h - 6; y += gap) {
    for (const x of [10, t.w - 10 - hw]) {
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + hw, y, x + hw, y + hh, r);
      ctx.arcTo(x + hw, y + hh, x, y + hh, r);
      ctx.arcTo(x, y + hh, x, y, r);
      ctx.arcTo(x, y, x + hw, y, r);
      ctx.closePath();
    }
  }
}

const icon = (g, data, x, y, opts) => g.add(new Konva.Path({ x, y, data, listening: false, ...opts }));

// ---------- Hình trang trí lấy từ sticker Fluent Emoji 3D (MIT) ----------
const BASE = import.meta.env.BASE_URL;
// chỉ tải trước emoji còn dùng (khung lá thư đã bỏ gấu, thỏ, dấu chân, tim nhựa…)
const DECO_FILES = ['sparkles', 'camera', 'heart_with_ribbon', 'wings/angel_wing_pink'];
const decoCache = new Map();
function decoImage(file) {
  if (!decoCache.has(file)) {
    const entry = { el: null, ready: null };
    entry.ready = new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve((entry.el = img));
      img.onerror = reject;
      img.src = file.includes('/') ? `${BASE}assets/stickers/${file}.png` : `${BASE}assets/stickers/fluent3d/${file}.png`;
    });
    decoCache.set(file, entry);
  }
  return decoCache.get(file);
}
/** Tải trước hình trang trí (để ảnh xem trước + hình nền xuất ra có đủ hình). */
export const preloadBoothDecos = () => Promise.all([
  preloadBoothFonts(),
  ...DECO_FILES.map((f) => decoImage(f).ready.catch(() => {})),
  ...Object.values(BOOTHS).filter((t) => t.frameImage).map((t) => frameImage(t.frameImage).ready.catch(() => {})),
]);

// ---------- Khung bằng file ảnh (PNG/SVG có lỗ trong suốt) ----------
// Một mẫu khung có thể khai báo frameImage: 'ten-file.png' (đặt trong public/assets/frames/).
// Ảnh được kéo giãn phủ đúng t.w × t.h và nằm TRÊN các ô ảnh (lớp overlay) → lỗ trong suốt của file
// phải trùng với toạ độ slots. Thay thiết kế = thay file, không cần sửa code. Xem docs/ARCHITECTURE.md.
const frameCache = new Map();
function frameImage(file) {
  if (!frameCache.has(file)) {
    const entry = { el: null, ready: null };
    entry.ready = new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve((entry.el = img));
      img.onerror = reject;
      img.src = /^(data:|blob:|https?:)/.test(file) ? file : `${BASE}assets/frames/${file}`;
    });
    frameCache.set(file, entry);
  }
  return frameCache.get(file);
}
/** Đặt ảnh khung phủ toàn mẫu (dùng trong lớp overlay). */
export function addFrameImage(g, t) {
  const node = new Konva.Image({ width: t.w, height: t.h, listening: false });
  const e = frameImage(t.frameImage);
  if (e.el) node.image(e.el);
  else e.ready.then((el) => { node.image(el); node.getLayer()?.batchDraw(); }).catch(() => {});
  g.add(node);
}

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
 * Cánh thiên thần: ảnh người dùng chọn (input/wings.png, icon Flaticon – người dùng đã duyệt dùng),
 * tách cánh phải, đổi sang hồng (nền #fde2eb + nét #e98aa8 làm mỏng, đồng bộ viền tim),
 * lưu ở public/assets/stickers/wings/angel_wing_pink.png. Chỉ dùng trong khung, KHÔNG đưa vào ngăn sticker.
 * Gốc cánh (mép trong, giữa chiều cao) ở (x, y); cánh xòe sang phải, flip: true → xòe sang trái.
 * size: bề ngang phần cánh.
 */
const WING_IMG = { w: 262, h: 228, pad: 8, cw: 246, ch: 212 }; // kích thước file ảnh (px)
function angelWing(g, x, y, size, { flip = false, rotation = 0 } = {}) {
  const k = size / WING_IMG.cw;
  const node = new Konva.Image({
    x, y, rotation, listening: false,
    width: WING_IMG.w * k, height: WING_IMG.h * k,
    offsetX: WING_IMG.pad * k, offsetY: (WING_IMG.pad + WING_IMG.ch * 0.5) * k,
    scaleX: flip ? -1 : 1,
  });
  const e = decoImage('wings/angel_wing_pink');
  if (e.el) node.image(e.el);
  else e.ready.then((el) => { node.image(el); node.getLayer()?.batchDraw(); }).catch(() => {});
  g.add(node);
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

// ---------- Các mẫu ----------
const column = (n, { x, y0, w, h, gap, ...rest }) =>
  Array.from({ length: n }, (_, i) => ({ x, y: y0 + i * (h + gap), w, h, ...rest }));

export const BOOTHS = {
  // Dải in photobooth kiểu Hàn: giấy nâu espresso chấm bi hồng, 3 ô, nơ satin hồng + chữ in nhỏ
  'strip-dots': {
    w: 300, h: 800,
    slots: column(3, { x: 26, y0: 26, w: 248, h: 190, gap: 18 }),
    draw(g, t) {
      paper(g, t, { from: '#463a3e', to: '#2f2629', radius: 4 });
      dots(g, t.w, t.h, { color: 'rgba(246, 214, 224, 0.85)', gap: 18, r: 2 });
      canvasShape(g, (c) => cuteBow(c, t.w / 2, 690, 44, bowColors('#f4a6bd')), { shadow: true });
      micro(g, '♡  PHOTO STRIP  ♡', { y: 748, w: t.w, color: '#f6dbe3', size: 12, spacing: 3 });
      micro(g, 'CB · ROLL 03 · 4×6', { y: 770, w: t.w, color: '#f6dbe3', size: 9, spacing: 2, opacity: 0.55 });
    },
  },
  // Dải purikura pastel kiểu Nhật: giấy kem vàng mép lượn như tem, đường đục lỗ + tim giữa các ô, nhãn hồng
  'strip-pastel': {
    w: 300, h: 1060,
    slots: column(4, { x: 22, y0: 22, w: 256, h: 200, gap: 30 }),
    draw(g, t) {
      const edge = (ctx) => wavyStrip(ctx, t.w, t.h, 3, 22);
      addAmbient(g, { w: t.w, h: t.h });
      withContact(g, new Konva.Shape({
        sceneFunc: (ctx, sh) => { edge(ctx); ctx.fillShape(sh); },
        fillLinearGradientStartPoint: { x: 0, y: 0 }, fillLinearGradientEndPoint: { x: 0, y: t.h },
        fillLinearGradientColorStops: [0, '#fff6d8', 1, '#ffe7b5'],
      }));
      addPaperGrain(g, { w: t.w, h: t.h, clipFunc: edge });
      // đường đục lỗ + tim nhỏ giữa các ô
      for (let i = 1; i < 4; i++) {
        const y = 22 + i * 230 - 15;
        g.add(new Konva.Line({ points: [30, y, t.w - 30, y], stroke: 'rgba(214, 140, 160, 0.55)', strokeWidth: 2.6, dash: [0.1, 7], lineCap: 'round', listening: false }));
        canvasShape(g, (c) => glossyHeart(c, t.w / 2, y, 14, '#f59ab3'), { shadow: true });
      }
      // nhãn dưới: hồng, chấm trắng, đường chỉ may
      const band = { x: 22, y: 936, w: 256, h: 102 };
      withContact(g, new Konva.Rect({
        x: band.x, y: band.y, width: band.w, height: band.h, cornerRadius: 14, listening: false,
        fillLinearGradientStartPoint: { x: 0, y: 0 }, fillLinearGradientEndPoint: { x: 0, y: band.h },
        fillLinearGradientColorStops: [0, '#fcdbe5', 1, '#f6bfd0'],
      }));
      const dotsBand = new Konva.Group({ x: band.x, y: band.y, listening: false, clip: { x: 0, y: 0, width: band.w, height: band.h } });
      dots(dotsBand, band.w, band.h, { color: 'rgba(255,255,255,0.7)', gap: 16, r: 2 });
      g.add(dotsBand);
      g.add(new Konva.Rect({ x: band.x + 6, y: band.y + 6, width: band.w - 12, height: band.h - 12, cornerRadius: 10, stroke: 'rgba(255,255,255,0.9)', strokeWidth: 1.6, dash: [5, 4], listening: false }));
      label(g, 'best day', { y: 964, w: t.w, size: 40, color: '#c2577a', font: 'Patrick Hand', style: 'normal' });
      canvasShape(g, (c) => { sparkle(c, 70, 984, 9, '#ffffff'); sparkle(c, 232, 978, 7, '#ffffff'); sparkle(c, 244, 1002, 4, '#ffffff', { alpha: 0.8 }); });
    },
  },
  // Lưới 2×2 kiểu studio Hàn: giấy hồng chấm bi, ảnh in viền trắng, chữ "Photo studio" (đã bỏ nơ + chữ nhỏ theo yêu cầu)
  'grid-studio': {
    w: 600, h: 780,
    slots: [
      { x: 44, y: 60, w: 240, h: 290 }, { x: 316, y: 60, w: 240, h: 290 },
      { x: 44, y: 376, w: 240, h: 290 }, { x: 316, y: 376, w: 240, h: 290 },
    ],
    draw(g, t) {
      paper(g, t, { from: '#f6b9c9', to: '#ec9db3', radius: 10 });
      dots(g, t.w, t.h, { color: 'rgba(255, 228, 236, 0.75)', gap: 22, r: 2.6 });
      // viền trắng quanh từng ô (như ảnh in): giấy riêng, bóng sát mép, vân giấy
      t.slots.forEach((s) => {
        const m = { x: s.x - 8, y: s.y - 8, w: s.w + 16, h: s.h + 16 };
        withContact(g, new Konva.Rect({ x: m.x, y: m.y, width: m.w, height: m.h, fill: '#fffdf9', cornerRadius: 5, listening: false }));
        addPaperGrain(g, { ...m, cornerRadius: 5 });
      });
      label(g, 'Photo studio', { x: 40, y: 696, w: t.w - 80, size: 42, color: '#ffffff', font: 'Pacifico', style: 'normal', shadow: true });
      canvasShape(g, (c) => {
        sparkle(c, 30, 34, 13, '#ffffff');
        sparkle(c, 52, 22, 6, '#ffffff', { alpha: 0.85 });
        sparkle(c, 578, 362, 11, '#ffffff');
        sparkle(c, 566, 690, 7, '#ffffff', { alpha: 0.85 });
      });
      deco(g, 'camera', 70, 716, 70, { rotation: -12 });
      deco(g, 'heart_with_ribbon', 532, 716, 62, { rotation: 10 });
    },
  },
  // Dải phim đỏ 35mm: lỗ đục 2 bên (trong suốt thật), ô tim viền kem, mã phim in mép, tim bóng
  'strip-hearts': {
    w: 300, h: 900,
    slots: column(3, { x: 40, y0: 40, w: 220, h: 200, gap: 40, shape: 'heart' }),
    draw(g, t) {
      const film = (ctx) => {
        ctx.rect(0, 0, t.w, t.h);
        filmHoles(ctx, t);
      };
      addAmbient(g, { w: t.w, h: t.h });
      withContact(g, new Konva.Shape({
        fillRule: 'evenodd',
        sceneFunc: (ctx, sh) => { ctx.beginPath(); film(ctx); ctx.fillShape(sh); },
        fillLinearGradientStartPoint: { x: 0, y: 0 }, fillLinearGradientEndPoint: { x: t.w, y: t.h },
        fillLinearGradientColorStops: [0, '#b5434a', 1, '#8a2a31'],
      }));
      addPaperGrain(g, { w: t.w, h: t.h, opacity: 0.7 });
      // mép khung phim + vệt bóng loáng dọc dải
      g.add(new Konva.Line({ points: [34, 0, 34, t.h], stroke: 'rgba(255, 214, 190, 0.16)', strokeWidth: 1.2, listening: false }));
      g.add(new Konva.Line({ points: [266, 0, 266, t.h], stroke: 'rgba(255, 214, 190, 0.16)', strokeWidth: 1.2, listening: false }));
      g.add(new Konva.Rect({
        x: 34, width: 232, height: t.h, listening: false,
        fillLinearGradientStartPoint: { x: 0, y: 0 }, fillLinearGradientEndPoint: { x: 232, y: 0 },
        fillLinearGradientColorStops: [0, 'rgba(255,255,255,0)', 0.3, 'rgba(255,255,255,0.07)', 0.42, 'rgba(255,255,255,0)', 1, 'rgba(0,0,0,0.06)'],
      }));
      // viền tim màu kem quanh ô (ảnh vẽ đè lên phần giữa)
      t.slots.forEach((s) => {
        const P = 7;
        withContact(g, new Konva.Shape({
          listening: false, fill: '#fff4ea',
          sceneFunc(ctx, sh) { ctx.beginPath(); heartPath(ctx, s.x - P, s.y - P, s.w + P * 2, s.h + P * 2); ctx.closePath(); ctx.fillShape(sh); },
        }));
      });
      // mã phim in mép (màu cam như chữ in trên phim)
      const edgeInk = '#ffc79a';
      micro(g, '▸ 12A', { x: 40, y: 254, w: 100, color: edgeInk, size: 10, spacing: 2, align: 'left', opacity: 0.85 });
      micro(g, 'LOVE 400', { x: 160, y: 254, w: 100, color: edgeInk, size: 10, spacing: 2, align: 'right', opacity: 0.85 });
      micro(g, '▸ 13', { x: 40, y: 494, w: 100, color: edgeInk, size: 10, spacing: 2, align: 'left', opacity: 0.85 });
      micro(g, '♡ ♡ ♡', { x: 160, y: 494, w: 100, color: edgeInk, size: 10, spacing: 2, align: 'right', opacity: 0.85 });
      canvasShape(g, (c) => {
        glossyHeart(c, 236, 266, 22, '#ffd3dc', { rot: 0.25 });
        glossyHeart(c, 258, 296, 13, '#ffd3dc', { rot: -0.2 });
        sparkle(c, 62, 516, 9, '#fff4ea');
        sparkle(c, 50, 500, 4, '#fff4ea', { alpha: 0.8 });
      }, { shadow: true });
      label(g, 'love you', { y: 762, w: t.w, size: 46, color: '#f8e2cf', font: 'Pacifico', style: 'normal', shadow: true });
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
    // Mèo cam kem: đầu liền khối, tai bo tròn lòng hồng, sọc trán, ô ảnh viền kem như cửa sổ,
    // không vẽ mắt (ảnh là gương mặt), má hồng, mũi + miệng "ω" dưới ảnh, 3 ria mỗi bên, nơ hồng trên tai phải.
    draw(g) {
      const FUR = '#f7c896', LINE = '#b9784a', EAR = '#f6a9bc', STRIPE = '#e8a066', DARK = '#4a3530';
      const ear = (c, d) => { // d = -1 trái, 1 phải (tâm đối xứng x = 180)
        const X = (x) => 180 + d * (x - 180);
        c.moveTo(X(46), 128);
        c.quadraticCurveTo(X(40), 40, X(62), 22);
        c.quadraticCurveTo(X(78), 12, X(104), 34);
        c.quadraticCurveTo(X(130), 54, X(156), 76);
        c.closePath();
      };
      const head = (c) => { c.moveTo(348, 202); c.ellipse(180, 202, 168, 133, 0, 0, Math.PI * 2); };
      const outline = (c) => { c.beginPath(); ear(c, -1); ear(c, 1); head(c); };
      // 1) viền ngoài: tô nét dày rồi phủ màu lông lên → chỉ còn viền ở mép khối liền
      canvasShape(g, (c) => {
        c.lineJoin = 'round';
        outline(c); c.lineWidth = 8; c.strokeStyle = LINE; c.stroke();
        c.shadowColor = 'transparent';
        c.fillStyle = FUR; // tô từng phần (tai lật gương ngược chiều vẽ → tô chung sẽ bị thủng)
        for (const part of [(q) => ear(q, -1), (q) => ear(q, 1), head]) { c.beginPath(); part(c); c.fill(); }
      }, { shadow: true });
      canvasShape(g, (c) => {
        const X = (d, x) => 180 + d * (x - 180);
        // lòng tai
        c.fillStyle = EAR;
        for (const d of [-1, 1]) {
          c.beginPath();
          c.moveTo(X(d, 62), 110);
          c.quadraticCurveTo(X(d, 58), 52, X(d, 70), 40);
          c.quadraticCurveTo(X(d, 82), 32, X(d, 100), 50);
          c.quadraticCurveTo(X(d, 118), 66, X(d, 132), 82);
          c.closePath(); c.fill();
        }
        // sọc trán
        c.strokeStyle = STRIPE; c.lineWidth = 7; c.lineCap = 'round';
        [[164, 74, 168, 86], [180, 70, 180, 86], [196, 74, 192, 86]].forEach(([a, b, x, y]) => { c.beginPath(); c.moveTo(a, b); c.lineTo(x, y); c.stroke(); });
        // viền kem quanh ô ảnh
        c.fillStyle = '#fff3e3';
        c.beginPath(); c.ellipse(180, 205, 109, 93, 0, 0, Math.PI * 2); c.fill();
        // má hồng: nằm giữa dải lông giữa mép đầu và viền kem, 2 bên đều nhau
        c.fillStyle = 'rgba(246,140,166,0.55)';
        for (const x of [43, 317]) { c.beginPath(); c.ellipse(x, 214, 18, 11, 0, 0, Math.PI * 2); c.fill(); }
        // mũi + miệng ω
        c.fillStyle = '#f08aa4'; c.strokeStyle = DARK; c.lineWidth = 2.6;
        c.beginPath(); c.moveTo(171, 303); c.quadraticCurveTo(180, 299, 189, 303); c.quadraticCurveTo(186, 311, 180, 313); c.quadraticCurveTo(174, 311, 171, 303); c.fill();
        c.beginPath(); c.moveTo(180, 313); c.quadraticCurveTo(178, 322, 169, 321); c.quadraticCurveTo(163, 320, 162, 314);
        c.moveTo(180, 313); c.quadraticCurveTo(182, 322, 191, 321); c.quadraticCurveTo(197, 320, 198, 314); c.stroke();
        // ria
        c.strokeStyle = 'rgba(74,53,48,0.75)'; c.lineWidth = 2.4;
        for (const d of [-1, 1]) {
          [[244, 14, 234], [255, 8, 256], [266, 14, 278]].forEach(([y0, x1, y1]) => {
            c.beginPath(); c.moveTo(X(d, 62), y0); c.quadraticCurveTo(X(d, 36), (y0 + y1) / 2 - 2, X(d, x1), y1); c.stroke();
          });
        }
      });
      canvasShape(g, (c) => cuteBow(c, 288, 44, 30, bowColors('#f4a6bd')), { shadow: true });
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

// ---------- Khung lá thư: chất giấy stationery (phong bì mở nắp, bưu thiếp, giấy kẻ ô, phong bì ren) ----------
// Chi tiết đều vẽ đồng bộ (sáp niêm phong, dấu bưu điện, băng keo giấy, nơ vải) – không dán emoji 3D lệch tông.
// Mỗi mẫu vẫn đúng 1 ô ảnh (bảng đã lưu dùng ô số 0), ô ảnh to hơn hẳn bản cũ.

/** Nếp gấp / mép giấy: nét tối mờ + nét sáng sát bên như nếp gấp thật. */
function fold(g, points, { dark = 'rgba(91, 74, 79, 0.2)', light = 'rgba(255, 255, 255, 0.6)', closed = false } = {}) {
  g.add(new Konva.Line({ points, closed, stroke: dark, strokeWidth: 1.6, lineJoin: 'round', listening: false }));
  g.add(new Konva.Line({ points: points.map((v, i) => v + (i % 2 ? 1.6 : 0)), closed, stroke: light, strokeWidth: 1.2, lineJoin: 'round', listening: false }));
}

/** Con dấu sáp: mép sáp loang không tròn đều, gờ tròn dập nổi, tim dập chìm ở giữa. */
function waxSeal(g, x, y, r, color, { rot = 0 } = {}) {
  canvasShape(g, (c) => {
    c.translate(x, y);
    c.rotate(rot);
    const n = 16;
    const rr = (i) => r * (1 + 0.07 * Math.sin(i * 2.7) + 0.05 * Math.cos(i * 5.3));
    c.beginPath();
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2;
      const p = [Math.cos(a) * rr(i % n), Math.sin(a) * rr(i % n)];
      if (!i) c.moveTo(...p);
      else {
        const m = a - Math.PI / n;
        c.quadraticCurveTo(Math.cos(m) * rr(i) * 1.08, Math.sin(m) * rr(i) * 1.08, ...p);
      }
    }
    const body = c.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r * 1.15);
    body.addColorStop(0, mix(color, '#ffffff', 0.35));
    body.addColorStop(0.6, color);
    body.addColorStop(1, mix(color, '#000000', 0.22));
    c.fillStyle = body;
    c.fill();
    // gờ tròn dập: rãnh tối + vệt sáng một phía (như ánh đèn chiếu nghiêng)
    c.beginPath();
    c.arc(0, 0, r * 0.68, 0, Math.PI * 2);
    c.lineWidth = r * 0.09;
    c.strokeStyle = mix(color, '#000000', 0.18);
    c.stroke();
    c.beginPath();
    c.arc(0, 0, r * 0.68 + r * 0.05, Math.PI * 0.95, Math.PI * 1.7);
    c.lineWidth = r * 0.04;
    c.strokeStyle = mix(color, '#ffffff', 0.5);
    c.stroke();
    // tim dập chìm
    const s = r * 0.6;
    c.beginPath();
    heartPath(c, -s / 2, -s * 0.45, s, s * 0.9);
    c.fillStyle = mix(color, '#000000', 0.16);
    c.fill();
    c.lineWidth = r * 0.03;
    c.strokeStyle = mix(color, '#ffffff', 0.35);
    c.stroke();
  }, { shadow: true });
}

/** Dấu bưu điện: 2 vòng tròn nét mảnh mờ + chữ ở giữa + các đường sóng huỷ tem kéo sang một bên. */
function postmark(g, x, y, r, lines, color, { waves = -1 } = {}) {
  canvasShape(g, (c) => {
    c.translate(x, y);
    c.globalAlpha = 0.5;
    c.strokeStyle = color;
    c.lineWidth = 1.6;
    c.beginPath();
    c.arc(0, 0, r, 0, Math.PI * 2);
    c.stroke();
    c.lineWidth = 1;
    c.beginPath();
    c.arc(0, 0, r * 0.74, 0, Math.PI * 2);
    c.stroke();
    if (waves) {
      c.lineWidth = 1.6;
      for (let k = 0; k < 4; k++) {
        const y0 = -r * 0.45 + k * r * 0.3;
        c.beginPath();
        for (let d = r * 1.12; d <= r * 3.3; d += 2) {
          const py = y0 + Math.sin(d / 7) * 3;
          if (d === r * 1.12) c.moveTo(d * waves, py);
          else c.lineTo(d * waves, py);
        }
        c.stroke();
      }
    }
  });
  // chữ dùng Konva.Text (vẽ lại khi font tải xong)
  const size = Math.max(9, r * 0.24);
  lines.forEach((tx, i) => micro(g, tx, {
    x: x - r, y: y - size / 2 + (i - (lines.length - 1) / 2) * size * 1.3, w: r * 2, size, color, spacing: 1, opacity: 0.55,
  }));
}

/** Mẩu băng keo giấy mờ (2 đầu xé răng cưa), xoay rot độ, tâm (x, y). */
function paperTape(g, x, y, w, h, rot, color = 'rgba(246, 236, 220, 0.8)') {
  g.add(new Konva.Shape({
    x, y, rotation: rot, listening: false, fill: color,
    shadowColor: '#3d2f33', shadowBlur: 3, shadowOpacity: 0.12, shadowOffsetY: 1,
    sceneFunc(ctx, sh) {
      const z = 3.5;
      const k = 6;
      ctx.beginPath();
      ctx.moveTo(-w / 2, -h / 2);
      ctx.lineTo(w / 2, -h / 2);
      for (let i = 1; i <= k; i++) ctx.lineTo(w / 2 - (i % 2 ? z : 0), -h / 2 + (h * i) / k);
      ctx.lineTo(-w / 2, h / 2);
      for (let i = k - 1; i >= 0; i--) ctx.lineTo(-w / 2 + (i % 2 ? z : 0), -h / 2 + (h * i) / k);
      ctx.closePath();
      ctx.fillShape(sh);
    },
  }));
}

/** Tem thư: giấy trắng viền răng cưa, lòng màu có tim nhỏ. */
function postStamp(g, x, y, w, h, color) {
  g.add(new Konva.Rect({ x, y, width: w, height: h, fill: '#fffdf9', listening: false, shadowColor: '#3d2f33', shadowBlur: 4, shadowOpacity: 0.16, shadowOffsetY: 1 }));
  const r = 3.6;
  [[x, y, x + w, y], [x, y + h, x + w, y + h], [x, y, x, y + h], [x + w, y, x + w, y + h]]
    .forEach(([a, b, c2, d]) => scallop(g, a, b, c2, d, r, '#fffdf9'));
  g.add(new Konva.Rect({ x: x + 8, y: y + 8, width: w - 16, height: h - 16, fill: color, listening: false }));
  canvasShape(g, (c) => glossyHeart(c, x + w / 2, y + h / 2 - 4, Math.min(w, h) * 0.2, '#fff6f2', { line: false }));
  micro(g, '2026', { x: x + 8, y: y + h - 24, w: w - 16, size: 9, color: '#ffffff', spacing: 1, opacity: 0.9 });
}

const LETTER = {
  // phong bì kem mở nắp: thân nghiêng nhẹ để polaroid (ô ảnh luôn thẳng) trông như nghiêng ~2.5° so với phong bì
  yellow: { rot: -2.5, cx: 260, cy: 400 },
};
const tiltGroup = (g, { rot, cx, cy }) => {
  const tg = new Konva.Group({ x: cx, y: cy, offsetX: cx, offsetY: cy, rotation: rot, listening: false });
  g.add(tg);
  return tg;
};

Object.assign(BOOTHS, {
  // Thư giấy kem mở nắp, ảnh polaroid trồi ra khỏi túi, sáp niêm phong hồng đất
  'letter-yellow': {
    w: 520, h: 720,
    slots: [{ x: 116, y: 96, w: 288, h: 300 }],
    draw(g, t) {
      const e = tiltGroup(g, LETTER.yellow);
      // lòng trong phong bì (tối hơn một chút) + nắp mở hướng lên, lót giấy sọc hồng dịu
      addAmbient(e, { x: 30, y: 300, w: 460, h: 390 });
      e.add(new Konva.Rect({ x: 30, y: 300, width: 460, height: 390, fill: '#ead39c', cornerRadius: 4, listening: false }));
      const flap = (ctx) => { ctx.beginPath(); ctx.moveTo(30, 302); ctx.lineTo(260, 92); ctx.lineTo(490, 302); ctx.closePath(); };
      e.add(new Konva.Shape({ sceneFunc: (ctx, sh) => { flap(ctx); ctx.fillShape(sh); }, fill: '#fbf1dc', listening: false }));
      const lining = new Konva.Group({ clipFunc: flap, listening: false });
      lining.add(new Konva.Shape({
        listening: false, fill: 'rgba(226, 150, 168, 0.2)',
        sceneFunc(ctx, sh) { ctx.beginPath(); for (let x = 30; x < 490; x += 22) ctx.rect(x, 80, 11, 230); ctx.fillShape(sh); },
      }));
      e.add(lining);
      fold(e, [30, 302, 260, 92, 490, 302]);
      // giấy ảnh polaroid (thẳng theo ô ảnh – bù lại góc nghiêng của phong bì)
      const pol = new Konva.Group({ x: 260, y: 400, offsetX: 260, offsetY: 400, rotation: -LETTER.yellow.rot, listening: false });
      e.add(pol);
      shadowedRect(pol, { x: 100, y: 80, width: 320, height: 450, fill: '#fffdf9', cornerRadius: 3 });
      addPaperGrain(pol, { x: 100, y: 80, w: 320, h: 450, cornerRadius: 3 });
      label(pol, 'our little day ♡', { x: 116, y: 412, w: 288, size: 26, color: '#8b5a65', font: 'Patrick Hand', style: 'normal' });
    },
    overlay(g) {
      const e = tiltGroup(g, LETTER.yellow);
      // túi trước phong bì che chân polaroid: giấy kem bơ, nếp gấp 3 vạt
      const body = new Konva.Rect({
        x: 30, y: 470, width: 460, height: 220, cornerRadius: [0, 0, 4, 4], listening: false,
        fillLinearGradientStartPoint: { x: 0, y: 470 }, fillLinearGradientEndPoint: { x: 0, y: 690 },
        fillLinearGradientColorStops: [0, '#f9e9bd', 1, '#f2dba3'],
        shadowColor: '#3d2f33', shadowBlur: 10, shadowOffsetY: -2, shadowOpacity: 0.16,
      });
      e.add(body);
      addPaperGrain(e, { x: 30, y: 470, w: 460, h: 220 });
      fold(e, [30, 690, 260, 548, 490, 690]);
      fold(e, [30, 472, 196, 592]);
      fold(e, [490, 472, 324, 592]);
      waxSeal(e, 260, 488, 30, '#b9707e', { rot: 0.2 });
      label(e, 'with love, always', { x: 250, y: 642, w: 220, size: 22, color: '#8b5a65', font: 'Patrick Hand', style: 'normal', align: 'right', opacity: 0.85 });
    },
  },
  // Bưu thiếp hồng phấn: viền giấy kem, ảnh to dán 2 mẩu băng keo, tem + dấu bưu điện
  'letter-pink': {
    w: 520, h: 720,
    slots: [{ x: 58, y: 148, w: 404, h: 420 }],
    draw(g, t) {
      shadowedRect(g, { x: 10, y: 10, width: t.w - 20, height: t.h - 20, fill: '#fbf3e8', cornerRadius: 6 });
      g.add(new Konva.Rect({
        x: 22, y: 22, width: t.w - 44, height: t.h - 44, cornerRadius: 3, listening: false,
        fillLinearGradientStartPoint: { x: 0, y: 0 }, fillLinearGradientEndPoint: { x: 0, y: t.h },
        fillLinearGradientColorStops: [0, '#f9e1e7', 1, '#f4d1db'],
      }));
      addPaperGrain(g, { x: 10, y: 10, w: t.w - 20, h: t.h - 20, cornerRadius: 6 });
      label(g, 'post card', { x: 44, y: 52, w: 240, size: 34, color: '#8b5a65', font: 'Patrick Hand', style: 'normal', align: 'left' });
      postStamp(g, 392, 38, 84, 96, '#e3a0b1');
      postmark(g, 382, 112, 36, ['POST', '·2026·'], '#8b5a65');
      // nền giấy trắng dưới ảnh
      withContact(g, new Konva.Rect({ x: 46, y: 136, width: 428, height: 444, fill: '#fffdf9', cornerRadius: 2, listening: false }));
      addPaperGrain(g, { x: 46, y: 136, w: 428, h: 444, cornerRadius: 2 });
      // dòng ghi chú mảnh dưới ảnh
      [622, 654].forEach((y) => g.add(new Konva.Line({ points: [46, y, 330, y], stroke: 'rgba(139, 90, 101, 0.25)', strokeWidth: 1.2, listening: false })));
      label(g, 'wish you were here', { x: 48, y: 598, w: 290, size: 24, color: '#5b4a4f', font: 'Patrick Hand', style: 'normal', align: 'left' });
      micro(g, 'No. 0214', { x: 340, y: 640, w: 136, size: 11, color: '#8b5a65', spacing: 2, align: 'right', opacity: 0.6 });
    },
    overlay(g) {
      paperTape(g, 70, 150, 96, 30, -32);
      paperTape(g, 452, 150, 96, 30, 34);
    },
  },
  // Thư giấy kẻ ô xanh pastel: nắp gập, ảnh lồng trong nhãn giấy trắng, nơ vải nhỏ, nhãn ngày
  'letter-blue': {
    w: 520, h: 720,
    names: true, // dòng "to / from" người dùng tự điền (item.names)
    slots: [{ x: 96, y: 226, w: 328, h: 332 }],
    draw(g, t, item) {
      shadowedRect(g, {
        x: 20, y: 40, width: 480, height: 660, cornerRadius: 4,
        fillLinearGradientStartPoint: { x: 0, y: 40 }, fillLinearGradientEndPoint: { x: 0, y: 700 },
        fillLinearGradientColorStops: [0, '#e7f0f8', 1, '#dbe7f2'],
      });
      g.add(new Konva.Shape({
        listening: false, stroke: 'rgba(110, 145, 185, 0.16)', strokeWidth: 1,
        sceneFunc(ctx, sh) {
          ctx.beginPath();
          for (let x = 40; x < 500; x += 20) { ctx.moveTo(x, 40); ctx.lineTo(x, 700); }
          for (let y = 60; y < 700; y += 20) { ctx.moveTo(20, y); ctx.lineTo(500, y); }
          ctx.strokeShape(sh);
        },
      }));
      addPaperGrain(g, { x: 20, y: 40, w: 480, h: 660, cornerRadius: 4 });
      // nắp gập xuống (đậm hơn một chút) + bóng mềm dưới mép nắp
      const flap = [20, 42, 260, 262, 500, 42];
      g.add(new Konva.Line({ points: flap, closed: true, fill: '#d6e3f0', listening: false, shadowColor: '#3d2f33', shadowBlur: 10, shadowOffsetY: 4, shadowOpacity: 0.14 }));
      addPaperGrain(g, { x: 20, y: 40, w: 480, h: 224, clipFunc: (ctx) => { ctx.beginPath(); ctx.moveTo(20, 42); ctx.lineTo(260, 262); ctx.lineTo(500, 42); ctx.closePath(); } });
      fold(g, [20, 42, 260, 262, 500, 42]);
      // nhãn giấy trắng ôm ảnh
      shadowedRect(g, { x: 76, y: 206, width: 368, height: 418, fill: '#fffdf9', cornerRadius: 3 });
      addPaperGrain(g, { x: 76, y: 206, w: 368, h: 418, cornerRadius: 3 });
      micro(g, 'DEAR YOU · 10.12.2026', { x: 76, y: 580, w: 368, size: 12, color: '#5f7089', spacing: 2 });
      const to = item?.names?.to || 'you';
      const from = item?.names?.from || 'me';
      label(g, `to: ${to}   from: ${from}`, { x: 30, y: 646, w: 460, size: 24, color: '#5b4a4f', font: 'Patrick Hand', style: 'normal', opacity: 0.85, wrap: 'none', ellipsis: true });
    },
  },
  // Phong bì vintage nâu trầm caro quả trám, khung ren trắng mảnh, sáp niêm phong ở chóp nắp
  'letter-lace': {
    w: 520, h: 760,
    slots: [{ x: 66, y: 196, w: 388, h: 316 }],
    draw(g, t) {
      const outline = (ctx) => {
        ctx.beginPath();
        ctx.moveTo(0, 150); ctx.lineTo(t.w / 2, 30); ctx.lineTo(t.w, 150);
        ctx.lineTo(t.w, t.h); ctx.lineTo(0, t.h); ctx.closePath();
      };
      g.add(new Konva.Shape({ sceneFunc: (ctx, sh) => { outline(ctx); ctx.fillShape(sh); }, fill: '#7d6872', shadowColor: '#3d2f33', shadowBlur: 14, shadowOffsetY: 6, shadowOpacity: 0.25, listening: false }));
      const clip = new Konva.Group({ clipFunc: outline, listening: false });
      argyle(clip, t.w, t.h, '#7d6872', '#735e69', 64);
      g.add(clip);
      addPaperGrain(g, { w: t.w, h: t.h, clipFunc: outline, opacity: 0.8 });
      fold(g, [0, 150, t.w, 150], { dark: 'rgba(40, 25, 32, 0.25)', light: 'rgba(255, 255, 255, 0.18)' });
      // khung ren trắng mảnh, đều
      const s = { x: 66, y: 196, w: 388, h: 316 };
      const m = 20;
      g.add(new Konva.Rect({ x: s.x - m, y: s.y - m, width: s.w + 2 * m, height: s.h + 2 * m, fill: '#fffaf5', listening: false, shadowColor: '#2b1f24', shadowBlur: 6, shadowOpacity: 0.2, shadowOffsetY: 2 }));
      [[s.x - m, s.y - m, s.x + s.w + m, s.y - m], [s.x - m, s.y + s.h + m, s.x + s.w + m, s.y + s.h + m],
        [s.x - m, s.y - m, s.x - m, s.y + s.h + m], [s.x + s.w + m, s.y - m, s.x + s.w + m, s.y + s.h + m]]
        .forEach(([a, b, c2, d]) => scallop(g, a, b, c2, d, 5.5, '#fffaf5'));
      g.add(new Konva.Rect({ x: s.x - 9, y: s.y - 9, width: s.w + 18, height: s.h + 18, stroke: 'rgba(93, 70, 81, 0.45)', strokeWidth: 1.2, dash: [2, 5], listening: false }));
      fold(g, [0, 586, t.w, 586], { dark: 'rgba(40, 25, 32, 0.25)', light: 'rgba(255, 255, 255, 0.14)' });
      label(g, 'sealed with love', { x: 0, y: 610, w: t.w, size: 34, color: '#f6e9dc', font: 'Patrick Hand', style: 'normal' });
      micro(g, 'VINTAGE POST', { x: 0, y: 662, w: t.w, size: 11, color: '#f6e9dc', spacing: 3, opacity: 0.75 });
      scallop(g, 0, t.h, t.w, t.h, 6, '#fffaf5');
      waxSeal(g, t.w / 2, 86, 32, '#c98a93', { rot: -0.15 });
    },
  },

  // ---------- Khung cánh thiên thần ----------
  'angel-heart': {
    w: 640, h: 600,
    slots: [{ x: 110, y: 70, w: 420, h: 400, shape: 'heart' }],
    draw(g, t) {
      g.add(new Konva.Rect({ width: t.w, height: t.h, fill: '#f9e1ea', shadowColor: '#3d2f33', shadowBlur: 14, shadowOffsetY: 6, shadowOpacity: 0.2 }));
      dots(g, t.w, t.h, { color: '#fdf1f5', gap: 26, r: 3 });
      // Viền trái tim: tim to hơn ô ảnh 16px, nền trắng + nét hồng (ô ảnh vẽ đè lên phần giữa)
      const P = 16;
      g.add(new Konva.Shape({
        listening: false, fill: '#ffffff', stroke: '#e98aa8', strokeWidth: 5,
        shadowColor: '#c76b8c', shadowBlur: 10, shadowOpacity: 0.25,
        sceneFunc(ctx, sh) { ctx.beginPath(); heartPath(ctx, 110 - P, 70 - P, 420 + P * 2, 400 + P * 2); ctx.closePath(); ctx.fillStrokeShape(sh); },
      }));
      // Cánh hai bên, gốc nằm sau mép tim (ô ảnh vẽ đè lên gốc cánh)
      angelWing(g, 140, 200, 130, { flip: true, rotation: 8 });
      angelWing(g, 500, 200, 130, { rotation: -8 });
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
  // giấy màu: bóng đổ 2 lớp + vân giấy
  shadowedRect(g, {
    width: t.w, height: t.h, fill, cornerRadius: radius,
    stroke: light ? '#e4ddd6' : undefined, strokeWidth: light ? 2 : 0,
  });
  addPaperGrain(g, { w: t.w, h: t.h, cornerRadius: radius });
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
  // Polaroid đứng 1 ô (lề dưới dày) và khung ảnh ngang 1 ô – dùng nhiều trong mẫu bảng
  'plain-polaroid': { plain: true, w: 300, h: 360, slots: [{ x: 22, y: 22, w: 256, h: 256 }], draw: (g, t, item) => plainBody(g, t, item, 2) },
  'plain-landscape': { plain: true, w: 420, h: 340, slots: [{ x: 22, y: 22, w: 376, h: 250 }], draw: (g, t, item) => plainBody(g, t, item, 2) },
});

// Khung viền lượn sóng kiểu scrapbook (giấy cắt bằng kéo răng cưa tròn)
function scallopPath(c, w, h, r) {
  const n = (len) => Math.max(2, Math.round(len / (r * 2)));
  const nx = n(w - r * 2);
  const ny = n(h - r * 2);
  const sx = (w - r * 2) / nx;
  const sy = (h - r * 2) / ny;
  c.beginPath();
  c.moveTo(r, r);
  for (let i = 0; i < nx; i++) c.arc(r + sx * (i + 0.5), r, sx / 2, Math.PI, 0); // cạnh trên
  for (let i = 0; i < ny; i++) c.arc(w - r, r + sy * (i + 0.5), sy / 2, -Math.PI / 2, Math.PI / 2); // cạnh phải
  for (let i = nx - 1; i >= 0; i--) c.arc(r + sx * (i + 0.5), h - r, sx / 2, 0, Math.PI); // cạnh dưới
  for (let i = ny - 1; i >= 0; i--) c.arc(r, r + sy * (i + 0.5), sy / 2, Math.PI / 2, Math.PI * 1.5); // cạnh trái
  c.closePath();
}
const scallopBody = (g, t, item) => {
  const fill = item?.color || PLAIN_DEFAULT;
  const light = ['#ffffff', '#f0eee9', '#f8eba5'].includes(fill);
  g.add(new Konva.Shape({
    listening: true, fill, stroke: light ? '#e4ddd6' : undefined, strokeWidth: light ? 1.5 : 0,
    shadowColor: '#3d2f33', shadowBlur: 10, shadowOffsetY: 4, shadowOpacity: 0.2,
    sceneFunc(ctx, sh) {
      scallopPath(ctx._context, t.w, t.h, 15);
      ctx.fillStrokeShape(sh);
    },
  }));
  // đường chỉ chấm trang trí chạy trong mép lượn
  g.add(new Konva.Rect({
    x: 26, y: 26, width: t.w - 52, height: t.h - 52, cornerRadius: 6, listening: false,
    stroke: light ? '#e8c9d3' : 'rgba(255,255,255,0.75)', strokeWidth: 2, dash: [2, 7], lineCap: 'round',
  }));
  addPaperGrain(g, { x: 15, y: 15, w: t.w - 30, h: t.h - 30, cornerRadius: 8 });
};

Object.assign(BOOTHS, {
  // Khung ảnh viền lượn sóng (1 ô, lề dưới để chữ / sticker)
  // Gỡ khỏi danh sách chọn theo yêu cầu (retired) – vẫn giữ cách vẽ để bảng cũ đang dùng không bị mất
  'plain-scallop': { plain: true, retired: true, w: 360, h: 420, slots: [{ x: 42, y: 42, w: 276, h: 276 }], draw: scallopBody },
  // Dải photobooth 4 ô nằm ngang
  'plain-hstrip4': {
    plain: true, w: 970, h: 290,
    slots: Array.from({ length: 4 }, (_, i) => ({ x: 24 + i * 234, y: 24, w: 220, h: 242 })),
    draw: plainBody,
  },
});

// ---------- Đĩa CD (ảnh in trên mặt đĩa) ----------
/** Ánh cầu vồng bóng loáng của mặt đĩa (vòng khuyên tâm cx,cy từ r0 tới r1). */
function cdSheen(g, cx, cy, r0, r1, alpha) {
  g.add(new Konva.Shape({
    listening: false,
    sceneFunc(ctx) {
      const c = ctx._context;
      c.save();
      c.beginPath();
      c.arc(cx, cy, r1, 0, Math.PI * 2, false);
      c.moveTo(cx + r0, cy);
      c.arc(cx, cy, r0, 0, Math.PI * 2, true);
      c.clip();
      const stops = ['#ffffff', '#ffd1ec', '#c9e7ff', '#ffffff', '#fff3b8', '#d4ffe8', '#ffffff', '#e5d1ff', '#ffffff'];
      let grad;
      if (c.createConicGradient) {
        grad = c.createConicGradient(-0.6, cx, cy);
        // 2 vệt sáng đối xứng như đĩa thật: trong suốt xen sáng
        const n = stops.length - 1;
        stops.forEach((col, i) => grad.addColorStop(i / n, col));
        c.globalAlpha = alpha;
      } else {
        grad = c.createLinearGradient(cx - r1, cy - r1, cx + r1, cy + r1);
        stops.forEach((col, i) => grad.addColorStop(i / (stops.length - 1), col));
        c.globalAlpha = alpha * 0.7;
      }
      c.fillStyle = grad;
      c.fillRect(cx - r1, cy - r1, r1 * 2, r1 * 2);
      // vệt sáng chéo
      c.globalAlpha = alpha * 0.9;
      const shine = c.createLinearGradient(cx - r1, cy - r1, cx + r1, cy + r1);
      shine.addColorStop(0.3, 'rgba(255,255,255,0)');
      shine.addColorStop(0.42, 'rgba(255,255,255,0.9)');
      shine.addColorStop(0.5, 'rgba(255,255,255,0)');
      shine.addColorStop(0.62, 'rgba(255,255,255,0.5)');
      shine.addColorStop(0.7, 'rgba(255,255,255,0)');
      c.fillStyle = shine;
      c.fillRect(cx - r1, cy - r1, r1 * 2, r1 * 2);
      c.restore();
    },
  }));
}

/** Thân đĩa CD (bạc, có lỗ giữa, đổ bóng). */
function cdDisc(g, cx, cy, R) {
  g.add(new Konva.Ring({
    x: cx, y: cy, innerRadius: R * 0.11, outerRadius: R, fill: '#dfe3ea',
    shadowColor: '#3d2f33', shadowBlur: 16, shadowOffsetY: 6, shadowOpacity: 0.28,
  }));
}
/** Phần phủ trên mặt đĩa: ánh cầu vồng, vùng nhựa trong ở giữa (bán kính 0.3R), các vòng, viền mép. */
function cdOver(g, cx, cy, R) {
  const hub = R * 0.3;
  const hole = R * 0.11;
  cdSheen(g, cx, cy, hub, R, 0.22);
  // vùng nhựa trong ở giữa + vòng xếp chồng
  g.add(new Konva.Ring({ x: cx, y: cy, innerRadius: hole, outerRadius: hub, fill: 'rgba(236, 241, 247, 0.82)', listening: false }));
  cdSheen(g, cx, cy, hole, hub, 0.5);
  g.add(new Konva.Circle({ x: cx, y: cy, radius: hub * 0.62, stroke: 'rgba(160, 170, 185, 0.7)', strokeWidth: 2, listening: false }));
  g.add(new Konva.Circle({ x: cx, y: cy, radius: hub, stroke: 'rgba(170, 178, 192, 0.8)', strokeWidth: 2, listening: false }));
  g.add(new Konva.Circle({ x: cx, y: cy, radius: hole + 1, stroke: 'rgba(150, 158, 172, 0.9)', strokeWidth: 2, listening: false }));
  // viền mép đĩa
  g.add(new Konva.Circle({ x: cx, y: cy, radius: R - 1.5, stroke: 'rgba(255, 255, 255, 0.85)', strokeWidth: 3, listening: false }));
  g.add(new Konva.Circle({ x: cx, y: cy, radius: R, stroke: 'rgba(120, 128, 140, 0.45)', strokeWidth: 1.5, listening: false }));
}

Object.assign(BOOTHS, {
  // Đĩa CD: ảnh in kín mặt đĩa, lỗ giữa trong suốt, ánh cầu vồng
  'cd-disc': {
    w: 420, h: 420,
    slots: [{ x: 10, y: 10, w: 400, h: 400, shape: 'cd', hole: 60 }],
    roundBack: true, // lật ở chế độ Xem: mặt sau tròn như đĩa
    draw(g) { cdDisc(g, 210, 210, 200); },
    over(g) { cdOver(g, 210, 210, 200); },
  },
  // Hộp CD nhựa trong: ảnh bìa vuông, đĩa ló ra bên phải
  'cd-case': {
    w: 600, h: 470,
    slots: [{ x: 34, y: 22, w: 400, h: 400 }],
    draw(g) {
      // đĩa ló ra sau hộp (in ánh cầu vồng, không có ảnh)
      cdDisc(g, 400, 222, 190);
      g.add(new Konva.Ring({ x: 400, y: 222, innerRadius: 190 * 0.11, outerRadius: 190, fill: '#f3d6e2', listening: false }));
      cdOver(g, 400, 222, 190);
      // thân hộp
      g.add(new Konva.Rect({
        x: 10, y: 0, width: 440, height: 444, cornerRadius: 6, fill: '#2b2326',
        shadowColor: '#3d2f33', shadowBlur: 18, shadowOffsetY: 8, shadowOpacity: 0.3,
      }));
      g.add(new Konva.Rect({ x: 10, y: 0, width: 22, height: 444, fill: '#3b3136', cornerRadius: [6, 0, 0, 6] }));
      [60, 120, 324, 384].forEach((y) => g.add(new Konva.Rect({ x: 16, y, width: 10, height: 28, cornerRadius: 3, fill: '#55494e' })));
    },
    over(g) {
      // mặt nhựa trong bóng loáng phủ lên ảnh bìa
      g.add(new Konva.Rect({
        x: 34, y: 22, width: 400, height: 400, listening: false,
        fillLinearGradientStartPoint: { x: 0, y: 0 }, fillLinearGradientEndPoint: { x: 400, y: 400 },
        fillLinearGradientColorStops: [0, 'rgba(255,255,255,0.28)', 0.35, 'rgba(255,255,255,0.04)', 0.36, 'rgba(255,255,255,0)', 0.7, 'rgba(255,255,255,0)', 0.71, 'rgba(255,255,255,0.12)', 1, 'rgba(255,255,255,0.02)'],
      }));
      g.add(new Konva.Rect({ x: 34, y: 22, width: 400, height: 400, stroke: 'rgba(255,255,255,0.35)', strokeWidth: 2, listening: false }));
    },
  },
});

export const BOOTH_IDS = Object.keys(BOOTHS).filter((id) => !BOOTHS[id].plain);
// Nhóm hiển thị trong ngăn Photobooth
export const BOOTH_GROUPS = [
  ['strips', ['strip-dots', 'strip-pastel', 'grid-studio', 'strip-hearts']],
  ['letters', ['letter-yellow', 'letter-pink', 'letter-blue', 'letter-lace']],
  ['angel', ['angel-heart', 'angel-strip']],
  // 'cut-cat' (mặt mèo) đã gỡ khỏi danh sách chọn theo yêu cầu – vẫn giữ cách vẽ để bảng cũ đang dùng không bị mất
  ['apps', ['card-music', 'card-post', 'cut-donut']],
  ['cd', ['cd-disc', 'cd-case']],
];
export const PLAIN_BOOTH_IDS = Object.keys(BOOTHS).filter((id) => BOOTHS[id].plain && !BOOTHS[id].retired);
