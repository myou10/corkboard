// Màn Trang trí (UI_DESIGN.md mục 3.2).
// Ngày 2: ảnh, đồ trang trí; kéo / xoay / phóng to; lên trên, đổi khung, xóa; hoàn tác / làm lại.
// Ngày 3: chữ; báo "Đã lưu"; menu ⋯ (sao lưu, khôi phục, ngôn ngữ, bảng mới, nguồn hình ảnh).
// Ngày 4: ghi chú mặt sau ảnh, thẻ mục tiêu, nút Xem. Ngày 5: xuất hình nền PNG.
import { t, getLang, setLang } from '../i18n/index.js';
import {
  getBoard, findItem, addItem, updateItem, removeItem, bringToFront, sendToBack, replaceItems, newId,
} from '../store/boardState.js';
import { record, undo, redo, canUndo, canRedo } from '../store/history.js';
import { putImage, getImage } from '../store/images.js';
import { isQuotaError } from '../store/db.js';
import { downloadBackup } from '../store/backup.js';
import { LAST_SCREEN_KEY } from './view.js';
import { shareBoard, openLinksDialog, hasLinks } from '../ui/shareDialog.js';
import { prepareImage } from '../utils/image.js';
import { createEditorCanvas } from '../board/editorCanvas.js';
import { MAX_ZOOM } from '../board/stage.js';
import { STICKERS, STICKER_CATS, PIN_COLORS, isTintable } from '../board/stickers.js';
import { QUOTES } from '../board/quotes.js';
import { FONTS, TEXT_COLORS, TEXT_CURVES, FRAMES, GOAL_ICONS, GOAL_FONT_DEFAULT, buildItemNode, BENDABLE, BEND_DEFAULT, BEND_MIN, BEND_MAX } from '../board/items.js';
import { FONT_GROUPS, loadFont } from '../board/fonts.js';
import { BOOTHS, BOOTH_GROUPS, PLAIN_BOOTH_IDS, BOOTH_COLORS, preloadBoothDecos } from '../board/booths.js';
import { toast } from '../ui/toast.js';
import { VI_WORDS } from '../board/viWords.js';
import { hexInputHtml, showHex, bindHexInput, colorMoreHtml } from '../ui/hex.js';
import { pickAndRestore } from '../ui/restore.js';
import { MAX_GOAL_ROWS } from '../store/validate.js';
import { boardLabels } from './labels.js';
import { calendarPanelHtml, initCalendarPanel } from './calendarPanel.js';
import { openExportDialog } from '../ui/exportDialog.js';
import { renderBoardCanvas } from '../board/export.js';
import { templateGridHtml, drawTemplateThumbs } from '../ui/templatePicker.js';
import { getTemplate, templateBoard, boardPhotos } from '../board/templates.js';
import { convertItems } from '../board/layout.js';
import { reshapeBoard, lookOf, setLook, isGuest } from '../store/boardState.js';
import { SUNLIGHT_STYLES, SUN_TIMES, SUN_SCALE_MIN, SUN_SCALE_MAX } from '../board/sunlight.js';
import { confirmDialog } from '../ui/confirmDialog.js';
import { icon } from '../ui/icons.js';
import { DRAPE_STYLES, DRAPE_COLORS, drapeHasColor, drapeColorOf } from '../board/drape.js';
import { resetHistory } from '../store/history.js';
import { BOARD_STYLES, BACKGROUNDS, BG_COLORS, FRAME_COLORS, DEFAULT_BG_COLOR, CHECK_COLORS, DEFAULT_CHECK_COLOR, checkPreviewCss } from '../board/styles.js';
import { parseHex } from '../ui/hex.js';
import { openCutoutEditor } from '../cutout/cutoutEditor.js';

const TOOLS = ['photo', 'booth', 'deco', 'text', 'quote', 'goal', 'cal', 'look', 'tpl'];
let reopenPanel = null; // giữ ngăn đang mở khi vẽ lại màn (vd. sau khi đổi cỡ bảng)
const WEEK = 7 * 24 * 3600 * 1000;
const ZOOM_STEP = 1.25; // mỗi lần bấm + / − trên cụm nút phóng to
const CAT_ICON = { all: '', pin: '📌', washi: '🎞️', sticker: '🎀', note: '📝', study: '📚', nature: '🌤️', food: '🧋', mood: '💖', anim: '🎬',
  'e-smile': '😊', 'e-people': '🙋', 'e-animal': '🐱', 'e-food': '🍓', 'e-travel': '✈️', 'e-activity': '🎉', 'e-object': '💡', 'e-symbol': '💯' };
// tên chủ đề tiếng Anh – để tìm được bằng cả 2 thứ tiếng
const CAT_EN = { pin: 'pins', washi: 'washi tape', sticker: 'cute stickers', note: 'notes paper', study: 'study school work', nature: 'nature weather', food: 'food drink', mood: 'feelings emotion', anim: 'animated gif',
  'e-smile': 'smileys emotion face', 'e-people': 'people body hand', 'e-animal': 'animals nature', 'e-food': 'food drink', 'e-travel': 'travel places', 'e-activity': 'activities events', 'e-object': 'objects', 'e-symbol': 'symbols' }; 

// Hình nhỏ minh họa kiểu khung ảnh (thay cho câu giải thích dài)
const framePv = (inner) => `<svg class="frame-pv" width="20" height="22" viewBox="0 0 20 22" aria-hidden="true"><rect x="1" y="1" width="18" height="20" rx="2" fill="#fff" stroke="currentColor" stroke-width="1.3"/>${inner}</svg>`;
const FRAME_PV = {
  polaroid: framePv('<rect x="3.5" y="3.5" width="13" height="11" rx="0.5" fill="#f3c6d3"/>'),
  fit: framePv('<rect x="3.5" y="3.5" width="13" height="8.5" rx="0.5" fill="#f3c6d3"/>'),
  plain: `<svg class="frame-pv" width="20" height="22" viewBox="0 0 20 22" aria-hidden="true"><rect x="1.5" y="3" width="17" height="15" rx="2" fill="#f3c6d3" stroke="currentColor" stroke-width="1.3"/></svg>`,
};

