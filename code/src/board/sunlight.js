// Hiệu ứng bóng nắng (nắng chiều chiếu qua cửa sổ / rèm sáo), đổ lên cả nền, bảng và đồ trang trí.
// Gồm 2 lớp phủ trộn màu với cảnh bên dưới để trông thật (không chỉ phủ màu mờ):
//   - Lớp "bóng" – trộn kiểu multiply (nhân màu): tối đi mà vẫn giữ màu gốc. Gồm: ám ấm toàn cảnh,
//     vùng bóng nâu đỏ ngoài ô nắng (mép mềm, có vùng nửa tối), góc ảnh tối dần (vignette).
//   - Lớp "nắng" – trộn kiểu soft-light: ô nắng vàng cam làm màu rực, ấm hơn (không bạc màu như phủ trắng)
//     + quầng sáng loang quanh vùng nắng.
// Trên màn hình: dùng CSS mix-blend-mode cho 2 khung canvas của lớp.
// Khi xuất ảnh: stageToCanvas() ghép lại bằng globalCompositeOperation cùng kiểu → ảnh giống màn hình.
// Mép mềm: vẽ hình lệch hẳn ra ngoài khung, chỉ để "bóng mờ" (shadowBlur) rơi đúng chỗ;
// shadowBlur tính theo điểm ảnh thật nên nhân theo tỉ lệ đang vẽ để màn hình và ảnh xuất giống nhau.
import Konva from 'konva';

export const SUNLIGHT_STYLES = ['window', 'blinds', 'leaves', 'rays', 'sheer'];
/** Thời điểm (không có = buổi chiều, nắng vàng cam như cũ). */
export const SUN_TIMES = ['morning', 'evening'];

/** Bóng nắng hợp lệ của bảng; bảng cũ lưu 'morning' / 'evening' như một kiểu bóng → chuyển sang kiểu + thời điểm. */
export function cleanSun(raw) {
  const legacy = { morning: ['sheer', 'morning'], evening: ['window', 'evening'] }[raw?.sunlight];
  const sunlight = legacy ? legacy[0] : raw?.sunlight;
  if (!SUNLIGHT_STYLES.includes(sunlight)) return {};
  const sunTime = legacy ? legacy[1] : raw.sunTime;
  const fin = (v, a, b) => (Number.isFinite(v) ? Math.round(Math.min(b, Math.max(a, v)) * 1000) / 1000 : null);
  const sunX = fin(raw.sunX, -SUN_SHIFT, SUN_SHIFT);
  const sunY = fin(raw.sunY, -SUN_SHIFT, SUN_SHIFT);
  const sunScale = fin(raw.sunScale, SUN_SCALE_MIN, SUN_SCALE_MAX);
  return {
    sunlight,
    ...(SUN_TIMES.includes(sunTime) ? { sunTime } : {}),
    // vị trí + cỡ vùng nắng do người dùng chỉnh (không có = mặc định của kiểu bóng)
    ...(sunX ? { sunX } : {}),
    ...(sunY ? { sunY } : {}),
    ...(sunScale && sunScale !== 1 ? { sunScale } : {}),
  };
}

/** Giới hạn dời (tỉ lệ bề ngang / bề cao bảng) và phóng vùng nắng. */
export const SUN_SHIFT = 0.6;
export const SUN_SCALE_MIN = 0.4;
export const SUN_SCALE_MAX = 2.5;

/** Phép dời + phóng vùng nắng của bảng (đơn vị bảng). */
function sunT(board, W, H) {
  const { sunX = 0, sunY = 0, sunScale = 1 } = cleanSun(board);
  return { x: sunX * W, y: sunY * H, s: sunScale };
}

/**
 * Vẽ phần "hình nắng" (ô cửa, đốm lá, tia, dải rèm, quầng sáng) theo vị trí + cỡ người dùng chọn:
 * phóng quanh giữa bảng rồi dời. Lớp ám màu toàn cảnh và góc tối KHÔNG đi theo (vẽ ngoài hàm này).
 * fn nhận k = tỉ lệ vẽ thật (gồm cả phép phóng) – softFill cần k đúng để mép mềm rơi đúng chỗ.
 */
function inSun(c, T, W, H, fn) {
  c.save();
  c.translate(W / 2 + T.x, H / 2 + T.y);
  c.scale(T.s, T.s);
  c.translate(-W / 2, -H / 2);
  const t = c.getTransform();
  fn(Math.hypot(t.a, t.b));
  c.restore();
}
/** Tô kín vùng rất rộng (để còn phủ kín khung khi vùng nắng bị thu nhỏ / dời đi). */
const fillBig = (c, W, H) => c.fillRect(-5 * W, -5 * H, 11 * W, 11 * H);

