// Màn Trang trí (UI_DESIGN.md mục 3.2).
// Ngày 2: ảnh, đồ trang trí; kéo / xoay / phóng to; lên trên, đổi khung, xóa; hoàn tác / làm lại.
// Ngày 3: chữ; báo "Đã lưu"; menu ⋯ (sao lưu, khôi phục, ngôn ngữ, bảng mới, nguồn hình ảnh).
import { t, getLang, setLang } from '../i18n/index.js';
import {
  getBoard, findItem, addItem, updateItem, removeItem, bringToFront, replaceItems, newId,
} from '../store/boardState.js';
import { record, undo, redo, canUndo, canRedo } from '../store/history.js';
import { putImage, getImage } from '../store/images.js';
import { isQuotaError } from '../store/db.js';
import { downloadBackup } from '../store/backup.js';
import { compressImage } from '../utils/image.js';
import { createEditorCanvas } from '../board/editorCanvas.js';
import { STICKERS, STICKER_CATS } from '../board/stickers.js';
import { FONTS, TEXT_COLORS } from '../board/items.js';
import { toast } from '../ui/toast.js';
import { pickAndRestore } from '../ui/restore.js';

const TOOLS = [
  ['photo', '🖼️'],
  ['deco', '🎀'],
  ['text', '🔤'],
  ['goal', '🎯'],
];
const WEEK = 7 * 24 * 3600 * 1000;

