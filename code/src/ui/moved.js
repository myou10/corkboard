// Web đã chuyển địa chỉ (2026-12-12): myou10.github.io/corkboard → corkboard-studio.pages.dev.
// Trình duyệt cất bảng riêng theo từng địa chỉ, nên KHÔNG chuyển thẳng người đang có bảng ở địa chỉ cũ:
// họ được nhắc tải bản sao lưu rồi mới sang địa chỉ mới (Khôi phục từ file là có lại bảng + ảnh).
import { t } from '../i18n/index.js';
import { icon } from './icons.js';
import { toast } from './toast.js';
import { downloadBackup } from '../store/backup.js';

const OLD_HOST = 'myou10.github.io';
export const NEW_URL = 'https://corkboard-studio.pages.dev/';

/** Đang mở ở địa chỉ cũ? Bản chạy thử trên máy giả làm địa chỉ cũ bằng ?oldsite để thử. */
export const isOldSite = () =>
  location.hostname === OLD_HOST || (import.meta.env.DEV && new URLSearchParams(location.search).has('oldsite'));

/** Sang địa chỉ mới, giữ phần # (link chia sẻ #s=…). replace: nút Quay lại không vòng về địa chỉ cũ. */
export const goNewSite = () => location.replace(NEW_URL + location.hash);

/** Hộp nhắc mang bảng sang địa chỉ mới (chỉ hiện khi máy có bảng lưu ở địa chỉ cũ). */
export function showMovedNotice(board) {
  const dlg = document.createElement('dialog');
  dlg.className = 'dialog share-dlg moved-dlg';
  document.body.append(dlg);
  dlg.addEventListener('close', () => dlg.remove());
  const newHost = new URL(NEW_URL).host;

  const step1 = () => {
    dlg.innerHTML = `
      <h3>${t('moved.title')}</h3>
      <p class="confirm-msg">${t('moved.body').replace('{url}', `<b>${newHost}</b>`)}</p>
      <div class="dialog-actions">
        <button type="button" class="btn ghost" data-m="later">${t('moved.later')}</button>
        <button type="button" class="btn primary" data-m="backup">${icon('export', { size: 16 })}${t('moved.backup')}</button>
      </div>`;
  };
  const step2 = () => {
    dlg.innerHTML = `
      <h3>${t('moved.doneTitle')}</h3>
      <ol class="share-consent">
        <li>${t('moved.step1')}</li>
        <li>${t('moved.step2').replace('{btn}', `<b>${t('start.restore')}</b>`)}</li>
      </ol>
      <div class="dialog-actions">
        <button type="button" class="btn ghost" data-m="later">${t('moved.stay')}</button>
        <button type="button" class="btn primary" data-m="go">${t('moved.open')}</button>
      </div>`;
  };

  dlg.addEventListener('click', async (e) => {
    const act = e.target.closest('[data-m]')?.dataset.m;
    if (act === 'later') dlg.close();
    else if (act === 'go') location.href = NEW_URL; // mở trang thường (không replace) để còn quay lại lấy file nếu cần
    else if (act === 'backup') {
      try {
        await downloadBackup(board);
        step2();
      } catch {
        toast(t('save.error'), 'error');
      }
    }
  });
  step1();
  dlg.showModal();
}
