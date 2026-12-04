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

export const SUNLIGHT_STYLES = ['window', 'blinds'];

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
    c.moveTo(-W, -H); c.lineTo(2 * W, -H); c.lineTo(2 * W, 2 * H); c.lineTo(-W, 2 * H); c.closePath();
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

/** Thêm các lớp bóng nắng vào stage (nếu bảng có bật). Trả về danh sách lớp đã thêm. */
export function addSunlightLayers(stage, board, size) {
  const style = board.sunlight;
  if (!SUNLIGHT_STYLES.includes(style)) return [];
  const W = size.width;
  const H = size.height;
  const m = Math.min(W, H);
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
      const k = scaleOf(c);
      c.fillStyle = WARM;
      c.fillRect(-W, -H, 3 * W, 3 * H);
      // vùng bóng: 1 lớp nửa tối rộng + 1 lớp lõi gọn hơn → mép bóng loang tự nhiên
      const wide = style === 'blinds' ? 0.04 : 0.05;
      const tight = style === 'blinds' ? 0.013 : 0.016;
      softFill(c, k, 'rgba(138, 90, 68, 0.5)', m * wide, () => tracePanes(c, list, W, H, true));
      softFill(c, k, SHADOW, m * tight, () => tracePanes(c, list, W, H, true));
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
      const k = scaleOf(c);
      // quầng sáng loang quanh vùng nắng
      const glow = c.createRadialGradient(cx, cy, 0, cx, cy, m * 0.9);
      glow.addColorStop(0, 'rgba(255, 160, 80, 0.35)');
      glow.addColorStop(1, 'rgba(255, 150, 70, 0)');
      c.fillStyle = glow;
      c.fillRect(0, 0, W, H);
      // ô nắng
      softFill(c, k, style === 'blinds' ? 'rgba(255, 178, 92, 0.75)' : SUN, m * (style === 'blinds' ? 0.012 : 0.014), () => tracePanes(c, list, W, H, false));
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
