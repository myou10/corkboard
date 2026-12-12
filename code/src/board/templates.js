// Mẫu bảng trang trí sẵn: người dùng chỉ cần chạm vào ô ＋ để gắn ảnh của mình.
// Chỉ dùng sticker miễn phí có sẵn (Fluent Emoji – MIT, washi/giấy tự vẽ) và khung ảnh tự vẽ,
// không có nhân vật / logo có bản quyền.
// Mỗi vật có 2 bố cục: d (máy tính) và p (điện thoại) = [u, v, xoay, cỡ],
// u/v là vị trí tâm vật theo tỉ lệ 0–1 trong mặt bảng.
import { newId } from '../store/boardState.js';
import { BOOTHS } from './booths.js';
import { placeOnSurface } from './layout.js';

// Mặt bảng điện thoại hẹp nhưng cao → phóng các món to hơn một chút cho đỡ trống
const PHONE_BOOST = 1.15;

const S = (assetId, d, p) => ({ type: 'sticker', assetId, d, p });
const B = (template, boothColor, d, p) => ({ type: 'booth', template, boothColor, d, p });
/** Chữ; opts: { curve, paper: 'label' | 'tag' } (paper = chữ nằm trên nhãn giấy cắt / thẻ ngày). */
const T = (text, font, color, d, p, opts = {}) => ({ type: 'text', text, font, color, ...opts, d, p });
/** Thẻ mục tiêu có sẵn checklist mẫu: rows = [[chữ, đã xong?], ...]. */
const G = (title, rows, d, p) => ({ type: 'goal', title, checklist: rows.map(([text, done]) => ({ text, done: !!done })), d, p });
const INK = '#5b4a4f';

// Nguyên tắc bố cục: 2–3 cụm, khung chồng mép nhẹ và nghiêng ±6°, băng keo / ghim / kẹp luôn giữ mép
// hoặc góc một vật, sticker nhỏ bám sát khung, chữ nằm trên nhãn giấy hoặc trong tờ note.
// Thứ tự trong mảng = thứ tự lớp (vật nền trước, vật chính sau, đồ giữ / trang trí nhỏ cuối).
/** Nhóm tông màu (thứ tự hiện trong danh sách mẫu) + màu chấm nhỏ cạnh tên nhóm. */
export const TEMPLATE_TONES = [
  { key: 'rose', dot: '#e8a3b5' },
  { key: 'blue', dot: '#9cc3e0' },
  { key: 'warm', dot: '#d9b98f' },
  { key: 'dark', dot: '#6b5548' },
];

