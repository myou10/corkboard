// Màn Xem (UI_DESIGN.md mục 3.3): ngắm bảng và tương tác.
// - Chạm ảnh → lật xem ghi chú mặt sau.
// - Chạm một việc trong thẻ mục tiêu → đánh dấu xong / bỏ đánh dấu. Xong hết → tem DONE + pháo giấy.
import { icon } from '../ui/icons.js';
import confetti from 'canvas-confetti';
import { t } from '../i18n/index.js';
import { getBoard, findItem, updateItem, lookOf, isGuest } from '../store/boardState.js';
import { record } from '../store/history.js';
import { createViewCanvas } from '../board/viewCanvas.js';
import { isGoalComplete } from '../board/items.js';
import { toast } from '../ui/toast.js';
import { boardLabels } from './labels.js';
import { openExportDialog } from '../ui/exportDialog.js';
import { leaveGuest, keepGuestBoard } from '../ui/guest.js';
import { shareBoardFile } from '../store/backup.js';

const HINT_KEY = 'cb-view-hint';
export const LAST_SCREEN_KEY = 'cb-last-screen'; // màn Bắt đầu mở bảng đúng chế độ lần trước (Trang trí / Xem)

export function renderView(root, { go }) {
  const board = getBoard();
  if (!board) return go('start');
  const guest = isGuest(); // đang xem bảng người khác gửi: không lưu, không vào Trang trí
  if (!guest) localStorage.setItem(LAST_SCREEN_KEY, 'view');

  root.innerHTML = `
    <section class="screen editor view">
      <header class="topbar">
        <button type="button" class="icon-btn" data-action="back" title="${t(guest ? 'guest.close' : 'view.back')}" aria-label="${t(guest ? 'guest.close' : 'view.back')}">${icon('back')}</button>
        ${
          guest
            ? `<span class="title guest"><span class="tt">${t('guest.title')}</span><span class="guest-note">${t('guest.note')}</span></span>
        <button type="button" class="btn primary small guest-keep" data-action="keep">${t('guest.keep')}</button>`
            : `<span class="title"><span class="tt">${t('editor.title')}</span></span>
        <div class="mode" role="group">
          <button type="button" data-action="edit">${t('editor.mode.edit')}</button>
          <button type="button" class="on">${t('editor.mode.view')}</button>
        </div>
        <button type="button" class="icon-btn" data-action="share" title="${t('share.title')}" aria-label="${t('share.title')}">${icon('share')}</button>`
        }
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
      if (!guest) record({ items: board.items, look: lookOf(board) }); // có thể hoàn tác khi quay lại Trang trí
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
        return guest ? close() : go('editor');
      case 'edit':
        return go('editor');
      case 'keep':
        keepGuestBoard().then((kept) => kept && go('view'));
        return;
      case 'share':
        return shareBoard(board);
      case 'export':
        return openExportDialog(board, { labels: boardLabels() });
      case 'hint-ok':
        localStorage.setItem(HINT_KEY, '1');
        hint.hidden = true;
        return;
    }
  };

  function close() {
    leaveGuest();
    go('start');
  }

  const onKey = (e) => {
    if (e.key !== 'Escape' || document.querySelector('dialog[open]')) return;
    if (guest) close();
    else go('editor');
  };
  window.addEventListener('keydown', onKey);

  return () => {
    window.removeEventListener('keydown', onKey);
    confetti.reset();
    canvas.destroy();
  };
}

/** Gửi bảng cho người khác xem (dùng ở màn Xem và menu Trang trí). */
export function shareBoard(board) {
  toast(t('share.preparing'));
  shareBoardFile(board, t('share.fileTitle')).then(
    (r) => r === 'downloaded' && toast(t('share.downloaded')),
    () => toast(t('save.error'), 'error'),
  );
}
