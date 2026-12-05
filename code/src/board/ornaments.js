// Hình trang trí vector dùng chung (vẽ thẳng lên canvas 2D): nơ hoạt hình, tim bóng, lấp lánh.
// Dùng cho rèm (drape.js) và khung photobooth (booths.js) để cùng một phong cách:
// khối tròn trịa, có nếp đậm + vệt sáng, viền mảnh cùng tông (không dùng nét vẽ 1 đường thô).
import Konva from 'konva';

/**
 * Nơ hồng kiểu hoạt hình (rèm nơ): 2 cánh tròn, nút giữa bo góc, 2 đuôi cắt chữ V, viền nâu.
 * s ≈ nửa bề ngang nơ. Bóng đổ (nếu có) chỉ áp cho hình bao, không áp cho chi tiết.
 */
export const BOW_PINK = '#f8b4c6';
const BOW_SHADE = '#ec8fa9';
const BOW_LIGHT = '#fdd6e0';
export const BOW_LINE = '#5b3a2f';
export const PINK_BOW = { fill: BOW_PINK, shade: BOW_SHADE, light: BOW_LIGHT, line: BOW_LINE, lw: 0.075 };

/** Trộn màu hex với màu khác (t = 0 → giữ nguyên, 1 → màu kia). */
export function mix(hex, other, t) {
  const a = parseInt(hex.slice(1), 16);
  const b = parseInt(other.slice(1), 16);
  const ch = (v, sh) => Math.round(((v >> sh) & 255) * (1 - t) + ((b >> sh) & 255) * t);
  return `#${((1 << 24) | (ch(a, 16) << 16) | (ch(a, 8) << 8) | ch(a, 0)).toString(16).slice(1)}`;
}
/** Bộ màu nơ theo màu rèm: thân nhạt hơn rèm một chút, nếp đậm, vệt sáng, viền mảnh cùng tông (đậm). */
export function bowColors(ink) {
  return { fill: mix(ink, '#ffffff', 0.25), shade: ink, light: mix(ink, '#ffffff', 0.65), line: mix(ink, '#000000', 0.45), lw: 0.045 };
}

export function cuteBow(c, x, y, s, col = PINK_BOW) {
  const { fill: BOW_PINK, shade: BOW_SHADE, light: BOW_LIGHT, line: BOW_LINE, lw } = col;
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  c.lineJoin = 'round';
  c.lineCap = 'round';
  const tail = (d) => {
    c.beginPath();
    c.moveTo(d * 0.14, 0.04);
    c.quadraticCurveTo(d * 0.4, 0.38, d * 0.7, 0.8);
    c.lineTo(d * 0.5, 0.76);
    c.lineTo(d * 0.42, 0.98);
    c.quadraticCurveTo(d * 0.2, 0.55, -d * 0.02, 0.14);
    c.closePath();
  };
  const loop = (d) => {
    c.beginPath();
    c.moveTo(d * 0.1, -0.12);
    c.bezierCurveTo(d * 0.35, -0.5, d * 0.98, -0.72, d * 1.0, -0.16);
    c.bezierCurveTo(d * 1.02, 0.26, d * 0.62, 0.36, d * 0.1, 0.13);
    c.closePath();
  };
  const knot = () => {
    c.beginPath();
    if (c.roundRect) c.roundRect(-0.19, -0.2, 0.38, 0.4, 0.13);
    else c.rect(-0.19, -0.2, 0.38, 0.4);
  };
  const parts = [() => tail(-1), () => tail(1), () => loop(-1), () => loop(1), knot];
  // 1) hình bao có bóng đổ
  c.fillStyle = BOW_PINK;
  for (const p of parts) {
    p();
    c.fill();
  }
  c.shadowColor = 'transparent';
  c.lineWidth = lw;
  c.strokeStyle = BOW_LINE;
  // 2) đuôi
  for (const d of [-1, 1]) {
    tail(d);
    c.fill();
    c.save();
    c.clip();
    c.fillStyle = BOW_SHADE;
    c.globalAlpha = 0.35;
    c.beginPath();
    c.ellipse(d * 0.12, 0.2, 0.2, 0.16, 0, 0, Math.PI * 2);
    c.fill();
    c.restore();
    tail(d);
    c.stroke();
  }
  // 3) 2 cánh: nếp gấp đậm phía dưới, nếp nhăn, vệt sáng
  for (const d of [-1, 1]) {
    loop(d);
    c.fill();
    c.save();
    c.clip();
    c.fillStyle = BOW_SHADE;
    c.beginPath();
    c.ellipse(d * 0.58, 0.3, 0.52, 0.17, d * -0.12, 0, Math.PI * 2);
    c.fill();
    c.restore();
    c.strokeStyle = BOW_SHADE;
    c.lineWidth = 0.055;
    c.beginPath();
    c.moveTo(d * 0.24, -0.15);
    c.quadraticCurveTo(d * 0.5, -0.24, d * 0.7, -0.2);
    c.stroke();
    c.strokeStyle = BOW_LIGHT;
    c.lineWidth = 0.06;
    c.beginPath();
    c.moveTo(d * 0.86, -0.32);
    c.quadraticCurveTo(d * 0.9, -0.12, d * 0.86, 0.0);
    c.stroke();
    c.strokeStyle = BOW_LINE;
    c.lineWidth = lw;
    loop(d);
    c.stroke();
  }
  // 4) nút giữa
  knot();
  c.fill();
  c.strokeStyle = BOW_LIGHT;
  c.lineWidth = 0.05;
  c.beginPath();
  c.moveTo(-0.08, -0.1);
  c.quadraticCurveTo(-0.02, -0.13, 0.05, -0.11);
  c.stroke();
  c.strokeStyle = BOW_LINE;
  c.lineWidth = lw;
  knot();
  c.stroke();
  c.restore();
}

