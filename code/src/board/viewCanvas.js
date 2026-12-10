// Bảng ở chế độ Xem: không kéo được vật; chạm ảnh (hoặc lịch có ghi chú mặt sau) để lật, chạm việc trong thẻ mục tiêu để đánh dấu xong.
// Không tự sửa dữ liệu: báo ra ngoài qua onToggleRow(id, rowIndex) để màn hình ghi lịch sử + lưu.
import Konva from 'konva';
import { createBoardStage } from './stage.js';
import { buildItemNode, isGoalComplete } from './items.js';

const FLIP_HALF = 0.18; // giây cho nửa vòng lật

export function createViewCanvas(host, board, { labels, onToggleRow }) {
  const view = createBoardStage(host, board);
  const { stage } = view;
  const flipped = new Set(); // ảnh đang lật mặt sau (chỉ trong phiên Xem)

  function flip(node) {
    // Cờ "đang lật" gắn vào chính hình đó: nếu bảng vẽ lại giữa chừng (vd. vừa tích việc)
    // thì hình cũ bị hủy cùng cờ → không bị kẹt.
    if (node.getAttr('flipping')) return;
    node.setAttr('flipping', true);
    const sx = node.scaleX();
    const front = node.findOne('.front');
    const back = node.findOne('.back');
    node.to({
      scaleX: 0,
      duration: FLIP_HALF,
      easing: Konva.Easings.EaseIn,
      onFinish: () => {
        const showBack = !back.visible();
        back.visible(showBack);
        front.visible(!showBack);
        showBack ? flipped.add(node.id()) : flipped.delete(node.id());
        node.to({
          scaleX: sx,
          duration: FLIP_HALF,
          easing: Konva.Easings.EaseOut,
          onFinish: () => node.setAttr('flipping', false),
        });
      },
    });
  }

  function wire(node, item) {
    // lật được: ảnh, khung photobooth, lịch để ghi chú ở mặt sau
    if ((item.type === 'photo' && item.frame !== 'cutout') || item.type === 'booth' || (item.type === 'calendar' && item.notesAt === 'back')) {
      node.on('click tap', () => flip(node));
      node.on('mouseenter', () => (stage.container().style.cursor = 'pointer'));
      node.on('mouseleave', () => (stage.container().style.cursor = ''));
      if (flipped.has(item.id)) {
        node.findOne('.back').visible(true);
        node.findOne('.front').visible(false);
      }
    } else if (item.type === 'goal') {
      // gắn ở cả thẻ (không gắn từng dòng) → thẻ vẽ lại khi font tải xong vẫn bấm được
      const rowOf = (e) => e.target.findAncestor('.goal-row', true);
      node.on('click tap', (e) => {
        const row = rowOf(e);
        if (row) onToggleRow(item.id, row.getAttr('rowIndex'));
      });
      node.on('mouseover', (e) => (stage.container().style.cursor = rowOf(e) ? 'pointer' : ''));
      node.on('mouseleave', () => (stage.container().style.cursor = ''));
    }
  }

  function render() {
    view.itemNodes().forEach((n) => n.destroy());
    for (const item of board.items) {
      const node = buildItemNode(item, { labels, draggable: false });
      wire(node, item);
      view.layerFor(item).add(node);
    }
    view.itemLayer.batchDraw();
    view.topLayer.batchDraw();
  }

  /** Hiệu ứng đóng tem DONE; trả về tâm thẻ theo pixel màn hình (để bắn pháo giấy). */
  function stampDone(id) {
    const node = stage.findOne(`#${id}`);
    const stamp = node?.findOne('.stamp');
    if (!stamp) return null;
    stamp.visible(true);
    stamp.scale({ x: 2.4, y: 2.4 });
    stamp.opacity(0);
    stamp.to({ scaleX: 1, scaleY: 1, opacity: 1, duration: 0.35, easing: Konva.Easings.BackEaseOut });
    const r = node.getClientRect();
    const box = stage.content.getBoundingClientRect();
    return { x: box.left + r.x + r.width / 2, y: box.top + r.y + r.height / 2 };
  }

  render();
  return { render, stampDone, isGoalComplete, destroy: view.destroy };
}