const WARM = '#f2dcc4'; // ám ấm cả cảnh (giờ vàng)
const SHADOW = '#8a5a44'; // màu vùng bóng (nâu đỏ ấm, không xám)
const SUN = 'rgba(255, 178, 92, 0.9)'; // ô nắng vàng cam
const OFF = 100000; // đẩy hình ra ngoài khung, chỉ giữ lại bóng mờ

/** Khung chiếu sáng (đã nghiêng) theo kích thước W×H: nắng từ trên trái chiếu chéo xuống. */
function lightBox(W, H) {
  return H > W
    ? { x: W * 0.0, y: H * 0.14, w: W * 0.9, h: H * 0.66, skew: W * 0.38 }
    : { x: W * 0.08, y: -H * 0.08, w: W * 0.62, h: H * 1.06, skew: W * 0.24 };
}

/** Các ô nắng (tứ giác). */
function panes(style, W, H) {
  const box = lightBox(W, H);
  const at = (u, v) => [box.x + u * box.w + v * box.skew, box.y + v * box.h];
  const quad = (u0, v0, u1, v1) => [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)];
  const out = [];
  if (style === 'blinds') {
    const n = H > W ? 15 : 10;
    for (let i = 0; i < n; i++) out.push(quad(0, i / n + 0.01, 1, i / n + 0.6 / n));
  } else {
    // cửa sổ 2 cánh × 2 hàng, song cửa mảnh
    const bar = 0.026;
    for (const [v0, v1] of [[0, 0.44 - bar / 2], [0.44 + bar / 2, 1]]) {
      for (const [u0, u1] of [[0, 0.5 - bar / 2], [0.5 + bar / 2, 1]]) out.push(quad(u0, v0, u1, v1));
    }
  }
  return out;
}

/** Vẽ đường các ô (có thể kèm hình chữ nhật lớn bao ngoài để khoét lỗ – luật evenodd). */
function tracePanes(c, list, W, H, withOuter) {
  c.beginPath();
  if (withOuter) {
    c.moveTo(-5 * W, -5 * H); c.lineTo(6 * W, -5 * H); c.lineTo(6 * W, 6 * H); c.lineTo(-5 * W, 6 * H); c.closePath();
  }
  for (const q of list) {
    c.moveTo(...q[0]); c.lineTo(...q[3]); c.lineTo(...q[2]); c.lineTo(...q[1]); c.closePath();
  }
}

/** Tô một vùng với mép mềm (blur theo đơn vị bảng). */
function softFill(c, k, color, blur, trace) {
  c.save();
  c.shadowColor = color;
  c.shadowBlur = blur * k;
  c.shadowOffsetX = OFF * k;
  c.translate(-OFF, 0);
  trace();
  c.fillStyle = '#000';
  c.fill('evenodd');
  c.restore();
}

/** Tâm vùng nắng (để đặt quầng sáng). */
function sunCenter(W, H) {
  const b = lightBox(W, H);
  return [b.x + b.w / 2 + b.skew / 2, b.y + b.h / 2];
}

function blendLayer(blend) {
  const layer = new Konva.Layer({ listening: false });
  layer.setAttr('blend', blend);
  layer.getCanvas()._canvas.style.mixBlendMode = blend;
  return layer;
}

// ---------- Bóng lá cây: nắng lốm đốm xuyên tán lá + bóng cành lá ở góc ----------
// Ánh sáng ban ngày trắng kem, bóng xám ấm nhạt (khác nắng chiều vàng cam của cửa sổ / rèm).

