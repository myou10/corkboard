// Rèm treo và mái che cho khung bảng (vẽ bằng code, không dùng ảnh).
// Nằm trên đồ trang trí (rèm che mép bảng như thật) nhưng dưới lớp bóng nắng; không nhận chạm
// → vẫn kéo / chọn được đồ nằm dưới rèm.
// Kiểu: rèm hồng in nơ, buộc nơ hồng to (diềm trơn viền ren trắng), rèm caro và mái caro
// cùng rèm trơn và mái trơn (4 kiểu đổi màu tùy ý – trường board.drapeColor dùng chung).
import Konva from 'konva';
import { boardRects, CHECK_COLORS } from './styles.js';

export const DRAPE_STYLES = ['curtain-bow', 'curtain-gingham', 'curtain-plain', 'awning', 'awning-plain'];
/** Kiểu cũ (trước khi gộp mái đỏ / mái hồng) → kiểu mới + màu tương ứng. */
export const LEGACY_DRAPES = { 'awning-red': ['awning', '#c8303d'], 'awning-pink': ['awning', '#f08fab'] };
/** Màu gợi ý cho rèm / mái caro (cùng bảng màu nền caro). */
export const DRAPE_COLORS = CHECK_COLORS;
const DEFAULT_DRAPE_COLOR = { 'curtain-gingham': '#f4a6bd', 'curtain-plain': '#f6d3dc', awning: '#c8303d', 'awning-plain': '#e8697d' };
/** Kiểu rèm có đổi màu được không. */
export const drapeHasColor = (style) => style in DEFAULT_DRAPE_COLOR;
/** Màu đang dùng của rèm / mái caro (chưa chọn → màu mặc định của kiểu). */
export const drapeColorOf = (board) => board.drapeColor || DEFAULT_DRAPE_COLOR[board.drape] || '';

const LOOK = {
  'curtain-bow': { kind: 'curtain', bg: '#fbe9ee', ink: '#ef9fb6', print: 'bow', valance: 'none', bigBow: true },
  'curtain-gingham': { kind: 'curtain', bg: '#ffffff', print: 'gingham' },
  awning: { kind: 'awning', bg: '#ffffff', print: 'gingham' },
  // vải trơn: nền = màu đã chọn
  'curtain-plain': { kind: 'curtain', print: 'none', plain: true },
  'awning-plain': { kind: 'awning', print: 'none', plain: true },
};

// ---------- Hoa văn vải ----------
function tile(size) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  return [c, c.getContext('2d')];
}

