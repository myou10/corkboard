// Ảnh động GIF trên bảng (ảnh người dùng + sticker động).
// Giải mã GIF thành các khung hình đã thu nhỏ, rồi một vòng lặp chung vẽ khung kế tiếp
// lên 1 canvas. Konva.Image dùng canvas đó làm ảnh → tự chuyển động khi lớp được vẽ lại.
// Hình nền xuất ra (PNG) chỉ lấy khung hình đang hiện.
import { parseGIF, decompressFrames } from 'gifuct-js';

const MAX_FRAMES = 90; // GIF dài hơn → bỏ bớt khung, cộng dồn thời gian
const reduceMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * Giải mã GIF → { canvas, width, height, frames, delays } hoặc null nếu chỉ có 1 khung.
 * maxSide: thu nhỏ khung hình để tiết kiệm bộ nhớ.
 */
export async function decodeGif(buffer, maxSide) {
  const gif = parseGIF(buffer);
  const raw = decompressFrames(gif, true);
  if (raw.length < 2) return null;
  const W = gif.lsd.width;
  const H = gif.lsd.height;
  const k = Math.min(1, maxSide / Math.max(W, H));
  const w = Math.max(1, Math.round(W * k));
  const h = Math.max(1, Math.round(H * k));

  // Ghép từng mảnh (patch) lên khung đầy đủ theo kiểu "disposal" của GIF
  const full = document.createElement('canvas');
  full.width = W;
  full.height = H;
  const fctx = full.getContext('2d');
  const patch = document.createElement('canvas');
  const pctx = patch.getContext('2d');

  const step = Math.ceil(raw.length / MAX_FRAMES);
  const frames = [];
  const delays = [];
  let pending = 0;
  raw.forEach((f, i) => {
    const { dims } = f;
    const before = f.disposalType === 3 ? fctx.getImageData(0, 0, W, H) : null;
    patch.width = dims.width;
    patch.height = dims.height;
    pctx.putImageData(new ImageData(f.patch, dims.width, dims.height), 0, 0);
    fctx.drawImage(patch, dims.left, dims.top);

    pending += f.delay > 10 ? f.delay : 100; // GIF ghi 0/10ms thường hiểu là 100ms
    if (i % step === 0 || i === raw.length - 1) {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      c.getContext('2d').drawImage(full, 0, 0, w, h);
      frames.push(c);
      delays.push(pending);
      pending = 0;
    }
    if (f.disposalType === 2) fctx.clearRect(dims.left, dims.top, dims.width, dims.height);
    else if (before) fctx.putImageData(before, 0, 0);
  });

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  canvas.getContext('2d').drawImage(frames[0], 0, 0);
  return { canvas, width: w, height: h, frames, delays, index: 0, due: 0 };
}

// ---------- Vòng lặp chung ----------
const sources = new Set(); // các GIF đang chạy
const layers = new Set(); // các lớp Konva cần vẽ lại
let timer = 0;

// Hẹn giờ đúng lúc khung kế tiếp tới hạn (không chạy liên tục 60 lần/giây)
function tick() {
  timer = 0;
  if (!layers.size || !sources.size) return;
  const now = performance.now();
  let next = Infinity;
  let dirty = false;
  if (!reduceMotion()) {
    for (const s of sources) {
      if (!s.due) s.due = now + s.delays[0];
      if (now >= s.due) {
        s.index = (s.index + 1) % s.frames.length;
        s.due = now + s.delays[s.index];
        const ctx = s.canvas.getContext('2d');
        ctx.clearRect(0, 0, s.width, s.height);
        ctx.drawImage(s.frames[s.index], 0, 0);
        dirty = true;
      }
      next = Math.min(next, s.due);
    }
  }
  if (dirty) layers.forEach((l) => l.batchDraw());
  // máy bật "giảm chuyển động" → đứng yên, kiểm tra lại sau 1 giây
  timer = setTimeout(tick, Number.isFinite(next) ? Math.max(15, next - now) : 1000);
}

const kick = () => {
  if (!timer && layers.size && sources.size) timer = setTimeout(tick, 0);
};

export function addAnimSource(src) {
  sources.add(src);
  kick();
}
export function removeAnimSource(src) {
  sources.delete(src);
}

/** Lớp Konva có vật động → đăng ký để được vẽ lại mỗi khung. Trả về hàm hủy đăng ký. */
export function registerAnimLayer(layer) {
  layers.add(layer);
  kick();
  return () => layers.delete(layer);
}