function seeded(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/** Các đốm nắng [x, y, rx, ry, góc] – dày hơn dọc đường chéo từ trên trái xuống. */
function leafSpots(W, H) {
  const m = Math.min(W, H);
  const rnd = seeded(7);
  const spots = [];
  for (let i = 0; i < 46; i++) {
    const t = rnd();
    const off = (rnd() + rnd() + rnd() - 1.5) * m * 0.42; // lệch khỏi đường chéo (gần phân bố chuẩn)
    const x = W * (0.05 + 0.85 * t) + off * 0.7;
    const y = H * (0.05 + 0.75 * t) - off * 0.7;
    const r = m * (0.025 + rnd() * rnd() * 0.11);
    spots.push([x, y, r, r * (0.6 + rnd() * 0.5), rnd() * Math.PI]);
  }
  return spots;
}

/** Cành lá: [gốc x, gốc y, hướng (rad), độ dài, hạt giống]. */
function leafBranches(W, H) {
  const m = Math.min(W, H);
  return [
    [W * 1.02, H * 0.98, Math.PI * 1.18, m * 0.8, 11],
    [W * 1.02, H * 0.72, Math.PI * 1.06, m * 0.55, 23],
    [W * 0.86, H * 1.03, Math.PI * 1.42, m * 0.5, 31],
    [W * 1.02, H * 0.5, Math.PI * 0.98, m * 0.3, 53],
    [-W * 0.02, -H * 0.02, Math.PI * 0.22, m * 0.38, 41],
  ];
}

function drawBranches(c, W, H) {
  const m = Math.min(W, H);
  for (const [x0, y0, ang, len, seed] of leafBranches(W, H)) {
    const rnd = seeded(seed);
    const steps = 9;
    let x = x0;
    let y = y0;
    let a = ang;
    c.lineWidth = m * 0.006;
    c.lineCap = 'round';
    for (let i = 0; i < steps; i++) {
      a += (rnd() - 0.5) * 0.35;
      const nx = x + Math.cos(a) * (len / steps);
      const ny = y + Math.sin(a) * (len / steps);
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(nx, ny);
      c.stroke();
      // 2 lá mọc 2 bên đốt cành
      for (const side of [-1, 1]) {
        if (rnd() < 0.15) continue;
        const la = a + side * (0.5 + rnd() * 0.5);
        const L = m * (0.05 + rnd() * 0.05) * (1 - i / (steps * 1.8));
        const w = L * (0.28 + rnd() * 0.12);
        c.save();
        c.translate(nx, ny);
        c.rotate(la);
        c.beginPath();
        c.moveTo(0, 0);
        c.quadraticCurveTo(L * 0.5, -w, L, 0);
        c.quadraticCurveTo(L * 0.5, w, 0, 0);
        c.fill();
        c.restore();
      }
      x = nx;
      y = ny;
    }
  }
}

function addLeafLayers(stage, W, H, scaleOf, T) {
  const m = Math.min(W, H);
  const spots = leafSpots(W, H);
  const traceSpots = (c) => {
    c.beginPath();
    for (const [x, y, rx, ry, rot] of spots) {
      c.moveTo(x + rx * Math.cos(rot), y + rx * Math.sin(rot));
      c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
    }
  };

  const shade = blendLayer('multiply');
  shade.add(new Konva.Shape({
    listening: false,
    sceneFunc(ctx) {
      const c = ctx._context;
      const k = scaleOf(c);
      c.fillStyle = '#f8f3ed';
      c.fillRect(-W, -H, 3 * W, 3 * H);
      // vùng bóng vẽ trên canvas phụ rồi khoét các đốm nắng (mép mềm)
      const off = document.createElement('canvas');
      off.width = Math.ceil(W * k);
      off.height = Math.ceil(H * k);
      const o = off.getContext('2d');
      o.setTransform(k, 0, 0, k, 0, 0);
      o.fillStyle = '#b8aea5';
      o.fillRect(0, 0, W, H);
      inSun(o, T, W, H, (kk) => {
        o.globalCompositeOperation = 'destination-out';
        softFill(o, kk, 'rgba(0, 0, 0, 0.92)', m * 0.045, () => traceSpots(o));
        // bóng cành lá (mép hơi mờ như bóng thật)
        o.globalCompositeOperation = 'source-over';
        o.save();
        o.shadowColor = '#8c8178';
        o.shadowBlur = m * 0.006 * kk;
        o.shadowOffsetX = 100000 * kk;
        o.translate(-100000, 0);
        o.fillStyle = '#000';
        o.strokeStyle = '#000';
        drawBranches(o, W, H);
        o.restore();
      });
      c.save();
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.drawImage(off, 0, 0);
      c.restore();
      off.width = off.height = 0;
      // góc tối nhẹ
      const r = Math.hypot(W, H) / 2;
      const g = c.createRadialGradient(W / 2, H / 2, r * 0.5, W / 2, H / 2, r * 1.05);
      g.addColorStop(0, 'rgba(90, 80, 70, 0)');
      g.addColorStop(1, 'rgba(90, 80, 70, 0.3)');
      c.fillStyle = g;
      c.fillRect(0, 0, W, H);
    },
  }));

  const sun = blendLayer('soft-light');
  sun.add(new Konva.Shape({
    listening: false,
    sceneFunc(ctx) {
      const c = ctx._context;
      inSun(c, T, W, H, (k) => softFill(c, k, 'rgba(255, 246, 226, 0.85)', m * 0.05, () => traceSpots(c)));
    },
  }));
  stage.add(shade, sun);
  return [shade, sun];
}

// ---------- Tia nắng xuyên phòng + bụi bay ----------
// Luồng sáng mờ (như nắng xuyên qua không khí có bụi) toả từ góc trên trái; lớp sáng trộn kiểu screen
// (làm sáng như ánh sáng thật, chỗ tối vẫn giữ chi tiết), bụi là các chấm sáng nhỏ, dày hơn trong luồng sáng.

/** Điểm nguồn sáng (ngoài khung, góc trên trái) và các luồng: [góc giữa, nửa độ rộng góc, độ sáng]. */
function rayGeometry(W, H) {
  const src = H > W ? [-W * 0.35, -H * 0.06] : [-W * 0.12, -H * 0.3];
  const main = Math.atan2(H * 0.95 - src[1], W * 0.7 - src[0]);
  const rnd = seeded(19);
  const beams = [];
  const n = 7;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1) - 0.5;
    beams.push([main + t * 0.62 + (rnd() - 0.5) * 0.05, 0.018 + rnd() * 0.035, 0.45 + rnd() * 0.55]);
  }
  return { src, beams };
}

