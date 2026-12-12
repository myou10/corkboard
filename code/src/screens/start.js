// Màn Bắt đầu: chọn tỷ lệ → kiểu bảng → nền (UI_DESIGN.md mục 3.1).
import { icon } from '../ui/icons.js';
import { t, getLang, setLang } from '../i18n/index.js';
import { BOARD_STYLES, BACKGROUNDS, DEFAULT_SETUP, BG_COLORS, FRAME_COLORS, CHECK_COLORS, checkPreviewCss } from '../board/styles.js';
import { getBoard, newBoard } from '../store/boardState.js';
import { resetHistory } from '../store/history.js';
import { pickAndRestore } from '../ui/restore.js';
import { pickGuestBoard } from '../ui/guest.js';
import { LAST_SCREEN_KEY } from './view.js';
import { hexInputHtml, showHex, bindHexInput, colorMoreHtml } from '../ui/hex.js';
import { templateGridHtml, drawTemplateThumbs } from '../ui/templatePicker.js';
import { getTemplate, templateBoard } from '../board/templates.js';
import { toast } from '../ui/toast.js';
import { confirmDialog } from '../ui/confirmDialog.js';
import { renderBoardCanvas } from '../board/export.js';
import { boardLabels } from './labels.js';

const RATIO_KEYS = ['phone', 'desktop'];
/** 2 cách dùng: [mode, icon nét mảnh] */
const MODES = [['deco', 'scissors'], ['vision', 'sparkles']];

/**
 * Đoán khổ bảng theo thiết bị đang dùng: cạnh ngắn của màn hình < 600px → điện thoại,
 * còn lại (máy tính, máy tính bảng) → máy tính. Người dùng vẫn đổi lại được.
 */
function guessRatio() {
  const short = Math.min(window.screen?.width || window.innerWidth, window.screen?.height || window.innerHeight);
  return short < 600 ? 'phone' : 'desktop';
}

