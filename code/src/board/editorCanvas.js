// Bảng ở chế độ Trang trí: vẽ các vật, chọn vật, kéo / xoay / phóng to.
// Không tự sửa dữ liệu: báo ra ngoài qua onChange(id, patch) để màn hình ghi lịch sử hoàn tác.
import Konva from 'konva';
import { createBoardStage } from './stage.js';
import { buildItemNode } from './items.js';

const MIN_SCALE = 0.25;
const MAX_SCALE = 4;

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
    rotateAnchorOffset: 36,
    padding: 6,
    ignoreStroke: true,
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
      const r = node.getClientRect();
      // stage.content = khung canvas thật (nằm giữa khung chứa), getClientRect tính từ đó
      const box = stage.content.getBoundingClientRect();
      return { left: box.left + r.x, top: box.top + r.y, width: r.width, height: r.height };
    },
    surface: view.surface,
    size,
    destroy: view.destroy,
  };
}
