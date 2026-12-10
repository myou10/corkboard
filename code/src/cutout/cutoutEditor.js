// Màn hình "Tách nền": chạm vào nhân vật để máy tự khoanh vùng (segmenter.js), rồi chỉnh tay bằng cọ.
// Vùng giữ lại là 1 "mặt nạ" (canvas cùng cỡ ảnh, độ trong suốt = giữ / bỏ):
//   - Chạm chọn: hợp thêm vùng máy tìm được vào mặt nạ (chạm nhiều lần = lấy nhiều phần)
//   - Tẩy: xóa khỏi mặt nạ · Giữ lại: tô thêm vào mặt nạ
// Phần bị bỏ vẫn hiện mờ trên nền ô caro để người dùng thấy mình đang cắt gì.
import { t } from '../i18n/index.js';
import { icon } from '../ui/icons.js';
import { loadSegmenter, segmentAt } from './segmenter.js';

const UNDO_MAX = 12; // mỗi bước giữ 1 bản mặt nạ (≈ 2,5 MB với ảnh 1600px) → giới hạn để đỡ tốn bộ nhớ
const BRUSH_MIN = 6;
const BRUSH_MAX = 90;
const BRUSH_DEFAULT = 28; // cỡ cọ tính theo điểm trên màn hình (phóng to thì nét trên ảnh nhỏ lại → sửa kỹ được)
const TAP_SLOP = 8; // di chuyển ít hơn chừng này = chạm, nhiều hơn = kéo
const ZOOM_MIN = 0.5;
const ZOOM_MAX = 8; // so với mức vừa khung
const ALPHA_EMPTY = 10; // điểm có độ đậm mặt nạ dưới mức này coi như đã bỏ

const MODES = [
  ['magic', 'co-magic'],
  ['erase', 'co-erase'],
  ['keep', 'co-keep'],
  ['pan', 'co-pan'],
];

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** Độ tin cậy 0..1 → độ đậm mặt nạ, chuyển mềm quanh 0.5 để mép không răng cưa. */
function confidenceToCanvas({ data, width, height }) {
  const c = makeCanvas(width, height);
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(width, height);
  let found = 0;
  for (let i = 0; i < data.length; i++) {
    const v = Math.min(1, Math.max(0, (data[i] - 0.35) / 0.3));
    const a = Math.round(v * v * (3 - 2 * v) * 255);
    const p = i * 4;
    img.data[p] = img.data[p + 1] = img.data[p + 2] = 255;
    img.data[p + 3] = a;
    if (a > 128) found++;
  }
  ctx.putImageData(img, 0, 0);
  return { canvas: c, found };
}

/**
 * Mở màn hình tách nền.
 * el: ảnh gốc (HTMLImageElement / canvas). initialMask: canvas cùng cỡ ảnh (sửa lại lần tách trước) hoặc null.
 * Trả về Promise: null nếu Hủy; hoặc { blob (PNG nền trong suốt, cắt sát nhân vật), crop (0..1 trên ảnh gốc), width, height, outline }.
 */