const isDesktop = () => window.matchMedia('(min-width: 768px)').matches;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export function renderEditor(root, { go }) {
  const board = getBoard();
  if (!board) return go('start');
  if (isGuest()) return go('view'); // bảng người khác gửi chỉ để xem
  localStorage.setItem(LAST_SCREEN_KEY, 'editor');

  let openPanel = reopenPanel ?? (isDesktop() ? 'deco' : null);
  reopenPanel = null;
  let photoFrame = 'polaroid'; // khung cho ảnh mới
  let decoCat = 'all';
  const textStyle = { font: 'hand', color: TEXT_COLORS[0], curve: 'none' }; // kiểu cho chữ mới
  let textSyncedId; // vật chữ đang hiện trong ô nhập
  let goalSyncedId; // thẻ mục tiêu đang hiện trong ngăn kéo
  let liveEditFor = null; // gõ liên tục vào 1 vật chỉ tính 1 bước hoàn tác
  const newGoalDraft = () => ({ title: '', checklist: [{ text: '', done: false }] });
  let goalDraft = newGoalDraft(); // nội dung cho thẻ mục tiêu mới

  root.innerHTML = `
    <section class="screen editor">
      <header class="topbar">
        <button type="button" class="icon-btn" data-action="back" title="${t('editor.back')}" aria-label="${t('editor.back')}">${icon('back')}</button>
        <button type="button" class="icon-btn" data-action="undo" title="${t('editor.undo')} (Ctrl+Z)" aria-label="${t('editor.undo')}">${icon('undo')}</button>
        <button type="button" class="icon-btn" data-action="redo" title="${t('editor.redo')} (Ctrl+Y)" aria-label="${t('editor.redo')}">${icon('redo')}</button>
        <span class="title"><span class="tt">${t('editor.title')}</span><span class="saved" id="saved" aria-live="polite"></span></span>
        <div class="mode" role="group">
          <button type="button" class="on">${t('editor.mode.edit')}</button>
          <button type="button" data-action="view">${t('editor.mode.view')}</button>
        </div>
        <button type="button" class="icon-btn" data-action="export" title="${t('editor.export')}" aria-label="${t('editor.export')}">${icon('export')}</button>
        <button type="button" class="icon-btn" data-action="menu" title="${t('editor.menu')}" aria-label="${t('editor.menu')}" aria-haspopup="true" aria-expanded="false">${icon('menu')}</button>
        <div class="menu" id="menu" role="menu" hidden>
          <p class="menu-head">${t('menu.secData')}</p>
          <button type="button" role="menuitem" data-action="backup"><span class="mi">${icon('backup')}</span><span class="mt"><b>${t('menu.backup')}</b><small id="lastBackupNote"></small></span></button>
          <button type="button" role="menuitem" data-action="share"><span class="mi">${icon('share')}</span><span class="mt"><b>${t('share.title')}</b><small>${t('share.sub')}</small></span></button>
          <button type="button" role="menuitem" data-action="links" id="menuLinks" hidden><span class="mi">${icon('m-web')}</span><span class="mt"><b>${t('links.title')}</b><small>${t('links.sub')}</small></span></button>
          <button type="button" role="menuitem" data-action="restore"><span class="mi">${icon('restore')}</span><span class="mt"><b>${t('menu.restore')}</b><small>${t('menu.restoreSub')}</small></span></button>
          <button type="button" role="menuitem" data-action="new"><span class="mi">${icon('new')}</span><span class="mt"><b>${t('menu.new')}</b><small>${t('menu.newSub')}</small></span></button>
          <p class="menu-head">${t('menu.secSize')}</p>
          <div class="menu-lang" role="group" aria-label="${t('menu.secSize')}">
            ${['phone', 'desktop'].map((r) => `<button type="button" data-action="ratio" data-ratio="${r}" class="${board.ratio === r ? 'on' : ''}" aria-pressed="${board.ratio === r}">${icon(r, { size: 16 })}${t(`ratio.${r}`)}</button>`).join('')}
          </div>
          <p class="menu-head">${t('menu.secLang')}</p>
          <div class="menu-lang" role="group" aria-label="${t('menu.secLang')}">
            <button type="button" data-action="lang" data-lang="vi" class="${getLang() === 'vi' ? 'on' : ''}" aria-pressed="${getLang() === 'vi'}">Tiếng Việt</button>
            <button type="button" data-action="lang" data-lang="en" class="${getLang() === 'en' ? 'on' : ''}" aria-pressed="${getLang() === 'en'}">English</button>
          </div>
          <div class="menu-sep"></div>
          <button type="button" role="menuitem" data-action="credits" class="menu-small"><span class="mi">${icon('credits')}</span><span class="mt"><b>${t('menu.credits')}</b></span></button>
        </div>
      </header>
      <div class="editor-body">
        <div class="wallwrap" id="wallwrap">
          <div class="stage-host" id="stageHost"></div>
          <div class="empty-hint" id="emptyHint">${t('editor.empty')}</div>
          <button type="button" class="sun-off-btn" id="sunOffBtn" data-action="sun-off" title="${t('sun.offHint')}" hidden>${icon('sun', { size: 16 })}<span>${t('sun.offBtn')}</span></button>
          <div class="minibar" id="minibar" hidden>
            <button type="button" class="mb-icon" data-action="front" title="${t('sel.front')}" aria-label="${t('sel.front')}">${icon('front', { size: 18 })}</button>
            <button type="button" class="mb-icon" data-action="back-layer" title="${t('sel.back')}" aria-label="${t('sel.back')}">${icon('back-layer', { size: 18 })}</button>
            <button type="button" class="mb-icon" data-action="duplicate" title="${t('sel.duplicate')}" aria-label="${t('sel.duplicate')}">${icon('duplicate', { size: 18 })}</button>
            <button type="button" class="mb-icon" data-action="over-drape" title="${t('sel.overDrape')}" aria-label="${t('sel.overDrape')}" aria-pressed="false">${icon('over-drape', { size: 18 })}</button>
            <button type="button" class="mb-icon" data-action="lock" title="${t('sel.lock')}" aria-label="${t('sel.lock')}">${icon('lock', { size: 18 })}</button>
            <button type="button" data-action="unlock" data-locked-only>${icon('unlock', { size: 18 })}<span class="mb-t">${t('sel.unlock')}</span></button>
            <button type="button" data-action="note" data-only="photo booth" aria-label="${t('sel.note')}">${icon('note', { size: 18 })}<span class="mb-t">${t('sel.note')}</span></button>
            <button type="button" data-action="names" data-only="booth" data-needs-names aria-label="${t('sel.names')}">${icon('edit', { size: 18 })}<span class="mb-t">${t('sel.names')}</span></button>
            <button type="button" data-action="cutout" data-only="photo" data-needs-still aria-label="${t('sel.cutout')}">${icon('scissors', { size: 18 })}<span class="mb-t">${t('sel.cutout')}</span></button>
            <button type="button" data-action="recut" data-only="cutout" data-needs-orig aria-label="${t('sel.recut')}">${icon('co-magic', { size: 18 })}<span class="mb-t">${t('sel.recut')}</span></button>
            <button type="button" data-action="uncut" data-only="cutout" data-needs-orig aria-label="${t('sel.uncut')}">${icon('reset', { size: 18 })}<span class="mb-t">${t('sel.uncut')}</span></button>
            <button type="button" data-action="frame" data-only="photo" aria-label="${t('sel.frame')}">${icon('frame', { size: 18 })}<span class="mb-t">${t('sel.frame')}</span></button>
            <button type="button" data-action="slot" data-only="booth" aria-label="${t('sel.slot')}">${icon('slot', { size: 18 })}<span class="mb-t">${t('sel.slot')}</span></button>
            <button type="button" data-action="slot-edit" data-only="booth photo" data-needs-pic title="${t('sel.slotEditHint')}" aria-label="${t('sel.slotEdit')}">${icon('slot-edit', { size: 18 })}<span class="mb-t">${t('sel.slotEdit')}</span></button>
            <button type="button" data-action="pin-color" data-only="pin" title="${t('sel.pinColorHint')}" aria-label="${t('sel.pinColorHint')}" aria-expanded="false">${icon('look', { size: 18 })}<span class="mb-t">${t('sel.pinColor')}</span></button>
            <button type="button" data-action="edit" data-only="text goal calendar clock" aria-label="${t('sel.edit')}">${icon('edit', { size: 18 })}<span class="mb-t">${t('sel.edit')}</span></button>
            <button type="button" class="mb-icon" data-action="delete" title="${t('sel.delete')}" aria-label="${t('sel.delete')}">${icon('delete', { size: 18 })}</button>
          </div>
          <div class="pinpop" id="pinPop" role="group" aria-label="${t('sel.pinColorHint')}" hidden>
            ${PIN_COLORS.map((c) => `<button type="button" class="swatch" data-pintint="${c}" style="--c:${c}" aria-label="${c}"></button>`).join('')}
          </div>
          <div class="zoombar" id="zoombar" role="group" aria-label="${t('zoom.group')}">
            <button type="button" data-action="zoom-out" title="${t('zoom.out')} (−)" aria-label="${t('zoom.out')}">${icon('zoom-out', { size: 18 })}</button>
            <button type="button" data-action="zoom-fit" class="zoom-fit" title="${t('zoom.fitHint')} (0)" aria-label="${t('zoom.fit')}"><span id="zoomPct">100%</span></button>
            <button type="button" data-action="zoom-in" title="${t('zoom.in')} (+)" aria-label="${t('zoom.in')}">${icon('zoom-in', { size: 18 })}</button>
          </div>
          <div class="slotbar" id="slotbar" hidden>
            <span class="slotbar-tip">${t('slot.tip')}</span>
            <div class="slotbar-row">
              <button type="button" data-action="slot-zoom-out" aria-label="${t('slot.zoomOut')}">${icon('minus', { size: 18 })}</button>
              <input type="range" id="slotZoom" min="1" max="4" step="0.01" value="1" aria-label="${t('slot.zoom')}">
              <button type="button" data-action="slot-zoom-in" aria-label="${t('slot.zoomIn')}">${icon('plus', { size: 18 })}</button>
              <button type="button" data-action="slot-replace">${icon('replace', { size: 16 })}${t('slot.replace')}</button>
              <button type="button" data-action="slot-done" class="done">${icon('check', { size: 16 })}${t('slot.done')}</button>
            </div>
          </div>
        </div>
        <aside class="sheet" id="sheet" aria-hidden="true">
          <div class="grip"></div>
          <section class="panel" data-panel="photo">
            <h3>${t('panel.photo.title')}</h3>
            <label class="upload" id="uploadLabel">
              <input type="file" accept="image/*" multiple hidden id="fileInput">
              <span class="upload-main">${icon('slot')}${t('panel.photo.pick')}</span>
              <span class="upload-sub">${t('panel.photo.privacy')}</span>
            </label>
            <p class="panel-label">${t('panel.photo.frame')}</p>
            <div class="chips frame-chips" data-chips="frame">
              ${['polaroid', 'fit', 'plain'].map((f) => `<button type="button" class="chip${f === 'polaroid' ? ' on' : ''}" data-value="${f}">${FRAME_PV[f]}${t(`frame.${f}`)}</button>`).join('')}
            </div>
            <p class="panel-hint">${t('panel.photo.frameHint')}</p>
          </section>
          <section class="panel" data-panel="booth">
            <h3>${t('panel.booth.title')}</h3>
            <p class="panel-hint">${t('panel.booth.hint')}</p>
            <div class="chips cat-row booth-cats" data-chips="boothcat">
              ${['plain', ...BOOTH_GROUPS.map(([g]) => g)]
                .map((g, i) => `<button type="button" class="chip${i === 0 ? ' on' : ''}" data-value="${g}">${t(`panel.booth.g.${g}`)}</button>`)
                .join('')}
            </div>
            <div data-bgroup="plain">
              <div class="booth-colors" role="group" aria-label="${t('panel.booth.color')}">
                ${BOOTH_COLORS.map((c, i) => `<button type="button" class="swatch${i === 0 ? ' on' : ''}" data-boothcolor="${c.hex}" style="--c:${c.hex}" title="${t(`bcolor.${c.id}`)}" aria-label="${t(`bcolor.${c.id}`)}"></button>`).join('')}
              </div>
              <div class="booth-grid">
                ${PLAIN_BOOTH_IDS.map((b) => `<button type="button" class="booth-pick" data-booth="${b}" aria-label="${t(`booth.${b}`)}" title="${t(`booth.${b}`)}"></button>`).join('')}
              </div>
            </div>
            ${BOOTH_GROUPS.map(([g, ids]) => `
            <div data-bgroup="${g}" hidden>
              <div class="booth-grid">
                ${ids.map((b) => `<button type="button" class="booth-pick" data-booth="${b}" aria-label="${t(`booth.${b}`)}" title="${t(`booth.${b}`)}"></button>`).join('')}
              </div>
            </div>`).join('')}
            <input type="file" accept="image/*" hidden id="slotInput">
          </section>
          <section class="panel" data-panel="deco">
            <h3>${t('panel.deco.title')}</h3>
            <input type="search" id="decoSearch" class="field deco-search" placeholder="${t('deco.searchPh')}" aria-label="${t('deco.search')}" autocomplete="off">
            <div class="chips cat-row" data-chips="cat">
              ${['all', ...STICKER_CATS]
                .map((c) => `<button type="button" class="chip${c === 'all' ? ' on' : ''}" data-value="${c}">${`${CAT_ICON[c]} ${t(`cat.${c}`)}`.trim()}</button>`)
                .join('')}
            </div>
            <div id="decoGrid"></div>
          </section>
          <section class="panel" data-panel="text">
            <h3 id="textTitle">${t('panel.text.title')}</h3>
            <textarea id="textInput" class="text-input" rows="2" maxlength="300" placeholder="${t('text.placeholder')}"></textarea>
            <p class="panel-label">${t('panel.text.font')}</p>
            <div class="chips font-cats" data-chips="fontcat">
              ${['all', ...FONT_GROUPS]
                .map((g) => `<button type="button" class="chip${g === 'all' ? ' on' : ''}" data-value="${g}">${g === 'all' ? t('cat.all') : t(`fontg.${g}`)}</button>`)
                .join('')}
            </div>
            <div class="font-box">
              ${FONT_GROUPS.map(
                (g) => `<div data-fgroup="${g}"><p class="font-group">${t(`fontg.${g}`)}</p>
                <div class="chips" data-chips="font">
                  ${Object.entries(FONTS)
                    .filter(([, f]) => f.group === g)
                    .map(([k, f]) => `<button type="button" class="chip font-chip" data-value="${k}" style="font-family:'${f.family}';font-weight:${f.weight}">${f.family}</button>`)
                    .join('')}
                </div></div>`,
              ).join('')}
            </div>
            <p class="panel-label">${t('panel.text.curve')}</p>
            <div class="chips" data-chips="curve">
              ${TEXT_CURVES.map((c) => `<button type="button" class="chip" data-value="${c}">${t(`curve.${c}`)}</button>`).join('')}
            </div>
            <label class="bend-row" id="bendRow" hidden>
              <span>${t('panel.text.bend')}</span>
              <span class="bend-hint">${t('panel.text.bendLow')}</span>
              <input type="range" id="bendRange" min="${BEND_MIN}" max="${BEND_MAX}" step="5" value="${BEND_DEFAULT}" aria-label="${t('panel.text.bend')}">
              <span class="bend-hint">${t('panel.text.bendHigh')}</span>
            </label>
            <p class="panel-label">${t('panel.text.color')}</p>
            <div class="swatches">
              ${TEXT_COLORS.map((c) => `<button type="button" class="swatch" data-color="${c}" style="--c:${c}" aria-label="${c}"></button>`).join('')}
              ${colorMoreHtml({ label: t('panel.text.customColor'), pickLabel: t('color.pick'),
                picker: `<input type="color" id="textColorPick" value="#d4789b" aria-label="${t('panel.text.customColor')}">`,
                hex: hexInputHtml('textColorHex', TEXT_COLORS[0], t('color.hex')) })}
            </div>
            <button type="button" class="btn primary wide" data-action="add-text" id="addTextBtn">${icon('plus', { size: 18 })}${t('panel.text.add')}</button>
          </section>
          <section class="panel" data-panel="quote">
            <h3>${t('panel.text.quotes')}</h3>
            <p class="panel-hint">${t('panel.text.quotesHint')}</p>
            <div class="seg quote-tabs" role="tablist">
              ${['vi', 'en'].map((l) => `<button type="button" role="tab" data-quote-lang="${l}" aria-selected="${l === getLang()}">${t(`quotes.${l}`)}</button>`).join('')}
            </div>
            ${['vi', 'en'].map((l) => `<div class="quote-list" role="tabpanel" data-quote-list="${l}"${l === getLang() ? '' : ' hidden'}>${QUOTES[l].map((q, i) => `<button type="button" class="quote" data-quote="${l}:${i}">${q}</button>`).join('')}</div>`).join('')}
          </section>
          ${calendarPanelHtml()}
          <section class="panel" data-panel="look">
            <h3>${t('panel.look.title')}</h3>
            ${lookPanelHtml(board)}
          </section>
          <section class="panel" data-panel="tpl">
            <h3>${t('panel.tpl.title')}</h3>
            <p class="panel-hint">${t('panel.tpl.hint')}</p>
            <div id="tplHost">${templateGridHtml(board.ratio)}</div>
          </section>
          <section class="panel" data-panel="goal">
            <h3 id="goalHeading">${t('panel.goal.title')}</h3>
            <input id="goalName" class="field" maxlength="120" placeholder="${t('panel.goal.namePh')}">
            <p class="panel-label">${t('panel.goal.icon')}</p>
            <div class="seg goal-icons" id="goalIcons">
              ${GOAL_ICONS.map((k) => `<button type="button" data-goal-icon="${k}" aria-pressed="false" title="${t(`goalIcon.${k}`)}" aria-label="${t(`goalIcon.${k}`)}">${icon(`g-${k}`, { size: 18 })}</button>`).join('')}
            </div>
            <div class="goal-fonts">
              ${['title', 'row'].map((k) => `<label class="goal-font"><span class="panel-label">${t(`panel.goal.font.${k}`)}</span>
                <select class="field" data-goal-font="${k}">
                  ${FONT_GROUPS.map((g) => `<optgroup label="${t(`fontg.${g}`)}">${Object.entries(FONTS).filter(([, f]) => f.group === g)
                    .map(([key, f]) => `<option value="${key}" style="font-family:'${f.family}'">${f.family}</option>`).join('')}</optgroup>`).join('')}
                </select></label>`).join('')}
            </div>
            <p class="panel-label">${t('panel.goal.rows')}</p>
            <div class="goal-rows" id="goalRows"></div>
            <button type="button" class="btn ghost wide" data-action="goal-add-row">${icon('plus', { size: 18 })}${t('panel.goal.addRow')}</button>
            <button type="button" class="btn primary wide" data-action="add-goal" id="addGoalBtn">${icon('plus', { size: 18 })}${t('panel.goal.add')}</button>
            <p class="panel-hint">${t('panel.goal.hint')}</p>
          </section>
        </aside>
        <nav class="toolbar">
          ${TOOLS.map(
            (k) => `<button type="button" class="tool" data-tool="${k}" aria-pressed="false" title="${t(`tool.${k}`)}"><span class="ic">${icon(k, { size: 22 })}</span><span class="lbl">${t(`tool.${k}`)}</span><span class="lbl-short">${t(`toolShort.${k}`)}</span></button>`,
          ).join('')}
        </nav>
      </div>
      <dialog class="dialog" id="noteDialog">
        <form method="dialog">
          <h3>${t('note.title')}</h3>
          <p class="panel-hint">${t('note.hint')}</p>
          <textarea id="noteText" class="text-input" rows="4" maxlength="500" placeholder="${t('note.placeholder')}"></textarea>
          <label class="panel-label" for="noteDate">${t('note.date')}</label>
          <input type="date" id="noteDate" class="field">
          <div class="dialog-actions">
            <button value="cancel" class="btn ghost">${t('dialog.cancel')}</button>
            <button value="save" class="btn primary">${t('dialog.save')}</button>
          </div>
        </form>
      </dialog>
      <dialog class="dialog" id="namesDialog">
        <form method="dialog">
          <h3>${t('names.title')}</h3>
          <p class="panel-hint">${t('names.hint')}</p>
          <label class="panel-label" for="namesTo">${t('names.to')}</label>
          <input type="text" id="namesTo" class="field" maxlength="24" placeholder="you" autocomplete="off">
          <label class="panel-label" for="namesFrom">${t('names.from')}</label>
          <input type="text" id="namesFrom" class="field" maxlength="24" placeholder="me" autocomplete="off">
          <div class="dialog-actions">
            <button value="cancel" class="btn ghost">${t('dialog.cancel')}</button>
            <button value="save" class="btn primary">${t('dialog.save')}</button>
          </div>
        </form>
      </dialog>
      <dialog class="dialog" id="creditsDialog">
        <h3>${t('menu.credits')}</h3>
        <p>${t('credits.body')}</p>
        <ul>
          <li>Be Vietnam Pro – The Be Vietnam Pro Project Authors (SIL OFL 1.1)</li>
          <li>Lora – The Lora Project Authors (SIL OFL 1.1)</li>
          <li>Quicksand, Patrick Hand, Mali, Baloo 2, Space Mono, Pacifico – Google Fonts (SIL OFL 1.1)</li>
          <li><a href="https://github.com/microsoft/fluentui-emoji" target="_blank" rel="noopener noreferrer">Fluent Emoji</a> © Microsoft Corporation (MIT) – ${t('credits.fluent')}</li>
          <li><a href="https://googlefonts.github.io/noto-emoji-animation/" target="_blank" rel="noopener noreferrer">Noto Animated Emoji</a> © Google, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a> – ${t('credits.noto')}</li>
          <li>${t('credits.own')}</li>
          <li>Konva.js, idb-keyval, canvas-confetti, gifuct-js, MediaPipe Tasks Vision (MIT / Apache-2.0 / ISC)</li>
        </ul>
        <p><a href="privacy.html" target="_blank" rel="noopener">${t('privacy.title')}</a></p>
        <form method="dialog"><button class="btn primary">${t('dialog.close')}</button></form>
      </dialog>
    </section>`;

  const $ = (sel) => root.querySelector(sel);
  const wallwrap = $('#wallwrap');
  const minibar = $('#minibar');
  const slotbar = $('#slotbar');
  const pinPop = $('#pinPop');
  const slotZoom = $('#slotZoom');
  let slotState = null; // đang chỉnh ảnh trong 1 ô khung photobooth
  slotZoom.addEventListener('input', () => canvas.setSlotZoom(Number(slotZoom.value)));
  slotZoom.addEventListener('change', () => canvas.setSlotZoom(Number(slotZoom.value), true));
  const stepSlotZoom = (k) => {
    const z = canvas.setSlotZoom(Number(slotZoom.value) * k, true);
    if (z) slotZoom.value = String(z);
  };
  const sheet = $('#sheet');
  // Ngăn kéo (điện thoại) luôn nằm sát mép trên thanh công cụ, kể cả khi thanh cao thêm vì vùng an toàn (iPhone)
  const toolbarEl = $('.toolbar');
  const toolbarRO = new ResizeObserver(() => root.style.setProperty('--toolbar-h', `${toolbarEl.offsetHeight}px`));
  toolbarRO.observe(toolbarEl, { box: 'border-box' }); // tính cả phần đệm đáy (vùng an toàn)
  const menu = $('#menu');
  const textInput = $('#textInput');
  const colorPick = $('#textColorPick');
  const colorHex = $('#textColorHex');
  const goalRowsEl = $('#goalRows');
  const goalName = $('#goalName');

  // ---------- Bảng ----------
  // Khai báo trước: bảng gọi lại onSelect ngay trong lúc đang được tạo
  let canvas = null;
  let calPanel = null; // ngăn Lịch & giờ (tạo sau khi bảng sẵn sàng)
  canvas = createEditorCanvas($('#stageHost'), board, {
    onSelect: () => {
      placeMinibar();
      syncTextPanel();
      syncGoalPanel();
      calPanel?.sync();
      syncFrameChips();
    },
    onMove: () => placeMinibar(),
    onView: (z) => syncZoombar(z),
    // rerender: true khi kéo cạnh khung ảnh (phải dựng lại hình theo kích thước mới)
    onChange: (id, patch, opts) => commit(() => updateItem(id, patch), { rerender: !!opts?.rerender }),
    onEdit: (id) => openEditorFor(findItem(id)),
    onSlot: (id, index) => pickSlotPhoto(id, index),
    // Kéo / phóng to ảnh trong ô xong → lưu vị trí ảnh của ô đó (không dựng lại hình để giữ chế độ chỉnh)
    onSlotView: (id, index, view) => {
      const item = findItem(id);
      if (!item || !view) return;
      if (item.type === 'photo') return commit(() => updateItem(id, { view }), { rerender: false }); // ảnh thường / polaroid
      const views = item.slots.map((_, i) => item.views?.[i] ?? null);
      views[index] = view;
      commit(() => updateItem(id, { views }), { rerender: false });
    },
    onSlotEdit: (state) => {
      slotState = state;
      slotbar.hidden = !state;
      // "Đổi ảnh" chỉ có ở ô photobooth
      slotbar.querySelector('[data-action=slot-replace]').hidden = !state || state.index == null;
      $('#zoombar').hidden = !!state; // thanh chỉnh ô ảnh nằm cùng chỗ ở đáy khung
      if (state) {
        slotZoom.max = String(state.max);
        slotZoom.value = String(state.zoom);
      }
      placeMinibar();
    },
    labels: boardLabels(),
  });

  calPanel = initCalendarPanel({
    root, selectedItem, commit, updateItem,
    addAndSelect: (item) => addAndSelect(item),
    newId, spawnPoint: () => spawnPoint(),
  });

  /** Cụm nút phóng to: số % hiện tại, tắt nút khi đã tới giới hạn. */
  function syncZoombar(z = canvas?.getZoom() ?? 1) {
    const pct = `${Math.round(z * 100)}%`;
    $('#zoomPct').textContent = pct;
    $('[data-action=zoom-fit]').setAttribute('aria-label', `${t('zoom.fit')} (${pct})`);
    $('[data-action=zoom-out]').disabled = z <= 1.001;
    $('[data-action=zoom-in]').disabled = z >= MAX_ZOOM - 0.001;
    $('#zoombar').classList.toggle('zoomed', z > 1.001);
  }

  /** Nút khung ở ngăn Ảnh: hiện khung của ảnh đang chọn, nếu không thì khung cho ảnh mới. */
  function syncFrameChips() {
    const sel = canvas ? findItem(canvas.getSelectedId()) : null;
    const value = sel?.type === 'photo' ? sel.frame : photoFrame;
    root.querySelectorAll('[data-chips=frame] .chip').forEach((c) => c.classList.toggle('on', c.dataset.value === value));
  }

  /** Mọi thay đổi đi qua đây để ghi lịch sử hoàn tác. */
  /** Bản chụp cho lịch sử hoàn tác: vật + diện mạo bảng. */
  const snapshot = () => ({ items: board.items, look: lookOf(board) });

  function commit(fn, { rerender = true } = {}) {
    record(snapshot());
    liveEditFor = null;
    fn();
    if (rerender) canvas.render();
    refresh();
  }

  function refresh() {
    $('[data-action=undo]').disabled = !canUndo();
    $('[data-action=redo]').disabled = !canRedo();
    $('#emptyHint').hidden = board.items.length > 0;
    $('#sunOffBtn').hidden = !board.sunlight; // tắt bóng nắng nhanh ngay trên màn hình
    placeMinibar();
  }

  // Khai báo kiểu function (không dùng const) để gọi được cả khi bảng đang được tạo
  function selectedItem() {
    const id = canvas?.getSelectedId();
    return id ? findItem(id) : null;
  }

  // ---------- Thanh nhỏ trên vật đang chọn ----------
  function placeMinibar() {
    if (!canvas) return; // bảng đang được tạo
    const rect = !slotState && canvas.getSelectedId() && canvas.getSelectedScreenRect();
    if (!rect) {
      minibar.hidden = true;
      pinPop.hidden = true;
      return;
    }
    const item = selectedItem();
    const type = item?.type;
    // ảnh đã tách nền dùng bộ nút riêng (Sửa tách nền / Về ảnh gốc), không có khung / ghi chú / chỉnh ảnh trong khung
    const kind = type === 'photo' && item.frame === 'cutout' ? 'cutout' : type;
    const tintable = type === 'sticker' && isTintable(item.assetId);
    const hasPic = type === 'photo' || (type === 'booth' && item.slots.some(Boolean));
    const locked = !!item?.locked;
    minibar.querySelectorAll('button').forEach((b) => {
      // vật đã khóa: chỉ còn nút Mở khóa
      if (locked) b.hidden = !('lockedOnly' in b.dataset);
      else if ('lockedOnly' in b.dataset) b.hidden = true;
      else if (b.dataset.only) {
        const only = b.dataset.only.split(' ');
        b.hidden = !(only.includes(kind) || (tintable && only.includes('pin'))) || ('needsPic' in b.dataset && !hasPic)
          || ('needsNames' in b.dataset && !BOOTHS[item.template]?.names)
          || ('needsStill' in b.dataset && !!getImage(item.imageId)?.anim) // GIF động chưa tách nền được
          || ('needsOrig' in b.dataset && !item.cutout?.orig);
      }
      else b.hidden = false;
    });
    // Đặt trên / dưới rèm: chỉ khi bảng có rèm
    const od = minibar.querySelector('[data-action=over-drape]');
    if (!locked) od.hidden = !board.drape;
    od.classList.toggle('on', !!item?.overDrape);
    od.setAttribute('aria-pressed', String(!!item?.overDrape));
    od.title = od.ariaLabel = t(item?.overDrape ? 'sel.underDrape' : 'sel.overDrape');
    minibar.hidden = false;
    const wrap = wallwrap.getBoundingClientRect();
    // Không đủ chỗ (điện thoại, khung photobooth nhiều nút) → chỉ hiện biểu tượng
    minibar.classList.remove('compact');
    if (minibar.offsetWidth > wrap.width - 12) minibar.classList.add('compact');
    const mw = minibar.offsetWidth;
    const mh = minibar.offsetHeight;
    let left = rect.left - wrap.left + rect.width / 2 - mw / 2;
    let top = rect.top - wrap.top - mh - 10; // rect đã gồm cả nút xoay
    if (top < 6) top = rect.top - wrap.top + rect.height + 12; // không đủ chỗ phía trên → đặt phía dưới
    left = Math.max(6, Math.min(wrap.width - mw - 6, left));
    top = Math.max(6, Math.min(wrap.height - mh - 6, top));
    minibar.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`;
    placePinPop(item, tintable && !locked, { left, top, mw, mh, wrap });
  }

  // ---------- Bảng màu ghim (mở từ nút "Màu" trên thanh nhỏ) ----------
  let pinPopFor = null; // id ghim đang mở bảng màu
  function placePinPop(item, show, { left, top, mw, mh, wrap }) {
    const btn = minibar.querySelector('[data-action=pin-color]');
    const open = show && pinPopFor === item.id;
    pinPop.hidden = !open;
    btn.classList.toggle('on', open);
    btn.setAttribute('aria-expanded', String(open));
    if (!open) return;
    const cur = item.tint || '';
    pinPop.querySelectorAll('[data-pintint]').forEach((b) => b.classList.toggle('on', b.dataset.pintint === cur));
    const pw = pinPop.offsetWidth;
    const ph = pinPop.offsetHeight;
    let pl = left + mw / 2 - pw / 2;
    // trên thanh nhỏ (không che ghim đang chỉnh); hết chỗ thì đặt dưới thanh
    let pt = top - ph - 8;
    if (pt < 6) pt = top + mh + 8;
    pl = Math.max(6, Math.min(wrap.width - pw - 6, pl));
    pt = Math.max(6, pt);
    pinPop.style.transform = `translate(${Math.round(pl)}px, ${Math.round(pt)}px)`;
  }

  // ---------- Thêm vật ----------
  function spawnPoint() {
    const s = canvas.surface;
    const jitter = () => (Math.random() - 0.5) * 120;
    return {
      x: Math.round(s.x + s.width / 2 + jitter()),
      y: Math.round(s.y + s.height * 0.42 + jitter()),
      rotation: Math.round((Math.random() - 0.5) * 10),
    };
  }

  function addAndSelect(item, { keepPanel = false } = {}) {
    commit(() => addItem(item));
    canvas.select(item.id);
    if (!isDesktop() && !keepPanel) setPanel(null); // điện thoại: đóng ngăn kéo để thấy vật vừa thêm
  }

  function addSticker(assetId) {
    // Giữ ngăn Sticker mở để dán liên tiếp nhiều cái (điện thoại); đóng ngăn khi muốn chỉnh
    addAndSelect({ id: newId('i'), type: 'sticker', assetId, scale: 1, ...spawnPoint() }, { keepPanel: true });
    if (!isDesktop()) toast(t('deco.added'));
  }

  // Rèm được coi như 1 lớp trong chồng vật: vật đã trên cùng (sau rèm) mà bấm ⬆ nữa → lên trên rèm;
  // vật trên rèm đã dưới cùng (trong nhóm trên rèm) mà bấm ⬇ → về sau rèm (nằm ngay dưới rèm).
  const sameSide = (item) => board.items.filter((i) => !!i.overDrape === !!item.overDrape);
  function raiseSelected() {
    const item = selectedItem();
    if (!item) return;
    const group = sameSide(item);
    const isTop = group[group.length - 1] === item;
    if (isTop && board.drape && !item.overDrape) {
      commit(() => updateItem(item.id, { overDrape: true }));
      canvas.select(item.id);
      return toast(t('sel.overDrapeToast'));
    }
    if (isTop) return toast(t('sel.alreadyTop'));
    commit(() => bringToFront(item.id));
    if (board.drape && !item.overDrape) toast(t('sel.frontHint'));
  }
  function lowerSelected() {
    const item = selectedItem();
    if (!item) return;
    const isBottom = sameSide(item)[0] === item;
    if (isBottom && item.overDrape) {
      commit(() => {
        updateItem(item.id, { overDrape: undefined });
        bringToFront(item.id); // ngay dưới rèm
      });
      canvas.select(item.id);
      return toast(t('sel.underDrapeToast'));
    }
    if (isBottom) return toast(t('sel.alreadyBottom'));
    commit(() => sendToBack(item.id));
  }

  /** Nhân bản vật đang chọn: bản sao lệch xuống phải một chút, nằm trên cùng, không bị khóa. */
  function duplicateSelected() {
    const item = selectedItem();
    if (!item) return;
    const copy = JSON.parse(JSON.stringify(item));
    delete copy.locked;
    const d = 36;
    copy.id = newId('i');
    copy.x = Math.min(canvas.size.width, item.x + d);
    copy.y = Math.min(canvas.size.height, item.y + d);
    commit(() => addItem(copy));
    canvas.select(copy.id);
    toast(t('sel.duplicated'));
  }

  async function addPhotos(files) {
    const label = $('#uploadLabel');
    label.classList.add('busy');
    label.querySelector('.upload-main').textContent = `${t('panel.photo.busy')}…`;
    let failed = 0;
    for (const file of files) {
      try {
        const { blob, width, height } = await prepareImage(file);
        const imageId = putImage(blob);
        getImage(imageId).saved.catch(onSaveError);
        addAndSelect({
          id: newId('i'), type: 'photo', frame: photoFrame, imageId,
          aspect: Math.round((width / height) * 1000) / 1000,
          scale: 1, back: { note: '', date: '' }, ...spawnPoint(),
        });
      } catch {
        failed++;
      }
    }
    label.classList.remove('busy');
    label.querySelector('.upload-main').innerHTML = `${icon('slot')}${t('panel.photo.pick')}`;
    if (failed) toast(t('toast.imgError'), 'error');
  }

  // ---------- Tách nền ảnh ----------
  /**
   * Mở màn hình tách nền cho ảnh lẻ. again = sửa lại lần tách trước (mở ảnh gốc + vùng đã chọn).
   * Kết quả: ảnh PNG nền trong suốt thay vào vật, ảnh gốc giữ trong item.cutout để quay lại được.
   */
  async function cutoutPhoto(item, { again = false } = {}) {
    const id = item.id;
    const origId = again ? item.cutout.orig : item.imageId;
    const entry = getImage(origId);
    if (!entry) return;
    if (entry.anim) return toast(t('cutout.gif'));
    const prev = again
      ? item.cutout.prev
      : { frame: item.frame, aspect: item.aspect, ...(item.box ? { box: { ...item.box } } : {}), ...(item.view ? { view: { ...item.view } } : {}) };
    const crop = again ? item.cutout.crop : null;
    const cutEntry = again ? getImage(item.imageId) : null;
    let el;
    try {
      el = await entry.ready;
    } catch {
      return toast(t('toast.imgError'), 'error');
    }
    // sửa lại: dựng vùng đã chọn từ ảnh đã tách (độ trong suốt) đặt đúng chỗ cắt trên ảnh gốc
    let initialMask = null;
    const cutEl = cutEntry ? await cutEntry.ready.catch(() => null) : null;
    if (cutEl && crop) {
      const W = el.naturalWidth || el.width;
      const H = el.naturalHeight || el.height;
      initialMask = document.createElement('canvas');
      initialMask.width = W;
      initialMask.height = H;
      initialMask.getContext('2d').drawImage(cutEl, crop.x * W, crop.y * H, crop.w * W, crop.h * H);
    }
    canvas.select(null);
    const res = await openCutoutEditor({ el, initialMask, outline: again ? item.cutout.outline : true });
    if (!res || !findItem(id)) return canvas.select(findItem(id) ? id : null);
    const imageId = putImage(res.blob);
    getImage(imageId).saved.catch(onSaveError);
    commit(() => updateItem(id, {
      frame: 'cutout', imageId, aspect: Math.round((res.width / res.height) * 1000) / 1000,
      box: undefined, view: undefined,
      cutout: { orig: origId, prev, crop: res.crop, outline: res.outline },
    }));
    canvas.select(id);
    toast(t('cutout.toast.done'));
  }

  function uncutPhoto(item) {
    const c = item.cutout;
    if (!c?.orig || !getImage(c.orig)) return;
    commit(() => updateItem(item.id, {
      frame: c.prev.frame, aspect: c.prev.aspect, imageId: c.orig, box: c.prev.box, view: c.prev.view, cutout: undefined,
    }));
    toast(t('cutout.toast.restored'));
  }

  // ---------- Khung photobooth ----------
  /** Ảnh xem trước của từng mẫu khung (vẽ 1 lần khi mở màn hình). */
  let boothColor = BOOTH_COLORS[0].hex; // màu cho khung trơn mới
  function drawBoothThumbs(onlyPlain = false) {
    root.querySelectorAll('[data-booth]').forEach((btn) => {
      const template = btn.dataset.booth;
      if (onlyPlain && !BOOTHS[template].plain) return;
      const node = buildItemNode({ id: 'thumb', type: 'booth', template, color: boothColor, slots: [], x: 0, y: 0 }, { draggable: false });
      const k = 150 / Math.max(node.getAttr('baseW'), node.getAttr('baseH'));
      btn.innerHTML = `<img src="${node.toDataURL({ pixelRatio: k * 1.5 })}" alt="" draggable="false">`;
      node.destroy();
    });
  }

  function addBooth(template) {
    const n = BOOTHS[template].slots.length;
    addAndSelect({
      id: newId('i'), type: 'booth', template, slots: Array(n).fill(null),
      ...(BOOTHS[template].plain ? { color: boothColor } : {}),
      scale: 1, ...spawnPoint(), rotation: Math.round((Math.random() - 0.5) * 6),
    });
    toast(t('booth.added'));
  }

  const slotInput = $('#slotInput');
  let slotTarget = null;
  function pickSlotPhoto(id, index) {
    slotTarget = { id, index };
    slotInput.value = '';
    slotInput.click();
  }
  slotInput.addEventListener('change', async () => {
    const file = slotInput.files?.[0];
    const target = slotTarget;
    slotTarget = null;
    const item = target && findItem(target.id);
    if (!file || !item) return;
    try {
      const { blob } = await prepareImage(file);
      const imageId = putImage(blob);
      getImage(imageId).saved.catch(onSaveError);
      const slots = [...item.slots];
      slots[target.index] = imageId;
      // ảnh mới → về vị trí / độ phóng mặc định
      const views = item.views ? item.views.map((v, i) => (i === target.index ? null : v)) : undefined;
      commit(() => updateItem(item.id, { slots, ...(views ? { views } : {}) }));
    } catch {
      toast(t('toast.imgError'), 'error');
    }
  });

  // ---------- Chữ ----------
  /** Gõ liên tục vào cùng một vật → chỉ ghi lịch sử 1 lần. */
  function recordLiveEdit(id) {
    if (liveEditFor === id) return;
    record(snapshot());
    liveEditFor = id;
  }

  /** Nút font/màu sáng theo kiểu đang dùng; ô nhập chữ hiện đúng font đó. */
  function showTextStyle(style) {
    root.querySelectorAll('[data-chips=font] .chip').forEach((c) => c.classList.toggle('on', c.dataset.value === style.font));
    root.querySelectorAll('.swatches [data-color]').forEach((sw) => sw.classList.toggle('on', sw.dataset.color === style.color));
    root.querySelectorAll('[data-chips=curve] .chip').forEach((c) => c.classList.toggle('on', c.dataset.value === (style.curve || 'none')));
    // thanh mức độ uốn: chỉ với Cong lên / Cong xuống / Lượn sóng
    $('#bendRow').hidden = !BENDABLE.includes(style.curve);
    $('#bendRange').value = String(style.bend ?? BEND_DEFAULT);
    // màu tự chọn (không có trong bảng màu) → ô "tự chọn" sáng lên và mang màu đó
    const custom = $('.swatch.custom');
    const isCustom = !TEXT_COLORS.includes(style.color);
    custom.classList.toggle('on', isCustom);
    if (isCustom) {
      custom.style.setProperty('--c', style.color);
      colorPick.value = style.color;
    } else custom.style.removeProperty('--c');
    showHex(colorHex, style.color);
    const f = FONTS[style.font] || FONTS.hand;
    textInput.style.fontFamily = `"${f.family}", sans-serif`;
    textInput.style.fontWeight = String(f.weight);
  }

  function syncTextPanel() {
    const item = selectedItem();
    const id = item?.type === 'text' ? item.id : null;
    if (id === textSyncedId) return;
    textSyncedId = id;
    const style = id ? item : textStyle;
    textInput.value = id ? item.text : '';
    $('#textTitle').textContent = t(id ? 'panel.text.editTitle' : 'panel.text.title');
    $('#addTextBtn').innerHTML = `${icon('plus', { size: 18 })}${t(id ? 'panel.text.addNew' : 'panel.text.add')}`;
    showTextStyle(style);
  }


  // Ô tự chọn màu: kéo chọn màu → chữ đổi màu ngay (cả lần kéo chỉ ghi lịch sử 1 lần)
  function applyTextColor(color) {
    const item = selectedItem();
    if (item?.type === 'text') {
      recordLiveEdit(item.id);
      updateItem(item.id, { color });
      canvas.render();
      refresh();
    } else textStyle.color = color;
    showTextStyle(item?.type === 'text' ? selectedItem() : textStyle);
  }
  colorPick.addEventListener('input', () => applyTextColor(colorPick.value.toLowerCase()));
  // Ô gõ mã màu (#RRGGBB) cạnh ô ＋
  bindHexInput(colorHex, applyTextColor, () => {
    const item = selectedItem();
    return (item?.type === 'text' ? item : textStyle).color;
  });

  textInput.addEventListener('input', () => {
    const item = selectedItem();
    if (item?.type !== 'text') return; // chưa chọn chữ → chỉ là nội dung cho chữ mới
    recordLiveEdit(item.id);
    updateItem(item.id, { text: textInput.value || ' ' });
    canvas.render();
    refresh();
  });

  function setTextStyle(patch) {
    const item = selectedItem();
    if (item?.type === 'text') {
      commit(() => updateItem(item.id, patch));
    } else {
      Object.assign(textStyle, patch);
    }
    const style = item?.type === 'text' ? item : textStyle;
    showTextStyle(style);
  }

  // Kéo thanh mức độ uốn: vẽ lại ngay, cả lần kéo chỉ ghi 1 bước hoàn tác
  $('#bendRange').addEventListener('input', (e) => {
    const v = Number(e.target.value);
    const bend = v === BEND_DEFAULT ? undefined : v;
    const item = selectedItem();
    if (item?.type !== 'text') {
      textStyle.bend = bend;
      return;
    }
    recordLiveEdit(item.id);
    updateItem(item.id, { bend });
    canvas.render();
    refresh();
  });

  function addText() {
    const sel = selectedItem();
    // Đang sửa một chữ → nút này tạo chữ MỚI với nội dung mặc định
    const text = (sel?.type === 'text' ? '' : textInput.value.trim()) || t('text.default');
    const style = sel?.type === 'text' ? { font: sel.font, color: sel.color, curve: sel.curve || 'none', bend: sel.bend } : textStyle;
    addAndSelect({ id: newId('i'), type: 'text', text, ...style, scale: 1, ...spawnPoint() });
  }

  /** Câu có sẵn: đang chọn chữ → thay nội dung; chưa chọn → thêm chữ mới với câu đó. */
  function addQuote(key) {
    const [lang, i] = key.split(':');
    const text = QUOTES[lang]?.[Number(i)];
    if (!text) return;
    const sel = selectedItem();
    textInput.value = text;
    if (sel?.type === 'text') return commit(() => updateItem(sel.id, { text }));
    addAndSelect({ id: newId('i'), type: 'text', text, ...textStyle, scale: 1, ...spawnPoint() });
  }

  // ---------- Thẻ mục tiêu ----------

  /** Dữ liệu đang soạn: thẻ đang chọn, hoặc bản nháp cho thẻ mới. */
  function goalSource() {
    const item = selectedItem();
    return item?.type === 'goal' ? item : goalDraft;
  }

  function drawGoalRows() {
    const src = goalSource();
    goalRowsEl.innerHTML = src.checklist
      .map(
        (r, i) => `<div class="goal-row" data-row="${i}">
          <input type="checkbox" class="goal-check" ${r.done ? 'checked' : ''} aria-label="${esc(t('panel.goal.doneLabel'))}">
          <input type="text" class="field goal-row-input" maxlength="120" value="${esc(r.text)}" placeholder="${esc(t('panel.goal.rowPh'))}">
          <button type="button" class="icon-btn small" data-action="goal-del-row" aria-label="${esc(t('sel.delete'))}">${icon('close', { size: 16 })}</button>
        </div>`,
      )
      .join('');
    root.querySelector('[data-action=goal-add-row]').disabled = src.checklist.length >= MAX_GOAL_ROWS;
    root.querySelector('[data-goal-font=title]').value = src.titleFont || GOAL_FONT_DEFAULT.title;
    root.querySelector('[data-goal-font=row]').value = src.rowFont || GOAL_FONT_DEFAULT.row;
    const cur = src.icon || 'target';
    root.querySelectorAll('[data-goal-icon]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.goalIcon === cur)));
  }

  function syncGoalPanel() {
    const item = selectedItem();
    const id = item?.type === 'goal' ? item.id : null;
    if (id === goalSyncedId) return;
    goalSyncedId = id;
    goalName.value = goalSource().title;
    $('#goalHeading').textContent = t(id ? 'panel.goal.editTitle' : 'panel.goal.title');
    $('#addGoalBtn').innerHTML = `${icon('plus', { size: 18 })}${t(id ? 'panel.goal.addNew' : 'panel.goal.add')}`;
    drawGoalRows();
  }

  /** Sửa thẻ: thẻ đang chọn → ghi lịch sử + vẽ lại; bản nháp → chỉ đổi nháp. */
  function changeGoal(mutate, { live = false, redrawRows = false } = {}) {
    const item = selectedItem();
    if (item?.type === 'goal') {
      if (live) recordLiveEdit(item.id);
      else {
        record(snapshot());
        liveEditFor = null;
      }
      const next = { title: item.title, icon: item.icon, titleFont: item.titleFont, rowFont: item.rowFont, checklist: item.checklist.map((r) => ({ ...r })) };
      mutate(next);
      updateItem(item.id, next);
      canvas.render();
      refresh();
    } else {
      mutate(goalDraft);
    }
    if (redrawRows) drawGoalRows();
  }

  root.querySelector('#goalIcons').addEventListener('click', (e) => {
    const b = e.target.closest('[data-goal-icon]');
    if (b) changeGoal((g) => (g.icon = b.dataset.goalIcon), { redrawRows: true });
  });
  root.querySelectorAll('[data-goal-font]').forEach((sel) => sel.addEventListener('change', async () => {
    const k = sel.dataset.goalFont === 'title' ? 'titleFont' : 'rowFont';
    const v = sel.value === GOAL_FONT_DEFAULT[sel.dataset.goalFont] ? undefined : sel.value;
    await loadFont(sel.value); // tải font trước để thẻ vẽ đúng ngay lần đầu
    changeGoal((g) => (g[k] = v));
  }));
  goalName.addEventListener('input', () => changeGoal((g) => (g.title = goalName.value), { live: true }));
  goalRowsEl.addEventListener('input', (e) => {
    const row = e.target.closest('[data-row]');
    if (!row || !e.target.classList.contains('goal-row-input')) return;
    const i = Number(row.dataset.row);
    changeGoal((g) => (g.checklist[i].text = e.target.value), { live: true });
  });
  goalRowsEl.addEventListener('change', (e) => {
    if (!e.target.classList.contains('goal-check')) return;
    const i = Number(e.target.closest('[data-row]').dataset.row);
    changeGoal((g) => (g.checklist[i].done = e.target.checked));
  });

  function addGoal() {
    const sel = selectedItem();
    // Đang sửa một thẻ → nút này tạo thẻ MỚI trống
    const src = sel?.type === 'goal' ? newGoalDraft() : goalDraft;
    const checklist = src.checklist.filter((r) => r.text.trim()).map((r) => ({ text: r.text.trim(), done: r.done }));
    addAndSelect({
      id: newId('i'), type: 'goal', title: src.title.trim(), checklist,
      ...(src.icon && src.icon !== 'target' ? { icon: src.icon } : {}),
      ...(src.titleFont ? { titleFont: src.titleFont } : {}),
      ...(src.rowFont ? { rowFont: src.rowFont } : {}),
      scale: 1, ...spawnPoint(), rotation: Math.round((Math.random() - 0.5) * 6),
    });
    goalDraft = newGoalDraft();
    goalSyncedId = undefined;
    syncGoalPanel();
  }

  function openEditorFor(item) {
    if (item?.type === 'text') {
      setPanel('text');
      if (isDesktop()) textInput.focus();
    } else if (item?.type === 'goal') {
      setPanel('goal');
      if (isDesktop()) goalName.focus();
    } else if (item?.type === 'calendar' || item?.type === 'clock') {
      setPanel('cal');
    } else if (item?.type === 'photo' && item.frame === 'cutout') {
      if (item.cutout?.orig) cutoutPhoto(item, { again: true }); // chạm 2 lần vào nhân vật đã tách → sửa tách nền
    } else if (item?.type === 'photo') {
      openNoteDialog(item);
    }
  }

  // ---------- Ghi chú mặt sau ảnh ----------
  const noteDialog = $('#noteDialog');
  let noteFor = null;
  function openNoteDialog(item) {
    noteFor = item.id;
    $('#noteText').value = item.back?.note || '';
    $('#noteDate').value = item.back?.date || '';
    noteDialog.showModal();
  }
  noteDialog.addEventListener('close', () => {
    const item = noteFor && findItem(noteFor);
    if (noteDialog.returnValue === 'save' && item) {
      const back = { note: $('#noteText').value.trim().slice(0, 500), date: $('#noteDate').value };
      if (back.note !== (item.back?.note || '') || back.date !== (item.back?.date || '')) {
        commit(() => updateItem(item.id, { back }));
        toast(t('note.saved'));
      }
    }
    noteFor = null;
  });

  // ---------- Dòng "to / from" trên khung lá thư ----------
  const namesDialog = $('#namesDialog');
  let namesFor = null;
  function openNamesDialog(item) {
    namesFor = item.id;
    $('#namesTo').value = item.names?.to || '';
    $('#namesFrom').value = item.names?.from || '';
    namesDialog.showModal();
  }
  namesDialog.addEventListener('close', () => {
    const item = namesFor && findItem(namesFor);
    namesFor = null;
    if (namesDialog.returnValue !== 'save' || !item) return;
    const clean = (v) => v.replace(/\s+/g, ' ').trim().slice(0, 24);
    const to = clean($('#namesTo').value);
    const from = clean($('#namesFrom').value);
    if (to === (item.names?.to || '') && from === (item.names?.from || '')) return;
    commit(() => updateItem(item.id, { names: to || from ? { to, from } : undefined }));
  });

  // ---------- Đổi kiểu bảng / viền / nền ngay trên bảng đang làm ----------
  // Vật trang trí giữ nguyên toạ độ; chỉ vẽ lại nền / khung / rèm / nắng trên bảng đang mở (xem ngay)
  const lookPanel = root.querySelector('[data-panel="look"]');
  fillDrapePreviews(lookPanel, board); // ảnh minh họa rèm cho ngăn vẽ sẵn lúc mở màn hình
  function drawLookPanel() {
    const scroll = sheet.scrollTop;
    lookPanel.innerHTML = `<h3>${t('panel.look.title')}</h3>${lookPanelHtml(board, sunEditing)}`;
    sheet.scrollTop = scroll;
    fillDrapePreviews(lookPanel, board);
  }
  /** Áp diện mạo mới lên bảng đang mở (không dựng lại màn hình). */
  function showLook() {
    if (sunEditing && !board.sunlight) setSunEditing(false);
    canvas.restyle(board);
    drawLookPanel();
    refresh();
  }
  /** Chế độ dời / phóng bóng nắng trực tiếp trên bảng. */
  let sunEditing = false;
  function setSunEditing(on) {
    sunEditing = on;
    root.classList.toggle('sun-editing', on);
    canvas.setSunEdit(on, {
      get: () => ({ sunX: board.sunX, sunY: board.sunY, sunScale: board.sunScale }),
      commit: (v) => applyLook({ sunX: v.sunX, sunY: v.sunY, sunScale: v.sunScale === 1 ? 0 : v.sunScale }),
    });
  }
  function applyLook(patch) {
    const cur = lookOf(board);
    const next = { ...cur, ...patch };
    if (next.background === 'plain' && !next.bgColor) next.bgColor = DEFAULT_BG_COLOR;
    if (next.background === 'check-pastel' && !next.checkColor) next.checkColor = DEFAULT_CHECK_COLOR;
    for (const k of Object.keys(next)) if (!next[k]) delete next[k];
    const keys = new Set([...Object.keys(cur), ...Object.keys(next)]);
    if ([...keys].every((k) => (next[k] || '') === (cur[k] || ''))) return;
    record(snapshot());
    liveEditFor = null;
    setLook(next);
    showLook();
  }
  // màu chọn tự do / gõ mã: áp dụng khi đóng bảng màu hoặc gõ xong (không vẽ lại liên tục khi đang kéo)
  lookPanel.addEventListener('change', (e) => {
    if (e.target.matches('[data-sun-scale]')) {
      const v = Number(e.target.value);
      return applyLook({ sunScale: Number.isFinite(v) && v !== 1 ? v : 0 });
    }
    const k = e.target.dataset.lookColor;
    if (!k) return;
    const c = parseHex(e.target.value);
    if (c) applyLook({ [k]: c });
    else if (e.target.classList.contains('hex-input')) e.target.value = (board[k] || '').toUpperCase();
  });

  // ---------- Ngăn kéo công cụ ----------
  function setPanel(name) {
    if (sunEditing && name !== 'look') setSunEditing(false);
    openPanel = name;
    sheet.classList.toggle('open', !!name);
    sheet.setAttribute('aria-hidden', String(!name));
    root.querySelectorAll('.panel').forEach((p) => (p.hidden = p.dataset.panel !== name));
    root.querySelectorAll('.tool').forEach((b) => {
      const on = b.dataset.tool === name;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', String(on));
    });
    requestAnimationFrame(placeMinibar);
  }

  /** Bỏ dấu tiếng Việt, chữ thường – để tìm "tra sua" ra "trà sữa". */
  const fold = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();
  const stickerBtn = (s) =>
    `<button type="button" class="deco" data-sticker="${esc(s.id)}" aria-label="${esc(s.id)}" title="${esc(s.tags)}"><img src="${s.thumb || s.url}" alt="" draggable="false" loading="lazy" decoding="async"></button>`;

  /** Mỗi từ (hoặc cụm 2 từ) người dùng gõ → các cách viết để tìm: chính nó + nghĩa tiếng Anh (từ điển VI_WORDS). */
  function searchGroups(q) {
    const w = q.split(/\s+/).filter(Boolean);
    const groups = [];
    for (let i = 0; i < w.length; i++) {
      const pair = i + 1 < w.length ? `${w[i]} ${w[i + 1]}` : '';
      if (pair && VI_WORDS[pair]) {
        groups.push({ raw: pair, en: VI_WORDS[pair].split(' ') });
        i++;
      } else groups.push({ raw: w[i], en: (VI_WORDS[w[i]] || '').split(' ').filter(Boolean) });
    }
    return groups;
  }
  // từ tiếng Anh dịch ra: khớp nguyên từ (hoặc thêm "s"), tránh "tea" khớp "tears"
  const matchGroup = (hay, g) => {
    const h = ` ${hay.replace(/[^a-z0-9]+/g, ' ')} `;
    // từ gõ vào: có trong từ điển → khớp nguyên từ ("cho" không khớp "chocolate"); chưa có → khớp đầu từ
    if (h.includes(g.en.length ? ` ${g.raw} ` : ` ${g.raw}`)) return true;
    return g.en.some((e) => {
      const w = e.replace(/_/g, ' '); // "bubble_tea" = cụm từ phải đi liền nhau
      return h.includes(` ${w} `) || h.includes(` ${w}s `) || h.includes(` ${w}es `);
    });
  };

  function drawDecoGrid() {
    const q = fold(($('#decoSearch')?.value || '').trim());
    const grid = $('#decoGrid');
    // Đang tìm: lọc theo từ khóa + tên chủ đề (cả tiếng Việt và tiếng Anh), trong chủ đề đang chọn
    if (q) {
      const groups = searchGroups(q);
      const hay = (s) => fold(`${s.tags} ${t(`cat.${s.cat}`)} ${CAT_EN[s.cat]}`);
      const list = STICKERS.filter((s) => (decoCat === 'all' || s.cat === decoCat) && groups.every((g) => matchGroup(hay(s), g)));
      grid.innerHTML = list.length
        ? `<div class="deco-grid">${list.map(stickerBtn).join('')}</div>`
        : `<p class="deco-empty">${t('deco.none')}</p>`;
      return;
    }
    // Không tìm: "Tất cả" → chia nhóm có tiêu đề; chọn 1 chủ đề → chỉ nhóm đó
    const cats = decoCat === 'all' ? STICKER_CATS : [decoCat];
    grid.innerHTML = cats
      .map((c) => `<p class="deco-head">${CAT_ICON[c]} ${t(`cat.${c}`)}</p><div class="deco-grid">${STICKERS.filter((s) => s.cat === c).map(stickerBtn).join('')}</div>`)
      .join('');
  }
  $('#decoSearch').addEventListener('input', drawDecoGrid);

  // ---------- Menu ⋯ ----------
  /** "Lần cuối: hôm nay / 3 ngày trước / Chưa sao lưu lần nào" – nhắc người dùng giữ bản sao. */
  function backupNote() {
    const last = Number(localStorage.getItem('cb-last-backup')) || 0;
    if (!last) return t('menu.backupNever');
    const days = Math.floor((Date.now() - last) / 86400000);
    return days < 1 ? t('menu.backupToday') : t('menu.backupDays').replace('{n}', days);
  }
  function toggleMenu(open = menu.hidden) {
    if (open) $('#lastBackupNote').textContent = backupNote();
    if (open) $('#menuLinks').hidden = !hasLinks(); // chỉ hiện khi máy này có link còn hạn
    menu.hidden = !open;
    $('[data-action=menu]').setAttribute('aria-expanded', String(open));
  }

  // ---------- Lưu ----------
  const savedEl = $('#saved');
  let savedTimer;
  const onSaved = () => {
    savedEl.innerHTML = `${icon('check', { size: 14, stroke: 2 })}${t('save.ok')}`;
    savedEl.classList.add('show');
    clearTimeout(savedTimer);
    savedTimer = setTimeout(() => savedEl.classList.remove('show'), 2000);
  };
  function onSaveError(err) {
    toast(isQuotaError(err?.detail ?? err) ? t('save.full') : t('save.error'), 'error');
  }
  window.addEventListener('cb:saved', onSaved);
  window.addEventListener('cb:save-error', onSaveError);

  // Nhắc sao lưu mỗi 7 ngày (khi bảng đã có kha khá đồ)
  if (!localStorage.getItem('cb-first-use')) localStorage.setItem('cb-first-use', String(Date.now()));
  const lastBackup = Math.max(Number(localStorage.getItem('cb-last-backup')) || 0, Number(localStorage.getItem('cb-first-use')));
  if (board.items.length >= 3 && Date.now() - lastBackup > WEEK) setTimeout(() => toast(t('backup.remind')), 800);

  // ---------- Sự kiện ----------
  root.onclick = (e) => {
    if (!e.target.closest('#menu, [data-action=menu]')) toggleMenu(false);

    const tool = e.target.closest('.tool');
    if (tool) {
      const next = openPanel === tool.dataset.tool ? null : tool.dataset.tool;
      if (next === 'tpl') drawTemplateThumbs($('#tplHost'), board.ratio);
      return setPanel(next);
    }

    const tpl = e.target.closest('[data-template]');
    if (tpl) {
      const id = tpl.dataset.template;
      (async () => {
        if (board.items.length && !(await confirmDialog({ title: t('confirm.tplTitle'), message: t('tpl.replaceConfirm'), confirmText: t('confirm.tplApply') }))) return;
        // đổi mẫu ngay trên bảng đang mở; ghi lịch sử → bấm ↶ là quay lại bảng cũ
        const nb = templateBoard(getTemplate(id), board.ratio, boardPhotos(board));
        record(snapshot());
        liveEditFor = null;
        canvas.select(null);
        // rèm và bóng nắng: luôn theo mẫu mới – mẫu không có thì tắt (không giữ của bảng cũ),
        // vị trí / cỡ bóng đã chỉnh cũng bỏ (bố cục mẫu được canh theo rèm, nắng của chính nó)
        reshapeBoard({
          ...nb,
          drape: nb.drape,
          drapeColor: nb.drapeColor,
          sunlight: nb.sunlight,
          sunTime: nb.sunlight ? nb.sunTime : undefined,
        }, nb.items);
        canvas.restyle(board);
        canvas.render();
        drawLookPanel();
        refresh();
        toast(t('tpl.addPhotoHint'));
      })();
      return;
    }

    const pinTint = e.target.closest('[data-pintint]');
    if (pinTint) {
      const item = selectedItem();
      const tint = pinTint.dataset.pintint || undefined;
      if (item?.type === 'sticker' && isTintable(item.assetId) && item.tint !== tint) {
        commit(() => updateItem(item.id, { tint }));
      }
      return;
    }
    // Câu có sẵn: đổi tab Tiếng Việt / English – chỉ hiện 1 danh sách cho dễ lướt
    const qLang = e.target.closest('[data-quote-lang]');
    if (qLang) {
      const l = qLang.dataset.quoteLang;
      root.querySelectorAll('[data-quote-lang]').forEach((b) => b.setAttribute('aria-selected', String(b === qLang)));
      root.querySelectorAll('[data-quote-list]').forEach((el) => (el.hidden = el.dataset.quoteList !== l));
      return;
    }
    const quote = e.target.closest('[data-quote]');
    if (quote) return addQuote(quote.dataset.quote);

    const bColor = e.target.closest('[data-boothcolor]');
    if (bColor) {
      boothColor = bColor.dataset.boothcolor;
      root.querySelectorAll('[data-boothcolor]').forEach((b) => b.classList.toggle('on', b === bColor));
      drawBoothThumbs(true);
      // Đang chọn 1 khung trơn → đổi màu luôn khung đó
      const item = selectedItem();
      if (item?.type === 'booth' && BOOTHS[item.template]?.plain && item.color !== boothColor) {
        commit(() => updateItem(item.id, { color: boothColor }));
      }
      return;
    }
    const boothPick = e.target.closest('[data-booth]');
    if (boothPick) return addBooth(boothPick.dataset.booth);

    const sticker = e.target.closest('[data-sticker]');
    if (sticker) return addSticker(sticker.dataset.sticker);

    const swatch = e.target.closest('[data-color]');
    if (swatch) return setTextStyle({ color: swatch.dataset.color });

    const chip = e.target.closest('.chip:not([data-action])');
    if (chip) {
      const group = chip.parentElement.dataset.chips;
      if (group === 'font') return setTextStyle({ font: chip.dataset.value });
      if (group === 'curve') return setTextStyle({ curve: chip.dataset.value });
      chip.parentElement.querySelectorAll('.chip').forEach((c) => c.classList.toggle('on', c === chip));
      if (group === 'frame') {
        photoFrame = chip.dataset.value;
        // Đang chọn 1 ảnh → đổi luôn khung ảnh đó (khung về kích thước mặc định)
        const item = selectedItem();
        if (item?.type === 'photo' && item.frame !== photoFrame) {
          commit(() => updateItem(item.id, { frame: photoFrame, box: undefined }));
        }
      }
      if (group === 'fontcat') {
        // lọc kiểu chữ theo nhóm
        const g = chip.dataset.value;
        root.querySelectorAll('[data-fgroup]').forEach((d) => (d.hidden = g !== 'all' && d.dataset.fgroup !== g));
        root.querySelector('.font-box').scrollTop = 0;
        // hàng vuốt ngang: đưa mục vừa chọn vào giữa hàng
        const row = chip.parentElement;
        const rr = row.getBoundingClientRect();
        const cr = chip.getBoundingClientRect();
        row.scrollLeft += cr.left - rr.left - (rr.width - cr.width) / 2;
      }
      if (group === 'boothcat') {
        // ngăn Photobooth: chỉ hiện khung của loại đang chọn (đỡ phải lướt hết danh sách)
        const g = chip.dataset.value;
        root.querySelectorAll('[data-bgroup]').forEach((d) => (d.hidden = d.dataset.bgroup !== g));
        const row = chip.parentElement;
        const rr = row.getBoundingClientRect();
        const cr = chip.getBoundingClientRect();
        row.scrollLeft += cr.left - rr.left - (rr.width - cr.width) / 2;
      }
      if (group === 'cat') {
        decoCat = chip.dataset.value;
        drawDecoGrid();
      }
      return;
    }

    const action = e.target.closest('[data-action]')?.dataset.action;
    const sel = canvas.getSelectedId();
    switch (action) {
      case 'back':
        return go('start');
      case 'undo':
        return doUndo();
      case 'redo':
        return doRedo();
      case 'front':
        return raiseSelected();
      case 'back-layer':
        return lowerSelected();
      case 'duplicate':
        return duplicateSelected();
      case 'over-drape': {
        const item = sel && findItem(sel);
        if (!item) return;
        const on = !item.overDrape;
        commit(() => updateItem(sel, { overDrape: on || undefined }));
        canvas.select(sel);
        toast(t(on ? 'sel.overDrapeToast' : 'sel.underDrapeToast'));
        return;
      }
      case 'lock':
        if (sel) {
          commit(() => updateItem(sel, { locked: true }));
          toast(t('sel.lockedToast'));
        }
        return;
      case 'unlock':
        if (sel) commit(() => updateItem(sel, { locked: undefined }));
        return;
      case 'frame': {
        const item = sel && findItem(sel);
        if (item?.type === 'photo') {
          // xoay vòng: Polaroid vuông → Polaroid vừa ảnh → Ảnh thường
          const next = FRAMES[(FRAMES.indexOf(item.frame) + 1) % FRAMES.length];
          commit(() => updateItem(sel, { frame: next, box: undefined }));
          syncFrameChips();
          toast(t(`frame.${next}`));
        }
        return;
      }
      case 'cutout': {
        const item = selectedItem();
        return item?.type === 'photo' && item.frame !== 'cutout' && cutoutPhoto(item);
      }
      case 'recut': {
        const item = selectedItem();
        return item?.frame === 'cutout' && item.cutout?.orig && cutoutPhoto(item, { again: true });
      }
      case 'uncut': {
        const item = selectedItem();
        return item?.frame === 'cutout' && uncutPhoto(item);
      }
      case 'pin-color':
        pinPopFor = pinPopFor === sel ? null : sel;
        return placeMinibar();
      case 'edit':
        return openEditorFor(selectedItem());
      case 'note': {
        const item = selectedItem();
        return item && openNoteDialog(item);
      }
      case 'names': {
        const item = selectedItem();
        return item?.type === 'booth' && BOOTHS[item.template]?.names && openNamesDialog(item);
      }
      case 'slot-edit': {
        // nút "Chỉnh ảnh": vào chế độ kéo / phóng to ảnh trong ô có ảnh đầu tiên (chạm 2 lần vào ảnh cũng vào được)
        const item = selectedItem();
        if (item?.type === 'photo') return canvas.startSlotEdit(item.id, null);
        const index = item?.type === 'booth' ? item.slots.findIndex(Boolean) : -1;
        if (index >= 0) canvas.startSlotEdit(item.id, index);
        return;
      }
      case 'slot': {
        // nút "Thêm ảnh": điền ô trống đầu tiên (hết ô trống → thay ô đầu)
        const item = selectedItem();
        if (item?.type === 'booth') pickSlotPhoto(item.id, Math.max(0, item.slots.indexOf(null)));
        return;
      }
      case 'add-goal':
        return addGoal();
      case 'goal-add-row':
        changeGoal((g) => g.checklist.push({ text: '', done: false }), { redrawRows: true });
        goalRowsEl.querySelector('.goal-row:last-child .goal-row-input')?.focus();
        return;
      case 'goal-del-row': {
        const i = Number(e.target.closest('[data-row]').dataset.row);
        changeGoal((g) => g.checklist.splice(i, 1), { redrawRows: true });
        return;
      }
      case 'view':
        return go('view');
      case 'export':
        canvas.select(null);
        return openExportDialog(board, { labels: boardLabels() });
      case 'add-text':
        return addText();
      case 'slot-zoom-in':
        return stepSlotZoom(1.2);
      case 'slot-zoom-out':
        return stepSlotZoom(1 / 1.2);
      case 'slot-replace': {
        const st = slotState;
        canvas.endSlotEdit();
        if (st) pickSlotPhoto(st.id, st.index);
        return;
      }
      case 'slot-done':
        return canvas.endSlotEdit();
      case 'zoom-in':
        return canvas.zoomBy(ZOOM_STEP);
      case 'zoom-out':
        return canvas.zoomBy(1 / ZOOM_STEP);
      case 'zoom-fit':
        return canvas.resetView();
      case 'delete':
        return deleteSelected();
      case 'menu':
        return toggleMenu();
      case 'backup':
        toggleMenu(false);
        downloadBackup(board).then(() => toast(t('backup.done')), () => toast(t('save.error'), 'error'));
        return;
      case 'share':
        toggleMenu(false);
        return shareBoard(board);
      case 'links':
        toggleMenu(false);
        return openLinksDialog();
      case 'restore':
        toggleMenu(false);
        return pickAndRestore(() => go('editor'));
      case 'lang': {
        const lang = e.target.closest('[data-lang]')?.dataset.lang;
        if (!lang || lang === getLang()) return;
        setLang(lang);
        return go('editor');
      }
      case 'new':
        return go('start');
      case 'look': {
        const b = e.target.closest('[data-look]');
        return applyLook({ [b.dataset.look]: b.dataset.v });
      }
      case 'sun-edit':
        setSunEditing(!sunEditing);
        return drawLookPanel();
      case 'sun-off':
        if (sunEditing) setSunEditing(false);
        applyLook({ sunlight: '' });
        return toast(t('sun.offDone'));
      case 'sun-reset':
        return applyLook({ sunX: 0, sunY: 0, sunScale: 1 });
      case 'ratio': {
        // Đổi cỡ bảng: dời vật theo tỉ lệ mặt bảng; lịch sử hoàn tác cũ không còn đúng → xóa
        const r = e.target.closest('[data-ratio]')?.dataset.ratio;
        if (!r || r === board.ratio) return;
        const items = convertItems(board, r);
        reshapeBoard({ ...board, ratio: r }, items);
        resetHistory();
        go('editor');
        toast(t('size.changed').replace('{size}', t(`ratio.${r}`)));
        return;
      }
      case 'credits':
        toggleMenu(false);
        return $('#creditsDialog').showModal();
      default:
    }
  };

  $('#fileInput').onchange = (e) => {
    const files = [...e.target.files];
    e.target.value = ''; // cho phép chọn lại cùng một ảnh
    if (files.length) addPhotos(files);
  };

  function deleteSelected() {
    const sel = canvas.getSelectedId();
    if (!sel) return;
    commit(() => removeItem(sel));
    canvas.select(null);
  }
  function applyHistory(snap) {
    if (!snap) return;
    const lookChanged = JSON.stringify(snap.look) !== JSON.stringify(lookOf(board));
    replaceItems(snap.items);
    if (lookChanged) {
      setLook(snap.look);
      canvas.restyle(board);
      drawLookPanel();
    }
    goalSyncedId = undefined;
    liveEditFor = null;
    textSyncedId = undefined; // nội dung chữ có thể đã đổi
    canvas.render();
    refresh();
  }
  const doUndo = () => applyHistory(undo(snapshot()));
  const doRedo = () => applyHistory(redo(snapshot()));

  const onKey = (e) => {
    if (e.target.closest?.('input, textarea, [contenteditable]')) return;
    const mod = e.ctrlKey || e.metaKey;
    if (mod && e.key.toLowerCase() === 'z' && !e.shiftKey) {
      e.preventDefault();
      doUndo();
    } else if (mod && (e.key.toLowerCase() === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey))) {
      e.preventDefault();
      doRedo();
    } else if (mod && e.key.toLowerCase() === 'd') {
      if (canvas.getSelectedId() && !selectedItem()?.locked) {
        e.preventDefault();
        duplicateSelected();
      }
    } else if (e.key === 'Delete' || e.key === 'Backspace') {
      if (canvas.getSelectedId() && !selectedItem()?.locked) {
        e.preventDefault();
        deleteSelected();
      }
    } else if (!mod && !e.altKey && (e.key === '+' || e.key === '=')) {
      e.preventDefault();
      canvas.zoomBy(ZOOM_STEP);
    } else if (!mod && !e.altKey && (e.key === '-' || e.key === '_')) {
      e.preventDefault();
      canvas.zoomBy(1 / ZOOM_STEP);
    } else if (!mod && !e.altKey && e.key === '0') {
      e.preventDefault();
      canvas.resetView();
    } else if (e.key === 'Escape') {
      toggleMenu(false);
      canvas.select(null);
    }
  };
  document.addEventListener('keydown', onKey);

  // Kéo-thả ảnh từ máy vào bảng, hoặc dán ảnh (Ctrl+V) → thêm ảnh như nút "Chọn ảnh"
  const imageFiles = (list) => [...(list || [])].filter((f) => f.type.startsWith('image/'));
  const hasFiles = (e) => [...(e.dataTransfer?.types || [])].includes('Files');
  wallwrap.dataset.drop = t('photo.drop');
  let dragDepth = 0;
  wallwrap.addEventListener('dragenter', (e) => {
    if (!hasFiles(e)) return;
    e.preventDefault();
    dragDepth++;
    wallwrap.classList.add('dropping');
  });
  wallwrap.addEventListener('dragover', (e) => {
    if (!hasFiles(e)) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
  });
  wallwrap.addEventListener('dragleave', () => {
    if (--dragDepth <= 0) {
      dragDepth = 0;
      wallwrap.classList.remove('dropping');
    }
  });
  wallwrap.addEventListener('drop', (e) => {
    if (!hasFiles(e)) return;
    e.preventDefault();
    dragDepth = 0;
    wallwrap.classList.remove('dropping');
    const files = imageFiles(e.dataTransfer.files);
    if (files.length) addPhotos(files);
    else toast(t('toast.imgError'), 'error');
  });
  const onPaste = (e) => {
    if (e.target.closest?.('input, textarea, [contenteditable]')) return;
    const files = imageFiles(e.clipboardData?.files);
    if (!files.length) return;
    e.preventDefault();
    addPhotos(files);
  };
  document.addEventListener('paste', onPaste);
  const onResize = () => placeMinibar();
  window.addEventListener('resize', onResize);

  syncZoombar();
  drawDecoGrid();
  drawBoothThumbs();
  preloadBoothDecos().then(() => drawBoothThumbs()); // vẽ lại khi hình trang trí đã tải
  setPanel(openPanel);
  syncTextPanel();
  syncGoalPanel();
  refresh();

  // Dọn dẹp khi rời màn hình
  return () => {
    document.removeEventListener('keydown', onKey);
    document.removeEventListener('paste', onPaste);
    window.removeEventListener('resize', onResize);
    window.removeEventListener('cb:saved', onSaved);
    window.removeEventListener('cb:save-error', onSaveError);
    clearTimeout(savedTimer);
    toolbarRO.disconnect();
    canvas.destroy();
  };
}

// Ảnh minh họa từng kiểu rèm / mái: vẽ bảng ngang (dễ thấy rèm 2 bên) với nền / viền đang dùng.
// Lưu sẵn theo diện mạo → mở lại ngăn hay đổi rèm không phải vẽ lại.
const drapePreviewCache = new Map();
function drapePreview(board, drape) {
  const look = { ...lookOf(board), ratio: 'desktop', drape: drape || undefined, sunlight: undefined, items: [] };
  const key = JSON.stringify(look);
  if (!drapePreviewCache.has(key)) {
    if (drapePreviewCache.size > 40) drapePreviewCache.clear();
    drapePreviewCache.set(key, renderBoardCanvas(look, { w: 240, h: 240 }, { preview: true }).then((c) => {
      const url = c.toDataURL('image/png');
      c.width = c.height = 0;
      return url;
    }));
  }
  return drapePreviewCache.get(key);
}
function fillDrapePreviews(root, board) {
  root.querySelectorAll('[data-drape-pv]').forEach((el) => {
    drapePreview(board, el.dataset.drapePv).then(
      (url) => {
        if (el.isConnected) el.innerHTML = `<img src="${url}" alt="" draggable="false">`;
      },
      () => {}, // vẽ lỗi → để ô trống
    );
  });
}

/** Ngăn "Nền": kiểu bảng, màu viền khung, nền xung quanh (+ màu), rèm & mái, bóng nắng. */
function lookPanelHtml(board, sunEditing = false) {
  const opts = (key, list, prefix) => `
    <div class="opts" style="--n:${list.length}">
      ${list.map((v) => `<button type="button" class="opt${board[key] === v ? ' on' : ''}" data-action="look" data-look="${key}" data-v="${v}" aria-pressed="${board[key] === v}">
        <span class="pv pv-${prefix}-${v}"${key === 'background' && v === 'plain' ? ` style="background:${board.bgColor || DEFAULT_BG_COLOR}"` : ''}${key === 'background' && v === 'check-pastel' ? ` style="background:${checkPreviewCss(board.checkColor || DEFAULT_CHECK_COLOR)}"` : ''}${key === 'boardStyle' && board.frameColor ? ` style="border-color:${board.frameColor}"` : ''}></span>${t(`${prefix}.${v}`)}
      </button>`).join('')}
    </div>`;
  const swatches = (key, list, current, withDefault) => `
    <div class="swatches">
      ${withDefault ? `<button type="button" class="swatch frame-default${current ? '' : ' on'}" data-action="look" data-look="${key}" data-v="" title="${t('start.frameDefault')}" aria-label="${t('start.frameDefault')}"></button>` : ''}
      ${list.map((c) => `<button type="button" class="swatch${c === current ? ' on' : ''}" style="--c:${c}" data-action="look" data-look="${key}" data-v="${c}" aria-label="${c}"></button>`).join('')}
      ${colorMoreHtml({ on: !!current && !list.includes(current), color: current, label: t('panel.text.customColor'), pickLabel: t('color.pick'),
        picker: `<input type="color" data-look-color="${key}" value="${current || list[0]}" aria-label="${t('panel.text.customColor')}">`,
        hex: `<input type="text" class="hex-input" data-look-color="${key}" value="${(current || '').toUpperCase()}" maxlength="7" spellcheck="false" autocomplete="off" placeholder="#RRGGBB" aria-label="${t('color.hex')}" title="${t('color.hex')}">` })}
    </div>`;
  return `
    <p class="panel-label">${t('start.step.board')}</p>
    ${opts('boardStyle', BOARD_STYLES, 'board')}
    <p class="panel-label">${t('start.frameColor')}</p>
    ${swatches('frameColor', FRAME_COLORS, board.frameColor || '', true)}
    <p class="panel-label">${t('start.step.bg')}</p>
    ${opts('background', BACKGROUNDS, 'bg')}
    ${board.background === 'plain' ? `<p class="panel-label">${t('start.bgColor')}</p>${swatches('bgColor', BG_COLORS, board.bgColor || DEFAULT_BG_COLOR, false)}` : ''}
    ${board.background === 'check-pastel' ? `<p class="panel-label">${t('start.checkColor')}</p>${swatches('checkColor', CHECK_COLORS, board.checkColor || DEFAULT_CHECK_COLOR, false)}` : ''}
    <p class="panel-label">${t('menu.secDrape')}</p>
    <div class="opts drape-opts">
      ${['', ...DRAPE_STYLES].map((v) => `<button type="button" class="opt${(board.drape || '') === v ? ' on' : ''}" data-action="look" data-look="drape" data-v="${v}" aria-pressed="${(board.drape || '') === v}">
        <span class="pv pv-drape" data-drape-pv="${v}"></span>${t(`drape.${v || 'off'}`)}
      </button>`).join('')}
    </div>
    ${drapeHasColor(board.drape) ? `<p class="panel-label">${t('drape.color')}</p>${swatches('drapeColor', DRAPE_COLORS, drapeColorOf(board), false)}` : ''}
    <p class="panel-label">${t('menu.secSun')}</p>
    <div class="chips look-chips">
      ${['', ...SUNLIGHT_STYLES].map((v) => `<button type="button" class="chip${(board.sunlight || '') === v ? ' on' : ''}" data-action="look" data-look="sunlight" data-v="${v}" aria-pressed="${(board.sunlight || '') === v}"${v ? '' : ` title="${t('sun.off')}" aria-label="${t('sun.off')}"`}>${v ? t(`sun.${v}`) : icon('off', { size: 18 })}</button>`).join('')}
    </div>
    ${board.sunlight ? `<p class="panel-label">${t('sunTime.label')}</p>
    <div class="chips look-chips">
      ${['', ...SUN_TIMES].map((v) => `<button type="button" class="chip${(board.sunTime || '') === v ? ' on' : ''}" data-action="look" data-look="sunTime" data-v="${v}" aria-pressed="${(board.sunTime || '') === v}">${t(`sunTime.${v || 'afternoon'}`)}</button>`).join('')}
    </div>
    <p class="panel-label">${t('sunPos.label')}</p>
    <div class="sun-pos">
      <button type="button" class="chip sun-move${sunEditing ? ' on' : ''}" data-action="sun-edit" aria-pressed="${sunEditing}">${icon('move', { size: 16 })}${t(sunEditing ? 'sunPos.done' : 'sunPos.move')}</button>
      <button type="button" class="chip" data-action="sun-reset"${board.sunX || board.sunY || board.sunScale ? '' : ' disabled'}>${icon('reset', { size: 16 })}${t('sunPos.reset')}</button>
    </div>
    ${sunEditing ? `<p class="panel-hint sun-hint">${t('sunPos.hint')}</p>` : ''}
    <label class="sun-size"><span>${t('sunPos.size')}</span>
      <input type="range" data-sun-scale min="${SUN_SCALE_MIN}" max="${SUN_SCALE_MAX}" step="0.05" value="${board.sunScale || 1}" aria-label="${t('sunPos.size')}">
    </label>` : ''}
    <p class="panel-hint">${t('panel.look.hint')}</p>`;
}
