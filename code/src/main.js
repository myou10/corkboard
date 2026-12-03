// Khởi động app: tải font, mở lại bảng đã lưu trên máy, rồi hiện màn Bắt đầu.
import '@fontsource/quicksand/500.css';
import '@fontsource/quicksand/600.css';
import '@fontsource/quicksand/700.css';
import '@fontsource/patrick-hand/400.css';
import '@fontsource/mali/600.css';
import '@fontsource/baloo-2/700.css';
import '@fontsource/space-mono/400.css';
import '@fontsource/pacifico/400.css';
import './styles/base.css';
import './styles/start.css';
import './styles/editor.css';
import { setLang, getLang } from './i18n/index.js';
import { FONTS, itemImageIds } from './board/items.js';
import { renderStart } from './screens/start.js';
import { renderEditor } from './screens/editor.js';
import { renderView } from './screens/view.js';
import { setBoard } from './store/boardState.js';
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

/** Chữ trên bảng vẽ bằng canvas → phải tải font xong trước, nếu không sẽ hiện font mặc định. */
async function preloadFonts() {
  const sample = 'Tiếng Việt ✨';
  const loads = [
    ...Object.values(FONTS).map((f) => document.fonts.load(`${f.weight} 40px "${f.family}"`, sample)),
    document.fonts.load('700 40px "Quicksand"', sample), // chữ giao diện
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
      if (await load(item.imageId)) kept.push(item);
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
  await preloadFonts();
  try {
    await restoreSaved();
  } catch (err) {
    console.warn('Không đọc được bảng đã lưu', err);
  }
  startAutosave();
  go('start');
}

boot();