/** Nơ nhỏ vẽ bằng đường (dùng cho vải in nơ, nơ buộc rèm, nơ trên diềm). */
function bow(c, x, y, s, color, { fill = false, rot = 0 } = {}) {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.strokeStyle = color;
  c.fillStyle = color;
  c.lineWidth = s * 0.14;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  const loop = (dir) => {
    c.beginPath();
    c.moveTo(0, 0);
    c.bezierCurveTo(dir * s * 0.55, -s * 0.55, dir * s * 1.05, -s * 0.25, dir * s * 0.95, s * 0.12);
    c.bezierCurveTo(dir * s * 0.85, s * 0.42, dir * s * 0.4, s * 0.25, 0, 0);
    if (fill) c.fill();
    c.stroke();
  };
  loop(-1);
  loop(1);
  // đuôi nơ
  c.beginPath();
  c.moveTo(0, 0);
  c.quadraticCurveTo(-s * 0.25, s * 0.55, -s * 0.5, s * 0.95);
  c.moveTo(0, 0);
  c.quadraticCurveTo(s * 0.25, s * 0.55, s * 0.45, s * 1.0);
  c.stroke();
  c.beginPath();
  c.arc(0, 0, s * 0.14, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

/**
 * Nơ hồng kiểu hoạt hình (rèm nơ): 2 cánh tròn, nút giữa bo góc, 2 đuôi cắt chữ V, viền nâu.
 * s ≈ nửa bề ngang nơ. Bóng đổ (nếu có) chỉ áp cho hình bao, không áp cho chi tiết.
 */
const BOW_PINK = '#f8b4c6';
const BOW_SHADE = '#ec8fa9';
const BOW_LIGHT = '#fdd6e0';
const BOW_LINE = '#5b3a2f';
const PINK_BOW = { fill: BOW_PINK, shade: BOW_SHADE, light: BOW_LIGHT, line: BOW_LINE, lw: 0.075 };

/** Trộn màu hex với màu khác (t = 0 → giữ nguyên, 1 → màu kia). */
function mix(hex, other, t) {
  const a = parseInt(hex.slice(1), 16);
  const b = parseInt(other.slice(1), 16);
  const ch = (v, sh) => Math.round(((v >> sh) & 255) * (1 - t) + ((b >> sh) & 255) * t);
  return `#${((1 << 24) | (ch(a, 16) << 16) | (ch(a, 8) << 8) | ch(a, 0)).toString(16).slice(1)}`;
}
/** Bộ màu nơ theo màu rèm: thân nhạt hơn rèm một chút, nếp đậm, vệt sáng, viền mảnh cùng tông (đậm). */
function bowColors(ink) {
  return { fill: mix(ink, '#ffffff', 0.25), shade: ink, light: mix(ink, '#ffffff', 0.65), line: mix(ink, '#000000', 0.45), lw: 0.045 };
}

function cuteBow(c, x, y, s, col = PINK_BOW) {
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

const tiles = new Map();
function printTile(look) {
  const key = `${look.print}-${look.bg}-${look.ink}`;
  if (tiles.has(key)) return tiles.get(key);
  let t;
  if (look.print === 'bow') {
    const [c, x] = tile(120);
    x.fillStyle = look.bg;
    x.fillRect(0, 0, 120, 120);
    bow(x, 30, 32, 13, look.ink, { rot: -0.25 });
    bow(x, 90, 92, 13, look.ink, { rot: 0.3 });
    t = c;
  } else if (look.print === 'none') {
    // vải trơn
    const [c, x] = tile(8);
    x.fillStyle = look.bg;
    x.fillRect(0, 0, 8, 8);
    t = c;
  } else {
    const [c, x] = tile(40);
    x.fillStyle = look.bg;
    x.fillRect(0, 0, 40, 40);
    x.globalAlpha = 0.55;
    x.fillStyle = look.ink;
    x.fillRect(0, 0, 40, 20);
    x.fillRect(0, 0, 20, 40);
    t = c;
  }
  tiles.set(key, t);
  return t;
}

// ---------- Rèm ----------
/** Rèm buông che bao nhiêu bề ngang bảng (bảng dọc hẹp → che ít hơn). */
const reach = (O) => (O.h > O.w ? 0.12 : 0.18);
/** Đường viền 1 tấm rèm bên trái (bên phải = lật gương). O: khung bảng. */
function curtainPath(c, O, m, bottom) {
  const top = O.y + m * 0.04;
  const tieY = O.y + O.h * 0.56;
  const outX = O.x - m * 0.06;
  c.beginPath();
  c.moveTo(outX, top);
  c.lineTo(O.x + O.w * reach(O), top); // mép trong ở trên
  c.bezierCurveTo(O.x + O.w * reach(O) * 0.85, tieY - O.h * 0.22, O.x + m * 0.07, tieY - O.h * 0.05, O.x + m * 0.05, tieY);
  c.bezierCurveTo(O.x + m * 0.08, tieY + O.h * 0.12, O.x + O.w * 0.1, bottom - O.h * 0.1, O.x + O.w * 0.11, bottom);
  // gấu rèm lượn nhẹ
  const n = 5;
  const x0 = O.x + O.w * 0.11;
  const x1 = outX - m * 0.03;
  for (let i = 1; i <= n; i++) {
    const xa = x0 + ((x1 - x0) * (i - 0.5)) / n;
    const xb = x0 + ((x1 - x0) * i) / n;
    c.quadraticCurveTo(xa, bottom + (i % 2 ? m * 0.018 : -m * 0.004), xb, bottom);
  }
  c.bezierCurveTo(outX - m * 0.02, bottom - O.h * 0.2, O.x - m * 0.03, tieY + O.h * 0.05, O.x - m * 0.02, tieY);
  c.bezierCurveTo(O.x - m * 0.03, tieY - O.h * 0.15, outX, top + O.h * 0.1, outX, top);
  c.closePath();
}

/** Nếp vải: dải sáng/tối dọc theo tấm rèm (tụ về chỗ buộc). */
function curtainFolds(c, O, m, bottom) {
  const tieY = O.y + O.h * 0.56;
  const tieX = O.x + m * 0.015;
  const folds = 6;
  for (let i = 0; i < folds; i++) {
    const t = (i + 0.5) / folds;
    const topX = O.x - m * 0.06 + t * (O.w * reach(O) + m * 0.06);
    const botX = O.x - m * 0.09 + t * (O.w * reach(O) + m * 0.09);
    c.beginPath();
    c.moveTo(topX, O.y);
    c.quadraticCurveTo(topX * 0.4 + tieX * 0.6, tieY - O.h * 0.1, tieX + (t - 0.5) * m * 0.06, tieY);
    c.quadraticCurveTo(botX * 0.5 + tieX * 0.5, tieY + O.h * 0.2, botX, bottom + m * 0.02);
    c.strokeStyle = i % 2 ? 'rgba(255,255,255,0.35)' : 'rgba(120, 60, 80, 0.16)';
    c.lineWidth = m * (0.018 + (i % 3) * 0.006);
    c.stroke();
  }
}

function drawCurtain(c, O, m, look, H) {
  const bottom = Math.min(H - m * 0.02, O.y + O.h + m * 0.12);
  const pat = c.createPattern(printTile(look), 'repeat');
  const tieY = O.y + O.h * 0.56;
  for (const side of [1, -1]) {
    c.save();
    if (side === -1) {
      // lật gương quanh tâm bảng
      c.translate(O.x * 2 + O.w, 0);
      c.scale(-1, 1);
    }
    // bóng đổ của tấm rèm lên tường / bảng
    c.save();
    c.shadowColor = 'rgba(80, 40, 55, 0.28)';
    c.shadowBlur = m * 0.03;
    c.shadowOffsetY = m * 0.01;
    curtainPath(c, O, m, bottom);
    c.fillStyle = look.bg;
    c.fill();
    c.restore();
    curtainPath(c, O, m, bottom);
    c.save();
    c.clip();
    c.fillStyle = pat;
    c.fillRect(O.x - m * 0.2, O.y - m * 0.1, O.w * 0.4 + m * 0.3, bottom - O.y + m * 0.2);
    curtainFolds(c, O, m, bottom);
    c.restore();
    // dây buộc + nơ (rèm nơ: nơ to hơn)
    const bs = look.bigBow ? 0.08 : 0.065;
    c.save();
    const tie = () => {
      c.beginPath();
      c.moveTo(O.x - m * 0.035, tieY);
      c.quadraticCurveTo(O.x + m * 0.01, tieY + m * 0.015, O.x + m * 0.065, tieY);
      c.stroke();
    };
    if (look.bigBow) {
      // dây buộc hồng viền nâu, cùng kiểu với nơ
      c.lineCap = 'round';
      c.strokeStyle = BOW_LINE;
      c.lineWidth = m * 0.024;
      tie();
      c.strokeStyle = BOW_PINK;
      c.lineWidth = m * 0.015;
      tie();
    } else {
      // dây buộc cùng tông rèm, viền mảnh
      const bc = bowColors(look.ink);
      c.lineCap = 'round';
      c.strokeStyle = bc.line;
      c.lineWidth = m * 0.017;
      tie();
      c.strokeStyle = bc.fill;
      c.lineWidth = m * 0.012;
      tie();
    }
    c.restore();
    c.save();
    c.shadowColor = 'rgba(80,40,55,0.3)';
    c.shadowBlur = m * 0.01;
    if (look.bigBow) {
      // nơ hồng kiểu hoạt hình, viền nâu
      cuteBow(c, O.x + m * 0.015, tieY, m * bs);
    } else {
      // nơ cùng kiểu rèm nơ, viền mảnh, theo màu rèm
      cuteBow(c, O.x + m * 0.015, tieY, m * bs, bowColors(look.ink));
    }
    c.restore();
    c.restore();
  }
  // diềm: rèm nơ để trơn (không in nơ)
  const vpat = look.valance ? c.createPattern(printTile({ ...look, print: look.valance }), 'repeat') : pat;
  drawValance(c, O, m, look, vpat);
}

/** Diềm rèm phía trên: vải xếp nếp + ren trắng (không in nơ). */
function drawValance(c, O, m, look, pat) {
  const x0 = O.x - m * 0.08;
  const x1 = O.x + O.w + m * 0.08;
  const y0 = O.y - m * 0.05;
  const h = m * 0.1;
  // thanh treo
  c.save();
  c.shadowColor = 'rgba(80,40,55,0.3)';
  c.shadowBlur = m * 0.02;
  c.shadowOffsetY = m * 0.008;
  c.fillStyle = look.bg;
  c.fillRect(x0, y0, x1 - x0, h);
  c.restore();
  c.save();
  c.beginPath();
  c.rect(x0, y0, x1 - x0, h);
  c.clip();
  c.fillStyle = pat;
  c.fillRect(x0, y0, x1 - x0, h);
  // nếp xếp
  const step = m * 0.03;
  for (let x = x0; x < x1; x += step) {
    const g = c.createLinearGradient(x, 0, x + step, 0);
    g.addColorStop(0, 'rgba(120,60,80,0.14)');
    g.addColorStop(0.5, 'rgba(255,255,255,0.28)');
    g.addColorStop(1, 'rgba(120,60,80,0.14)');
    c.fillStyle = g;
    c.fillRect(x, y0, step, h);
  }
  c.restore();
  // ren trắng: hàng vỏ sò + lỗ ren
  const r = m * 0.018;
  const ly = y0 + h;
  c.save();
  c.shadowColor = 'rgba(80,40,55,0.18)';
  c.shadowBlur = m * 0.006;
  c.fillStyle = '#ffffff';
  c.fillRect(x0, ly - r * 0.4, x1 - x0, r * 0.6);
  c.beginPath();
  for (let x = x0 + r; x <= x1 - r + 0.1; x += r * 2) {
    c.moveTo(x + r, ly);
    c.arc(x, ly, r, 0, Math.PI, false);
  }
  c.fill();
  c.restore();
  c.fillStyle = 'rgba(230, 200, 210, 0.9)';
  c.beginPath();
  for (let x = x0 + r; x <= x1 - r + 0.1; x += r * 2) {
    c.moveTo(x + r * 0.3, ly + r * 0.35);
    c.arc(x, ly + r * 0.35, r * 0.3, 0, Math.PI * 2);
  }
  c.fill();
  // đinh ghim 2 đầu
  for (const px of [x0 + m * 0.02, x1 - m * 0.02]) {
    c.beginPath();
    c.arc(px, y0 + h * 0.3, m * 0.008, 0, Math.PI * 2);
    c.fillStyle = '#d9c7cc';
    c.fill();
  }
}

// ---------- Mái che ----------
function drawAwning(c, O, m, look) {
  const x0 = O.x - m * 0.05;
  const x1 = O.x + O.w + m * 0.05;
  const y0 = O.y - m * 0.07;
  const h = m * 0.15; // phần vải phẳng (không tính viền lượn)
  const n = Math.max(6, Math.round((x1 - x0) / (m * 0.11)));
  const r = (x1 - x0) / n / 2;
  const pat = c.createPattern(printTile(look), 'repeat');
  const path = () => {
    c.beginPath();
    c.moveTo(x0, y0);
    c.lineTo(x1, y0);
    c.lineTo(x1, y0 + h);
    for (let i = n - 1; i >= 0; i--) {
      const cx = x0 + r * (2 * i + 1);
      c.arc(cx, y0 + h, r, 0, Math.PI, false);
    }
    c.closePath();
  };
  // bóng mái đổ xuống bảng
  c.save();
  c.shadowColor = 'rgba(40, 20, 20, 0.35)';
  c.shadowBlur = m * 0.035;
  c.shadowOffsetY = m * 0.025;
  path();
  c.fillStyle = look.bg;
  c.fill();
  c.restore();
  c.save();
  path();
  c.clip();
  c.fillStyle = pat;
  c.fillRect(x0, y0, x1 - x0, h + r + 2);
  // sáng phía trên, tối dần xuống mép (vải chìa ra, nghiêng)
  const g = c.createLinearGradient(0, y0, 0, y0 + h + r);
  g.addColorStop(0, 'rgba(255,255,255,0.18)');
  g.addColorStop(0.7, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(60, 20, 20, 0.18)');
  c.fillStyle = g;
  c.fillRect(x0, y0, x1 - x0, h + r + 2);
  // đường may dọc theo mép lượn
  c.strokeStyle = 'rgba(255,255,255,0.7)';
  c.lineWidth = m * 0.003;
  c.setLineDash([m * 0.01, m * 0.008]);
  c.beginPath();
  for (let i = 0; i < n; i++) {
    const cx = x0 + r * (2 * i + 1);
    c.moveTo(cx - r * 0.82, y0 + h);
    c.arc(cx, y0 + h, r * 0.82, Math.PI, 0, true);
  }
  c.stroke();
  c.restore();
  // thanh mái phía trên
  c.save();
  c.fillStyle = look.plain ? mix(look.ink, '#000000', 0.25) : look.ink;
  c.shadowColor = 'rgba(40,20,20,0.3)';
  c.shadowBlur = m * 0.01;
  c.fillRect(x0 - m * 0.005, y0 - m * 0.012, x1 - x0 + m * 0.01, m * 0.022);
  c.restore();
}

/** Thêm lớp rèm / mái (nếu bảng có bật). */
export function addDrapeLayer(stage, board, size) {
  const style = LEGACY_DRAPES[board.drape]?.[0] || board.drape;
  const base = LOOK[style];
  if (!base) return null;
  const ink = base.ink || board.drapeColor || LEGACY_DRAPES[board.drape]?.[1] || DEFAULT_DRAPE_COLOR[style];
  const look = { ...base, ink, ...(base.plain ? { bg: ink } : {}) };
  const O = boardRects(board).outer;
  const H = size.height;
  const m = Math.min(O.width, O.height);
  const rect = { x: O.x, y: O.y, w: O.width, h: O.height };
  const layer = new Konva.Layer({ listening: false });
  layer.setAttr('fx', true); // lớp phủ (vẽ lại được khi đổi rèm)
  layer.add(new Konva.Shape({
    listening: false,
    sceneFunc(ctx) {
      const c = ctx._context;
      if (look.kind === 'curtain') drawCurtain(c, rect, m, look, H);
      else drawAwning(c, rect, m, look);
    },
  }));
  stage.add(layer);
  return layer;
}
