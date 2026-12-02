// Màn Bắt đầu: chọn tỷ lệ → kiểu bảng → nền (UI_DESIGN.md mục 3.1).
import { t, getLang, setLang } from '../i18n/index.js';
import { BOARD_STYLES, BACKGROUNDS, DEFAULT_SETUP } from '../board/styles.js';
import { getBoard, newBoard } from '../store/boardState.js';
import { resetHistory } from '../store/history.js';
import { pickAndRestore } from '../ui/restore.js';

const RATIO_KEYS = ['phone', 'desktop'];

export function renderStart(root, { go }) {
  const choice = { ...DEFAULT_SETUP };

  const optionGroup = (group, keys, labelPrefix, previewClass) => `
    <div class="opts" style="--n:${keys.length}" data-group="${group}">
      ${keys
        .map(
          (k) => `<button type="button" class="opt${choice[group] === k ? ' on' : ''}" data-value="${k}" aria-pressed="${choice[group] === k}">
            <span class="pv ${previewClass}-${k}"></span>${t(`${labelPrefix}.${k}`)}
          </button>`,
        )
        .join('')}
    </div>`;

  const draw = () => {
    const existing = getBoard();
    root.innerHTML = `
      <section class="screen start">
        <button type="button" class="btn ghost lang" data-action="lang" title="${t('lang.switchTitle')}">${t('lang.switch')}</button>
        <div class="start-inner">
          <h1 class="logo">corkboard ✿</h1>
          <p class="tag">${t('app.tagline')}</p>
          ${
            existing
              ? `<div class="continue">
                  <div class="thumb"><i></i></div>
                  <div class="continue-text"><b>${t('start.continue')}</b><span>${t('start.continueHint')}</span></div>
                  <button type="button" class="btn primary" data-action="continue">${t('start.open')}</button>
                </div>`
              : ''
          }
          <p class="step"><b>1</b>${t('start.step.ratio')}</p>
          ${optionGroup('ratio', RATIO_KEYS, 'ratio', 'pv-ratio')}
          <p class="step"><b>2</b>${t('start.step.board')}</p>
          ${optionGroup('boardStyle', BOARD_STYLES, 'board', 'pv-board')}
          <p class="step"><b>3</b>${t('start.step.bg')}</p>
          ${optionGroup('background', BACKGROUNDS, 'bg', 'pv-bg')}
          <button type="button" class="btn primary big" data-action="start">${t('start.go')}</button>
          <button type="button" class="link-btn" data-action="restore">📂 ${t('start.restore')}</button>
        </div>
      </section>`;
  };

  draw();

  root.onclick = (e) => {
    const opt = e.target.closest('.opt');
    if (opt) {
      choice[opt.parentElement.dataset.group] = opt.dataset.value;
      opt.parentElement.querySelectorAll('.opt').forEach((o) => {
        o.classList.toggle('on', o === opt);
        o.setAttribute('aria-pressed', String(o === opt));
      });
      return;
    }
    const action = e.target.closest('[data-action]')?.dataset.action;
    if (action === 'lang') {
      setLang(getLang() === 'vi' ? 'en' : 'vi');
      draw();
    } else if (action === 'restore') {
      pickAndRestore(() => go('editor'));
    } else if (action === 'continue') {
      go('editor');
    } else if (action === 'start') {
      if (getBoard() && !confirm(t('start.replaceConfirm'))) return;
      newBoard(choice);
      resetHistory();
      go('editor');
    }
  };
}
