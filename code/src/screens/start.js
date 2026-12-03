// Màn Bắt đầu: chọn tỷ lệ → kiểu bảng → nền (UI_DESIGN.md mục 3.1).
import { t, getLang, setLang } from '../i18n/index.js';
import { BOARD_STYLES, BACKGROUNDS, DEFAULT_SETUP, BG_COLORS } from '../board/styles.js';
import { getBoard, newBoard } from '../store/boardState.js';
import { resetHistory } from '../store/history.js';
import { pickAndRestore } from '../ui/restore.js';
import { hexInputHtml, showHex, bindHexInput } from '../ui/hex.js';

const RATIO_KEYS = ['phone', 'desktop'];

export function renderStart(root, { go }) {
  const choice = { ...DEFAULT_SETUP };

  const optionGroup = (group, keys, labelPrefix, previewClass) => `
    <div class="opts" style="--n:${keys.length}" data-group="${group}">
      ${keys
        .map(
          (k) => `<button type="button" class="opt${choice[group] === k ? ' on' : ''}" data-value="${k}" aria-pressed="${choice[group] === k}">
            <span class="pv ${previewClass}-${k}"${group === 'background' && k === 'plain' ? ` style="background:${choice.bgColor}"` : ''}></span>${t(`${labelPrefix}.${k}`)}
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
          <div class="bg-colors"${choice.background === 'plain' ? '' : ' hidden'}>
            <p class="bg-colors-label">${t('start.bgColor')}</p>
            <div class="swatches">
              ${BG_COLORS.map((c) => `<button type="button" class="swatch${c === choice.bgColor ? ' on' : ''}" style="--c:${c}" data-bgcolor="${c}" aria-label="${c}"></button>`).join('')}
              <label class="swatch custom${BG_COLORS.includes(choice.bgColor) ? '' : ' on'}" title="${t('panel.text.customColor')}"${BG_COLORS.includes(choice.bgColor) ? '' : ` style="--c:${choice.bgColor}"`}>
                <input type="color" id="bgColorPick" value="${choice.bgColor}" aria-label="${t('panel.text.customColor')}">
              </label>
              ${hexInputHtml('bgColorHex', choice.bgColor, t('color.hex'))}
            </div>
          </div>
          <button type="button" class="btn primary big" data-action="start">${t('start.go')}</button>
          <button type="button" class="link-btn" data-action="restore">📂 ${t('start.restore')}</button>
        </div>
      </section>`;
  };

  // Ô gõ mã màu phải gắn lại mỗi lần vẽ lại màn (đổi ngôn ngữ)
  const bindHex = () => {
    const el = root.querySelector('#bgColorHex');
    if (el) bindHexInput(el, (c) => setBgColor(c, !BG_COLORS.includes(c)), () => choice.bgColor);
  };

  draw();

  // Đổi màu nền trơn: cập nhật ô xem trước + vòng chọn, không vẽ lại cả màn
  const setBgColor = (c, custom) => {
    choice.bgColor = c;
    root.querySelector('.pv-bg-plain')?.style.setProperty('background', c);
    root.querySelectorAll('.bg-colors .swatch').forEach((s) => {
      s.classList.toggle('on', custom ? s.classList.contains('custom') : s.dataset.bgcolor === c);
    });
    const cust = root.querySelector('.bg-colors .swatch.custom');
    if (cust) { if (custom) cust.style.setProperty('--c', c); else cust.style.removeProperty('--c'); }
    const pick = root.querySelector('#bgColorPick');
    if (pick && document.activeElement !== pick) pick.value = c;
    showHex(root.querySelector('#bgColorHex'), c);
  };
  bindHex();

  root.oninput = (e) => {
    if (e.target.id === 'bgColorPick') setBgColor(e.target.value.toLowerCase(), true);
  };

  root.onclick = (e) => {
    const sw = e.target.closest('[data-bgcolor]');
    if (sw) { setBgColor(sw.dataset.bgcolor, false); return; }
    const opt = e.target.closest('.opt');
    if (opt) {
      choice[opt.parentElement.dataset.group] = opt.dataset.value;
      opt.parentElement.querySelectorAll('.opt').forEach((o) => {
        o.classList.toggle('on', o === opt);
        o.setAttribute('aria-pressed', String(o === opt));
      });
      if (opt.parentElement.dataset.group === 'background') {
        root.querySelector('.bg-colors').hidden = opt.dataset.value !== 'plain';
      }
      return;
    }
    const action = e.target.closest('[data-action]')?.dataset.action;
    if (action === 'lang') {
      setLang(getLang() === 'vi' ? 'en' : 'vi');
      draw();
      bindHex();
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
