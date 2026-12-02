// Hộp thoại Xuất hình nền (UI_DESIGN.md mục 3.4):
// chọn kích thước · xem trước có/không "vùng an toàn" · tải ảnh PNG.
import { t } from '../i18n/index.js';
import { EXPORT_SIZES, SAFE_ZONES, renderBoardCanvas, canvasToPng } from '../board/export.js';
import { downloadBlob, today } from '../utils/download.js';
import { toast } from './toast.js';

const PREVIEW_W = 360; // bề rộng ảnh xem trước (px) cho máy tính; điện thoại tự nhỏ hơn
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export function openExportDialog(board, { labels }) {
  const sizes = EXPORT_SIZES[board.ratio];
  let size = sizes[0];
  let busy = false;

  const dlg = document.createElement('dialog');
  dlg.className = `dialog export-dialog ratio-${board.ratio}`;
  dlg.innerHTML = `
    <h3>⬇ ${t('export.title')}</h3>
    <p class="panel-label">${t('export.size')}</p>
    <div class="chips" data-chips="size">
      ${sizes.map((s, i) => `<button type="button" class="chip ${i ? '' : 'on'}" data-size="${i}">${esc(s.label)}</button>`).join('')}
    </div>
    <div class="export-preview">
      <div class="export-frame">
        <div class="export-loading">✿</div>
        <img alt="${esc(t('export.previewAlt'))}" hidden>
        <div class="safe-zones">
          ${SAFE_ZONES[board.ratio]
            .map((z) => `<div class="safe-zone" style="left:${z.x * 100}%;top:${z.y * 100}%;width:${z.w * 100}%;height:${z.h * 100}%"><span>${esc(t(`export.zone.${z.key}`))}</span></div>`)
            .join('')}
        </div>
      </div>
    </div>
    <label class="toggle"><input type="checkbox" id="safeToggle" checked> ${t('export.safe')}</label>
    <p class="panel-hint">${t('export.safeHint')}</p>
    <p class="panel-hint">${t('export.saveHint')}</p>
    <div class="dialog-actions">
      <button type="button" class="btn ghost" data-act="close">${t('dialog.close')}</button>
      <button type="button" class="btn primary" data-act="download">${t('export.download')}</button>
    </div>`;
  document.body.appendChild(dlg);

  const img = dlg.querySelector('img');
  const frame = dlg.querySelector('.export-frame');
  const dlBtn = dlg.querySelector('[data-act=download]');
  frame.style.aspectRatio = `${sizes[0].w} / ${sizes[0].h}`;

  // Ảnh xem trước: vẽ nhỏ cho nhanh
  renderBoardCanvas(board, { w: PREVIEW_W * 2, h: Math.round((PREVIEW_W * 2 * sizes[0].h) / sizes[0].w) }, { labels, preview: true })
    .then((c) => {
      img.src = c.toDataURL('image/jpeg', 0.85);
      img.hidden = false;
      dlg.querySelector('.export-loading').remove();
    })
    .catch(() => {});

  dlg.querySelector('#safeToggle').addEventListener('change', (e) => frame.classList.toggle('hide-safe', !e.target.checked));

  async function download() {
    if (busy) return;
    busy = true;
    dlBtn.disabled = true;
    dlBtn.classList.add('busy');
    dlBtn.textContent = t('export.busy');
    try {
      const canvas = await renderBoardCanvas(board, size, { labels });
      const blob = await canvasToPng(canvas);
      canvas.width = canvas.height = 0;
      downloadBlob(blob, `corkboard-${size.w}x${size.h}-${today()}.png`);
      toast(t('export.done'));
      dlg.close();
    } catch (err) {
      console.warn('Xuất ảnh lỗi', err);
      toast(t(size === sizes[0] ? 'export.error' : 'export.errorSmaller'), 'error');
    } finally {
      busy = false;
      dlBtn.disabled = false;
      dlBtn.classList.remove('busy');
      dlBtn.textContent = t('export.download');
    }
  }

  dlg.addEventListener('click', (e) => {
    const chip = e.target.closest('[data-size]');
    if (chip) {
      size = sizes[Number(chip.dataset.size)];
      dlg.querySelectorAll('[data-size]').forEach((c) => c.classList.toggle('on', c === chip));
      return;
    }
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'close') dlg.close();
    if (act === 'download') download();
  });
  dlg.addEventListener('cancel', (e) => busy && e.preventDefault()); // đang xuất thì không cho Esc
  dlg.addEventListener('close', () => dlg.remove());
  dlg.showModal();
  return dlg;
}
