// Hộp thoại Xuất hình nền (UI_DESIGN.md mục 3.4):
// chọn kích thước · xem trước có/không "vùng an toàn" (điện thoại: màn hình khóa / màn hình chính)
// · chia sẻ (Web Share, nếu máy hỗ trợ gửi file) · tải ảnh PNG (luôn có).
import { t } from '../i18n/index.js';
import { EXPORT_SIZES, SAFE_ZONES, EXPORT_CROPS, exportDims, renderBoardCanvas, canvasToPng, boardHasMotion } from '../board/export.js';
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

/**
 * Khung máy giả lập để hình dung hình nền thật: laptop (màn hình + thanh tác vụ, biểu tượng)
 * hoặc điện thoại (màn hình khóa: ngày, giờ to, nút đèn pin / máy ảnh). Hình nền phủ kín màn như máy thật.
 */
function mockupHtml(ratio) {
  if (ratio === 'phone') {
    return `<div class="mock mock-phone" hidden aria-hidden="true">
      <div class="mock-screen">
        <img class="mock-wall" alt="">
        <div class="mock-island"></div>
        <div class="mock-status"><span data-mock="hm"></span><span>▂▄▆ ◔</span></div>
        <div class="mock-lock"><span class="mock-date" data-mock="date"></span><span class="mock-time" data-mock="hm"></span></div>
        <div class="mock-lockbtns"><span>${icon('m-flash', { size: 14 })}</span><span>${icon('m-camera', { size: 14 })}</span></div>
        <div class="mock-home"></div>
      </div>
    </div>`;
  }
  return `<div class="mock mock-laptop" hidden aria-hidden="true">
    <div class="mock-lid">
      <div class="mock-cam"></div>
      <div class="mock-screen">
        <img class="mock-wall" alt="">
        <div class="mock-lockscreen">
          <span class="mock-ltime" data-mock="hm"></span>
          <span class="mock-ldate" data-mock="date"></span>
          <span class="mock-user"><i>${icon('m-user', { size: 16 })}</i><b>${esc(t('export.mockUser'))}</b><em></em></span>
          <span class="mock-ltray">${icon('m-web', { size: 9 })}${icon('m-battery', { size: 10 })}</span>
        </div>
        <div class="mock-icons">${['m-folder', 'delete', 'm-file', 'photo'].map((i) => `<span>${icon(i, { size: 13 })}</span>`).join('')}</div>
        <div class="mock-taskbar">
          <span class="mock-apps">${['m-start', 'search', 'm-folder', 'm-web', 'm-mail'].map((i) => `<span>${icon(i, { size: 10 })}</span>`).join('')}</span>
          <span class="mock-clock"><span data-mock="hm"></span><span data-mock="dmy"></span></span>
        </div>
      </div>
    </div>
    <div class="mock-base"><span></span></div>
  </div>`;
}

/** Điền giờ / ngày hiện tại vào khung máy giả lập. */
function tickMock(mock) {
  const now = new Date();
  const lang = document.documentElement.lang === 'en' ? 'en-GB' : 'vi-VN';
  const hm = now.toLocaleTimeString(lang, { hour: '2-digit', minute: '2-digit', hour12: false });
  const date = now.toLocaleDateString(lang, { weekday: 'long', day: 'numeric', month: 'long' });
  const dmy = now.toLocaleDateString(lang, { day: '2-digit', month: '2-digit', year: 'numeric' });
  mock.querySelectorAll('[data-mock=hm]').forEach((e) => (e.textContent = hm));
  mock.querySelectorAll('[data-mock=date]').forEach((e) => (e.textContent = date));
  mock.querySelectorAll('[data-mock=dmy]').forEach((e) => (e.textContent = dmy));
}