const isDesktop = () => window.matchMedia('(min-width: 768px)').matches;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export function renderEditor(root, { go }) {
  const board = getBoard();
  if (!board) return go('start');

  let openPanel = isDesktop() ? 'deco' : null;
  let photoFrame = 'polaroid'; // khung cho ảnh mới
  let decoCat = 'all';
  const textStyle = { font: 'hand', color: TEXT_COLORS[0] }; // kiểu cho chữ mới
  let textSyncedId; // vật chữ đang hiện trong ô nhập
  let typingRecorded = false; // gõ liên tục chỉ tính 1 bước hoàn tác

  root.innerHTML = `
    <section class="screen editor">
      <header class="topbar">
        <button type="button" class="icon-btn" data-action="back" title="${t('editor.back')}" aria-label="${t('editor.back')}">←</button>
        <button type="button" class="icon-btn" data-action="undo" title="${t('editor.undo')} (Ctrl+Z)" aria-label="${t('editor.undo')}">↶</button>
        <button type="button" class="icon-btn" data-action="redo" title="${t('editor.redo')} (Ctrl+Y)" aria-label="${t('editor.redo')}">↷</button>
        <span class="title"><span class="tt">${t('editor.title')}</span><span class="saved" id="saved" aria-live="polite"></span></span>
        <div class="mode" role="group">
          <button type="button" class="on">${t('editor.mode.edit')}</button>
          <button type="button" disabled title="${t('editor.soon')}">${t('editor.mode.view')}</button>
        </div>
        <button type="button" class="icon-btn" title="${t('editor.export')}" aria-label="${t('editor.export')}" disabled>⬇</button>
        <button type="button" class="icon-btn" data-action="menu" title="${t('editor.menu')}" aria-label="${t('editor.menu')}" aria-haspopup="true" aria-expanded="false">⋯</button>
        <div class="menu" id="menu" role="menu" hidden>
          <button type="button" role="menuitem" data-action="backup">💾 ${t('menu.backup')}</button>
          <button type="button" role="menuitem" data-action="restore">📂 ${t('menu.restore')}</button>
          <button type="button" role="menuitem" data-action="lang">🌐 ${t('menu.lang')}</button>
          <button type="button" role="menuitem" data-action="new">🆕 ${t('menu.new')}</button>
          <button type="button" role="menuitem" data-action="credits">📜 ${t('menu.credits')}</button>
        </div>
      </header>
      <div class="editor-body">
        <div class="wallwrap" id="wallwrap">
          <div class="stage-host" id="stageHost"></div>
          <div class="empty-hint" id="emptyHint">${t('editor.empty')}</div>
          <div class="minibar" id="minibar" hidden>
            <button type="button" data-action="front">⬆ ${t('sel.front')}</button>
            <button type="button" data-action="frame" data-only="photo">🖼 ${t('sel.frame')}</button>
            <button type="button" data-action="edit" data-only="text">✏️ ${t('sel.edit')}</button>
            <button type="button" data-action="delete">🗑 ${t('sel.delete')}</button>
          </div>
        </div>
        <aside class="sheet" id="sheet" aria-hidden="true">
          <div class="grip"></div>
          <section class="panel" data-panel="photo">
            <h3>${t('panel.photo.title')}</h3>
            <label class="upload" id="uploadLabel">
              <input type="file" accept="image/*" multiple hidden id="fileInput">
              <span class="upload-main">📷 ${t('panel.photo.pick')}</span>
              <span class="upload-sub">${t('panel.photo.privacy')}</span>
            </label>
            <p class="panel-label">${t('panel.photo.frame')}</p>
            <div class="chips" data-chips="frame">
              <button type="button" class="chip on" data-value="polaroid">${t('frame.polaroid')}</button>
              <button type="button" class="chip" data-value="plain">${t('frame.plain')}</button>
            </div>
          </section>
          <section class="panel" data-panel="deco">
            <h3>${t('panel.deco.title')}</h3>
            <div class="chips" data-chips="cat">
              ${['all', ...STICKER_CATS]
                .map((c) => `<button type="button" class="chip${c === 'all' ? ' on' : ''}" data-value="${c}">${t(`cat.${c}`)}</button>`)
                .join('')}
            </div>
            <div class="deco-grid" id="decoGrid"></div>
          </section>
          <section class="panel" data-panel="text">
            <h3 id="textTitle">${t('panel.text.title')}</h3>
            <textarea id="textInput" class="text-input" rows="2" maxlength="300" placeholder="${t('text.placeholder')}"></textarea>
            <p class="panel-label">${t('panel.text.font')}</p>
            <div class="chips" data-chips="font">
              ${Object.keys(FONTS)
                .map((f) => `<button type="button" class="chip font-${f}" data-value="${f}">${t(`font.${f}`)}</button>`)
                .join('')}
            </div>
            <p class="panel-label">${t('panel.text.color')}</p>
            <div class="swatches">
              ${TEXT_COLORS.map((c) => `<button type="button" class="swatch" data-color="${c}" style="--c:${c}" aria-label="${c}"></button>`).join('')}
            </div>
            <button type="button" class="btn primary wide" data-action="add-text" id="addTextBtn">＋ ${t('panel.text.add')}</button>
          </section>
          <section class="panel" data-panel="goal"><h3>${t('tool.goal')}</h3><p class="soon">${t('panel.soon')}</p></section>
        </aside>
        <nav class="toolbar">
          ${TOOLS.map(
            ([k, ic]) => `<button type="button" class="tool" data-tool="${k}" aria-pressed="false"><span class="ic">${ic}</span>${t(`tool.${k}`)}</button>`,
          ).join('')}
        </nav>
      </div>
      <dialog class="dialog" id="creditsDialog">
        <h3>${t('menu.credits')}</h3>
        <p>${t('credits.body')}</p>
        <ul>
          <li>Quicksand – Andrew Paglinawan (SIL OFL 1.1)</li>
          <li>Patrick Hand – Patrick Wagesreiter (SIL OFL 1.1)</li>
          <li>${t('credits.own')}</li>
          <li>Konva.js, idb-keyval, canvas-confetti (MIT)</li>
        </ul>
        <form method="dialog"><button class="btn primary">${t('dialog.close')}</button></form>
      </dialog>
    </section>`;

  const $ = (sel) => root.querySelector(sel);
  const wallwrap = $('#wallwrap');
  const minibar = $('#minibar');
  const sheet = $('#sheet');
  const menu = $('#menu');
  const textInput = $('#textInput');

  // ---------- Bảng ----------
  // Khai báo trước: bảng gọi lại onSelect ngay trong lúc đang được tạo
  let canvas = null;
  canvas = createEditorCanvas($('#stageHost'), board, {
    onSelect: () => {
      placeMinibar();
      syncTextPanel();
    },
    onMove: () => placeMinibar(),
    onChange: (id, patch) => commit(() => updateItem(id, patch), { rerender: false }),
    onEdit: (id) => {
      if (findItem(id)?.type === 'text') openTextEditor();
    },
  });

  /** Mọi thay đổi đi qua đây để ghi lịch sử hoàn tác. */
  function commit(fn, { rerender = true } = {}) {
    record(board.items);
    fn();
    if (rerender) canvas.render();
    refresh();
  }

  function refresh() {
    $('[data-action=undo]').disabled = !canUndo();
    $('[data-action=redo]').disabled = !canRedo();
    $('#emptyHint').hidden = board.items.length > 0;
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
    const rect = canvas.getSelectedId() && canvas.getSelectedScreenRect();
    if (!rect) {
      minibar.hidden = true;
      return;
    }
    const type = selectedItem()?.type;
    minibar.querySelectorAll('[data-only]').forEach((b) => (b.hidden = b.dataset.only !== type));
    minibar.hidden = false;
    const wrap = wallwrap.getBoundingClientRect();
    const mw = minibar.offsetWidth;
    const mh = minibar.offsetHeight;
    let left = rect.left - wrap.left + rect.width / 2 - mw / 2;
    let top = rect.top - wrap.top - mh - 46; // chừa chỗ cho nút xoay
    if (top < 6) top = rect.top - wrap.top + rect.height + 12; // không đủ chỗ phía trên → đặt phía dưới
    left = Math.max(6, Math.min(wrap.width - mw - 6, left));
    top = Math.max(6, Math.min(wrap.height - mh - 6, top));
    minibar.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`;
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

  function addAndSelect(item) {
    commit(() => addItem(item));
    canvas.select(item.id);
    if (!isDesktop()) setPanel(null); // điện thoại: đóng ngăn kéo để thấy vật vừa thêm
  }

  function addSticker(assetId) {
    addAndSelect({ id: newId('i'), type: 'sticker', assetId, scale: 1, ...spawnPoint() });
  }

  async function addPhotos(files) {
    const label = $('#uploadLabel');
    label.classList.add('busy');
    label.querySelector('.upload-main').textContent = `⏳ ${t('panel.photo.busy')}`;
    let failed = 0;
    for (const file of files) {
      try {
        const { blob, width, height } = await compressImage(file);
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
    label.querySelector('.upload-main').textContent = `📷 ${t('panel.photo.pick')}`;
    if (failed) toast(t('toast.imgError'), 'error');
  }

  // ---------- Chữ ----------
  function syncTextPanel() {
    const item = selectedItem();
    const id = item?.type === 'text' ? item.id : null;
    if (id === textSyncedId) return;
    textSyncedId = id;
    typingRecorded = false;
    const style = id ? item : textStyle;
    textInput.value = id ? item.text : '';
    $('#textTitle').textContent = t(id ? 'panel.text.editTitle' : 'panel.text.title');
    $('#addTextBtn').textContent = `＋ ${t(id ? 'panel.text.addNew' : 'panel.text.add')}`;
    root.querySelectorAll('[data-chips=font] .chip').forEach((c) => c.classList.toggle('on', c.dataset.value === style.font));
    root.querySelectorAll('.swatch').forEach((s) => s.classList.toggle('on', s.dataset.color === style.color));
  }

  function openTextEditor() {
    setPanel('text');
    if (isDesktop()) textInput.focus();
  }

  textInput.addEventListener('input', () => {
    const item = selectedItem();
    if (item?.type !== 'text') return; // chưa chọn chữ → chỉ là nội dung cho chữ mới
    if (!typingRecorded) {
      record(board.items);
      typingRecorded = true;
    }
    updateItem(item.id, { text: textInput.value || ' ' });
    canvas.render();
    refresh();
  });

  function setTextStyle(patch) {
    const item = selectedItem();
    if (item?.type === 'text') {
      commit(() => updateItem(item.id, patch));
      typingRecorded = false;
    } else {
      Object.assign(textStyle, patch);
    }
    const style = item?.type === 'text' ? item : textStyle;
    root.querySelectorAll('[data-chips=font] .chip').forEach((c) => c.classList.toggle('on', c.dataset.value === style.font));
    root.querySelectorAll('.swatch').forEach((s) => s.classList.toggle('on', s.dataset.color === style.color));
  }

  function addText() {
    const sel = selectedItem();
    // Đang sửa một chữ → nút này tạo chữ MỚI với nội dung mặc định
    const text = (sel?.type === 'text' ? '' : textInput.value.trim()) || t('text.default');
    const style = sel?.type === 'text' ? { font: sel.font, color: sel.color } : textStyle;
    addAndSelect({ id: newId('i'), type: 'text', text, ...style, scale: 1, ...spawnPoint() });
  }

  // ---------- Ngăn kéo công cụ ----------
  function setPanel(name) {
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

  function drawDecoGrid() {
    const list = decoCat === 'all' ? STICKERS : STICKERS.filter((s) => s.cat === decoCat);
    $('#decoGrid').innerHTML = list
      .map((s) => `<button type="button" class="deco" data-sticker="${esc(s.id)}" aria-label="${esc(s.id)}"><img src="${s.url}" alt="" draggable="false"></button>`)
      .join('');
  }

  // ---------- Menu ⋯ ----------
  function toggleMenu(open = menu.hidden) {
    menu.hidden = !open;
    $('[data-action=menu]').setAttribute('aria-expanded', String(open));
  }

  // ---------- Lưu ----------
  const savedEl = $('#saved');
  let savedTimer;
  const onSaved = () => {
    savedEl.textContent = `✓ ${t('save.ok')}`;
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
    if (tool) return setPanel(openPanel === tool.dataset.tool ? null : tool.dataset.tool);

    const sticker = e.target.closest('[data-sticker]');
    if (sticker) return addSticker(sticker.dataset.sticker);

    const swatch = e.target.closest('[data-color]');
    if (swatch) return setTextStyle({ color: swatch.dataset.color });

    const chip = e.target.closest('.chip');
    if (chip) {
      const group = chip.parentElement.dataset.chips;
      if (group === 'font') return setTextStyle({ font: chip.dataset.value });
      chip.parentElement.querySelectorAll('.chip').forEach((c) => c.classList.toggle('on', c === chip));
      if (group === 'frame') photoFrame = chip.dataset.value;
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
        if (sel) commit(() => bringToFront(sel));
        return;
      case 'frame': {
        const item = sel && findItem(sel);
        if (item?.type === 'photo') {
          commit(() => updateItem(sel, { frame: item.frame === 'polaroid' ? 'plain' : 'polaroid' }));
        }
        return;
      }
      case 'edit':
        return openTextEditor();
      case 'add-text':
        return addText();
      case 'delete':
        return deleteSelected();
      case 'menu':
        return toggleMenu();
      case 'backup':
        toggleMenu(false);
        downloadBackup(board).then(() => toast(t('backup.done')), () => toast(t('save.error'), 'error'));
        return;
      case 'restore':
        toggleMenu(false);
        return pickAndRestore(() => go('editor'));
      case 'lang':
        setLang(getLang() === 'vi' ? 'en' : 'vi');
        return go('editor');
      case 'new':
        return go('start');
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
  function applyHistory(items) {
    if (!items) return;
    replaceItems(items);
    textSyncedId = undefined; // nội dung chữ có thể đã đổi
    canvas.render();
    refresh();
  }
  const doUndo = () => applyHistory(undo(board.items));
  const doRedo = () => applyHistory(redo(board.items));

  const onKey = (e) => {
    if (e.target.closest?.('input, textarea, [contenteditable]')) return;
    const mod = e.ctrlKey || e.metaKey;
    if (mod && e.key.toLowerCase() === 'z' && !e.shiftKey) {
      e.preventDefault();
      doUndo();
    } else if (mod && (e.key.toLowerCase() === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey))) {
      e.preventDefault();
      doRedo();
    } else if (e.key === 'Delete' || e.key === 'Backspace') {
      if (canvas.getSelectedId()) {
        e.preventDefault();
        deleteSelected();
      }
    } else if (e.key === 'Escape') {
      toggleMenu(false);
      canvas.select(null);
    }
  };
  document.addEventListener('keydown', onKey);
  const onResize = () => placeMinibar();
  window.addEventListener('resize', onResize);

  drawDecoGrid();
  setPanel(openPanel);
  syncTextPanel();
  refresh();

  // Dọn dẹp khi rời màn hình
  return () => {
    document.removeEventListener('keydown', onKey);
    window.removeEventListener('resize', onResize);
    window.removeEventListener('cb:saved', onSaved);
    window.removeEventListener('cb:save-error', onSaveError);
    clearTimeout(savedTimer);
    canvas.destroy();
  };
}