export const TEMPLATES = [
  {
    // Hồng pastel kiểu coquette: nền kem ấm, 2 cụm thoáng
    id: 'pink', tone: 'rose', kind: 'deco',
    setup: { boardStyle: 'wood-cork', background: 'plain', bgColor: '#faf3f4', frameColor: '#f4b8c8' },
    items: [
      B('letter-pink', null, [0.285, 0.5, 4, 0.62], [0.47, 0.33, 4, 0.5]),
      B('plain-strip3', '#ffffff', [0.135, 0.48, -3, 0.74], [0.2, 0.3, -3, 0.62]),
      B('plain-polaroid', '#ffffff', [0.9, 0.3, 5, 0.62], [0.82, 0.3, 5, 0.55]),
      S('note-pink', [0.78, 0.63, 5, 0.75], [0.74, 0.74, 5, 0.62]),
      T('pour yourself\na big cup of tea\n& remember ♡', 'hand', INK, [0.78, 0.66, 5, 0.36], [0.74, 0.76, 5, 0.32]),
      B('plain-landscape', '#ffffff', [0.58, 0.4, -2, 1], [0.38, 0.66, -2, 0.82]),
      T('life can be lovely ♡', 'dancing', '#d0567f', [0.56, 0.7, -2, 0.5], [0.4, 0.82, -2, 0.45], { paper: 'label' }),
      S('washi-pink', [0.135, 0.14, -6, 0.4], [0.2, 0.1, -6, 0.38]),
      S('tape-clear', [0.37, 0.25, 38, 0.8], [0.62, 0.19, 38, 0.65]),
      S('clip-bulldog-pink', [0.9, 0.15, 3, 0.45], [0.82, 0.2, 3, 0.42]),
      S('pin-pink', [0.58, 0.215, 0, 0.9], [0.38, 0.555, 0, 0.8]),
      S('tape-clear', [0.86, 0.46, 35, 0.7], [0.85, 0.65, 35, 0.6]),
      S('fl-butterfly', [0.465, 0.21, -12, 0.6], [0.18, 0.55, -12, 0.5]),
      S('bow', [0.47, 0.59, -10, 0.55], [0.19, 0.77, -10, 0.5]),
      S('fe-teapot', [0.7, 0.8, -6, 0.7], [0.62, 0.86, -6, 0.6]),
      S('fl-cherry-blossom', [0.075, 0.8, 0, 0.55], [0.1, 0.49, 0, 0.5]),
    ],
  },
  {
    // Ngày ngọt ngào (Sweet days): lưới 2×2, hộp CD, polaroid + nhãn ngày, dải 4 ô, giấy kẻ ô
    id: 'sweet', tone: 'blue', kind: 'deco',
    setup: { boardStyle: 'wood-cork', background: 'check-pastel', checkColor: '#a9cdec', frameColor: '#ffffff' },
    items: [
      S('note-butter', [0.27, 0.22, 7, 0.45], [0.53, 0.17, 7, 0.4]),
      T('to-do:\nsmile ♡', 'hand', INK, [0.275, 0.235, 7, 0.26], [0.535, 0.18, 7, 0.24]),
      B('plain-grid', '#f4b1cf', [0.14, 0.3, -3, 0.55], [0.25, 0.2, -3, 0.5]),
      B('cd-case', null, [0.17, 0.68, 4, 0.62], [0.3, 0.5, 4, 0.55]),
      B('plain-polaroid', '#ffffff', [0.45, 0.45, -4, 0.85], [0.77, 0.25, -4, 0.72]),
      T('01.02.2026', 'type', INK, [0.45, 0.69, 3, 0.4], [0.77, 0.385, 3, 0.38], { paper: 'tag' }),
      S('note-grid', [0.71, 0.62, -5, 0.62], [0.45, 0.78, -5, 0.55]),
      T('dream big\nlittle one ✿', 'hand', INK, [0.71, 0.65, -5, 0.34], [0.45, 0.8, -5, 0.3]),
      B('plain-strip4', '#bad6f2', [0.84, 0.5, 3, 0.7], [0.78, 0.66, 3, 0.5]),
      T('sweet days', 'chubby', '#d0567f', [0.47, 0.12, -3, 0.5], [0.3, 0.93, -3, 0.45], { paper: 'label' }),
      S('washi-gingham', [0.14, 0.072, -5, 0.42], [0.25, 0.055, -5, 0.38]),
      S('clip-binder-black', [0.27, 0.12, 5, 0.5], [0.53, 0.1, 5, 0.45]),
      S('pin-pink', [0.45, 0.285, 0, 0.75], [0.77, 0.15, 0, 0.7]),
      S('washi-stripe-blue', [0.84, 0.095, 4, 0.38], [0.78, 0.455, 4, 0.33]),
      S('tape-clear', [0.62, 0.45, -35, 0.6], [0.34, 0.68, -35, 0.5]),
      S('sparkle', [0.53, 0.28, 0, 0.5], [0.9, 0.14, 0, 0.45]),
      S('fl-shortcake', [0.29, 0.55, 8, 0.5], [0.5, 0.4, 8, 0.45]),
      S('fl-pink-heart', [0.78, 0.88, -10, 0.45], [0.69, 0.85, -10, 0.4]),
    ],
  },
  {
    // Nắng mơ mộng: bóng lá trên mặt bần ấm, dải ảnh treo kẹp, thẻ nhạc, poster kẹp bướm, cụm polaroid
    id: 'polaroid', tone: 'warm', kind: 'deco',
    setup: { boardStyle: 'wood-cork', background: 'plain', bgColor: '#e9ead9', sunlight: 'leaves' },
    items: [
      B('plain-strip3', '#f0eee9', [0.12, 0.43, -2, 0.7], [0.18, 0.3, -2, 0.6]),
      S('note-blue', [0.52, 0.4, -4, 0.75], [0.75, 0.33, -4, 0.6]),
      T('dream on,\nlittle dreamer', 'playfair', INK, [0.52, 0.43, -4, 0.32], [0.75, 0.35, -4, 0.28]),
      B('card-music', null, [0.35, 0.52, 3, 0.7], [0.47, 0.3, 3, 0.5]),
      B('plain-polaroid', '#ffffff', [0.72, 0.38, 5, 0.85], [0.3, 0.66, 5, 0.65]),
      B('plain-polaroid', '#ffffff', [0.85, 0.6, -4, 0.8], [0.58, 0.75, -4, 0.6]),
      T('the little things', 'playfair', INK, [0.68, 0.82, -3, 0.45], [0.42, 0.9, -3, 0.38], { paper: 'label' }),
      T('2026 ✦', 'type', INK, [0.88, 0.87, 4, 0.36], [0.84, 0.6, 4, 0.34], { paper: 'tag' }),
      S('clip-binder-black', [0.12, 0.09, 0, 0.55], [0.18, 0.1, 0, 0.5]),
      S('clip-binder-pink', [0.52, 0.24, -4, 0.5], [0.75, 0.22, -4, 0.45]),
      S('tape-clear', [0.648, 0.21, -30, 0.55], [0.185, 0.565, -30, 0.5]),
      S('pin-mint', [0.85, 0.445, 0, 0.7], [0.58, 0.665, 0, 0.6]),
      S('fl-cherry-blossom', [0.635, 0.6, 0, 0.5], [0.17, 0.76, 0, 0.45]),
    ],
  },
  {
    // Kỷ niệm tình yêu: khung đôi giữa, 2 polaroid chồng mép, thư + giấy kẻ ô gài góc
    id: 'love', tone: 'blue', kind: 'deco',
    setup: { boardStyle: 'wood-cork', background: 'plain', bgColor: '#e3f2fd' },
    items: [
      B('letter-yellow', null, [0.11, 0.7, -5, 0.5], [0.3, 0.78, -5, 0.45]),
      B('plain-polaroid', '#ffffff', [0.27, 0.55, -6, 0.8], [0.27, 0.52, -6, 0.62]),
      B('plain-polaroid', '#ffffff', [0.73, 0.55, 5, 0.8], [0.73, 0.55, 5, 0.62]),
      B('plain-duo', '#ffffff', [0.5, 0.48, -2, 0.95], [0.5, 0.26, -2, 0.7]),
      S('note-grid', [0.88, 0.76, 4, 0.5], [0.72, 0.8, 4, 0.5]),
      T('grateful for\nevery little\nthing ♡', 'hand', INK, [0.88, 0.79, 4, 0.28], [0.72, 0.82, 4, 0.27]),
      T('Happy 9th Monthsary ♡', 'chubby', '#d0567f', [0.5, 0.1, -2, 0.55], [0.5, 0.07, -2, 0.45], { paper: 'label' }),
      T("let's start the journey", 'type', INK, [0.5, 0.78, 0, 0.42], [0.5, 0.385, 0, 0.32], { paper: 'label' }),
      S('washi-red-hearts', [0.27, 0.37, -8, 0.4], [0.27, 0.418, -8, 0.33]),
      S('washi-stars', [0.73, 0.37, 6, 0.4], [0.73, 0.448, 6, 0.33]),
      S('pin-pink', [0.5, 0.28, 0, 0.8], [0.5, 0.16, 0, 0.7]),
      S('tape-clear', [0.84, 0.63, 30, 0.5], [0.63, 0.71, -30, 0.45]),
      S('fl-two-hearts', [0.65, 0.28, 10, 0.5], [0.74, 0.16, 10, 0.45]),
      S('heart', [0.79, 0.71, 10, 0.4], [0.84, 0.63, 10, 0.35]),
    ],
  },
  {
    // Góc học tập: note vàng / xanh / kẻ ô chồng góc, ghim + kẹp giấy, 2 polaroid, thẻ mục tiêu
    id: 'study', tone: 'blue', kind: 'vision',
    setup: { boardStyle: 'wood-cork', background: 'plain', bgColor: '#eef1f4' },
    items: [
      S('note-yellow', [0.12, 0.25, -4, 0.55], [0.2, 0.14, -4, 0.5]),
      T('buy\nhighlighters', 'hand', INK, [0.115, 0.26, -4, 0.28], [0.19, 0.15, -4, 0.26]),
      S('note-blue', [0.235, 0.3, 5, 0.55], [0.41, 0.17, 5, 0.5]),
      T('exam week!\nfri · 9:00', 'hand', INK, [0.24, 0.32, 5, 0.28], [0.415, 0.18, 5, 0.26]),
      S('note-grid', [0.16, 0.68, -3, 0.6], [0.25, 0.5, -3, 0.55]),
      T('to read:\n· atomic habits\n· ikigai', 'hand', INK, [0.16, 0.71, -3, 0.27], [0.25, 0.52, -3, 0.25]),
      G('this week ✿', [['finish essay', true], ['read 20 pages'], ['drink more water']], [0.46, 0.5, -2, 1], [0.76, 0.25, 2, 0.7]),
      B('plain-polaroid', '#ffffff', [0.73, 0.36, 4, 0.8], [0.6, 0.52, 4, 0.62]),
      B('plain-polaroid', '#ffffff', [0.865, 0.6, -5, 0.75], [0.78, 0.7, -5, 0.6]),
      S('note-butter', [0.69, 0.74, 6, 0.5], [0.35, 0.76, 6, 0.45]),
      T('you got\nthis ✦', 'hand', INK, [0.69, 0.765, 6, 0.3], [0.35, 0.78, 6, 0.27]),
      T('MON · 07.12', 'type', INK, [0.37, 0.31, -6, 0.4], [0.25, 0.92, -2, 0.38], { paper: 'tag' }),
      T('one step at a time ✦', 'hand', INK, [0.44, 0.83, -3, 0.48], [0.64, 0.92, -3, 0.42], { paper: 'label' }),
      S('pin-pink', [0.12, 0.14, 0, 0.7], [0.2, 0.07, 0, 0.6]),
      S('pin-mint', [0.235, 0.18, 0, 0.7], [0.41, 0.09, 0, 0.6]),
      S('pin-butter', [0.22, 0.52, 15, 0.7], [0.33, 0.4, 15, 0.6]),
      S('pin-pink', [0.5, 0.35, 0, 0.7], [0.76, 0.175, 0, 0.6]),
      S('tape-clear', [0.675, 0.19, -35, 0.55], [0.48, 0.425, -30, 0.5]),
      S('pin-mint', [0.865, 0.45, 0, 0.65], [0.78, 0.605, 0, 0.6]),
      S('clip-binder-pink', [0.69, 0.61, 4, 0.45], [0.35, 0.678, 4, 0.42]),
    ],
  },
  {
    // Film hoài niệm: nắng cửa sổ, nền trầm ấm, dải 4 ô ngang, đĩa CD, polaroid, nhãn máy đánh chữ
    id: 'retro', tone: 'dark', kind: 'deco',
    setup: { boardStyle: 'wood-cork', background: 'plain', bgColor: '#5a4a42', sunlight: 'window' },
    items: [
      B('plain-hstrip4', '#2b2326', [0.31, 0.22, -2, 0.7], [0.5, 0.13, -2, 0.7]),
      B('cd-disc', null, [0.72, 0.31, 0, 0.8], [0.74, 0.39, 0, 0.65]),
      B('plain-landscape', '#f0eee9', [0.24, 0.61, 3, 0.88], [0.31, 0.37, 3, 0.75]),
      B('plain-polaroid', '#f0eee9', [0.44, 0.6, -5, 0.85], [0.63, 0.62, -5, 0.75]),
      S('note-grid', [0.82, 0.66, 5, 0.55], [0.28, 0.64, 5, 0.6]),
      T('keep the\nlittle\nmoments', 'type', INK, [0.82, 0.69, 5, 0.26], [0.28, 0.665, 5, 0.28]),
      T("summer '98 · film", 'type', INK, [0.23, 0.84, -2, 0.42], [0.38, 0.85, -2, 0.45], { paper: 'label' }),
      T('12.08.1998', 'type', INK, [0.45, 0.82, 3, 0.38], [0.68, 0.755, 3, 0.4], { paper: 'tag' }),
      S('washi-checker', [0.105, 0.105, -38, 0.3], [0.085, 0.05, -38, 0.28]),
      S('washi-checker', [0.51, 0.085, 38, 0.3], [0.915, 0.05, 38, 0.28]),
      S('pin-pink', [0.44, 0.42, 0, 0.7], [0.63, 0.515, 0, 0.6]),
      S('pin-mint', [0.24, 0.44, 0, 0.7], [0.31, 0.27, 0, 0.6]),
      S('clip-binder-black', [0.82, 0.5, 5, 0.5], [0.28, 0.525, 5, 0.45]),
      S('fe-film_frames', [0.66, 0.8, 10, 0.6], [0.82, 0.86, 10, 0.5]),
      S('star', [0.6, 0.12, 12, 0.4], [0.9, 0.26, 12, 0.35]),
    ],
  },
  {
    // Ước mơ 2027 (vision board): nền tím lavender, tiêu đề lớn, thẻ mục tiêu giữa, 2 polaroid 2 bên, 2 note động lực
    id: 'dream', tone: 'rose', kind: 'vision',
    setup: { boardStyle: 'wood-cork', background: 'plain', bgColor: '#f3edf9', frameColor: '#d9c8f0' },
    items: [
      B('plain-polaroid', '#ffffff', [0.17, 0.48, -5, 1], [0.27, 0.27, -5, 0.72]),
      B('plain-polaroid', '#ffffff', [0.83, 0.48, 5, 1], [0.73, 0.31, 5, 0.72]),
      G('my 2027 goals ✦', [['save for my dream trip'], ['learn something new'], ['sleep before 12'], ['be kind to myself']], [0.5, 0.5, -1, 1.15], [0.5, 0.6, -1, 0.88]),
      S('note-pink', [0.27, 0.84, 5, 0.6], [0.25, 0.85, 5, 0.55]),
      T('be the\nmain character\nof your life ♡', 'hand', INK, [0.27, 0.86, 5, 0.33], [0.25, 0.87, 5, 0.3]),
      S('note-butter', [0.73, 0.84, -4, 0.6], [0.75, 0.86, -4, 0.55]),
      T('health ✓\nhappiness ✓\nmore travel ✓', 'hand', INK, [0.73, 0.86, -4, 0.33], [0.75, 0.88, -4, 0.3]),
      T('VISION BOARD 2027', 'chubby', '#9a72c4', [0.5, 0.1, -2, 0.62], [0.5, 0.07, -2, 0.5], { paper: 'label' }),
      T('dream it · plan it · do it', 'hand', INK, [0.5, 0.2, 0, 0.45], [0.5, 0.445, 0, 0.4], { paper: 'label' }),
      { ...S('clip-binder-pink', [0.17, 0.27, 0, 0.55], [0.27, 0.165, 0, 0.5]), tint: '#b9a3ec' },
      S('pin-pink', [0.83, 0.29, 0, 0.75], [0.73, 0.21, 0, 0.65]),
      S('pin-mint', [0.27, 0.68, 0, 0.65], [0.25, 0.745, 0, 0.6]),
      S('tape-clear', [0.73, 0.69, 20, 0.5], [0.75, 0.755, 20, 0.45]),
      S('fl-glowing-star', [0.9, 0.12, 12, 0.45], [0.88, 0.05, 12, 0.4]),
      S('sparkle', [0.1, 0.13, -10, 0.4], [0.12, 0.05, -10, 0.35]),
      S('fl-rainbow', [0.88, 0.78, 8, 0.45], [0.9, 0.47, 8, 0.4]),
      S('fl-cherry-blossom', [0.08, 0.76, 0, 0.4], [0.08, 0.47, 0, 0.35]),
    ],
  },
  {
    // Vintage ren & hoa: nắng voan buổi sáng, thư viền ren góc trái, dải 3 ô kẹp tròn, polaroid + ảnh ngang chồng góc
    id: 'vintage', tone: 'warm', kind: 'deco',
    setup: { boardStyle: 'wood-cork', background: 'plain', bgColor: '#efe7da', frameColor: '#f3e6d3', sunlight: 'sheer', sunTime: 'morning' },
    items: [
      B('letter-lace', null, [0.16, 0.5, -4, 0.85], [0.27, 0.25, -4, 0.62]),
      B('plain-strip3', '#f0eee9', [0.36, 0.5, 3, 0.82], [0.58, 0.25, 3, 0.6]),
      B('plain-polaroid', '#ffffff', [0.55, 0.38, 4, 1], [0.3, 0.6, 4, 0.75]),
      B('plain-landscape', '#ffffff', [0.7, 0.62, -4, 0.95], [0.62, 0.72, -4, 0.7]),
      S('note-grid', [0.88, 0.3, 5, 0.6], [0.83, 0.43, 5, 0.48]),
      T('the little\nthings in\nlife ✿', 'cormorant', INK, [0.88, 0.32, 5, 0.36], [0.83, 0.445, 5, 0.3]),
      T('collect moments', 'cormorant', INK, [0.42, 0.9, -2, 0.55], [0.42, 0.88, -2, 0.48], { paper: 'label' }),
      T('06 · 12 · 2026', 'type', INK, [0.89, 0.62, 4, 0.4], [0.78, 0.94, 3, 0.36], { paper: 'tag' }),
      S('clip-bulldog-pink', [0.36, 0.14, 0, 0.65], [0.58, 0.07, 0, 0.58]),
      S('tape-clear', [0.55, 0.17, -6, 0.55], [0.3, 0.49, -6, 0.48]),
      S('washi-kraft', [0.81, 0.45, 32, 0.32], [0.79, 0.63, 32, 0.3]),
      { ...S('pin-pink', [0.88, 0.15, 0, 0.62], [0.83, 0.345, 0, 0.56]), tint: '#d2b39a' },
      S('fl-cherry-blossom', [0.05, 0.1, 0, 0.42], [0.08, 0.04, 0, 0.38]),
      S('fl-tulip', [0.95, 0.88, 10, 0.42], [0.92, 0.6, 10, 0.38]),
    ],
  },
  {
    // Góc cà phê: mái hiên đỏ + nắng rèm sáo buổi chiều; bố cục hạ thấp dưới mái hiên. Khung 4 ô trái, donut + polaroid chồng góc phải
    id: 'cafe', tone: 'warm', kind: 'deco',
    setup: { boardStyle: 'wood-cork', background: 'plain', bgColor: '#f3e5d8', frameColor: '#f3e6d3', drape: 'awning', drapeColor: '#c8303d', sunlight: 'blinds' },
    items: [
      B('grid-studio', null, [0.2, 0.62, -3, 0.62], [0.3, 0.42, -3, 0.5]),
      B('cut-donut', null, [0.48, 0.5, 4, 0.8], [0.72, 0.35, 4, 0.55]),
      B('plain-polaroid', '#ffffff', [0.62, 0.64, -5, 0.95], [0.68, 0.52, -5, 0.7]),
      S('note-butter', [0.84, 0.48, 5, 0.6], [0.3, 0.75, 4, 0.5]),
      T("today's mood:\niced latte & calm ♡", 'hand', INK, [0.84, 0.5, 5, 0.3], [0.3, 0.77, 4, 0.27]),
      T('cafe · 15:30', 'type', INK, [0.84, 0.74, -3, 0.42], [0.72, 0.7, -3, 0.38], { paper: 'tag' }),
      T('slow afternoons', 'hand', INK, [0.42, 0.9, -2, 0.5], [0.64, 0.86, -2, 0.45], { paper: 'label' }),
      S('tape-clear', [0.2, 0.34, -4, 0.55], [0.3, 0.265, -4, 0.48]),
      S('pin-pink', [0.62, 0.45, 0, 0.65], [0.68, 0.42, 0, 0.6]),
      S('pin-mint', [0.84, 0.36, 0, 0.6], [0.3, 0.68, 0, 0.55]),
      S('fl-hot-beverage', [0.93, 0.62, 8, 0.5], [0.46, 0.81, 8, 0.45]),
      S('fl-shortcake', [0.75, 0.62, -6, 0.44], [0.15, 0.85, -6, 0.42]),
      S('fl-cookie', [0.76, 0.36, 10, 0.42], [0.44, 0.69, 10, 0.4]),
    ],
  },
  {
    // Nhật ký social: bảng trắng kẻ ô, nền caro tím; thẻ bài đăng trái, thẻ nhạc chồng góc trên phải, polaroid + note dưới phải
    id: 'social', tone: 'rose', kind: 'deco',
    setup: { boardStyle: 'white-grid', background: 'check-pastel', checkColor: '#d9c2f0', frameColor: '#ffffff' },
    items: [
      B('card-post', null, [0.2, 0.52, -4, 0.85], [0.3, 0.29, -4, 0.62]),
      B('card-music', null, [0.38, 0.4, 5, 0.75], [0.6, 0.25, 5, 0.55]),
      B('plain-polaroid', '#ffffff', [0.62, 0.6, -4, 1], [0.34, 0.69, -4, 0.72]),
      S('note-blue', [0.77, 0.7, 5, 0.62], [0.58, 0.77, 5, 0.5]),
      T('posted ✓\nliked ♡\nsaved forever', 'hand', INK, [0.77, 0.72, 5, 0.3], [0.58, 0.79, 5, 0.27]),
      T('my little feed', 'chubby', '#8a63c7', [0.7, 0.18, -2, 0.58], [0.5, 0.5, -2, 0.5], { paper: 'label' }),
      T('online · 9:41', 'type', INK, [0.86, 0.38, 4, 0.4], [0.8, 0.585, 4, 0.36], { paper: 'tag' }),
      S('washi-lav', [0.2, 0.19, -8, 0.4], [0.3, 0.115, -8, 0.36]),
      S('washi-checker', [0.62, 0.4, -10, 0.35], [0.34, 0.58, -10, 0.3]),
      S('tape-clear', [0.83, 0.57, 20, 0.48], [0.66, 0.695, 20, 0.42]),
      S('fl-camera', [0.48, 0.86, -8, 0.5], [0.84, 0.88, -8, 0.45]),
    ],
  },
  {
    // Chăm sóc bản thân (vision): bảng trắng viền hồng, nắng voan sáng; thẻ mục tiêu giữa, dải 4 ô trái, polaroid + ảnh ngang phải
    id: 'glowup', tone: 'rose', kind: 'vision',
    setup: { boardStyle: 'white-grid', background: 'plain', bgColor: '#fdf2f4', frameColor: '#f4b8c8', sunlight: 'sheer', sunTime: 'morning' },
    items: [
      B('strip-pastel', null, [0.1, 0.5, -3, 0.62], [0.15, 0.26, -3, 0.45]),
      B('plain-polaroid', '#ffffff', [0.72, 0.33, 5, 1], [0.45, 0.2, 4, 0.66]),
      B('plain-landscape', '#ffffff', [0.8, 0.66, -4, 0.95], [0.71, 0.33, -4, 0.55]),
      G('daily self-care ♡', [['skincare & hydrate', true], ['move 30 mins'], ['journal 10 mins'], ['sleep before 11:30']], [0.4, 0.5, -1, 1.2], [0.5, 0.62, -1, 0.95]),
      S('note-pink', [0.25, 0.8, 5, 0.55], [0.3, 0.86, 5, 0.45]),
      T("slow down,\nyou're doing fine ♡", 'hand', INK, [0.25, 0.82, 5, 0.3], [0.3, 0.88, 5, 0.26]),
      T('SOFT ERA 2026', 'chubby', '#d0567f', [0.4, 0.14, -2, 0.62], [0.62, 0.44, -2, 0.44], { paper: 'label' }),
      S('tape-clear', [0.1, 0.12, -4, 0.5], [0.15, 0.07, -4, 0.42]),
      S('tape-clear', [0.72, 0.13, 8, 0.55], [0.45, 0.105, 8, 0.45]),
      S('washi-sakura', [0.91, 0.5, 32, 0.32], [0.83, 0.26, 32, 0.28]),
      S('fl-sparkling-heart', [0.58, 0.85, 0, 0.45], [0.75, 0.86, 0, 0.42]),
    ],
  },
  {
    // Chuyến đi mơ ước (vision): nắng cửa sổ buổi chiều; ảnh ngang + 2 polaroid chồng góc, thư xanh gài góc trái dưới, thẻ mục tiêu phải
    id: 'travel', tone: 'blue', kind: 'vision',
    setup: { boardStyle: 'wood-cork', background: 'plain', bgColor: '#e6eef2', frameColor: '#8a5a3c', sunlight: 'window' },
    items: [
      B('letter-blue', null, [0.14, 0.66, -4, 0.68], [0.22, 0.8, -4, 0.48]),
      B('plain-landscape', '#ffffff', [0.36, 0.3, -3, 1], [0.37, 0.17, -3, 0.7]),
      B('plain-polaroid', '#ffffff', [0.37, 0.72, 5, 0.9], [0.67, 0.2, 5, 0.65]),
      B('plain-polaroid', '#ffffff', [0.53, 0.55, -5, 0.9], [0.5, 0.38, -5, 0.65]),
      G('bucket list ✈', [['kyoto in autumn'], ['northern lights'], ['road trip by the sea'], ['keep a travel journal']], [0.8, 0.42, 2, 1.15], [0.6, 0.63, 2, 0.88]),
      T('NEXT STOP ✈', 'type', INK, [0.78, 0.76, -3, 0.48], [0.74, 0.9, -3, 0.42], { paper: 'tag' }),
      S('washi-stripe-blue', [0.36, 0.11, -6, 0.38], [0.37, 0.075, -6, 0.34]),
      S('washi-kraft', [0.6, 0.38, 35, 0.3], [0.61, 0.29, 35, 0.28]),
      S('tape-clear', [0.37, 0.53, 6, 0.5], [0.67, 0.105, 6, 0.44]),
      S('fe-world_map', [0.53, 0.2, -6, 0.55], [0.14, 0.33, -6, 0.5]),
      S('fl-camera', [0.6, 0.84, 8, 0.5], [0.86, 0.4, 8, 0.45]),
    ],
  },
  {
    // Tập trung & mục tiêu (vision): tối giản, bảng trắng viền than, nắng rèm sáo; thẻ mục tiêu trái, ảnh kẹp bướm đen phải
    id: 'career', tone: 'warm', kind: 'vision',
    setup: { boardStyle: 'white-grid', background: 'plain', bgColor: '#eceae4', frameColor: '#3b3a4a', sunlight: 'blinds' },
    items: [
      G('Q4 focus ✦', [['finish main project', true], ['read 1 book / month'], ['deep work 2h daily'], ['save 30% income']], [0.27, 0.52, -1, 1.25], [0.5, 0.28, -1, 0.92]),
      B('plain-landscape', '#ffffff', [0.6, 0.36, 3, 1.05], [0.38, 0.58, 3, 0.66]),
      B('plain-polaroid', '#ffffff', [0.8, 0.58, -4, 0.95], [0.67, 0.64, -4, 0.66]),
      S('note-butter', [0.56, 0.78, 4, 0.6], [0.3, 0.84, 4, 0.45]),
      T('less noise,\nmore focus', 'type', INK, [0.56, 0.81, 4, 0.3], [0.3, 0.865, 4, 0.26]),
      T('DEEP WORK', 'type', INK, [0.27, 0.16, -2, 0.5], [0.5, 0.07, -2, 0.45], { paper: 'tag' }),
      T('2026', 'type', INK, [0.9, 0.86, 3, 0.42], [0.75, 0.86, 3, 0.38], { paper: 'tag' }),
      S('clip-binder-black', [0.6, 0.16, 0, 0.6], [0.38, 0.49, 0, 0.52]),
      S('clip-binder-black', [0.8, 0.39, -4, 0.55], [0.67, 0.545, -4, 0.5]),
      S('washi-grid', [0.56, 0.63, -6, 0.32], [0.3, 0.755, -6, 0.3]),
      S('tape-clear', [0.87, 0.76, -35, 0.45], [0.77, 0.735, -35, 0.4]),
    ],
  },
];

