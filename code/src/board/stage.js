// Bộ vẽ bảng bằng Konva.
// - Lớp nền (bgLayer): hình nền xung quanh + khung + mặt bảng.
// - Lớp vật (itemLayer): ảnh, sticker, chữ… (thêm ở Ngày 2).
import Konva from 'konva';
import { registerAnimLayer } from './anim.js';
import { RATIOS, DEFAULT_BG_COLOR, DEFAULT_CHECK_COLOR, boardRects } from './styles.js';
import { addSunlightLayers } from './sunlight.js';
import { addDrapeLayer } from './drape.js';
import { corkTile, gridTile, stripeTile, checkTile } from './patterns.js';

// Tạo ô hoa văn một lần rồi dùng lại
let tiles;
function getTiles() {
  if (!tiles) tiles = { cork: corkTile(), grid: gridTile(), stripe: stripeTile() };
  return tiles;
}
// Ô caro theo màu (giữ lại vài màu gần nhất)
const checkTiles = new Map();
function getCheckTile(color) {
  if (!checkTiles.has(color)) {
    if (checkTiles.size > 6) checkTiles.delete(checkTiles.keys().next().value);
    checkTiles.set(color, checkTile(color));
  }
  return checkTiles.get(color);
}

function drawBackground(layer, board, size) {
  const t = getTiles();
  const base = { x: 0, y: 0, width: size.width, height: size.height, listening: false };
  if (board.background === 'stripe-pastel') {
    layer.add(new Konva.Rect({ ...base, fillPatternImage: t.stripe, fillPatternRepeat: 'repeat' }));
  } else if (board.background === 'check-pastel') {
    layer.add(new Konva.Rect({ ...base, fillPatternImage: getCheckTile(board.checkColor || DEFAULT_CHECK_COLOR), fillPatternRepeat: 'repeat' }));
  } else {
    layer.add(new Konva.Rect({ ...base, fill: board.bgColor || DEFAULT_BG_COLOR }));
  }
}

// Pha màu hex với trắng (amt > 0) hoặc đen (amt < 0)
function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const target = amt > 0 ? 255 : 0;
  const k = Math.abs(amt);
  const ch = (v) => Math.round(v + (target - v) * k);
  const r = ch((n >> 16) & 255), g = ch((n >> 8) & 255), b = ch(n & 255);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

// Khung tranh có gờ (như khung bảng ghim ngoài đời), tô theo màu người dùng chọn
function drawMoldedFrame(layer, x, y, w, h, f, color) {
  const no = { listening: false };
  layer.add(new Konva.Rect({
    ...no, x, y, width: w, height: h, cornerRadius: 6,
    shadowColor: '#5b4a4f', shadowBlur: 30, shadowOffsetY: 12, shadowOpacity: 0.22,
    fillLinearGradientStartPoint: { x: 0, y: 0 },
    fillLinearGradientEndPoint: { x: w, y: h },
    fillLinearGradientColorStops: [0, shade(color, 0.16), 0.5, color, 1, shade(color, -0.1)],
  }));
  // Đường nối góc (mối ghép 45°)
  const ix = x + f, iy = y + f, iw = w - f * 2, ih = h - f * 2;
  [[x, y, ix, iy], [x + w, y, ix + iw, iy], [x, y + h, ix, iy + ih], [x + w, y + h, ix + iw, iy + ih]].forEach((pts) => {
    layer.add(new Konva.Line({ ...no, points: pts, stroke: shade(color, -0.22), strokeWidth: 1.2, opacity: 0.55 }));
  });
  // Các gờ: viền sáng ngoài, rãnh tối, gờ sáng, rãnh nhỏ, bậc tối sát mặt bảng
  const ring = (inset, stroke, width, opacity = 1) => layer.add(new Konva.Rect({
    ...no, x: x + inset, y: y + inset, width: w - inset * 2, height: h - inset * 2,
    stroke, strokeWidth: width, opacity, cornerRadius: inset < 4 ? 5 : 0,
  }));
  ring(1.5, shade(color, 0.4), 3);
  ring(f * 0.3, shade(color, -0.2), 2.5, 0.8);
  ring(f * 0.3 + 3, shade(color, 0.35), 2.5);
  ring(f * 0.62, shade(color, -0.14), 1.5, 0.8);
  ring(f * 0.62 + 2, shade(color, 0.3), 1.5, 0.9);
  ring(f - 3, shade(color, -0.28), 5, 0.9);
}

