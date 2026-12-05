// Hộp thoại Xuất hình nền (UI_DESIGN.md mục 3.4):
// chọn kích thước · xem trước có/không "vùng an toàn" (điện thoại: màn hình khóa / màn hình chính)
// · chia sẻ (Web Share, nếu máy hỗ trợ gửi file) · tải ảnh PNG (luôn có).
import { t } from '../i18n/index.js';
import { EXPORT_SIZES, SAFE_ZONES, renderBoardCanvas, canvasToPng, boardHasMotion } from '../board/export.js';
import { downloadBlob, today } from '../utils/download.js';
import { toast } from './toast.js';
import { icon } from './icons.js';

const PREVIEW_W = 360; // bề rộng ảnh xem trước (px) cho máy tính; điện thoại tự nhỏ hơn
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Trình duyệt có chia sẻ được file ảnh không (Web Share API cấp 2). */
function canShareFiles() {
  try {
    if (!navigator.share || !navigator.canShare) return false;
    const probe = new File([new Uint8Array(1)], 'corkboard.png', { type: 'image/png' });
    return navigator.canShare({ files: [probe] });
  } catch {
    return false;
  }
}

const zonesHtml = (zones) =>
  zones
    .map((z) => `<div class="safe-zone" style="left:${z.x * 100}%;top:${z.y * 100}%;width:${z.w * 100}%;height:${z.h * 100}%"><span>${esc(t(`export.zone.${z.key}`))}</span></div>`)
    .join('');

