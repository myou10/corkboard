// Đọc mã màu người dùng gõ tay: nhận "#abc", "abc", "#aabbcc", "aabbcc" (hoa/thường).
// Trả về dạng chuẩn "#aabbcc", hoặc null nếu chưa phải mã màu hợp lệ.
export function parseHex(raw) {
  let s = String(raw || '').trim().replace(/^#/, '').toLowerCase();
  if (/^[0-9a-f]{3}$/.test(s)) s = s.split('').map((c) => c + c).join('');
  return /^[0-9a-f]{6}$/.test(s) ? `#${s}` : null;
}

/** Ô nhập mã màu (HTML). */
export const hexInputHtml = (id, value, label) =>
  `<input type="text" class="hex-input" id="${id}" value="${value.toUpperCase()}" maxlength="7" spellcheck="false" autocomplete="off" inputmode="text" placeholder="#RRGGBB" aria-label="${label}" title="${label}">`;

/** Hiện màu đang dùng trong ô (trừ lúc người dùng đang gõ). */
export function showHex(input, color) {
  if (!input || document.activeElement === input) return;
  input.value = color.toUpperCase();
  input.classList.remove('bad');
}

/** Gắn sự kiện: gõ đúng mã → gọi onColor; gõ sai → viền đỏ; rời ô / Enter → hiện lại màu đang dùng. */
export function bindHexInput(input, onColor, current) {
  input.addEventListener('input', () => {
    const c = parseHex(input.value);
    input.classList.toggle('bad', !c && input.value.trim() !== '');
    if (c) onColor(c);
  });
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') input.blur(); });
  input.addEventListener('blur', () => { input.classList.remove('bad'); input.value = current().toUpperCase(); });
}

/**
 * Nút ＋ "tự chọn màu" mở 1 bảng nhỏ: bảng chọn màu của máy + ô gõ mã #RRGGBB.
 * picker / hex: HTML của 2 ô nhập (giữ id / data-… cũ để code xử lý màu không phải đổi).
 */
export const colorMoreHtml = ({ on = false, color = '', label, pickLabel, picker, hex }) => `
  <span class="color-more">
    <button type="button" class="swatch custom${on ? ' on' : ''}" data-colorpop aria-haspopup="true" aria-expanded="false" title="${label}" aria-label="${label}"${on && color ? ` style="--c:${color}"` : ''}></button>
    <span class="color-pop" hidden>
      <label class="color-pop-pick">${picker}<span>${pickLabel}</span></label>
      ${hex}
    </span>
  </span>`;

/**
 * Đặt bảng nhỏ nổi (position: fixed) ngay dưới nút ＋: cột công cụ có thanh cuộn sẽ cắt mất
 * phần thò ra nếu để absolute. Giữ trọn trong màn hình; thiếu chỗ phía dưới thì mở lên trên.
 */
function placePop(btn, pop) {
  const m = 8;
  const b = btn.getBoundingClientRect();
  pop.style.position = 'fixed';
  pop.style.right = 'auto';
  const w = pop.offsetWidth;
  const h = pop.offsetHeight;
  const left = Math.max(m, Math.min(b.left, window.innerWidth - w - m));
  let top = b.bottom + 8;
  if (top + h > window.innerHeight - m) top = Math.max(m, b.top - h - 8);
  pop.style.left = `${left}px`;
  pop.style.top = `${top}px`;
}

// Mở / đóng bảng nhỏ (gắn 1 lần cho cả app): bấm ＋ để mở, bấm ra ngoài hoặc Esc để đóng
function closeAll(except) {
  document.querySelectorAll('.color-pop:not([hidden])').forEach((p) => {
    if (p === except) return;
    p.hidden = true;
    p.previousElementSibling?.setAttribute('aria-expanded', 'false');
  });
}
document.addEventListener('click', (e) => {
  const btn = e.target.closest?.('[data-colorpop]');
  if (btn) {
    const pop = btn.nextElementSibling;
    const open = pop.hidden;
    closeAll(pop);
    pop.hidden = !open;
    btn.setAttribute('aria-expanded', String(open));
    if (open) placePop(btn, pop);
    return;
  }
  if (!e.target.closest?.('.color-pop')) closeAll();
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeAll(); });
// cuộn / đổi cỡ cửa sổ: bảng nổi không chạy theo nút → đóng lại (trừ lúc đang gõ mã trong bảng)
document.addEventListener('scroll', (e) => {
  if (!document.activeElement?.closest?.('.color-pop') && !e.target.closest?.('.color-pop')) closeAll();
}, true);
// (điện thoại: bàn phím bật lên khi gõ mã cũng làm đổi cỡ → không đóng lúc đang gõ)
window.addEventListener('resize', () => { if (!document.activeElement?.closest?.('.color-pop')) closeAll(); });