function inBeam(x, y, src, beams) {
  const a = Math.atan2(y - src[1], x - src[0]);
  let best = 0;
  for (const [c, w, s] of beams) {
    const d = Math.abs(a - c) / w;
    if (d < 1.6) best = Math.max(best, s * (1 - d / 1.6));
  }
  return best;
}

function addRayLayers(stage, W, H, scaleOf, T) {
  const m = Math.min(W, H);
  const { src, beams } = rayGeometry(W, H);
  const L = Math.hypot(W - src[0], H - src[1]) * 1.1;

  // ---- Lớp tối (multiply): ám ấm, xa nguồn sáng tối dần, góc tối ----
  const shade = blendLayer('multiply');
  shade.add(new Konva.Shape({
    listening: false,
    sceneFunc(ctx) {
      const c = ctx._context;
      c.fillStyle = '#f1dfcb';
      c.fillRect(-W, -H, 3 * W, 3 * H);
      inSun(c, T, W, H, () => {
        const g = c.createRadialGradient(src[0], src[1], L * 0.25, src[0], src[1], L);
        g.addColorStop(0, 'rgba(95, 60, 40, 0)');
        g.addColorStop(1, 'rgba(95, 60, 40, 0.5)');
        c.fillStyle = g;
        fillBig(c, W, H);
      });
      const r = Math.hypot(W, H) / 2;
      const v = c.createRadialGradient(W / 2, H / 2, r * 0.5, W / 2, H / 2, r * 1.05);
      v.addColorStop(0, 'rgba(70, 40, 25, 0)');
      v.addColorStop(1, 'rgba(70, 40, 25, 0.4)');
      c.fillStyle = v;
      c.fillRect(0, 0, W, H);
    },
  }));

  // ---- Lớp sáng (screen): luồng sáng mờ + quầng nguồn + bụi ----
  const light = blendLayer('screen');
  light.add(new Konva.Shape({
    listening: false,
    sceneFunc(ctx) {
      const c = ctx._context;
      const k = scaleOf(c);
      // luồng sáng vẽ trên canvas phụ: mép mềm, rồi nhạt dần theo khoảng cách tới nguồn
      const off = document.createElement('canvas');
      off.width = Math.ceil(W * k);
      off.height = Math.ceil(H * k);
      const o = off.getContext('2d');
      o.setTransform(k, 0, 0, k, 0, 0);
      inSun(o, T, W, H, (kk) => {
        for (const [a, w, s] of beams) {
          softFill(o, kk, `rgba(255, 210, 155, ${0.62 * s})`, m * 0.028, () => {
            o.beginPath();
            o.moveTo(src[0], src[1]);
            o.lineTo(src[0] + Math.cos(a - w) * L, src[1] + Math.sin(a - w) * L);
            o.lineTo(src[0] + Math.cos(a + w) * L, src[1] + Math.sin(a + w) * L);
            o.closePath();
          });
        }
        o.globalCompositeOperation = 'destination-in';
        const fade = o.createRadialGradient(src[0], src[1], 0, src[0], src[1], L);
        fade.addColorStop(0, 'rgba(0,0,0,1)');
        fade.addColorStop(0.45, 'rgba(0,0,0,0.85)');
        fade.addColorStop(1, 'rgba(0,0,0,0.1)');
        o.fillStyle = fade;
        fillBig(o, W, H);
      });
      c.save();
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.drawImage(off, 0, 0);
      c.restore();
      off.width = off.height = 0;

      c.save();
      c.translate(W / 2 + T.x, H / 2 + T.y);
      c.scale(T.s, T.s);
      c.translate(-W / 2, -H / 2);
      // quầng sáng gần nguồn
      const near = [src[0] + Math.cos(beams[3][0]) * L * 0.3, src[1] + Math.sin(beams[3][0]) * L * 0.3];
      const glow = c.createRadialGradient(near[0], near[1], 0, near[0], near[1], m * 0.8);
      glow.addColorStop(0, 'rgba(255, 190, 120, 0.4)');
      glow.addColorStop(1, 'rgba(255, 170, 100, 0)');
      c.fillStyle = glow;
      fillBig(c, W, H);

      // bụi bay: chấm sáng nhỏ có quầng, thêm vài đốm to mờ (nhoè như ngoài vùng lấy nét)
      const rnd = seeded(97);
      const area = (W * H) / (m * m);
      const count = Math.round(220 * area);
      for (let i = 0; i < count; i++) {
        const x = rnd() * W;
        const y = rnd() * H;
        const lit = inBeam(x, y, src, beams);
        const bokeh = rnd() < 0.08;
        if (rnd() > 0.15 + lit * 0.85) continue;
        const r = bokeh ? m * (0.008 + rnd() * 0.012) : m * (0.0025 + rnd() * rnd() * 0.006);
        const a = (bokeh ? 0.22 : 0.55 + rnd() * 0.45) * (0.35 + lit * 0.65);
        const g = c.createRadialGradient(x, y, 0, x, y, r * (bokeh ? 1 : 2.6));
        g.addColorStop(0, `rgba(255, 244, 222, ${a})`);
        g.addColorStop(bokeh ? 0.7 : 0.35, `rgba(255, 232, 196, ${a * (bokeh ? 0.8 : 0.45)})`);
        g.addColorStop(1, 'rgba(255, 225, 185, 0)');
        c.fillStyle = g;
        c.beginPath();
        c.arc(x, y, r * (bokeh ? 1 : 2.6), 0, Math.PI * 2);
        c.fill();
      }
      c.restore();
    },
  }));
  stage.add(shade, light);
  return [shade, light];
}

