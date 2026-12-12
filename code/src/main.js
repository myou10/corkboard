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
import { setLang, getLang, t } from './i18n/index.js';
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
import { shareLinkEnabled } from './share/config.js';
import { fetchSharedBoard, LINK_RE } from './share/shareLink.js';
import { openGuestFile } from './ui/guest.js';
import { toast } from './ui/toast.js';
import { isOldSite, goNewSite, showMovedNotice } from './ui/moved.js';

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
  // Địa chỉ cũ: link chia sẻ → sang ngay địa chỉ mới (giữ #s=…)
  const oldSite = isOldSite();
  if (oldSite && LINK_RE.test(location.hash)) return goNewSite();
  try {
    await restoreSaved();
  } catch (err) {
    console.warn('Không đọc được bảng đã lưu', err);
  }
  // Địa chỉ cũ, máy chưa có bảng → sang ngay; có bảng → ở lại, nhắc tải bản sao lưu mang sang
  if (oldSite && !getBoard()) return goNewSite();
  await preloadFonts(getBoard()?.items);
  startAutosave();
  const m = location.hash.match(LINK_RE);
  if (m && shareLinkEnabled()) return openFromLink(m[1]);
  go('start');
  if (oldSite) showMovedNotice(getBoard());
}

/** Mở bảng từ link chia sẻ (#s=<mã>) ở chế độ khách; lỗi → báo rồi về màn Bắt đầu. */
async function openFromLink(id) {
  if (cleanup) cleanup();
  cleanup = null;
  root.onclick = null;
  root.innerHTML = `<div class="boot-loading">✿<p class="boot-msg">${t('link.opening')}</p></div>`;
  try {
    await openGuestFile(await fetchSharedBoard(id));
    await preloadFonts(getBoard().items);
    go('view');
  } catch (err) {
    const msg = { gone: t('link.gone'), 'bad-file': t('guest.badFile'), network: t('share.err.network') }[err.message] || t('share.err.server');
    history.replaceState(null, '', location.pathname + location.search);
    go('start');
    toast(msg, 'error');
  }
}

// Dán link chia sẻ vào thanh địa chỉ khi web đang mở → trình duyệt chỉ đổi #, không tải lại trang
window.addEventListener('hashchange', () => {
  const m = location.hash.match(LINK_RE);
  if (m && isOldSite()) return goNewSite();
  if (m && shareLinkEnabled()) openFromLink(m[1]);
});

boot();
