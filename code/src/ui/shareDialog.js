// Hộp "Chia sẻ bảng": tạo link xem (tải lên máy chủ 7 ngày, phải đồng ý trước) hoặc gửi file bảng.
// Hộp "Link đã tạo": xem hạn, sao chép, xóa link.
import { t } from '../i18n/index.js';
import { icon } from './icons.js';
import { toast } from './toast.js';
import { confirmDialog } from './confirmDialog.js';
import { shareBoardFile } from '../store/backup.js';
import { shareLinkEnabled, SHARE_DAYS } from '../share/config.js';
import { createShareLink, deleteShareLink, listLinks, linkUrl } from '../share/shareLink.js';

const PRIVACY_URL = 'privacy.html';

/** Gửi file bảng (không lên mạng). */
function sendFile(board) {
  toast(t('share.preparing'));
  shareBoardFile(board, t('share.fileTitle')).then(
    (r) => r === 'downloaded' && toast(t('share.downloaded')),
    () => toast(t('save.error'), 'error'),
  );
}

/** Mở hộp chia sẻ; máy chủ chưa cấu hình → gửi file luôn như trước. */
export function shareBoard(board) {
  if (!shareLinkEnabled()) return sendFile(board);

  const dlg = document.createElement('dialog');
  dlg.className = 'dialog share-dlg';
  document.body.append(dlg);
  let busy = false;
  dlg.addEventListener('close', () => dlg.remove());
  dlg.addEventListener('click', (e) => { if (e.target === dlg && !busy) dlg.close(); });
  dlg.addEventListener('cancel', (e) => { if (busy) e.preventDefault(); }); // đang tải lên: không đóng bằng Esc

  const closeBtn = `<button type="button" class="icon-btn share-x" data-s="close" aria-label="${t('dialog.close')}">${icon('close', { size: 18 })}</button>`;

  const choose = () => {
    dlg.innerHTML = `
      ${closeBtn}
      <h3>${t('share.dlgTitle')}</h3>
      <button type="button" class="share-opt" data-s="link">
        <span class="share-ic">${icon('m-web', { size: 20 })}</span>
        <span class="share-tx"><b>${t('share.link')}</b><span>${t('share.linkSub').replace('{n}', SHARE_DAYS)}</span></span>
      </button>
      <button type="button" class="share-opt" data-s="file">
        <span class="share-ic">${icon('m-file', { size: 20 })}</span>
        <span class="share-tx"><b>${t('share.file')}</b><span>${t('share.fileSub')}</span></span>
      </button>`;
  };

  const consent = () => {
    dlg.innerHTML = `
      ${closeBtn}
      <h3>${t('share.consentTitle')}</h3>
      <ul class="share-consent">
        <li>${t('share.consent1').replace('{n}', SHARE_DAYS)}</li>
        <li>${t('share.consent2')}</li>
        <li>${t('share.consent3')}</li>
      </ul>
      <p class="share-small"><a href="${PRIVACY_URL}" target="_blank" rel="noopener">${t('privacy.title')}</a></p>
      <div class="dialog-actions">
        <button type="button" class="btn ghost" data-s="back">${t('dialog.cancel')}</button>
        <button type="button" class="btn primary" data-s="upload">${t('share.agree')}</button>
      </div>`;
    dlg.querySelector('[data-s=upload]').focus();
  };

  const uploading = () => {
    dlg.innerHTML = `
      <h3>${t('share.dlgTitle')}</h3>
      <p class="share-busy"><span class="share-spin" aria-hidden="true"></span>${t('share.uploading')}</p>`;
  };

  const failed = (code) => {
    const msg = { 'too-large': t('share.err.tooLarge'), 'rate-limited': t('share.err.rate'), network: t('share.err.network') }[code] || t('share.err.server');
    dlg.innerHTML = `
      ${closeBtn}
      <h3>${t('share.dlgTitle')}</h3>
      <p class="share-err">${msg}</p>
      <div class="dialog-actions">
        <button type="button" class="btn ghost" data-s="file">${t('share.file')}</button>
        ${code === 'too-large' ? '' : `<button type="button" class="btn primary" data-s="upload">${t('share.retry')}</button>`}
      </div>`;
  };

  const done = ({ url, expiresAt }) => {
    dlg.innerHTML = `
      ${closeBtn}
      <h3>${t('share.doneTitle')}</h3>
      <input type="text" class="field share-url" readonly value="${url}" aria-label="${t('share.link')}">
      <p class="share-small">${t('share.expires').replace('{d}', new Date(expiresAt).toLocaleDateString())}</p>
      <div class="dialog-actions">
        ${navigator.share ? `<button type="button" class="btn ghost" data-s="native">${icon('share', { size: 16 })} ${t('share.send')}</button>` : ''}
        <button type="button" class="btn primary" data-s="copy">${icon('duplicate', { size: 16 })} ${t('share.copy')}</button>
      </div>`;
    dlg.dataset.url = url;
    const input = dlg.querySelector('.share-url');
    input.addEventListener('focus', () => input.select());
  };

  async function upload() {
    busy = true;
    uploading();
    try {
      done(await createShareLink(board));
    } catch (err) {
      failed(err.message);
    } finally {
      busy = false;
    }
  }

  dlg.addEventListener('click', async (e) => {
    switch (e.target.closest('[data-s]')?.dataset.s) {
      case 'close':
        return dlg.close();
      case 'link':
        return consent();
      case 'back':
        return choose();
      case 'upload':
        return upload();
      case 'file':
        dlg.close();
        return sendFile(board);
      case 'copy':
        return copyText(dlg.dataset.url);
      case 'native':
        navigator.share({ url: dlg.dataset.url, title: t('share.fileTitle') }).catch(() => {});
        return;
    }
  });

  choose();
  dlg.showModal();
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    toast(t('share.copied'));
  } catch {
    toast(t('share.copyFail'), 'error'); // trình duyệt chặn → người dùng tự chọn ô link để chép
  }
}