export const getTemplate = (id) => TEMPLATES.find((t) => t.id === id);

/**
 * Bảng (chưa có id/ngày) từ mẫu ở tỷ lệ cho trước.
 * photos: ảnh đã có (khi đổi mẫu) → điền lần lượt vào các ô trống của mẫu mới.
 */
export function templateBoard(tpl, ratio, photos = []) {
  const board = { ratio, ...tpl.setup };
  const queue = [...photos];
  const items = tpl.items.map((src) => {
    const [u, v, rotation, s] = ratio === 'phone' ? src.p : src.d;
    const scale = Math.round(s * (ratio === 'phone' ? PHONE_BOOST : 1) * 1000) / 1000;
    const { d, p, boothColor, ...rest } = src;
    const item = { id: newId('i'), ...rest, ...placeOnSurface(board, u, v), rotation, scale };
    if (src.type === 'booth') {
      item.slots = BOOTHS[src.template].slots.map(() => queue.shift() ?? null);
      if (BOOTHS[src.template].plain) item.color = boothColor;
    }
    return item;
  });
  return { ...board, items };
}

/** Ảnh người dùng đã gắn trên bảng (theo thứ tự), để giữ lại khi đổi mẫu. */
export function boardPhotos(board) {
  const ids = [];
  for (const it of board.items) {
    if (it.type === 'booth') it.slots.forEach((s) => s && ids.push(s));
    else if (it.type === 'photo') ids.push(it.imageId);
  }
  return ids;
}
