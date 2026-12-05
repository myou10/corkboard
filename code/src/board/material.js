// Chất liệu dùng chung cho vật trên bảng: vân giấy, bóng đổ 2 lớp, viền cắt + bóng trong của ô ảnh.
// Mục tiêu: bỏ cảm giác "nhựa / màu phẳng" – giấy có hạt, ảnh như được lồng vào khe khung giấy.
import Konva from 'konva';

// ---------- Vân giấy ----------
/** Số ngẫu nhiên có hạt giống (vân giấy giống nhau mỗi lần vẽ → ảnh xuất ổn định). */
function seeded(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

let grainTile = null;
/**
 * Ô vân giấy 160×160 (trong suốt): hạt sáng/tối li ti + vài sợi giấy mảnh.
 * Độ đậm rất thấp – phủ lên giấy trắng / phong bì / note để có cảm giác giấy thật.
 */
export function paperGrainTile() {
  if (grainTile) return grainTile;
  const S = 160;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const x = c.getContext('2d');
  const rnd = seeded(20261205);
  // hạt mịn: điểm 1px sáng / tối xen kẽ
  const img = x.createImageData(S, S);
  for (let i = 0; i < S * S; i++) {
    const r = rnd();
    if (r < 0.22) {
      const dark = r < 0.13;
      const v = dark ? 70 : 255;
      img.data[i * 4] = v;
      img.data[i * 4 + 1] = dark ? 55 : 252;
      img.data[i * 4 + 2] = dark ? 50 : 246;
      img.data[i * 4 + 3] = Math.round((dark ? 10 : 22) + rnd() * 14);
    }
  }
  x.putImageData(img, 0, 0);
  // sợi giấy: nét cong ngắn, rất mảnh, nối tiếp qua mép ô (vẽ lặp 9 vị trí)
  x.lineCap = 'round';
  for (let i = 0; i < 26; i++) {
    const px = rnd() * S;
    const py = rnd() * S;
    const a = rnd() * Math.PI * 2;
    const len = 6 + rnd() * 16;
    const bend = (rnd() - 0.5) * 6;
    x.strokeStyle = rnd() < 0.5 ? 'rgba(90, 70, 60, 0.06)' : 'rgba(255, 255, 255, 0.12)'; // nhạt: trên giấy tối không thành vết xước
    x.lineWidth = 0.6 + rnd() * 0.5;
    for (const ox of [-S, 0, S]) {
      for (const oy of [-S, 0, S]) {
        x.beginPath();
        x.moveTo(px + ox, py + oy);
        x.quadraticCurveTo(
          px + ox + Math.cos(a) * len * 0.5 - Math.sin(a) * bend,
          py + oy + Math.sin(a) * len * 0.5 + Math.cos(a) * bend,
          px + ox + Math.cos(a) * len,
          py + oy + Math.sin(a) * len,
        );
        x.stroke();
      }
    }
  }
  grainTile = c;
  return c;
}

/** Phủ vân giấy lên vùng (x, y, w, h) của nhóm. clipFunc (tùy chọn): giới hạn theo hình (phong bì, tim…). */
export function addPaperGrain(g, { x = 0, y = 0, w, h, cornerRadius = 0, opacity = 1, clipFunc } = {}) {
  const rect = new Konva.Rect({
    x, y, width: w, height: h, cornerRadius, opacity, listening: false,
    fillPatternImage: paperGrainTile(), fillPatternRepeat: 'repeat',
    fillPatternX: x, fillPatternY: y, // vân bắt đầu đúng góc vùng (không trôi khi đổi vị trí)
  });
  if (!clipFunc) {
    g.add(rect);
    return rect;
  }
  const clip = new Konva.Group({ clipFunc, listening: false });
  clip.add(rect);
  g.add(clip);
  return clip;
}

// ---------- Bóng đổ 2 lớp ----------
/**
 * Bóng tiếp xúc: đậm, gọn, sát mép – chỗ giấy chạm mặt bảng.
 * Không dùng bóng mờ của canvas (rất tốn khi vẽ lại lúc kéo vật): đặt 2 bản sao của hình,
 * lệch xuống 1px và 2px, màu tối trong suốt – nhìn gần như bóng mờ 3px nhưng nhẹ hơn nhiều.
 */
const CONTACT_LAYERS = [[2.2, 0.1], [1, 0.22]];
export function withContact(g, node) {
  for (const [dy, a] of CONTACT_LAYERS) {
    g.add(node.clone({
      y: node.y() + dy, listening: false, name: undefined,
      fill: `rgba(43, 31, 34, ${a})`, fillPriority: 'color', fillPatternImage: undefined,
      strokeEnabled: false, shadowEnabled: false,
    }));
  }
  g.add(node);
  return node;
}

// Bóng môi trường vẽ sẵn 1 lần thành ảnh (bóng mờ của canvas rất tốn khi vẽ lại liên tục lúc kéo vật),
// rồi kéo giãn theo kiểu 9 mảnh: 4 góc giữ nguyên, cạnh và giữa kéo dài.
const AMB = { blur: 26, dy: 12, alpha: 0.16 };
let ambSprite = null;
function ambientSprite() {
  if (ambSprite) return ambSprite;
  const pad = AMB.blur * 2; // phạm vi bóng loang ra ngoài mép vật
  const S = pad * 4;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const x = c.getContext('2d');
  // vẽ hình ở ngoài khung, chỉ để bóng rơi vào khung
  x.shadowColor = '#3d2f33';
  x.shadowBlur = AMB.blur;
  x.shadowOffsetX = 10000;
  x.fillStyle = '#000';
  x.fillRect(pad - 10000, pad, pad * 2, pad * 2);
  ambSprite = { c, pad };
  return ambSprite;
}
/** Vẽ bóng môi trường cho hình chữ nhật (0, 0, w, h). */
function drawAmbient(c, w, h) {
  const { c: img, pad } = ambientSprite();
  const px = Math.min(pad, w / 2); // vật nhỏ hơn phạm vi bóng → thu góc lại
  const py = Math.min(pad, h / 2);
  const M = pad * 2; // điểm giữa ảnh bóng
  c.save();
  c.globalAlpha *= AMB.alpha; // ảnh bóng đậm tối đa ở giữa → nhân độ đậm mong muốn
  c.translate(0, AMB.dy);
  // [nguồn x, rộng nguồn, đích x, rộng đích]
  const cols = [[0, M, -pad, pad + px], [M, 1, px, w - px * 2], [M, M, w - px, pad + px]];
  const rows = [[0, M, -pad, pad + py], [M, 1, py, h - py * 2], [M, M, h - py, pad + py]];
  cols.forEach(([sx, sw, dx, dw], i) => {
    if (dw <= 0) return;
    rows.forEach(([sy, sh, dy, dh], j) => {
      if (dh <= 0 || (i === 1 && j === 1)) return; // ô giữa nằm dưới tờ giấy → bỏ qua
      c.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
    });
  });
  c.restore();
}

/**
 * Hình chữ nhật có bóng đổ 2 lớp: bóng môi trường (rộng, mềm – vẽ sẵn) phía dưới,
 * hình chính mang bóng tiếp xúc (gọn, sát mép). Trả về hình chính.
 */
export function shadowedRect(g, attrs) {
  const { x = 0, y = 0, width, height } = attrs;
  const under = new Konva.Shape({
    x, y, width, height, listening: false, perfectDrawEnabled: false,
    sceneFunc(ctx, sh) { drawAmbient(ctx._context, sh.width(), sh.height()); },
  });
  g.add(under);
  const main = withContact(g, new Konva.Rect(attrs));
  main.setAttr('shadowTwin', under); // đổi kích thước hình chính → gọi syncShadowTwin
  return main;
}
/** Chỉ bóng môi trường (vẽ sẵn) dưới vùng chữ nhật – cho hình không phải chữ nhật đơn (dải phim có lỗ…). */
export function addAmbient(g, { x = 0, y = 0, w, h }) {
  g.add(new Konva.Shape({
    x, y, width: w, height: h, listening: false, perfectDrawEnabled: false,
    sceneFunc(ctx, sh) { drawAmbient(ctx._context, sh.width(), sh.height()); },
  }));
}

/** Cập nhật bản sao bóng theo hình chính (khi hình chính đổi cao/rộng sau khi dựng). */
export function syncShadowTwin(main) {
  main.getAttr('shadowTwin')?.size(main.size());
}

// ---------- Ô ảnh lồng vào khung ----------
/**
 * Bóng trong + viền cắt mảnh ở mép trong ô ảnh: như mép khung giấy đè lên tấm ảnh bên dưới.
 * shape(ctx): vẽ đường viền ô (không gọi beginPath) theo toạ độ gốc của ô.
 * size: { w, h, shape } – shape 'circle' / chữ nhật (mặc định) vẽ bằng dải chuyển màu (nhẹ, nhanh);
 * hình khác (tim…) dùng bóng mờ của canvas.
 * Thêm vào nhóm đã cắt (clip) theo ô, phía trên ảnh; không nhận chạm.
 */
export function addSlotDepth(g, shape, { w, h, shape: kind }) {
  const m = Math.min(w, h);
  const d = Math.max(5, Math.min(16, m * 0.06)); // độ sâu bóng
  if (!kind || kind === 'circle') {
    g.add(new Konva.Shape({
      listening: false,
      perfectDrawEnabled: false,
      sceneFunc(ctx) {
        const c = ctx._context;
        if (kind === 'circle') {
          // vành tối mép trong, lệch nhẹ xuống dưới → phía trên đậm hơn (khung đè từ trên)
          c.save();
          c.translate(w / 2, h / 2);
          c.scale(w / 2, h / 2);
          const k = d / (m / 2);
          const gr = c.createRadialGradient(0, 0.05, 1 - k * 1.6, 0, 0.05, 1.05);
          gr.addColorStop(0, 'rgba(43,26,32,0)');
          gr.addColorStop(0.55, 'rgba(43,26,32,0.12)');
          gr.addColorStop(1, 'rgba(43,26,32,0.42)');
          c.fillStyle = gr;
          c.fillRect(-1.2, -1.2, 2.4, 2.4);
          c.restore();
          return;
        }
        // chữ nhật: 4 dải chuyển màu dọc mép (trên đậm nhất, dưới nhạt nhất)
        const strip = (x0, y0, x1, y1, a, rx, ry, rw, rh) => {
          const gr = c.createLinearGradient(x0, y0, x1, y1);
          gr.addColorStop(0, `rgba(43,26,32,${a})`);
          gr.addColorStop(0.45, `rgba(43,26,32,${a * 0.35})`);
          gr.addColorStop(1, 'rgba(43,26,32,0)');
          c.fillStyle = gr;
          c.fillRect(rx, ry, rw, rh);
        };
        strip(0, 0, 0, d * 1.3, 0.36, 0, 0, w, d * 1.3);
        strip(0, 0, d, 0, 0.2, 0, 0, d, h);
        strip(w, 0, w - d, 0, 0.2, w - d, 0, d, h);
        strip(0, h, 0, h - d * 0.7, 0.12, 0, h - d * 0.7, w, d * 0.7);
      },
    }));
  } else {
    const blur = Math.max(4, Math.min(14, m * 0.045));
    const P = blur * 4 + 20;
    // Bóng trong: hình "khung" bao quanh ô (lỗ = ô) đổ bóng vào trong; phần khung nằm ngoài vùng cắt nên không thấy.
    g.add(new Konva.Shape({
      listening: false,
      fill: '#000',
      fillRule: 'evenodd',
      shadowColor: '#2b1a20',
      shadowBlur: blur,
      shadowOffsetY: blur * 0.35,
      shadowOpacity: 0.42,
      sceneFunc(ctx, sh) {
        ctx.beginPath();
        ctx.rect(-P, -P, w + P * 2, h + P * 2);
        shape(ctx);
        ctx.fillShape(sh);
      },
    }));
  }
  // Viền cắt 1px: nét tối mảnh ngay mép + vệt sáng rất nhẹ phía trong (mép giấy được cắt)
  g.add(new Konva.Shape({
    listening: false,
    stroke: 'rgba(60, 35, 42, 0.28)',
    strokeWidth: 2, // nửa nét nằm ngoài vùng cắt → thấy ~1px
    sceneFunc(ctx, sh) {
      ctx.beginPath();
      shape(ctx);
      ctx.strokeShape(sh);
    },
  }));
  g.add(new Konva.Shape({
    listening: false,
    stroke: 'rgba(255, 255, 255, 0.22)',
    strokeWidth: 1,
    x: 0.5, y: 1.5,
    sceneFunc(ctx, sh) {
      ctx.beginPath();
      shape(ctx);
      ctx.strokeShape(sh);
    },
  }));
}

/** Đường viền chữ nhật cho addSlotDepth. */
export const rectShape = (w, h) => (ctx) => ctx.rect(0, 0, w, h);
