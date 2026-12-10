// Khởi động app: tải font, mở lại bảng đã lưu trên máy, rồi hiện màn Bắt đầu.
// Chữ giao diện: Be Vietnam Pro (đủ các độ đậm UI dùng, tránh trình duyệt tự giả đậm) + Lora cho tiêu đề lớn
import '@fontsource/be-vietnam-pro/400.css';
import '@fontsource/be-vietnam-pro/500.css';
import '@fontsource/be-vietnam-pro/600.css';
import '@fontsource/be-vietnam-pro/700.css';
import '@fontsource/lora/600.css';
import '@fontsource/lora/700.css';
import './styles/base.css';
import './styles/start.css';
import './styles/editor.css';
import './styles/cutout.css';
import { setLang, getLang } from './i18n/index.js';
import { itemImageIds } from './board/items.js';
import { loadFont, loadFontsFor } from './board/fonts.js';
import { renderStart } from './screens/start.js';
import { renderEditor } from './screens/editor.js';
import { renderView } from './screens/view.js';
import { setBoard, getBoard } from './store/boardState.js';
import { loadBoard, loadImageBlob, removeUnusedImages } from './store/db.js';
import { putImage, getImage } from './store/images.js';
import { cleanBoard } from './store/validate.js';
import { startAutosave } from './store/autosave.js';

setLang(getLang());

const root = document.getElementById('app');
const screens = { start: renderStart, editor: renderEditor, view: renderView };
let cleanup = null;

function go(name) {
  if (cleanup) cleanup();
  cleanup = null;
  root.onclick = null;
  cleanup = screens[name](root, { go }) || null;
}

/** Chữ trên bảng vẽ bằng canvas → tải trước font giao diện + font mà bảng đã lưu đang dùng. */
async function preloadFonts(items) {
  const loads = [
    loadFont('hand'),
    // chữ giao diện (tải trước khi vẽ màn đầu → không nháy font)
    ...['400', '500', '600', '700'].map((w) => document.fonts.load(`${w} 16px "Be Vietnam Pro"`, 'Tiếng Việt')),
    document.fonts.load('600 40px "Lora"', 'corkboard'),
    loadFontsFor(items),
  ];
  const timeout = new Promise((r) => setTimeout(r, 2500));
  await Promise.race([Promise.all(loads), timeout]).catch(() => {});
}

/** Mở lại bảng đã lưu (nếu có) cùng ảnh của nó. */
async function restoreSaved() {
  const board = cleanBoard(await loadBoard());
  if (!board) return;
  const kept = [];
  const load = async (id) => {
    if (getImage(id)) return true;
    const blob = await loadImageBlob(id);
    if (blob) putImage(blob, { id, persist: false });
    return !!blob;
  };
  for (const item of board.items) {
    if (item.type === 'photo') {
      if (await load(item.imageId)) {
        if (item.cutout?.orig && !(await load(item.cutout.orig))) delete item.cutout.orig; // ảnh gốc của ảnh tách nền
        kept.push(item);
      }
    } else if (item.type === 'booth') {
      // ô có ảnh bị thiếu → để trống ô đó
      for (let i = 0; i < item.slots.length; i++) if (item.slots[i] && !(await load(item.slots[i]))) item.slots[i] = null;
      kept.push(item);
    } else kept.push(item);
  }
  board.items = kept;
  setBoard(board);
  // Dọn ảnh không còn dùng (vd. ảnh đã xóa ở lần trước)
  removeUnusedImages(kept.flatMap(itemImageIds)).catch(() => {});
}

async function boot() {
  root.innerHTML = '<div class="boot-loading">✿</div>';
  try {
    await restoreSaved();
  } catch (err) {
    console.warn('Không đọc được bảng đã lưu', err);
  }
  await preloadFonts(getBoard()?.items);
  startAutosave();
  go('start');
}

boot();
