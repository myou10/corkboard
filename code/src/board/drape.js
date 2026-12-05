// Rèm treo và mái che cho khung bảng (vẽ bằng code, không dùng ảnh).
// Nằm trên đồ trang trí (rèm che mép bảng như thật) nhưng dưới lớp bóng nắng; không nhận chạm
// → vẫn kéo / chọn được đồ nằm dưới rèm.
// Kiểu: rèm hồng in nơ, buộc nơ hồng to (diềm trơn viền ren trắng), rèm caro và mái caro
// cùng rèm trơn và mái trơn (4 kiểu đổi màu tùy ý – trường board.drapeColor dùng chung).
import Konva from 'konva';
import { boardRects, CHECK_COLORS } from './styles.js';
import { cuteBow, bowColors, mix } from './ornaments.js';

export const DRAPE_STYLES = ['curtain-bow', 'curtain-gingham', 'curtain-plain', 'awning', 'awning-plain'];
/** Kiểu cũ (trước khi gộp mái đỏ / mái hồng) → kiểu mới + màu tương ứng. */
export const LEGACY_DRAPES = { 'awning-red': ['awning', '#c8303d'], 'awning-pink': ['awning', '#f08fab'] };
/** Màu gợi ý cho rèm / mái caro (cùng bảng màu nền caro). */
export const DRAPE_COLORS = CHECK_COLORS;
const BOW_INK = '#ef9fb6'; // màu nơ in trên vải rèm nơ mặc định (hồng)
const DEFAULT_DRAPE_COLOR = { 'curtain-bow': BOW_INK, 'curtain-gingham': '#f4a6bd', 'curtain-plain': '#f6d3dc', awning: '#c8303d', 'awning-plain': '#e8697d' };
/** Kiểu rèm có đổi màu được không. */
export const drapeHasColor = (style) => style in DEFAULT_DRAPE_COLOR;
/** Màu đang dùng của rèm / mái caro (chưa chọn → màu mặc định của kiểu). */
export const drapeColorOf = (board) => board.drapeColor || DEFAULT_DRAPE_COLOR[board.drape] || '';

const LOOK = {
  // Rèm nơ: vải nhạt in nơ màu đã chọn; bowInk = nơ buộc cùng kiểu rèm trơn.
  // Màu mặc định (hồng) giữ đúng bộ màu cũ; màu khác → pha từ màu đã chọn (bowLook).
  'curtain-bow': { kind: 'curtain', bg: '#fbe9ee', print: 'bow', valance: 'none', bowInk: '#f6d3dc', tinted: true },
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
    // dây buộc + nơ: nơ hoạt hình viền mảnh, theo màu rèm (rèm nơ dùng màu rèm trơn mặc định)
    const bc = bowColors(look.bowInk || look.ink);
    c.save();
    c.beginPath();
    c.moveTo(O.x - m * 0.035, tieY);
    c.quadraticCurveTo(O.x + m * 0.01, tieY + m * 0.015, O.x + m * 0.065, tieY);
    c.lineCap = 'round';
    c.strokeStyle = bc.line;
    c.lineWidth = m * 0.017;
    c.stroke();
    c.strokeStyle = bc.fill;
    c.lineWidth = m * 0.012;
    c.stroke();
    c.restore();
    c.save();
    c.shadowColor = 'rgba(80,40,55,0.3)';
    c.shadowBlur = m * 0.01;
    cuteBow(c, O.x + m * 0.015, tieY, m * 0.065, bc);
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

/** Rèm nơ theo màu: nơ in = màu chọn, vải = màu chọn pha nhiều trắng, nơ buộc = pha vừa. Hồng mặc định → giữ màu cũ. */
function bowLook(ink) {
  if (ink.toLowerCase() === BOW_INK) return {};
  return { bg: mix(ink, '#ffffff', 0.82), bowInk: mix(ink, '#ffffff', 0.45) };
}

/** Thêm lớp rèm / mái (nếu bảng có bật). */
export function addDrapeLayer(stage, board, size) {
  const style = LEGACY_DRAPES[board.drape]?.[0] || board.drape;
  const base = LOOK[style];
  if (!base) return null;
  const ink = base.ink || board.drapeColor || LEGACY_DRAPES[board.drape]?.[1] || DEFAULT_DRAPE_COLOR[style];
  const look = { ...base, ink, ...(base.plain ? { bg: ink } : {}), ...(base.tinted ? bowLook(ink) : {}) };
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