function drawBoard(layer, board) {
  const t = getTiles();
  const { outer, frame } = boardRects(board);
  const { x, y, width: w, height: h } = outer;
  const isWood = board.boardStyle === 'wood-cork';
  const color = board.frameColor;

  if (color) {
    drawMoldedFrame(layer, x, y, w, h, frame, color);
  } else {
    // Khung mặc định (có bóng đổ nhẹ như bảng treo tường)
    layer.add(new Konva.Rect({
      x, y, width: w, height: h, cornerRadius: 8, listening: false,
      shadowColor: '#5b4a4f', shadowBlur: 30, shadowOffsetY: 12, shadowOpacity: 0.22,
      ...(isWood
        ? {
            fillLinearGradientStartPoint: { x: 0, y: 0 },
            fillLinearGradientEndPoint: { x: w, y: h },
            fillLinearGradientColorStops: [0, '#e6c79c', 0.5, '#d4ab7c', 1, '#c89c6c'],
          }
        : { fill: '#ffffff' }),
    }));
  }

  // Mặt bảng
  layer.add(new Konva.Rect({
    x: x + frame, y: y + frame, width: w - frame * 2, height: h - frame * 2, listening: false,
    fillPatternImage: isWood ? t.cork : t.grid,
    fillPatternRepeat: 'repeat',
    stroke: color ? 'rgba(0,0,0,0.18)' : isWood ? '#b98f62' : '#efe9f6',
    strokeWidth: color ? 2 : 3,
  }));

  return { x: x + frame, y: y + frame, width: w - frame * 2, height: h - frame * 2 };
}

/** animate: false cho bảng ẩn dùng để xuất ảnh (không cần chạy GIF). */
export function createBoardStage(container, board, { animate = true } = {}) {
  const size = RATIOS[board.ratio];
  const stage = new Konva.Stage({ container, width: size.width, height: size.height });
  const bgLayer = new Konva.Layer({ listening: false });
  const itemLayer = new Konva.Layer();
  // Vật được đặt "trên rèm" (item.overDrape) nằm ở lớp riêng, phía trên rèm, dưới bóng nắng
  const topLayer = new Konva.Layer();
  topLayer.setAttr('overDrape', true);
  stage.add(bgLayer, itemLayer);
  // Rèm / mái che: trên đồ trang trí, dưới bóng nắng, không nhận chạm
  addDrapeLayer(stage, board, size);
  stage.add(topLayer);
  // Lớp hiệu ứng bóng nắng nằm trên cùng, không nhận chạm/kéo
  addSunlightLayers(stage, board, size);

  drawBackground(bgLayer, board, size);
  const surface = drawBoard(bgLayer, board);

  // Co bảng cho vừa khung hiển thị, giữ đúng tỷ lệ
  const fit = () => {
    const cw = container.clientWidth;
    const ch = container.clientHeight;
    if (!cw || !ch) return;
    const scale = Math.min(cw / size.width, ch / size.height);
    stage.scale({ x: scale, y: scale });
    stage.size({ width: Math.floor(size.width * scale), height: Math.floor(size.height * scale) });
  };
  fit();
  const ro = new ResizeObserver(fit);
  ro.observe(container);
  const stopAnims = animate ? [registerAnimLayer(itemLayer), registerAnimLayer(topLayer)] : [];

  return {
    stage,
    itemLayer,
    topLayer,
    /** Lớp chứa vật: lớp trên rèm nếu vật được đặt trên rèm (và bảng có rèm). */
    layerFor: (item) => (item.overDrape ? topLayer : itemLayer),
    /** Mọi vật trên bảng, theo thứ tự vẽ (dưới rèm rồi tới trên rèm). */
    itemNodes: () => [...itemLayer.find('.item'), ...topLayer.find('.item')],
    surface, // vùng mặt bảng (tọa độ chuẩn) – dùng để đặt vật mới vào giữa bảng
    size,
    /** Vẽ lại nền, khung, rèm, bóng nắng theo diện mạo mới – không dựng lại stage. */
    restyle(b) {
      bgLayer.destroyChildren();
      drawBackground(bgLayer, b, size);
      Object.assign(surface, drawBoard(bgLayer, b));
      bgLayer.batchDraw();
      stage.getLayers().filter((l) => l.getAttr('fx') || l.getAttr('blend')).forEach((l) => l.destroy());
      addDrapeLayer(stage, b, size)?.batchDraw();
      topLayer.moveToTop(); // vật trên rèm vẫn nằm trên lớp rèm vừa vẽ lại
      addSunlightLayers(stage, b, size).forEach((l) => l.batchDraw());
    },
    destroy() {
      ro.disconnect();
      stopAnims.forEach((stop) => stop());
      stage.destroy();
    },
  };
}