export function renderStart(root, { go }) {
  const choice = { ...DEFAULT_SETUP, ratio: guessRatio() };
  let mode = 'deco'; // 'deco' = trang trí tự do · 'vision' = vision board (lọc danh sách mẫu)

  const optionGroup = (group, keys, labelPrefix, previewClass) => `
    <div class="opts" style="--n:${keys.length}" data-group="${group}">
      ${keys
        .map(
          (k) => `<button type="button" class="opt${choice[group] === k ? ' on' : ''}" data-value="${k}" aria-pressed="${choice[group] === k}">
            <span class="pv ${previewClass}-${k}"${group === 'background' && k === 'plain' ? ` style="background:${choice.bgColor}"` : ''}${group === 'background' && k === 'check-pastel' ? ` style="background:${checkPreviewCss(choice.checkColor)}"` : ''}${group === 'boardStyle' && choice.frameColor ? ` style="border-color:${choice.frameColor}"` : ''}></span>${t(`${labelPrefix}.${k}`)}
          </button>`,
        )
        .join('')}
    </div>`;

  const draw = () => {
    const existing = getBoard();
    const lastView = localStorage.getItem(LAST_SCREEN_KEY) === 'view'; // nút chính = chế độ dùng lần trước
    root.innerHTML = `
      <section class="screen start">
        <div class="start-sun" aria-hidden="true"></div>
        <header class="start-top">
          <div class="top-actions">
            <button type="button" class="btn ghost top-restore" data-action="restore" title="${t('start.restore')}">${icon('restore', { size: 17 })}<span>${t('start.restore')}</span></button>
            <button type="button" class="btn ghost lang" data-action="lang" title="${t('lang.switchTitle')}">${t('lang.switch')}</button>
          </div>
        </header>
        <div class="hero">
          <svg class="hero-hang" viewBox="0 0 400 64" preserveAspectRatio="none" aria-hidden="true">
            <path d="M200 10 L14 64 M200 10 L386 64" fill="none" stroke="#9e8266" stroke-width="1.6" stroke-linecap="round"/>
            <path d="M200 10 L14 64 M200 10 L386 64" fill="none" stroke="#c9b294" stroke-width="1" stroke-dasharray="2 3" stroke-linecap="round"/>
          </svg>
          <span class="hero-nail" aria-hidden="true"></span>
          <div class="hero-board">
            <div class="hero-linen">
              <div class="hero-card">
                <span class="hero-tape" aria-hidden="true"></span>
                <h1 class="hero-title">corkboard</h1>
                <p class="hero-tag">${t('app.tagline')}</p>
                <p class="hero-note">${t('start.heroNote')}</p>
              </div>
            </div>
          </div>
        </div>
        <div class="start-inner">
          <div class="start-side">
            ${
              existing
                ? `<div class="continue">
                    <div class="thumb" aria-hidden="true"><i></i></div>
                    <div class="continue-text"><b>${t('start.continue')}</b><span>${t('start.continueHint')}</span></div>
                    <div class="continue-acts">
                      <button type="button" class="btn ${lastView ? 'primary' : 'ghost'}" data-action="continue-view">${icon('eye', { size: 16 })}<span>${t('editor.mode.view')}</span></button>
                      <button type="button" class="btn ${lastView ? 'ghost' : 'primary'}" data-action="continue">${icon('edit', { size: 16 })}<span>${t('editor.mode.edit')}</span></button>
                    </div>
                  </div>`
                : ''
            }
            <button type="button" class="guest-open" data-action="guest">
              <span class="guest-ic" aria-hidden="true">${icon('m-file', { size: 18 })}</span>
              <span class="guest-text"><b>${t('guest.open')}</b><span>${t('guest.openHint')}</span></span>
            </button>
            <p class="step"><i class="num">1</i>${t('start.mode.title')}</p>
            <div class="uses">
              ${MODES.map(([m, ic]) => `<button type="button" class="use use-${m}${mode === m ? ' on' : ''}" data-mode="${m}" aria-pressed="${mode === m}">
                <span class="use-badge" aria-hidden="true">${icon(ic, { size: 22, stroke: 1.5 })}</span>
                <span class="use-text"><b>${t(`start.mode.${m}`)}</b><span>${t(`start.mode.${m}Hint`)}</span></span>
              </button>`).join('')}
            </div>
            <p class="step"><i class="num">2</i>${t('start.step.ratio')}</p>
            ${optionGroup('ratio', RATIO_KEYS, 'ratio', 'pv-ratio')}
          </div>
          <section class="start-gallery" aria-labelledby="tplTitle">
            <p class="step" id="tplTitle"><i class="num">3</i>${t(mode === 'vision' ? 'start.tplVision' : 'start.tpl')}</p>
            <div id="tplHost">${templateGridHtml(choice.ratio, mode)}</div>
          </section>
          <section class="blank-card">
            <h2 class="blank-title">${t('start.blankTitle')}</h2>
            <p class="blank-hint">${t('start.blankHint')}</p>
            <p class="sub">${t('start.step.board')}</p>
            ${optionGroup('boardStyle', BOARD_STYLES, 'board', 'pv-board')}
            <div class="bg-colors frame-colors">
              <p class="bg-colors-label">${t('start.frameColor')}</p>
              <div class="swatches">
                <button type="button" class="swatch frame-default${choice.frameColor ? '' : ' on'}" data-framecolor="" title="${t('start.frameDefault')}" aria-label="${t('start.frameDefault')}"></button>
                ${FRAME_COLORS.map((c) => `<button type="button" class="swatch${c === choice.frameColor ? ' on' : ''}" style="--c:${c}" data-framecolor="${c}" aria-label="${c}"></button>`).join('')}
                ${colorMoreHtml({ on: !!choice.frameColor && !FRAME_COLORS.includes(choice.frameColor), color: choice.frameColor, label: t('panel.text.customColor'), pickLabel: t('color.pick'),
                  picker: `<input type="color" id="frameColorPick" value="${choice.frameColor || '#f4b8c8'}" aria-label="${t('panel.text.customColor')}">`,
                  hex: hexInputHtml('frameColorHex', choice.frameColor || '', t('color.hex')) })}
              </div>
            </div>
            <p class="sub">${t('start.step.bg')}</p>
            ${optionGroup('background', BACKGROUNDS, 'bg', 'pv-bg')}
            <div class="bg-colors plain-colors"${choice.background === 'plain' ? '' : ' hidden'}>
              <p class="bg-colors-label">${t('start.bgColor')}</p>
              <div class="swatches">
                ${BG_COLORS.map((c) => `<button type="button" class="swatch${c === choice.bgColor ? ' on' : ''}" style="--c:${c}" data-bgcolor="${c}" aria-label="${c}"></button>`).join('')}
                ${colorMoreHtml({ on: !BG_COLORS.includes(choice.bgColor), color: choice.bgColor, label: t('panel.text.customColor'), pickLabel: t('color.pick'),
                  picker: `<input type="color" id="bgColorPick" value="${choice.bgColor}" aria-label="${t('panel.text.customColor')}">`,
                  hex: hexInputHtml('bgColorHex', choice.bgColor, t('color.hex')) })}
              </div>
            </div>
            <div class="bg-colors check-colors"${choice.background === 'check-pastel' ? '' : ' hidden'}>
              <p class="bg-colors-label">${t('start.checkColor')}</p>
              <div class="swatches">
                ${CHECK_COLORS.map((c) => `<button type="button" class="swatch${c === choice.checkColor ? ' on' : ''}" style="--c:${c}" data-checkcolor="${c}" aria-label="${c}"></button>`).join('')}
                ${colorMoreHtml({ on: !CHECK_COLORS.includes(choice.checkColor), color: choice.checkColor, label: t('panel.text.customColor'), pickLabel: t('color.pick'),
                  picker: `<input type="color" id="checkColorPick" value="${choice.checkColor}" aria-label="${t('panel.text.customColor')}">`,
                  hex: hexInputHtml('checkColorHex', choice.checkColor, t('color.hex')) })}
              </div>
            </div>
            <button type="button" class="btn primary big" data-action="start">${t('start.go')}</button>
          </section>
        </div>
        <footer class="start-foot" aria-label="${t('footer.label')}">
          <div class="foot-inner">
            <div class="foot-brand">
              <b class="foot-name">corkboard</b>
              <p>${t('footer.about')}</p>
            </div>
            <nav class="foot-col" aria-label="${t('footer.app')}">
              <p class="foot-h">${t('footer.app')}</p>
              <button type="button" class="foot-link" data-action="restore">${t('start.restore')}</button>
              <button type="button" class="foot-link" data-action="guest">${t('guest.open')}</button>
              <button type="button" class="foot-link" data-action="lang">${t('menu.lang')}</button>
            </nav>
            <nav class="foot-col" aria-label="${t('footer.links')}">
              <p class="foot-h">${t('footer.links')}</p>
              <a class="foot-link" href="privacy.html" target="_blank" rel="noopener">${t('privacy.title')}</a>
            </nav>
          </div>
          <p class="foot-bottom"><span>© ${new Date().getFullYear()} CorkBoard</span><span>${t('footer.trust')}</span></p>
        </footer>
      </section>`;
  };

  // Ô gõ mã màu phải gắn lại mỗi lần vẽ lại màn (đổi ngôn ngữ)
  const bindHex = () => {
    const el = root.querySelector('#bgColorHex');
    if (el) bindHexInput(el, (c) => setBgColor(c, !BG_COLORS.includes(c)), () => choice.bgColor);
    const ck = root.querySelector('#checkColorHex');
    if (ck) bindHexInput(ck, (c) => setCheckColor(c, !CHECK_COLORS.includes(c)), () => choice.checkColor);
    const fr = root.querySelector('#frameColorHex');
    if (fr) bindHexInput(fr, (c) => setFrameColor(c, !FRAME_COLORS.includes(c)), () => choice.frameColor);
  };

  /** Thẻ "Tiếp tục": thay hình minh họa bằng ảnh thu nhỏ thật của bảng đang làm. */
  async function drawContinueThumb() {
    const board = getBoard();
    const host = root.querySelector('.continue .thumb');
    if (!board || !host) return;
    try {
      const c = await renderBoardCanvas(board, { w: 240, h: 240 }, { labels: boardLabels(), preview: true });
      if (!host.isConnected) return;
      c.removeAttribute('style'); // bỏ cỡ hiển thị Konva gắn sẵn → CSS tự co về 70px
      host.replaceChildren(c);
      host.classList.add('real');
    } catch {
      // vẽ lỗi (thiếu bộ nhớ…) → giữ hình minh họa
    }
  }

  // Danh sách mẫu theo tỷ lệ đang chọn
  const drawTemplates = () => {
    const host = root.querySelector('#tplHost');
    host.innerHTML = templateGridHtml(choice.ratio, mode);
    drawTemplateThumbs(host, choice.ratio);
  };

  draw();
  drawTemplates();
  drawContinueThumb();

  // Đổi màu nền trơn: cập nhật ô xem trước + vòng chọn, không vẽ lại cả màn
  const setBgColor = (c, custom) => {
    choice.bgColor = c;
    root.querySelector('.pv-bg-plain')?.style.setProperty('background', c);
    root.querySelectorAll('.plain-colors .swatch').forEach((s) => {
      s.classList.toggle('on', custom ? s.classList.contains('custom') : s.dataset.bgcolor === c);
    });
    const cust = root.querySelector('.plain-colors .swatch.custom');
    if (cust) { if (custom) cust.style.setProperty('--c', c); else cust.style.removeProperty('--c'); }
    const pick = root.querySelector('#bgColorPick');
    if (pick && document.activeElement !== pick) pick.value = c;
    showHex(root.querySelector('#bgColorHex'), c);
  };
  // Đổi màu nền caro
  const setCheckColor = (c, custom) => {
    choice.checkColor = c;
    root.querySelector('.pv-bg-check-pastel')?.style.setProperty('background', checkPreviewCss(c));
    root.querySelectorAll('.check-colors .swatch').forEach((s) => {
      s.classList.toggle('on', custom ? s.classList.contains('custom') : s.dataset.checkcolor === c);
    });
    const cust = root.querySelector('.check-colors .swatch.custom');
    if (cust) { if (custom) cust.style.setProperty('--c', c); else cust.style.removeProperty('--c'); }
    const pick = root.querySelector('#checkColorPick');
    if (pick && document.activeElement !== pick) pick.value = c;
    showHex(root.querySelector('#checkColorHex'), c);
  };
  // Đổi màu viền khung: '' = viền mặc định (gỗ / trắng)
  const setFrameColor = (c, custom) => {
    choice.frameColor = c;
    root.querySelectorAll('.pv[class*="pv-board-"]').forEach((pv) => {
      if (c) pv.style.setProperty('border-color', c); else pv.style.removeProperty('border-color');
    });
    root.querySelectorAll('.frame-colors .swatch').forEach((s) => {
      s.classList.toggle('on', custom ? s.classList.contains('custom') : s.dataset.framecolor === c);
    });
    const cust = root.querySelector('.frame-colors .swatch.custom');
    if (cust) { if (custom) cust.style.setProperty('--c', c); else cust.style.removeProperty('--c'); }
    const pick = root.querySelector('#frameColorPick');
    if (pick && c && document.activeElement !== pick) pick.value = c;
    showHex(root.querySelector('#frameColorHex'), c);
  };
  bindHex();

  root.oninput = (e) => {
    if (e.target.id === 'bgColorPick') setBgColor(e.target.value.toLowerCase(), true);
    if (e.target.id === 'checkColorPick') setCheckColor(e.target.value.toLowerCase(), true);
    if (e.target.id === 'frameColorPick') setFrameColor(e.target.value.toLowerCase(), true);
  };

  // Hỏi trước khi thay bảng đang có (hộp xác nhận pastel)
  const okToReplace = async () => !getBoard() || confirmDialog({ title: t('confirm.replaceTitle'), message: t('start.replaceConfirm'), confirmText: t('confirm.replace') });

  root.onclick = async (e) => {
    const sw = e.target.closest('[data-bgcolor]');
    if (sw) { setBgColor(sw.dataset.bgcolor, false); return; }
    const csw = e.target.closest('[data-checkcolor]');
    if (csw) { setCheckColor(csw.dataset.checkcolor, false); return; }
    const tpl = e.target.closest('[data-template]');
    if (tpl) {
      if (!(await okToReplace())) return;
      const b = templateBoard(getTemplate(tpl.dataset.template), choice.ratio);
      newBoard(b, b.items);
      resetHistory();
      go('editor');
      toast(t('tpl.addPhotoHint'));
      return;
    }
    const modeBtn = e.target.closest('[data-mode]');
    if (modeBtn) {
      mode = modeBtn.dataset.mode;
      root.querySelectorAll('[data-mode]').forEach((b) => {
        b.classList.toggle('on', b === modeBtn);
        b.setAttribute('aria-pressed', String(b === modeBtn));
      });
      root.querySelector('#tplTitle').lastChild.textContent = t(mode === 'vision' ? 'start.tplVision' : 'start.tpl');
      drawTemplates();
      return;
    }
    const fsw = e.target.closest('[data-framecolor]');
    if (fsw) { setFrameColor(fsw.dataset.framecolor, false); return; }
    const opt = e.target.closest('.opt');
    if (opt) {
      choice[opt.parentElement.dataset.group] = opt.dataset.value;
      opt.parentElement.querySelectorAll('.opt').forEach((o) => {
        o.classList.toggle('on', o === opt);
        o.setAttribute('aria-pressed', String(o === opt));
      });
      if (opt.parentElement.dataset.group === 'ratio') drawTemplates();
      if (opt.parentElement.dataset.group === 'background') {
        root.querySelector('.plain-colors').hidden = opt.dataset.value !== 'plain';
        root.querySelector('.check-colors').hidden = opt.dataset.value !== 'check-pastel';
      }
      return;
    }
    const action = e.target.closest('[data-action]')?.dataset.action;
    if (action === 'lang') {
      setLang(getLang() === 'vi' ? 'en' : 'vi');
      draw();
      drawTemplates();
      drawContinueThumb();
      bindHex();
    } else if (action === 'restore') {
      pickAndRestore(() => go('editor'));
    } else if (action === 'continue') {
      go('editor');
    } else if (action === 'continue-view') {
      go('view');
    } else if (action === 'guest') {
      pickGuestBoard(() => go('view'));
    } else if (action === 'start') {
      if (!(await okToReplace())) return;
      newBoard(choice);
      resetHistory();
      go('editor');
    }
  };
}
