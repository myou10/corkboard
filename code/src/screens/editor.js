// Màn Trang trí (UI_DESIGN.md mục 3.2). Ngày 1: khung màn hình + vẽ bảng.
// Công cụ (ảnh, đồ trang trí, chữ, mục tiêu) thêm từ Ngày 2.
import { t } from '../i18n/index.js';
import { getBoard } from '../store/boardState.js';
import { createBoardStage } from '../board/stage.js';

const TOOLS = [
  ['photo', '🖼️'],
  ['deco', '🎀'],
  ['text', '🔤'],
  ['goal', '🎯'],
];

export function renderEditor(root, { go }) {
  const board = getBoard();
  if (!board) return go('start');

  root.innerHTML = `
    <section class="screen editor">
      <header class="topbar">
        <button type="button" class="icon-btn" data-action="back" title="${t('editor.back')}" aria-label="${t('editor.back')}">←</button>
        <button type="button" class="icon-btn" title="${t('editor.undo')}" aria-label="${t('editor.undo')}" disabled>↶</button>
        <button type="button" class="icon-btn" title="${t('editor.redo')}" aria-label="${t('editor.redo')}" disabled>↷</button>
        <span class="title"><span class="tt">${t('editor.title')}</span></span>
        <div class="mode" role="group">
          <button type="button" class="on">${t('editor.mode.edit')}</button>
          <button type="button" disabled title="${t('editor.soon')}">${t('editor.mode.view')}</button>
        </div>
        <button type="button" class="icon-btn" title="${t('editor.export')}" aria-label="${t('editor.export')}" disabled>⬇</button>
        <button type="button" class="icon-btn" title="${t('editor.menu')}" aria-label="${t('editor.menu')}" disabled>⋯</button>
      </header>
      <div class="editor-body">
        <div class="wallwrap">
          <div class="stage-host" id="stageHost"></div>
          ${board.items.length === 0 ? `<div class="empty-hint">${t('editor.empty')}</div>` : ''}
        </div>
        <nav class="toolbar">
          ${TOOLS.map(
            ([k, ic]) => `<button type="button" class="tool" data-tool="${k}" title="${t('editor.soon')}"><span class="ic">${ic}</span>${t(`tool.${k}`)}</button>`,
          ).join('')}
        </nav>
      </div>
    </section>`;

  const view = createBoardStage(root.querySelector('#stageHost'), board);

  root.onclick = (e) => {
    const action = e.target.closest('[data-action]')?.dataset.action;
    if (action === 'back') go('start');
  };

  // Trả về hàm dọn dẹp khi rời màn hình
  return () => view.destroy();
}
