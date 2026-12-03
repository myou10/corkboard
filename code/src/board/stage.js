// Bộ vẽ bảng bằng Konva.
// - Lớp nền (bgLayer): hình nền xung quanh + khung + mặt bảng.
// - Lớp vật (itemLayer): ảnh, sticker, chữ… (thêm ở Ngày 2).
import Konva from 'konva';
import { registerAnimLayer } from './anim.js';
import { RATIOS, BOARD_AREA, DEFAULT_BG_COLOR } from './styles.js';
import { corkTile, gridTile, stripeTile, checkTile } from './patterns.js';

// Tạo ô hoa văn một lần rồi dùng lại
let tiles;
function getTiles() {
  if (!tiles) tiles = { cork: corkTile(), grid: gridTile(), stripe: stripeTile(), check: checkTile() };
  return tiles;
}

function drawBackground(layer, board, size) {
  const t = getTiles();
  const base = { x: 0, y: 0, width: size.width, height: size.height, listening: false };
  if (board.background === 'stripe-pastel') {
    layer.add(new Konva.Rect({ ...base, fillPatternImage: t.stripe, fillPatternRepeat: 'repeat' }));
  } else if (board.background === 'check-pastel') {
    layer.add(new Konva.Rect({ ...base, fillPatternImage: t.check, fillPatternRepeat: 'repeat' }));
  } else {
    layer.add(new Konva.Rect({ ...base, fill: board.bgColor || DEFAULT_BG_COLOR }));
  }
}

function drawBoard(layer, board, size) {
  const t = getTiles();
  const a = BOARD_AREA[board.ratio];
  const x = size.width * a.x;
  const y = size.height * a.y;
  const w = size.width * a.w;
  const h = size.height * a.h;
  const isWood = board.boardStyle === 'wood-cork';
  const frame = isWood ? 34 : 26;

  // Khung (có bóng đổ nhẹ như bảng treo tường)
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

  // Mặt bảng
  layer.add(new Konva.Rect({
    x: x + frame, y: y + frame, width: w - frame * 2, height: h - frame * 2, listening: false,
    fillPatternImage: isWood ? t.cork : t.grid,
    fillPatternRepeat: 'repeat',
    stroke: isWood ? '#b98f62' : '#efe9f6',
    strokeWidth: 3,
  }));

  return { x: x + frame, y: y + frame, width: w - frame * 2, height: h - frame * 2 };
}

/** animate: false cho bảng ẩn dùng để xuất ảnh (không cần chạy GIF). */
export function createBoardStage(container, board, { animate = true } = {}) {
  const size = RATIOS[board.ratio];
  const stage = new Konva.Stage({ container, width: size.width, height: size.height });
  const bgLayer = new Konva.Layer({ listening: false });
  const itemLayer = new Konva.Layer();
  stage.add(bgLayer, itemLayer);

  drawBackground(bgLayer, board, size);
  const surface = drawBoard(bgLayer, board, size);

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
  const stopAnim = animate ? registerAnimLayer(itemLayer) : null;

  return {
    stage,
    itemLayer,
    surface, // vùng mặt bảng (tọa độ chuẩn) – dùng để đặt vật mới vào giữa bảng
    size,
    destroy() {
      ro.disconnect();
      stopAnim?.();
      stage.destroy();
    },
  };
}
