// Màn Trang trí (UI_DESIGN.md mục 3.2).
// Ngày 2: thêm ảnh, đồ trang trí; kéo / xoay / phóng to; lên trên, đổi khung, xóa; hoàn tác / làm lại.
import { t } from '../i18n/index.js';
import {
  getBoard, findItem, addItem, updateItem, removeItem, bringToFront, replaceItems, newId,
} from '../store/boardState.js';
import { record, undo, redo, canUndo, canRedo } from '../store/history.js';
import { putImage } from '../store/images.js';
import { compressImage } from '../utils/image.js';
import { createEditorCanvas } from '../board/editorCanvas.js';
import { STICKERS, STICKER_CATS } from '../board/stickers.js';
import { toast } from '../ui/toast.js';

const TOOLS = [
  ['photo', '🖼️'],
  ['deco', '🎀'],
  ['text', '🔤'],
  ['goal', '🎯'],
];

const isDesktop = () => window.matchMedia('(min-width: 768px)').matches;

export function renderEditor(root, { go }) {
  const board = getBoard();
  if (!board) return go('start');

  let openPanel = isDesktop() ? 'deco' : null;
  let photoFrame = 'polaroid'; // khung cho ảnh mới
  let decoCat = 'all';

  root.innerHTML = `
    <section class="screen editor">
      <header class="topbar">
        <button type="button" class="icon-btn" data-action="back" title="${t('editor.back')}" aria-label="${t('editor.back')}">←</button>
        <button type="button" class="icon-btn" data-action="undo" title="${t('editor.undo')} (Ctrl+Z)" aria-label="${t('editor.undo')}">↶</button>
        <button type="button" class="icon-btn" data-action="redo" title="${t('editor.redo')} (Ctrl+Y)" aria-label="${t('editor.redo')}">↷</button>
        <span class="title"><span class="tt">${t('editor.title')}</span></span>
        <div class="mode" role="group">
          <button type="button" class="on">${t('editor.mode.edit')}</button>
          <button type="button" disabled title="${t('editor.soon')}">${t('editor.mode.view')}</button>
        </div>
        <button type="button" class="icon-btn" title="${t('editor.export')}" aria-label="${t('editor.export')}" disabled>⬇</button>
        <button type="button" class="icon-btn" title="${t('editor.menu')}" aria-label="${t('editor.menu')}" disabled>⋯</button>
      </header>
      <div class="editor-body">
        <div class="wallwrap" id="wallwrap">
          <div class="stage-host" id="stageHost"></div>
          <div class="empty-hint" id="emptyHint">${t('editor.empty')}</div>
          <div class="minibar" id="minibar" hidden>
            <button type="button" data-action="front">⬆ ${t('sel.front')}</button>
            <button type="button" data-action="frame" data-photo-only>🖼 ${t('sel.frame')}</button>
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
          <section class="panel" data-panel="text"><h3>${t('tool.text')}</h3><p class="soon">${t('panel.soon')}</p></section>
          <section class="panel" data-panel="goal"><h3>${t('tool.goal')}</h3><p class="soon">${t('panel.soon')}</p></section>
        </aside>
        <nav class="toolbar">
          ${TOOLS.map(
            ([k, ic]) => `<button type="button" class="tool" data-tool="${k}" aria-pressed="false"><span class="ic">${ic}</span>${t(`tool.${k}`)}</button>`,
          ).join('')}
        </nav>
      </div>
    </section>`;

  const $ = (sel) => root.querySelector(sel);
  const wallwrap = $('#wallwrap');
  const minibar = $('#minibar');
  const sheet = $('#sheet');

  // ---------- Bảng ----------
  // Khai báo trước: bảng gọi lại onSelect ngay trong lúc đang được tạo
  let canvas = null;
  canvas = createEditorCanvas($('#stageHost'), board, {
    onSelect: () => placeMinibar(),
    onMove: () => placeMinibar(),
    onChange: (id, patch) => commit(() => updateItem(id, patch), { rerender: false }),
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

  // ---------- Thanh nhỏ trên vật đang chọn ----------
  function placeMinibar() {
    if (!canvas) return; // bảng đang được tạo
    const id = canvas.getSelectedId();
    const rect = id && canvas.getSelectedScreenRect();
    if (!rect) {
      minibar.hidden = true;
      return;
    }
    const item = findItem(id);
    minibar.querySelector('[data-photo-only]').hidden = item?.type !== 'photo';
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
      .map((s) => `<button type="button" class="deco" data-sticker="${s.id}" aria-label="${s.id}"><img src="${s.url}" alt="" draggable="false"></button>`)
      .join('');
  }

  // ---------- Sự kiện ----------
  root.onclick = (e) => {
    const tool = e.target.closest('.tool');
    if (tool) return setPanel(openPanel === tool.dataset.tool ? null : tool.dataset.tool);

    const sticker = e.target.closest('[data-sticker]');
    if (sticker) return addSticker(sticker.dataset.sticker);

    const chip = e.target.closest('.chip');
    if (chip) {
      const group = chip.parentElement.dataset.chips;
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
      case 'delete':
        return deleteSelected();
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
  function doUndo() {
    const items = undo(board.items);
    if (items) {
      replaceItems(items);
      canvas.render();
      refresh();
    }
  }
  function doRedo() {
    const items = redo(board.items);
    if (items) {
      replaceItems(items);
      canvas.render();
      refresh();
    }
  }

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
      canvas.select(null);
    }
  };
  document.addEventListener('keydown', onKey);
  const onResize = () => placeMinibar();
  window.addEventListener('resize', onResize);

  drawDecoGrid();
  setPanel(openPanel);
  refresh();

  // Dọn dẹp khi rời màn hình
  return () => {
    document.removeEventListener('keydown', onKey);
    window.removeEventListener('resize', onResize);
    canvas.destroy();
  };
}