/** Có link nào đang còn hạn không (để hiện mục "Link đã tạo" trong menu). */
export const hasLinks = () => shareLinkEnabled() && listLinks().length > 0;

/** Danh sách link máy này đã tạo. */
export function openLinksDialog() {
  const dlg = document.createElement('dialog');
  dlg.className = 'dialog share-dlg';
  document.body.append(dlg);
  dlg.addEventListener('close', () => dlg.remove());
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });

  const daysLeft = (iso) => Math.max(0, Math.ceil((Date.parse(iso) - Date.now()) / 86_400_000));
  const draw = () => {
    const links = listLinks();
    dlg.innerHTML = `
      <button type="button" class="icon-btn share-x" data-s="close" aria-label="${t('dialog.close')}">${icon('close', { size: 18 })}</button>
      <h3>${t('links.title')}</h3>
      ${
        links.length
          ? `<ul class="share-links">${links
              .map(
                (l) => `<li>
                <span class="share-tx"><b>${new Date(l.createdAt).toLocaleString()}</b><span>${t('links.left').replace('{n}', daysLeft(l.expiresAt))}</span></span>
                <button type="button" class="icon-btn" data-s="copy" data-id="${l.id}" title="${t('share.copy')}" aria-label="${t('share.copy')}">${icon('duplicate', { size: 18 })}</button>
                <button type="button" class="icon-btn" data-s="del" data-id="${l.id}" title="${t('links.delete')}" aria-label="${t('links.delete')}">${icon('delete', { size: 18 })}</button>
              </li>`,
              )
              .join('')}</ul>`
          : `<p class="share-small">${t('links.empty')}</p>`
      }
      <p class="share-small">${t('links.note')}</p>`;
  };

  dlg.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-s]');
    if (!btn) return;
    if (btn.dataset.s === 'close') return dlg.close();
    if (btn.dataset.s === 'copy') return copyText(linkUrl(btn.dataset.id));
    if (btn.dataset.s === 'del') {
      if (!(await confirmDialog({ title: t('links.delete'), message: t('links.deleteConfirm'), confirmText: t('links.delete'), danger: true }))) return;
      try {
        await deleteShareLink(btn.dataset.id);
        toast(t('links.deleted'));
      } catch (err) {
        toast(err.message === 'network' ? t('share.err.network') : t('share.err.server'), 'error');
      }
      draw();
    }
  });

  draw();
  dlg.showModal();
}