/** Vẽ canvas phụ cỡ bảng (theo tỉ lệ k) rồi dán lên c – để dùng destination-out / destination-in riêng. */
function withOffscreen(c, W, H, k, draw) {
  const off = document.createElement('canvas');
  off.width = Math.ceil(W * k);
  off.height = Math.ceil(H * k);
  const o = off.getContext('2d');
  o.setTransform(k, 0, 0, k, 0, 0);
  draw(o);
  c.save();
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.drawImage(off, 0, 0);
  c.restore();
  off.width = off.height = 0;
}

/** Dải xiên (hình bình hành): tâm (x, y), bề ngang w, dài len, hướng dọc dải (dx, dy) đã chuẩn hoá. */
function traceBand(c, x, y, w, len, dx, dy) {
  const px = -dy * (w / 2);
  const py = dx * (w / 2);
  const ex = dx * (len / 2);
  const ey = dy * (len / 2);
  c.moveTo(x - ex - px, y - ey - py);
  c.lineTo(x - ex + px, y - ey + py);
  c.lineTo(x + ex + px, y + ey + py);
  c.lineTo(x + ex - px, y + ey - py);
  c.closePath();
}

/** Cửa sổ buổi tối: khung 2×3 có song in lên bảng, nắng từ trên phải. */
function eveningGeometry(W, H) {
  const tall = H > W;
  const box = tall
    ? { x: W * 0.14, y: H * 0.36, w: W * 0.62, h: H * 0.42, skew: -W * 0.22 }
    : { x: W * 0.3, y: H * 0.22, w: W * 0.36, h: H * 0.72, skew: -W * 0.2 };
  const at = (u, v) => [box.x + u * box.w + v * box.skew, box.y + v * box.h];
  const quad = (u0, v0, u1, v1) => [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)];
  const bar = 0.035;
  const panes = [];
  for (const [v0, v1] of [[0, 1 / 3 - bar / 2], [1 / 3 + bar / 2, 2 / 3 - bar / 2], [2 / 3 + bar / 2, 1]]) {
    for (const [u0, u1] of [[0, 0.5 - bar / 2], [0.5 + bar / 2, 1]]) panes.push(quad(u0, v0, u1, v1));
  }
  const src = tall ? [W * 1.25, -H * 0.04] : [W * 1.08, -H * 0.42];
  return { panes, src };
}

