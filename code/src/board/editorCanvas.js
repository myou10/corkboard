// Bảng ở chế độ Trang trí: vẽ các vật, chọn vật, kéo / xoay / phóng to.
// Không tự sửa dữ liệu: báo ra ngoài qua onChange(id, patch) để màn hình ghi lịch sử hoàn tác.
import Konva from 'konva';
import { createBoardStage } from './stage.js';
import { buildItemNode } from './items.js';

const MIN_SCALE = 0.25;
const MAX_SCALE = 4;
const PINK = '#d4789b';
const ROTATE_SIZE = 30; // nút xoay to hơn nút góc, có icon ↻ để dễ nhận ra

/** Vẽ icon mũi tên xoay vòng (↻) màu trắng trên nền tròn hồng. */
function drawRotateIcon(ctx, shape) {
  const s = shape.width();
  const c = s / 2;
  ctx.beginPath();
  ctx.arc(c, c, c, 0, Math.PI * 2);
  ctx.closePath();
  ctx.fillStrokeShape(shape);
  // cung tròn ~3/4 vòng + đầu mũi tên
  const r = s * 0.24;
  const start = -Math.PI * 0.35;
  const end = Math.PI * 1.25;
  ctx.beginPath();
  ctx.arc(c, c, r, start, end);
  ctx.setAttr('strokeStyle', '#fff');
  ctx.setAttr('lineWidth', 2.4);
  ctx.setAttr('lineCap', 'round');
  ctx.stroke();
  const ex = c + r * Math.cos(start);
  const ey = c + r * Math.sin(start);
  const h = s * 0.17;
  ctx.beginPath();
  ctx.moveTo(ex - h * 0.15, ey - h);
  ctx.lineTo(ex + h * 0.25, ey + h * 0.1);
  ctx.lineTo(ex - h, ey + h * 0.15);
  ctx.closePath();
  ctx.setAttr('fillStyle', '#fff');
  ctx.fill();
}

function styleAnchor(anchor) {
  if (!anchor.hasName('rotater')) return;
  anchor.width(ROTATE_SIZE);
  anchor.height(ROTATE_SIZE);
  anchor.offsetX(ROTATE_SIZE / 2);
  anchor.offsetY(ROTATE_SIZE / 2);
  anchor.fill(PINK);
  anchor.stroke('#fff');
  anchor.strokeWidth(2);
  anchor.shadowColor('#3d2f33');
  anchor.shadowBlur(6);
  anchor.shadowOpacity(0.25);
  anchor.shadowOffsetY(2);
  anchor.sceneFunc(drawRotateIcon);
}

export function createEditorCanvas(host, board, { onSelect, onChange, onMove, onEdit, labels }) {
  const view = createBoardStage(host, board);
  const { stage, itemLayer, size } = view;
  let selectedId = null;

  const tr = new Konva.Transformer({
    keepRatio: true,
    enabledAnchors: ['top-left', 'top-right', 'bottom-left', 'bottom-right'],
    rotationSnaps: [0, 90, 180, 270],
    rotationSnapTolerance: 4,
    anchorSize: 18,
    anchorCornerRadius: 9,
    anchorStroke: '#d4789b',
    anchorStrokeWidth: 2,
    anchorFill: '#fff',
    borderStroke: '#d4789b',
    borderStrokeWidth: 2,
    borderDash: [8, 6],
    rotateAnchorOffset: 40,
    rotateAnchorCursor: 'grab',
    padding: 6,
    ignoreStroke: true,
    anchorStyleFunc: styleAnchor,
    // Không cho vật nhỏ/lớn quá mức
    boundBoxFunc(oldBox, newBox) {
      const node = tr.nodes()[0];
      if (!node) return newBox;
      const k = Math.abs(newBox.width) / (node.getAttr('baseW') * stage.scaleX());
      return k < MIN_SCALE || k > MAX_SCALE ? oldBox : newBox;
    },
  });

  // Giữ tâm vật nằm trong hình nền
  const clamp = (v, max) => Math.max(0, Math.min(max, v));

  function wire(node) {
    const id = node.id();
    node.on('mousedown touchstart', () => select(id));
    node.on('dragstart', () => select(id));
    node.on('dblclick dbltap', () => onEdit?.(id)); // chạm 2 lần → sửa (vd. chữ)
    node.on('dragmove transform', () => onMove?.());
    node.on('dragend', () => {
      node.position({ x: clamp(node.x(), size.width), y: clamp(node.y(), size.height) });
      onChange(id, { x: Math.round(node.x()), y: Math.round(node.y()) });
    });
    node.on('transformend', () => {
      onChange(id, {
        x: Math.round(node.x()),
        y: Math.round(node.y()),
        rotation: Math.round(node.rotation() * 10) / 10,
        scale: Math.round(node.scaleX() * 1000) / 1000,
      });
    });
  }

  /** Vẽ lại toàn bộ vật theo dữ liệu bảng (sau khi thêm, xóa, hoàn tác…). */
  function render() {
    itemLayer.find('.item').forEach((n) => n.destroy());
    for (const item of board.items) {
      const node = buildItemNode(item, { labels });
      wire(node);
      itemLayer.add(node);
    }
    tr.moveToTop();
    select(board.items.some((i) => i.id === selectedId) ? selectedId : null);
  }

  function select(id) {
    selectedId = id;
    const node = id ? itemLayer.findOne(`#${id}`) : null;
    tr.nodes(node ? [node] : []);
    itemLayer.batchDraw();
    onSelect?.(id);
  }

  // Chạm vào chỗ trống → bỏ chọn
  stage.on('mousedown touchstart', (e) => {
    if (e.target === stage) select(null);
  });

  itemLayer.add(tr);
  render();

  return {
    render,
    select,
    getSelectedId: () => selectedId,
    /** Khung bao vật đang chọn, tính theo pixel trên màn hình (dùng đặt thanh công cụ nhỏ). */
    getSelectedScreenRect() {
      const node = selectedId && itemLayer.findOne(`#${selectedId}`);
      if (!node) return null;
      // Gộp khung vật với nút xoay → thanh nhỏ đặt ra ngoài, không che nút xoay
      const r = node.getClientRect();
      const rot = tr.findOne('.rotater')?.getClientRect();
      const x1 = Math.min(r.x, rot?.x ?? r.x);
      const y1 = Math.min(r.y, rot?.y ?? r.y);
      const x2 = Math.max(r.x + r.width, rot ? rot.x + rot.width : 0);
      const y2 = Math.max(r.y + r.height, rot ? rot.y + rot.height : 0);
      // stage.content = khung canvas thật (nằm giữa khung chứa), getClientRect tính từ đó
      const box = stage.content.getBoundingClientRect();
      return { left: box.left + x1, top: box.top + y1, width: x2 - x1, height: y2 - y1 };
    },
    surface: view.surface,
    size,
    destroy: view.destroy,
  };
}