/** Đường tim (tâm trên giữa hai thùy tại (0, 0), cao ≈ s). */
function heartOutline(c, s) {
  c.beginPath();
  c.moveTo(0, s * 0.3);
  c.bezierCurveTo(0, s * 0.02, -s * 0.48, -s * 0.04, -s * 0.5, s * 0.3);
  c.bezierCurveTo(-s * 0.52, s * 0.62, -s * 0.12, s * 0.8, 0, s * 1.0);
  c.bezierCurveTo(s * 0.12, s * 0.8, s * 0.52, s * 0.62, s * 0.5, s * 0.3);
  c.bezierCurveTo(s * 0.48, -s * 0.04, 0, s * 0.02, 0, s * 0.3);
  c.closePath();
}

/** Tim bóng (kiểu kẹo / acrylic): chuyển màu sáng → đậm, vệt sáng trên thùy trái, viền mảnh. */
export function glossyHeart(c, x, y, s, color, { rot = 0, line = true } = {}) {
  c.save();
  c.translate(x, y - s / 2);
  c.rotate(rot);
  heartOutline(c, s);
  const g = c.createLinearGradient(0, 0, 0, s);
  g.addColorStop(0, mix(color, '#ffffff', 0.35));
  g.addColorStop(0.55, color);
  g.addColorStop(1, mix(color, '#000000', 0.25));
  c.fillStyle = g;
  c.fill();
  if (line) {
    c.lineWidth = Math.max(0.8, s * 0.04);
    c.strokeStyle = mix(color, '#000000', 0.4);
    c.stroke();
  }
  // vệt sáng
  c.beginPath();
  c.ellipse(-s * 0.24, s * 0.26, s * 0.1, s * 0.055, -0.7, 0, Math.PI * 2);
  c.fillStyle = 'rgba(255,255,255,0.75)';
  c.fill();
  c.beginPath();
  c.arc(-s * 0.1, s * 0.17, s * 0.025, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

/** Ngôi sao lấp lánh 4 cánh (cạnh cong vào trong). */
export function sparkle(c, x, y, s, color, { alpha = 1 } = {}) {
  c.save();
  c.translate(x, y);
  c.globalAlpha *= alpha;
  c.beginPath();
  c.moveTo(0, -s);
  c.quadraticCurveTo(s * 0.12, -s * 0.12, s, 0);
  c.quadraticCurveTo(s * 0.12, s * 0.12, 0, s);
  c.quadraticCurveTo(-s * 0.12, s * 0.12, -s, 0);
  c.quadraticCurveTo(-s * 0.12, -s * 0.12, 0, -s);
  c.closePath();
  c.fillStyle = color;
  c.fill();
  c.restore();
}

/**
 * Thêm hình vẽ canvas vào nhóm Konva (không nhận chạm). draw(c): vẽ bằng context 2D thật.
 * shadow: bóng nhẹ dưới hình (như sticker nổi trên giấy).
 */
export function canvasShape(g, draw, { shadow = false } = {}) {
  g.add(new Konva.Shape({
    listening: false,
    perfectDrawEnabled: false,
    sceneFunc(ctx) {
      const c = ctx._context;
      c.save();
      if (shadow) {
        // bóng tính theo pixel màn hình → nhân theo tỉ lệ đang vẽ
        const k = Math.hypot(c.getTransform().a, c.getTransform().b);
        c.shadowColor = 'rgba(60, 30, 40, 0.3)';
        c.shadowBlur = 4 * k;
        c.shadowOffsetY = 2 * k;
      }
      draw(c);
      c.restore();
    },
  }));
}