// ---------- Bóng theo thời điểm (Sáng / Tối) + kiểu "Rèm voan" ----------
// Mỗi kiểu bóng cho biết chỗ nắng rọi (lit) và bóng phụ (extra: cành lá, nếp rèm); bảng màu theo thời điểm
// quyết định cảnh sáng hay tối, màu nắng, độ tối góc.
// Buổi chiều của 4 kiểu cũ vẫn vẽ bằng hàm riêng ở trên (giữ nguyên như trước).
const TIMES = {
  afternoon: { base: '#f2dcc4', shadow: 'rgba(150, 100, 74, 0.55)', cut: 0.9, vig: 0.45, vigRgb: '70, 40, 25', sun: (a) => `rgba(255, 178, 92, ${0.85 * a})`, sunBlend: 'soft-light', glow: [255, 160, 80, 0.3] },
  morning: { base: '#f7ead0', shadow: 'rgba(196, 165, 112, 0.42)', cut: 0.95, vig: 0, vigRgb: '120, 100, 70', sun: (a) => `rgba(255, 238, 180, ${0.5 * a})`, sunBlend: 'screen', glow: [255, 240, 190, 0.4] },
  evening: { base: '#f0e0c8', shadow: '#8f7764', cut: 0.88, vig: 0.7, vigRgb: '40, 25, 18', sun: (a) => `rgba(255, 196, 120, ${0.45 * a})`, sunBlend: 'screen', glow: [255, 180, 100, 0.22] },
};

/** Dải rèm voan: các dải sáng xiên + nếp tối xen giữa (nắng từ trên phải). */
function sheerGeometry(W, H) {
  const m = Math.min(W, H);
  const len = Math.hypot(W, H) * 1.6;
  const ang = H > W ? 1.95 : 2.05;
  const dx = Math.cos(ang);
  const dy = Math.sin(ang);
  const rnd = seeded(5);
  const bands = [];
  for (let i = 0; i < 7; i++) bands.push([0.02 + i * 0.16 + (rnd() - 0.5) * 0.05, 0.05 + rnd() * 0.12, 0.55 + rnd() * 0.45]);
  const at = (u) => [W * u + W * 0.12, H * 0.5];
  return { m, len, dx, dy, bands, at };
}

/** Hình học theo kiểu bóng + thời điểm: lit(o, k, màu(a)), extra(o, k)?, src (nguồn sáng), beams + dust (chỉ Tia nắng). */
function timedGeometry(style, time, W, H) {
  const m = Math.min(W, H);
  const topLeft = H > W ? [-W * 0.35, -H * 0.06] : [-W * 0.12, -H * 0.3];
  if (style === 'window' && time === 'evening') {
    const eg = eveningGeometry(W, H);
    return { src: eg.src, lit: (o, k, col) => softFill(o, k, col(1), m * 0.012, () => tracePanes(o, eg.panes, W, H, false)) };
  }
  if (style === 'window' || style === 'blinds') {
    const list = panes(style, W, H);
    const blur = m * (style === 'blinds' ? 0.012 : 0.016);
    return { src: topLeft, lit: (o, k, col) => softFill(o, k, col(1), blur, () => tracePanes(o, list, W, H, false)) };
  }
  if (style === 'leaves') {
    const spots = leafSpots(W, H);
    return {
      src: [-W * 0.1, -H * 0.2],
      lit: (o, k, col) => softFill(o, k, col(1), m * 0.045, () => {
        o.beginPath();
        for (const [x, y, rx, ry, rot] of spots) { o.moveTo(x + rx * Math.cos(rot), y + rx * Math.sin(rot)); o.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); }
      }),
      extra: (o, k, color) => {
        o.save();
        o.shadowColor = color;
        o.shadowBlur = m * 0.006 * k;
        o.shadowOffsetX = OFF * k;
        o.translate(-OFF, 0);
        o.fillStyle = '#000';
        o.strokeStyle = '#000';
        drawBranches(o, W, H);
        o.restore();
      },
    };
  }
  if (style === 'rays') {
    const { src, beams } = rayGeometry(W, H);
    const L = Math.hypot(W - src[0], H - src[1]) * 1.1;
    return {
      src, beams, dust: true,
      lit: (o, k, col) => {
        for (const [a, w, s] of beams) {
          softFill(o, k, col(s * 0.8), m * 0.028, () => {
            o.beginPath();
            o.moveTo(src[0], src[1]);
            o.lineTo(src[0] + Math.cos(a - w) * L, src[1] + Math.sin(a - w) * L);
            o.lineTo(src[0] + Math.cos(a + w) * L, src[1] + Math.sin(a + w) * L);
            o.closePath();
          });
        }
      },
    };
  }
  // 'sheer' – rèm voan
  const sg = sheerGeometry(W, H);
  return {
    src: [W * 0.95, -H * 0.05],
    lit: (o, k, col) => {
      for (const [u, w, s] of sg.bands) {
        const [x, y] = sg.at(u);
        softFill(o, k, col(s), m * 0.028, () => { o.beginPath(); traceBand(o, x, y, m * w, sg.len, sg.dx, sg.dy); });
      }
    },
    extra: (o, k, color) => {
      for (let i = 0; i < sg.bands.length - 1; i++) {
        const [x, y] = sg.at((sg.bands[i][0] + sg.bands[i + 1][0]) / 2);
        softFill(o, k, color, m * 0.045, () => { o.beginPath(); traceBand(o, x, y, m * 0.07, sg.len, sg.dx, sg.dy); });
      }
    },
  };
}