export function openExportDialog(board, { labels }) {
  const sizes = EXPORT_SIZES[board.ratio];
  const modes = SAFE_ZONES[board.ratio];
  const modeKeys = Object.keys(modes);
  let size = sizes[0];
  let mode = modeKeys[0];
  let busy = false;
  const shareable = canShareFiles();
  const made = new Map(); // ảnh PNG đã tạo theo kích thước → bấm lại không phải vẽ lại

  const dlg = document.createElement('dialog');
  dlg.className = `dialog export-dialog ratio-${board.ratio}`;
  dlg.innerHTML = `
    <h3>${t('export.title')}</h3>
    <p class="panel-label">${t('export.size')}</p>
    <div class="chips" data-chips="size">
      ${sizes.map((s, i) => `<button type="button" class="chip ${i ? '' : 'on'}" data-size="${i}" aria-pressed="${!i}">${esc(s.label)}</button>`).join('')}
    </div>
    <div class="export-preview">
      <div class="export-frame">
        <div class="export-loading">✿</div>
        <img alt="${esc(t('export.previewAlt'))}" hidden>
        <div class="safe-zones">${zonesHtml(modes[mode])}</div>
      </div>
    </div>
    <div class="safe-row">
      <label class="toggle"><input type="checkbox" id="safeToggle" checked> ${t('export.safe')}</label>
      ${modeKeys.length > 1
        ? `<div class="chips safe-modes" role="group" aria-label="${esc(t('export.safeMode'))}">
            ${modeKeys.map((k, i) => `<button type="button" class="chip ${i ? '' : 'on'}" data-zone="${k}" aria-pressed="${!i}">${t(`export.mode.${k}`)}</button>`).join('')}
          </div>`
        : ''}
    </div>
    <p class="panel-hint">${t('export.safeHint')}</p>
    <p class="panel-hint export-motion" hidden>${icon('info', { size: 15 })}<span>${t('export.motionNote')}</span></p>
    <p class="panel-hint">${t(shareable ? 'export.shareHint' : 'export.saveHint')}</p>
    <div class="dialog-actions">
      <button type="button" class="btn ghost" data-act="close">${t('dialog.close')}</button>
      ${shareable ? `<button type="button" class="btn soft" data-act="share">${icon('share', { size: 17 })}<span>${t('export.share')}</span></button>` : ''}
      <button type="button" class="btn primary" data-act="download">${icon('export', { size: 17 })}<span>${t('export.download')}</span></button>
    </div>`;
  document.body.appendChild(dlg);

  const img = dlg.querySelector('img');
  const frame = dlg.querySelector('.export-frame');
  const zonesEl = dlg.querySelector('.safe-zones');
  const actBtns = [...dlg.querySelectorAll('[data-act=share], [data-act=download]')];
  frame.style.aspectRatio = `${sizes[0].w} / ${sizes[0].h}`;

  // Ảnh xem trước: vẽ nhỏ cho nhanh
  renderBoardCanvas(board, { w: PREVIEW_W * 2, h: Math.round((PREVIEW_W * 2 * sizes[0].h) / sizes[0].w) }, { labels, preview: true })
    .then((c) => {
      img.src = c.toDataURL('image/jpeg', 0.85);
      img.hidden = false;
      dlg.querySelector('.export-loading').remove();
    })
    .catch(() => {});

  // Bảng có GIF / sticker động → ghi chú: PNG chỉ giữ 1 khung hình
  boardHasMotion(board).then((yes) => {
    if (yes) dlg.querySelector('.export-motion').hidden = false;
  }, () => {});

  const safeToggle = dlg.querySelector('#safeToggle');
  safeToggle.addEventListener('change', () => {
    frame.classList.toggle('hide-safe', !safeToggle.checked);
    dlg.querySelectorAll('[data-zone]').forEach((c) => (c.disabled = !safeToggle.checked));
  });

  const fileName = () => `corkboard-${size.w}x${size.h}-${today()}.png`;

  /** Tạo ảnh PNG đúng kích thước đang chọn (dùng lại nếu đã tạo). */
  async function makePng() {
    if (made.has(size)) return made.get(size);
    const canvas = await renderBoardCanvas(board, size, { labels });
    const blob = await canvasToPng(canvas);
    canvas.width = canvas.height = 0;
    made.clear(); // chỉ giữ 1 ảnh để đỡ tốn bộ nhớ
    made.set(size, blob);
    return blob;
  }

  /** Chạy 1 việc xuất ảnh: khoá nút, hiện "Đang tạo ảnh…", báo lỗi tạo ảnh. */
  async function run(btn, job) {
    if (busy) return;
    busy = true;
    const label = btn.querySelector('span');
    const old = label.textContent;
    actBtns.forEach((b) => (b.disabled = true));
    btn.classList.add('busy');
    label.textContent = t('export.busy');
    try {
      await job();
    } catch (err) {
      console.warn('Xuất ảnh lỗi', err);
      toast(t(size === sizes[0] ? 'export.error' : 'export.errorSmaller'), 'error');
    } finally {
      busy = false;
      actBtns.forEach((b) => (b.disabled = false));
      btn.classList.remove('busy');
      label.textContent = old;
    }
  }

  const download = (btn) =>
    run(btn, async () => {
      downloadBlob(await makePng(), fileName());
      toast(t('export.done'));
      dlg.close();
    });

  const share = (btn) =>
    run(btn, async () => {
      const blob = await makePng();
      const file = new File([blob], fileName(), { type: 'image/png' });
      if (!navigator.canShare?.({ files: [file] })) {
        downloadBlob(blob, file.name); // không chia sẻ được → tải về như cũ
        toast(t('export.shareFallback'));
        dlg.close();
        return;
      }
      try {
        await navigator.share({ files: [file], title: t('export.title') });
        dlg.close();
      } catch (err) {
        if (err?.name === 'AbortError') return; // người dùng tự đóng hộp chia sẻ → không báo lỗi
        console.warn('Chia sẻ lỗi', err);
        downloadBlob(blob, file.name);
        toast(t('export.shareFallback'));
        dlg.close();
      }
    });

  dlg.addEventListener('click', (e) => {
    const chip = e.target.closest('[data-size]');
    if (chip) {
      size = sizes[Number(chip.dataset.size)];
      dlg.querySelectorAll('[data-size]').forEach((c) => {
        c.classList.toggle('on', c === chip);
        c.setAttribute('aria-pressed', String(c === chip));
      });
      return;
    }
    const zone = e.target.closest('[data-zone]');
    if (zone) {
      mode = zone.dataset.zone;
      zonesEl.innerHTML = zonesHtml(modes[mode]);
      dlg.querySelectorAll('[data-zone]').forEach((c) => {
        c.classList.toggle('on', c === zone);
        c.setAttribute('aria-pressed', String(c === zone));
      });
      return;
    }
    const btn = e.target.closest('[data-act]');
    const act = btn?.dataset.act;
    if (act === 'close') dlg.close();
    if (act === 'download') download(btn);
    if (act === 'share') share(btn);
  });
  dlg.addEventListener('cancel', (e) => busy && e.preventDefault()); // đang xuất thì không cho Esc
  dlg.addEventListener('close', () => {
    made.clear();
    dlg.remove();
  });
  dlg.showModal();
  return dlg;
}