export function openCutoutEditor({ el, initialMask = null, outline = true }) {
  const W = el.naturalWidth || el.width;
  const H = el.naturalHeight || el.height;
  const maskC = makeCanvas(W, H);
  const maskCtx = maskC.getContext('2d', { willReadFrequently: true });
  if (initialMask) maskCtx.drawImage(initialMask, 0, 0, W, H);
  const cutC = makeCanvas(W, H); // ảnh gốc đã áp mặt nạ (vẽ lại sau mỗi thay đổi)
  const cutCtx = cutC.getContext('2d');

  const dlg = document.createElement('dialog');
  dlg.className = 'cutout-dlg';
  dlg.innerHTML = `
    <div class="co-top">
      <button type="button" class="btn ghost small" data-co="cancel">${t('dialog.cancel')}</button>
      <h3>${t('cutout.title')}</h3>
      <button type="button" class="btn primary small" data-co="done">${icon('check', { size: 16 })}${t('cutout.done')}</button>
    </div>
    <div class="co-stage"><canvas></canvas><div class="co-busy" hidden><span class="co-spin"></span><span class="co-busy-t"></span></div></div>
    <p class="co-hint" role="status"></p>
    <div class="co-tools">
      <div class="seg co-modes">
        ${MODES.map(([m, ic]) => `<button type="button" data-mode="${m}" aria-pressed="${m === 'magic'}">${icon(ic, { size: 16 })}<span>${t(`cutout.mode.${m}`)}</span></button>`).join('')}
      </div>
      <div class="co-row">
        <label class="co-size"><span>${t('cutout.brush')}</span>
          <input type="range" min="${BRUSH_MIN}" max="${BRUSH_MAX}" value="${BRUSH_DEFAULT}" aria-label="${t('cutout.brush')}"></label>
        <button type="button" class="icon-btn small" data-co="undo" title="${t('cutout.undo')}" aria-label="${t('cutout.undo')}" disabled>${icon('undo', { size: 18 })}</button>
        <button type="button" class="icon-btn small" data-co="zoom-out" title="${t('zoom.out')}" aria-label="${t('zoom.out')}">${icon('zoom-out', { size: 18 })}</button>
        <button type="button" class="icon-btn small" data-co="fit" title="${t('cutout.fit')}" aria-label="${t('cutout.fit')}">${icon('co-fit', { size: 18 })}</button>
        <button type="button" class="icon-btn small" data-co="zoom-in" title="${t('zoom.in')}" aria-label="${t('zoom.in')}">${icon('zoom-in', { size: 18 })}</button>
      </div>
      <div class="co-row co-row2">
        <label class="co-outline"><input type="checkbox" ${outline ? 'checked' : ''}> ${t('cutout.outline')}</label>
        <button type="button" class="btn ghost small" data-co="clear">${t('cutout.clear')}</button>
      </div>
    </div>`;
  document.body.append(dlg);

  const stage = dlg.querySelector('.co-stage');
  const view = dlg.querySelector('canvas');
  const vctx = view.getContext('2d');
  const hintEl = dlg.querySelector('.co-hint');
  const busyEl = dlg.querySelector('.co-busy');
  const sizeEl = dlg.querySelector('.co-size input');
  const undoBtn = dlg.querySelector('[data-co=undo]');

  let mode = 'magic';
  let fitK = 1;
  const cam = { k: 1, x: 0, y: 0 }; // điểm trên màn hình = điểm trên ảnh × k + (x, y)
  const undo = [];
  let busy = false;
  let finished = false;

  // nền ô caro báo vùng trong suốt
  const checker = (() => {
    const c = makeCanvas(16, 16);
    const x = c.getContext('2d');
    x.fillStyle = '#ffffff';
    x.fillRect(0, 0, 16, 16);
    x.fillStyle = '#e9e4e6';
    x.fillRect(0, 0, 8, 8);
    x.fillRect(8, 8, 8, 8);
    return vctx.createPattern(c, 'repeat');
  })();

  function hint(key, error = false) {
    hintEl.textContent = t(key);
    hintEl.classList.toggle('err', error);
  }
  const hasMask = () => {
    const d = maskCtx.getImageData(0, 0, W, H).data;
    for (let i = 3; i < d.length; i += 16) if (d[i] > ALPHA_EMPTY) return true; // dò thưa cho nhanh
    return false;
  };
  const idleHint = () => hint(hasMask() ? 'cutout.hint.refine' : 'cutout.hint.start');

  function recompose() {
    cutCtx.globalCompositeOperation = 'source-over';
    cutCtx.clearRect(0, 0, W, H);
    cutCtx.drawImage(el, 0, 0, W, H);
    cutCtx.globalCompositeOperation = 'destination-in';
    cutCtx.drawImage(maskC, 0, 0);
    cutCtx.globalCompositeOperation = 'source-over';
  }

  let raf = 0;
  function draw() {
    raf = 0;
    const dpr = window.devicePixelRatio || 1;
    vctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    vctx.clearRect(0, 0, view.width, view.height);
    vctx.save();
    vctx.translate(cam.x, cam.y);
    vctx.scale(cam.k, cam.k);
    vctx.fillStyle = checker;
    vctx.save();
    vctx.scale(1 / cam.k, 1 / cam.k); // ô caro giữ cỡ cố định trên màn hình
    vctx.fillRect(0, 0, W * cam.k, H * cam.k);
    vctx.restore();
    vctx.globalAlpha = 0.28; // phần bị bỏ: hiện mờ
    vctx.drawImage(el, 0, 0, W, H);
    vctx.globalAlpha = 1;
    vctx.drawImage(cutC, 0, 0);
    vctx.restore();
  }
  const redraw = () => { if (!raf) raf = requestAnimationFrame(draw); };

  function sizeView() {
    const r = stage.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    view.width = Math.max(1, Math.round(r.width * dpr));
    view.height = Math.max(1, Math.round(r.height * dpr));
    view.style.width = `${r.width}px`;
    view.style.height = `${r.height}px`;
    return r;
  }
  function fit() {
    const r = sizeView();
    fitK = Math.min((r.width - 24) / W, (r.height - 24) / H);
    cam.k = fitK;
    cam.x = (r.width - W * cam.k) / 2;
    cam.y = (r.height - H * cam.k) / 2;
    redraw();
  }
  function zoomAt(f, sx, sy) {
    const k = Math.min(fitK * ZOOM_MAX, Math.max(fitK * ZOOM_MIN, cam.k * f));
    cam.x = sx - ((sx - cam.x) * k) / cam.k;
    cam.y = sy - ((sy - cam.y) * k) / cam.k;
    cam.k = k;
    redraw();
  }
  const ro = new ResizeObserver(() => fit());

  // ---------- hoàn tác ----------
  function pushUndo() {
    const d = maskCtx.getImageData(0, 0, W, H).data;
    const a = new Uint8Array(W * H);
    for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3];
    undo.push(a);
    if (undo.length > UNDO_MAX) undo.shift();
    undoBtn.disabled = false;
  }
  function popUndo() {
    const a = undo.pop();
    if (!a) return;
    const img = maskCtx.createImageData(W, H);
    for (let i = 0; i < a.length; i++) {
      const p = i * 4;
      img.data[p] = img.data[p + 1] = img.data[p + 2] = 255;
      img.data[p + 3] = a[i];
    }
    maskCtx.putImageData(img, 0, 0);
    undoBtn.disabled = !undo.length;
    recompose();
    redraw();
    idleHint();
  }

  // ---------- chạm chọn (máy tự khoanh) ----------
  function setBusy(key) {
    busy = !!key;
    busyEl.hidden = !key;
    if (key) busyEl.querySelector('.co-busy-t').textContent = t(key);
  }
  async function magicAt(ix, iy) {
    if (busy || ix < 0 || iy < 0 || ix > W || iy > H) return;
    setBusy('cutout.loading');
    let seg;
    try {
      seg = await loadSegmenter();
    } catch {
      setBusy(null);
      if (!finished) hint('cutout.err.load', true);
      return;
    }
    if (finished) return;
    setBusy('cutout.working');
    await new Promise((r) => setTimeout(r, 30)); // cho chữ "Đang tìm…" kịp hiện trước khi máy bận tính
    try {
      const res = confidenceToCanvas(segmentAt(seg, el, ix / W, iy / H));
      if (!res.found) {
        hint('cutout.err.none', true);
      } else {
        pushUndo();
        maskCtx.globalCompositeOperation = 'source-over';
        maskCtx.drawImage(res.canvas, 0, 0, W, H);
        recompose();
        redraw();
        hint('cutout.hint.refine');
      }
    } catch {
      hint('cutout.err.run', true);
    }
    setBusy(null);
  }

  // ---------- cọ ----------
  let stroke = null; // { last: [x, y] }
  function paintTo(ix, iy) {
    const [lx, ly] = stroke.last;
    maskCtx.globalCompositeOperation = mode === 'erase' ? 'destination-out' : 'source-over';
    maskCtx.strokeStyle = maskCtx.fillStyle = '#fff';
    maskCtx.lineCap = maskCtx.lineJoin = 'round';
    maskCtx.lineWidth = Number(sizeEl.value) / cam.k;
    maskCtx.beginPath();
    maskCtx.moveTo(lx, ly);
    maskCtx.lineTo(ix + 0.01, iy); // +0.01: chạm 1 điểm vẫn ra 1 chấm tròn
    maskCtx.stroke();
    maskCtx.globalCompositeOperation = 'source-over';
    stroke.last = [ix, iy];
    recompose();
    redraw();
  }

  // ---------- con trỏ: 1 ngón = công cụ đang chọn, 2 ngón = phóng to / kéo ----------
  const pts = new Map();
  let gesture = null; // { kind: 'tap' | 'pan' | 'paint' | 'pinch', ... }
  const local = (e) => {
    const r = view.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  const toImg = ([sx, sy]) => [(sx - cam.x) / cam.k, (sy - cam.y) / cam.k];
  function pinchState() {
    const [a, b] = [...pts.values()];
    return { d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, c: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] };
  }

  view.addEventListener('pointerdown', (e) => {
    if (busy) return;
    view.setPointerCapture(e.pointerId);
    pts.set(e.pointerId, local(e));
    if (pts.size === 2) {
      // ngón thứ 2 chạm vào giữa nét cọ → bỏ nét đó, chuyển sang phóng to / kéo
      if (gesture?.kind === 'paint') popUndo();
      gesture = { kind: 'pinch', ...pinchState() };
      return;
    }
    if (pts.size > 2) return;
    const p = local(e);
    if (mode === 'erase' || mode === 'keep') {
      pushUndo();
      stroke = { last: toImg(p) };
      gesture = { kind: 'paint' };
      paintTo(...toImg(p));
    } else {
      gesture = { kind: mode === 'pan' ? 'pan' : 'tap', start: p, last: p };
    }
  });
  view.addEventListener('pointermove', (e) => {
    if (!pts.has(e.pointerId) || !gesture) return;
    const p = local(e);
    pts.set(e.pointerId, p);
    if (gesture.kind === 'pinch' && pts.size === 2) {
      const s = pinchState();
      cam.x += s.c[0] - gesture.c[0];
      cam.y += s.c[1] - gesture.c[1];
      zoomAt(s.d / gesture.d, s.c[0], s.c[1]);
      Object.assign(gesture, s);
    } else if (gesture.kind === 'paint') {
      paintTo(...toImg(p));
    } else if (gesture.kind === 'tap' || gesture.kind === 'pan') {
      if (gesture.kind === 'tap' && Math.hypot(p[0] - gesture.start[0], p[1] - gesture.start[1]) > TAP_SLOP) gesture.kind = 'pan';
      if (gesture.kind === 'pan') {
        cam.x += p[0] - gesture.last[0];
        cam.y += p[1] - gesture.last[1];
        redraw();
      }
      gesture.last = p;
    }
  });
  const endPointer = (e) => {
    if (!pts.has(e.pointerId)) return;
    pts.delete(e.pointerId);
    if (gesture?.kind === 'tap' && e.type === 'pointerup') magicAt(...toImg(gesture.start));
    if (gesture?.kind === 'paint') idleHint();
    if (!pts.size) {
      gesture = null;
      stroke = null;
    } else if (gesture?.kind === 'pinch') gesture = { kind: 'pan', last: [...pts.values()][0] };
  };
  view.addEventListener('pointerup', endPointer);
  view.addEventListener('pointercancel', endPointer);
  view.addEventListener('wheel', (e) => {
    e.preventDefault();
    const [sx, sy] = local(e);
    zoomAt(Math.exp(-e.deltaY * 0.0015), sx, sy);
  }, { passive: false });

  // ---------- nút ----------
  function setMode(m) {
    mode = m;
    dlg.querySelectorAll('[data-mode]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === m)));
    dlg.querySelector('.co-size').classList.toggle('off', m !== 'erase' && m !== 'keep');
    view.dataset.mode = m;
  }

  return new Promise((resolve) => {
    async function finish() {
      // vùng có nhân vật → cắt sát (chừa 2px), xuất PNG giữ nền trong suốt
      const d = maskCtx.getImageData(0, 0, W, H).data;
      let x0 = W;
      let y0 = H;
      let x1 = -1;
      let y1 = -1;
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          if (d[(y * W + x) * 4 + 3] > ALPHA_EMPTY) {
            if (x < x0) x0 = x;
            if (x > x1) x1 = x;
            if (y < y0) y0 = y;
            if (y > y1) y1 = y;
          }
        }
      }
      if (x1 < 0) return hint('cutout.err.empty', true);
      x0 = Math.max(0, x0 - 2);
      y0 = Math.max(0, y0 - 2);
      x1 = Math.min(W - 1, x1 + 2);
      y1 = Math.min(H - 1, y1 + 2);
      const cw = x1 - x0 + 1;
      const ch = y1 - y0 + 1;
      const out = makeCanvas(cw, ch);
      out.getContext('2d').drawImage(cutC, x0, y0, cw, ch, 0, 0, cw, ch);
      setBusy('cutout.saving');
      const blob = await new Promise((r) => out.toBlob(r, 'image/png'));
      setBusy(null);
      if (!blob) return hint('cutout.err.run', true);
      close({
        blob, width: cw, height: ch,
        crop: { x: x0 / W, y: y0 / H, w: cw / W, h: ch / H },
        outline: dlg.querySelector('.co-outline input').checked,
      });
    }
    function close(result) {
      if (finished) return;
      finished = true;
      ro.disconnect();
      dlg.close();
      dlg.remove();
      resolve(result);
    }
    dlg.addEventListener('cancel', (e) => {
      e.preventDefault();
      close(null);
    });
    dlg.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b || busy) return;
      if (b.dataset.mode) return setMode(b.dataset.mode);
      const s = view.getBoundingClientRect();
      switch (b.dataset.co) {
        case 'cancel': return close(null);
        case 'done': return finish();
        case 'undo': return popUndo();
        case 'zoom-in': return zoomAt(1.3, s.width / 2, s.height / 2);
        case 'zoom-out': return zoomAt(1 / 1.3, s.width / 2, s.height / 2);
        case 'fit': return fit();
        case 'clear':
          if (!hasMask()) return;
          pushUndo();
          maskCtx.clearRect(0, 0, W, H);
          recompose();
          redraw();
          return idleHint();
        default:
      }
    });

    dlg.showModal();
    setMode('magic');
    recompose();
    ro.observe(stage);
    fit();
    idleHint();
    loadSegmenter().catch(() => {}); // tải sẵn trong lúc người dùng xem ảnh → chạm lần đầu đỡ phải chờ
  });
}