function addTimedLayers(stage, W, H, scaleOf, style, time, T) {
  const m = Math.min(W, H);
  const P = TIMES[time] || TIMES.afternoon;
  const g = timedGeometry(style, time, W, H);
  // mỗi kiểu chỉ một loại nắng: tia + bụi chỉ có ở kiểu Tia nắng (không ghép tia vào cửa sổ / rèm)
  const dust = g.dust && time !== 'afternoon';

  // ---- Lớp bóng (multiply): ám màu cả cảnh, vùng ngoài nắng tối hơn, góc tối ----
  const shade = blendLayer('multiply');
  shade.add(new Konva.Shape({
    listening: false,
    sceneFunc(ctx) {
      const c = ctx._context;
      const k = scaleOf(c);
      c.fillStyle = P.base;
      c.fillRect(-W, -H, 3 * W, 3 * H);
      withOffscreen(c, W, H, k, (o) => {
        o.fillStyle = P.shadow;
        o.fillRect(0, 0, W, H);
        inSun(o, T, W, H, (kk) => {
          o.globalCompositeOperation = 'destination-out';
          g.lit(o, kk, (a) => `rgba(0, 0, 0, ${P.cut * Math.min(1, a + 0.3)})`);
          o.globalCompositeOperation = 'source-over';
          g.extra?.(o, kk, P.shadow);
        });
      });
      if (P.vig) {
        const r = Math.hypot(W, H) / 2;
        const v = c.createRadialGradient(W / 2, H / 2, r * 0.4, W / 2, H / 2, r * 1.1);
        v.addColorStop(0, `rgba(${P.vigRgb}, 0)`);
        v.addColorStop(1, `rgba(${P.vigRgb}, ${P.vig})`);
        c.fillStyle = v;
        c.fillRect(0, 0, W, H);
      }
    },
  }));

  // ---- Lớp nắng: quầng sáng ở phía nguồn + vùng nắng + (tối) tia và bụi ----
  const light = blendLayer(P.sunBlend);
  light.add(new Konva.Shape({
    listening: false,
    sceneFunc(ctx) {
      const c = ctx._context;
      c.save();
      c.translate(W / 2 + T.x, H / 2 + T.y);
      c.scale(T.s, T.s);
      c.translate(-W / 2, -H / 2);
      const k = scaleOf(c);
      const [gr, gg, gb, ga] = P.glow;
      const glow = c.createRadialGradient(g.src[0], g.src[1], 0, g.src[0], g.src[1], Math.hypot(W, H) * 0.9);
      glow.addColorStop(0, `rgba(${gr}, ${gg}, ${gb}, ${ga})`);
      glow.addColorStop(1, `rgba(${gr}, ${gg}, ${gb}, 0)`);
      c.fillStyle = glow;
      fillBig(c, W, H);
      g.lit(c, k, P.sun);
      if (dust && g.beams) {
        const rnd = seeded(61);
        const count = Math.round((260 * W * H) / (m * m));
        for (let i = 0; i < count; i++) {
          const x = rnd() * W;
          const y = rnd() * H;
          const lit = inBeam(x, y, g.src, g.beams);
          if (rnd() > lit * 0.9) continue;
          const r = m * (0.002 + rnd() * rnd() * 0.005);
          const a = (0.45 + rnd() * 0.55) * lit * (time === 'evening' ? 1 : 0.6);
          const d = c.createRadialGradient(x, y, 0, x, y, r * 2.6);
          d.addColorStop(0, `rgba(255, 238, 205, ${a})`);
          d.addColorStop(0.35, `rgba(255, 220, 170, ${a * 0.45})`);
          d.addColorStop(1, 'rgba(255, 215, 160, 0)');
          c.fillStyle = d;
          c.beginPath();
          c.arc(x, y, r * 2.6, 0, Math.PI * 2);
          c.fill();
        }
      }
      c.restore();
    },
  }));
  stage.add(shade, light);
  return [shade, light];
}

