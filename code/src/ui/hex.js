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