export function openExportDialog(board, { labels }) {
  const sizes = EXPORT_SIZES[board.ratio];
  const modes = SAFE_ZONES[board.ratio];
  const modeKeys = Object.keys(modes);
  let size = sizes[0];
  let mode = modeKeys[0];
  let crop = 'full'; // kiểu ảnh: cả hình nền / chỉ bảng / chỉ phần trong khung
  let busy = false;
  const shareable = canShareFiles();
  const made = new Map(); // ảnh PNG đã tạo theo kích thước → bấm lại không phải vẽ lại

  const dlg = document.createElement('dialog');
  dlg.className = `dialog export-dialog ratio-${board.ratio}`;
  dlg.innerHTML = `
    <h3>${t('export.title')}</h3>
    <p class="panel-label">${t('export.crop')}</p>
    <div class="chips export-crops" role="group" aria-label="${esc(t('export.crop'))}">
      ${EXPORT_CROPS.map((c, i) => `<button type="button" class="chip ${i ? '' : 'on'}" data-crop="${c}" aria-pressed="${!i}">${t(`export.crop.${c}`)}</button>`).join('')}
    </div>
    <p class="panel-label">${t('export.size')}</p>
    <div class="chips" data-chips="size">
      ${sizes.map((s, i) => `<button type="button" class="chip ${i ? '' : 'on'}" data-size="${i}" aria-pressed="${!i}">${esc(s.label)}</button>`).join('')}
    </div>
    <div class="chips export-views" role="group" aria-label="${esc(t('export.view'))}">
      <button type="button" class="chip on" data-view="image" aria-pressed="true">${t('export.view.image')}</button>
      <button type="button" class="chip" data-view="device" aria-pressed="false">${t(`export.view.${board.ratio === 'phone' ? 'phone' : 'laptop'}`)}</button>
      ${board.ratio === 'phone' ? '' : `<button type="button" class="chip" data-view="lock" aria-pressed="false">${t('export.view.laptopLock')}</button>`}
    </div>
    ${mockupHtml(board.ratio)}
    <p class="panel-hint mock-warn" hidden>${icon('info', { size: 15 })}<span>${t('export.mockCropWarn')} <button type="button" class="link-btn" data-act="use-full">${t('export.useFull')}</button></span></p>
    <div class="export-preview">
      <div class="export-frame">
        <div class="export-loading">✿</div>
        <img alt="${esc(t('export.previewAlt'))}" hidden>
        <div class="safe-zones">${zonesHtml(modes[mode])}</div>
      </div>
    </div>
    <p class="panel-hint export-dims"></p>
    <div class="safe-row">
      <label class="toggle"><input type="checkbox" id="safeToggle" checked> ${t('export.safe')}</label>
      ${modeKeys.length > 1
        ? `<div class="chips safe-modes" role="group" aria-label="${esc(t('export.safeMode'))}">
            ${modeKeys.map((k, i) => `<button type="button" class="chip ${i ? '' : 'on'}" data-zone="${k}" aria-pressed="${!i}">${t(`export.mode.${k}`)}</button>`).join('')}
          </div>`
        : ''}
    </div>
    <p class="panel-hint safe-hint">${t('export.safeHint')}</p>
    <p class="panel-hint export-motion" hidden>${icon('info', { size: 15 })}<span>${t('export.motionNote')}</span></p>
    <p class="panel-hint">${t(shareable ? 'export.shareHint' : 'export.saveHint')}</p>
    <div class="dialog-actions">
      <button type="button" class="btn ghost" data-act="close">${t('dialog.close')}</button>
      ${shareable ? `<button type="button" class="btn soft" data-act="share">${icon('share', { size: 17 })}<span>${t('export.share')}</span></button>` : ''}
      <button type="button" class="btn primary" data-act="download">${icon('export', { size: 17 })}<span>${t('export.download')}</span></button>
    </div>`;
  document.body.appendChild(dlg);

  const img = dlg.querySelector('.export-frame img');
  const frame = dlg.querySelector('.export-frame');
  const zonesEl = dlg.querySelector('.safe-zones');
  const actBtns = [...dlg.querySelectorAll('[data-act=share], [data-act=download]')];
  const dimsEl = dlg.querySelector('.export-dims');
  const mock = dlg.querySelector('.mock');
  const mockImg = mock.querySelector('.mock-wall');
  const previews = new Map(); // ảnh xem trước theo kiểu ảnh (vẽ 1 lần)

  /** Ảnh xem trước: vẽ nhỏ cho nhanh. Đổi kiểu ảnh → khung xem trước đổi theo tỷ lệ vùng cắt. */
  function showPreview() {
    const d = exportDims(board, sizes[0], crop);
    frame.style.aspectRatio = `${d.w} / ${d.h}`;
    const want = crop;
    const cached = previews.get(want);
    const done = (src) => {
      if (want !== crop) return; // người dùng đã đổi kiểu khác trong lúc vẽ
      img.src = src;
      img.hidden = false;
      mockImg.src = src;
      dlg.querySelector('.export-loading')?.remove();
    };
    if (cached) return done(cached);
    img.hidden = true;
    renderBoardCanvas(board, { w: PREVIEW_W * 2, h: Math.round((PREVIEW_W * 2 * sizes[0].h) / sizes[0].w) }, { labels, preview: true, crop: want })
      .then((c) => {
        const src = c.toDataURL('image/jpeg', 0.85);
        previews.set(want, src);
        done(src);
      })
      .catch(() => {});
  }

  /**
   * Máy giả lập: màn hình đúng tỷ lệ kích thước đang chọn; ảnh phủ kín màn như máy thật (Windows "Lấp đầy").
   * Kiểu lưu đã cắt (chỉ bảng / phần trong khung) khác tỷ lệ màn → máy thật cũng xén mép → báo + gợi ý Cả hình nền.
   */
  function syncMock() {
    if (board.ratio !== 'phone') mock.querySelector('.mock-screen').style.aspectRatio = `${size.w} / ${size.h}`;
    dlg.querySelector('.mock-warn').hidden = mock.hidden || crop === 'full';
  }

  /** Hiện cỡ ảnh thật sẽ tải về; vùng an toàn chỉ có nghĩa khi lưu cả hình nền. */
  function syncCrop() {
    syncMock();
    const d = exportDims(board, size, crop);
    dimsEl.textContent = t('export.dims').replace('{w}', d.w).replace('{h}', d.h);
    const full = crop === 'full';
    frame.classList.toggle('cropped', !full);
    dlg.querySelector('.safe-row').hidden = !full;
    dlg.querySelector('.safe-hint').hidden = !full;
    zonesEl.hidden = !full;
  }
  showPreview();
  syncCrop();

  // Bảng có GIF / sticker động → ghi chú: PNG chỉ giữ 1 khung hình
  boardHasMotion(board).then((yes) => {
    if (yes) dlg.querySelector('.export-motion').hidden = false;
  }, () => {});

  const safeToggle = dlg.querySelector('#safeToggle');
  safeToggle.addEventListener('change', () => {
    frame.classList.toggle('hide-safe', !safeToggle.checked);
    dlg.querySelectorAll('[data-zone]').forEach((c) => (c.disabled = !safeToggle.checked));
  });

  const fileName = () => {
    const d = exportDims(board, size, crop);
    return `corkboard${crop === 'full' ? '' : `-${crop}`}-${d.w}x${d.h}-${today()}.png`;
  };

  /** Tạo ảnh PNG đúng kích thước đang chọn (dùng lại nếu đã tạo). */
  async function makePng() {
    const key = `${size.w}x${size.h}-${crop}`;
    if (made.has(key)) return made.get(key);
    const canvas = await renderBoardCanvas(board, size, { labels, crop });
    const blob = await canvasToPng(canvas);
    canvas.width = canvas.height = 0;
    made.clear(); // chỉ giữ 1 ảnh để đỡ tốn bộ nhớ
    made.set(key, blob);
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
      syncCrop();
      return;
    }
    const viewChip = e.target.closest('[data-view]');
    if (viewChip) {
      const device = viewChip.dataset.view !== 'image';
      if (device) tickMock(mock);
      mock.hidden = !device;
      mock.classList.toggle('is-lock', viewChip.dataset.view === 'lock');
      syncMock();
      dlg.querySelector('.export-preview').hidden = device;
      dlg.querySelectorAll('[data-view]').forEach((c) => {
        c.classList.toggle('on', c === viewChip);
        c.setAttribute('aria-pressed', String(c === viewChip));
      });
      return;
    }
    const cropChip = e.target.closest('[data-crop]');
    if (cropChip) {
      crop = cropChip.dataset.crop;
      dlg.querySelectorAll('[data-crop]').forEach((c) => {
        c.classList.toggle('on', c === cropChip);
        c.setAttribute('aria-pressed', String(c === cropChip));
      });
      syncCrop();
      showPreview();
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
    if (act === 'use-full') return dlg.querySelector('[data-crop="full"]').click();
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