/** Thêm các lớp bóng nắng vào stage (nếu bảng có bật). Trả về danh sách lớp đã thêm. */
export function addSunlightLayers(stage, board, size) {
  const { sunlight: style, sunTime: time } = cleanSun(board);
  if (!style) return [];
  const W = size.width;
  const H = size.height;
  const m = Math.min(W, H);
  const kOf = (c) => {
    const t = c.getTransform();
    return Math.hypot(t.a, t.b);
  };
  const T = sunT(board, W, H);
  if (time || style === 'sheer') return addTimedLayers(stage, W, H, kOf, style, time || 'afternoon', T);
  if (style === 'leaves') return addLeafLayers(stage, W, H, kOf, T);
  if (style === 'rays') return addRayLayers(stage, W, H, kOf, T);
  const list = panes(style, W, H);
  const [cx, cy] = sunCenter(W, H);
  const scaleOf = (c) => {
    const t = c.getTransform();
    return Math.hypot(t.a, t.b); // tỉ lệ đang vẽ (màn hình / ảnh xuất)
  };

  // ---- Lớp bóng (multiply) ----
  const shade = blendLayer('multiply');
  shade.add(new Konva.Shape({
    listening: false,
    sceneFunc(ctx) {
      const c = ctx._context;
      c.fillStyle = WARM;
      c.fillRect(-W, -H, 3 * W, 3 * H);
      // vùng bóng: 1 lớp nửa tối rộng + 1 lớp lõi gọn hơn → mép bóng loang tự nhiên
      const wide = style === 'blinds' ? 0.04 : 0.05;
      const tight = style === 'blinds' ? 0.013 : 0.016;
      inSun(c, T, W, H, (k) => {
        softFill(c, k, 'rgba(138, 90, 68, 0.5)', m * wide, () => tracePanes(c, list, W, H, true));
        softFill(c, k, SHADOW, m * tight, () => tracePanes(c, list, W, H, true));
      });
      // góc ảnh tối dần
      const r = Math.hypot(W, H) / 2;
      const g = c.createRadialGradient(W / 2, H / 2, r * 0.45, W / 2, H / 2, r * 1.05);
      g.addColorStop(0, 'rgba(70, 40, 25, 0)');
      g.addColorStop(1, 'rgba(70, 40, 25, 0.55)');
      c.fillStyle = g;
      c.fillRect(0, 0, W, H);
    },
  }));

  // ---- Lớp nắng (screen) ----
  const sun = blendLayer('soft-light');
  sun.add(new Konva.Shape({
    listening: false,
    sceneFunc(ctx) {
      const c = ctx._context;
      inSun(c, T, W, H, (k) => {
        // quầng sáng loang quanh vùng nắng
        const glow = c.createRadialGradient(cx, cy, 0, cx, cy, m * 0.9);
        glow.addColorStop(0, 'rgba(255, 160, 80, 0.35)');
        glow.addColorStop(1, 'rgba(255, 150, 70, 0)');
        c.fillStyle = glow;
        fillBig(c, W, H);
        // ô nắng
        softFill(c, k, style === 'blinds' ? 'rgba(255, 178, 92, 0.75)' : SUN, m * (style === 'blinds' ? 0.012 : 0.014), () => tracePanes(c, list, W, H, false));
      });
    },
  }));

  stage.add(shade, sun);
  return [shade, sun];
}

/**
 * Ảnh của cả stage, có trộn màu các lớp nắng giống màn hình.
 * (stage.toCanvas của Konva chỉ chồng lớp bình thường, không biết kiểu trộn.)
 */
export function stageToCanvas(stage, pixelRatio) {
  const layers = stage.getLayers();
  const fx = layers.filter((l) => l.getAttr('blend'));
  if (!fx.length) return stage.toCanvas({ pixelRatio });
  fx.forEach((l) => l.hide());
  const out = stage.toCanvas({ pixelRatio });
  const ctx = out.getContext('2d');
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0); // canvas của Konva còn giữ phép phóng pixelRatio → bỏ đi khi chồng ảnh
  // chụp riêng từng lớp hiệu ứng (ẩn các lớp khác) rồi trộn lên ảnh chính
  const base = layers.filter((l) => !l.getAttr('blend'));
  base.forEach((l) => l.hide());
  for (const l of fx) {
    l.show();
    const c = stage.toCanvas({ pixelRatio });
    l.hide();
    ctx.globalCompositeOperation = l.getAttr('blend');
    ctx.drawImage(c, 0, 0, out.width, out.height);
    c.width = c.height = 0;
  }
  ctx.restore();
  base.forEach((l) => l.show());
  fx.forEach((l) => l.show());
  return out;
}
