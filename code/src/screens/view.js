// Màn Xem (UI_DESIGN.md mục 3.3): ngắm bảng và tương tác.
// - Chạm ảnh → lật xem ghi chú mặt sau.
// - Chạm một việc trong thẻ mục tiêu → đánh dấu xong / bỏ đánh dấu. Xong hết → tem DONE + pháo giấy.
import { icon } from '../ui/icons.js';
import confetti from 'canvas-confetti';
import { t } from '../i18n/index.js';
import { getBoard, findItem, updateItem, lookOf } from '../store/boardState.js';
import { record } from '../store/history.js';
import { createViewCanvas } from '../board/viewCanvas.js';
import { isGoalComplete } from '../board/items.js';
import { toast } from '../ui/toast.js';
import { boardLabels } from './labels.js';
import { openExportDialog } from '../ui/exportDialog.js';

const HINT_KEY = 'cb-view-hint';

export function renderView(root, { go }) {
  const board = getBoard();
  if (!board) return go('start');

  root.innerHTML = `
    <section class="screen editor view">
      <header class="topbar">
        <button type="button" class="icon-btn" data-action="back" title="${t('view.back')}" aria-label="${t('view.back')}">${icon('back')}</button>
        <span class="title"><span class="tt">${t('editor.title')}</span></span>
        <div class="mode" role="group">
          <button type="button" data-action="edit">${t('editor.mode.edit')}</button>
          <button type="button" class="on">${t('editor.mode.view')}</button>
        </div>
        <button type="button" class="icon-btn" data-action="export" title="${t('editor.export')}" aria-label="${t('editor.export')}">${icon('export')}</button>
      </header>
      <div class="editor-body">
        <div class="wallwrap">
          <div class="stage-host" id="stageHost"></div>
          <div class="view-hint" id="viewHint" hidden>
            <span>${t('view.hint')}</span>
            <button type="button" class="btn ghost small" data-action="hint-ok">${t('view.gotIt')}</button>
          </div>
        </div>
      </div>
    </section>`;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const canvas = createViewCanvas(root.querySelector('#stageHost'), board, {
    labels: boardLabels(),
    onToggleRow(id, index) {
      const item = findItem(id);
      if (!item?.checklist?.[index]) return;
      const wasDone = isGoalComplete(item);
      record({ items: board.items, look: lookOf(board) }); // có thể hoàn tác khi quay lại Trang trí
      const checklist = item.checklist.map((r, i) => (i === index ? { ...r, done: !r.done } : r));
      updateItem(id, { checklist }); // tự lưu
      canvas.render();
      if (!wasDone && isGoalComplete(findItem(id))) celebrate(id);
    },
  });

  function celebrate(id) {
    const center = canvas.stampDone(id);
    toast(t('view.allDone'));
    if (!center || reduceMotion) return;
    confetti({
      particleCount: 110,
      spread: 75,
      startVelocity: 38,
      origin: { x: center.x / window.innerWidth, y: center.y / window.innerHeight },
      colors: ['#f4a6c0', '#ffd6a5', '#bde0c6', '#cdb4f5', '#fff3b0'],
      disableForReducedMotion: true,
    });
  }

  const hint = root.querySelector('#viewHint');
  if (!localStorage.getItem(HINT_KEY)) hint.hidden = false;

  root.onclick = (e) => {
    switch (e.target.closest('[data-action]')?.dataset.action) {
      case 'back':
      case 'edit':
        return go('editor');
      case 'export':
        return openExportDialog(board, { labels: boardLabels() });
      case 'hint-ok':
        localStorage.setItem(HINT_KEY, '1');
        hint.hidden = true;
        return;
    }
  };

  const onKey = (e) => {
    if (e.key === 'Escape') go('editor');
  };
  window.addEventListener('keydown', onKey);

  return () => {
    window.removeEventListener('keydown', onKey);
    confetti.reset();
    canvas.destroy();
  };
}
