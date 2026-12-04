// Hộp xác nhận kiểu pastel (thay cho window.confirm của trình duyệt).
// Dùng: if (!(await confirmDialog({ message }))) return;
import { t } from '../i18n/index.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/**
 * Hiện hộp hỏi, trả về Promise<boolean> (true = đồng ý).
 * danger: nút đồng ý màu cảnh báo (thao tác thay / xoá dữ liệu).
 */
export function confirmDialog({ title = '', message, confirmText = t('dialog.ok'), cancelText = t('dialog.cancel'), danger = false }) {
  return new Promise((resolve) => {
    const dlg = document.createElement('dialog');
    dlg.className = 'dialog confirm-dialog';
    dlg.innerHTML = `
      <form method="dialog">
        ${title ? `<h3>${esc(title)}</h3>` : ''}
        <p class="confirm-msg">${esc(message)}</p>
        <div class="dialog-actions">
          <button value="cancel" class="btn ghost">${esc(cancelText)}</button>
          <button value="ok" class="btn ${danger ? 'danger' : 'primary'}">${esc(confirmText)}</button>
        </div>
      </form>`;
    document.body.append(dlg);
    dlg.addEventListener('close', () => {
      resolve(dlg.returnValue === 'ok');
      dlg.remove();
    });
    // bấm ra ngoài hộp = huỷ
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close('cancel'); });
    dlg.showModal();
    dlg.querySelector('button[value="ok"]').focus();
  });
}
