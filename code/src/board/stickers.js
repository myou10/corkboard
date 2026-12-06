// Thư viện vật trang trí. Washi tape + giấy ghi chú tự vẽ bằng SVG (thuộc dự án).
// Mỗi vật: id, nhóm (cat), kích thước chuẩn trên bảng (w, h) và mã SVG.
// Màu theo bảng màu pastel ở UI_DESIGN.md.
// Ngoài ra có sticker lấy từ nguồn miễn phí (file trong public/assets/stickers/, nguồn ghi ở CREDITS.md):
//   - Microsoft Fluent Emoji (bản 3D, PNG 256px) – giấy phép MIT
//   - Google Noto Animated Emoji (GIF, đã thu nhỏ 160px) – giấy phép CC BY 4.0
import { decodeGif, addAnimSource } from './anim.js';
import { FLUENT_LIB, NOTO_LIB } from './emojiLib.js';

function svg(vbW, vbH, body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${vbW * 4}" height="${vbH * 4}" viewBox="0 0 ${vbW} ${vbH}">${body}</svg>`;
}

const WASHI_EDGE =
  'M6 0 L254 0 L260 7 L254 14 L260 21 L254 28 L260 35 L254 42 L260 49 L254 56 L6 56 L0 49 L6 42 L0 35 L6 28 L0 21 L6 14 L0 7 Z';

const washi = (defs, fill) =>
  svg(260, 56, `<defs>${defs}</defs><path d="${WASHI_EDGE}" fill="${fill}" opacity=".9"/>`);

const LIST = [
  // ---- Washi tape ----
  {
    id: 'washi-pink', cat: 'washi', w: 300,
    svg: washi(
      `<pattern id="p" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
         <rect width="14" height="14" fill="#f6c5d2"/><rect width="6" height="14" fill="#fff" opacity=".45"/></pattern>`,
      'url(#p)'),
  },
  {
    id: 'washi-mint', cat: 'washi', w: 300,
    svg: washi(
      `<pattern id="p" width="16" height="16" patternUnits="userSpaceOnUse">
         <rect width="16" height="16" fill="#bfe0c9"/><circle cx="8" cy="8" r="3" fill="#fff" opacity=".85"/></pattern>`,
      'url(#p)'),
  },
  {
    id: 'washi-lav', cat: 'washi', w: 300,
    svg: washi(
      `<pattern id="p" width="20" height="20" patternUnits="userSpaceOnUse">
         <rect width="20" height="20" fill="#f1ecfb"/><rect width="10" height="20" fill="#cfc3ee" opacity=".55"/>
         <rect width="20" height="10" fill="#cfc3ee" opacity=".55"/></pattern>`,
      'url(#p)'),
  },

  // Thêm mẫu washi (tự vẽ): mỗi mẫu = [id, màu nền, hoa văn SVG lặp lại, kích thước ô lặp, xoay]
  ...[
    ['washi-stripe-blue', '#d9ebf7', '<rect width="7" height="14" fill="#8ec1e3" opacity=".8"/>', 14, 45],
    ['washi-dots-pink', '#fff4f6', '<circle cx="9" cy="9" r="3.6" fill="#f2a7bd"/>', 18, 0],
    ['washi-gingham', '#fff', '<rect width="16" height="8" fill="#f08fa6" opacity=".45"/><rect width="8" height="16" fill="#f08fa6" opacity=".45"/>', 16, 0],
    ['washi-hearts', '#fbd3df', '<path d="M11 15 C6 11.5 4.5 9 6 7 C7.5 5 10 5.5 11 7.2 C12 5.5 14.5 5 16 7 C17.5 9 16 11.5 11 15Z" fill="#fff"/>', 22, 0],
    ['washi-stars', '#3b4a75', '<path d="M11 4 L12.8 8.6 L17.6 8.8 L13.8 11.8 L15.2 16.5 L11 13.8 L6.8 16.5 L8.2 11.8 L4.4 8.8 L9.2 8.6Z" fill="#f8d66d"/>', 22, 0],
    ['washi-grid', '#fffaf0', '<path d="M0 .5 H12 M.5 0 V12" stroke="#c9b8a6" stroke-width="1"/>', 12, 0],
    ['washi-kraft', '#c8a27c', '<circle cx="5" cy="5" r="1.8" fill="#fff" opacity=".8"/><circle cx="15" cy="15" r="1.8" fill="#fff" opacity=".8"/>', 20, 0],
    ['washi-rainbow', '#ffd6d6', '<rect y="0" width="10" height="9.33" fill="#ffd6d6"/><rect y="9.33" width="10" height="9.33" fill="#ffe9c7"/><rect y="18.67" width="10" height="9.33" fill="#fff6c2"/><rect y="28" width="10" height="9.33" fill="#d8f3d4"/><rect y="37.33" width="10" height="9.33" fill="#d3e8fb"/><rect y="46.67" width="10" height="9.33" fill="#e6dcfa"/>', 56, 0, 10],
    ['washi-lemon', '#fff3b0', '<rect width="6" height="12" fill="#fff" opacity=".75"/>', 12, 0],
    ['washi-cloud', '#cfe6f7', '<g fill="#fff"><circle cx="10" cy="14" r="5"/><circle cx="16" cy="11" r="6"/><circle cx="22" cy="14" r="5"/><rect x="10" y="14" width="12" height="5"/></g>', 32, 0],
    ['washi-flower', '#cfeadb', '<g fill="#fff"><circle cx="12" cy="8" r="2.8"/><circle cx="16" cy="11" r="2.8"/><circle cx="14.5" cy="15.5" r="2.8"/><circle cx="9.5" cy="15.5" r="2.8"/><circle cx="8" cy="11" r="2.8"/></g><circle cx="12" cy="12" r="2.2" fill="#f6c453"/>', 24, 0],
    ['washi-checker', '#fff', '<rect width="8" height="8" fill="#3d3336"/><rect x="8" y="8" width="8" height="8" fill="#3d3336"/>', 16, 0],
    ['washi-red-hearts', '#fff', '<path d="M11 15 C6 11.5 4.5 9 6 7 C7.5 5 10 5.5 11 7.2 C12 5.5 14.5 5 16 7 C17.5 9 16 11.5 11 15Z" fill="#e04a5f"/>', 22, 0],
    ['washi-polka-lav', '#cdbff0', '<circle cx="11" cy="11" r="5.5" fill="#fff" opacity=".85"/>', 22, 0],
    ['washi-zigzag', '#ffd8c2', '<path d="M0 10 L5 5 L10 10 L15 5 L20 10" fill="none" stroke="#fff" stroke-width="2.2"/>', 20, 0, 20, 14],
    ['washi-gold', '#e9c977', '<path d="M6 2 L7 5 L10 6 L7 7 L6 10 L5 7 L2 6 L5 5Z" fill="#fff8dc"/><circle cx="16" cy="15" r="1" fill="#fff8dc"/>', 20, 0],
    ['washi-mint-stripe', '#bfe0c9', '<rect width="5" height="10" fill="#fff" opacity=".6"/>', 10, 0],
    ['washi-sakura', '#fde3ea', '<g fill="#f4a3bb"><ellipse cx="12" cy="8" rx="2.2" ry="3.4"/><ellipse cx="12" cy="16" rx="2.2" ry="3.4"/><ellipse cx="8" cy="12" rx="3.4" ry="2.2"/><ellipse cx="16" cy="12" rx="3.4" ry="2.2"/></g><circle cx="12" cy="12" r="1.6" fill="#fff"/>', 26, 15],
  ].map(([id, bg, motif, size, rot, w = size, h = size]) => ({
    id, cat: 'washi', w: 300,
    svg: washi(
      `<pattern id="p" width="${w}" height="${h}" patternUnits="userSpaceOnUse"${rot ? ` patternTransform="rotate(${rot})"` : ''}>
         <rect width="${w}" height="${h}" fill="${bg}"/>${motif}</pattern>`,
      'url(#p)'),
  })),

  // ---- Note ----
  {
    id: 'note-yellow', cat: 'note', w: 300,
    svg: svg(100, 100, `
      <rect width="100" height="100" fill="#fbe7a6"/>
      <rect width="100" height="14" fill="#f3d679" opacity=".55"/>
      <path d="M100 84 L84 100 L100 100 Z" fill="#e8cf86"/>`),
  },
  {
    id: 'note-pink', cat: 'note', w: 300,
    svg: svg(100, 100, `
      <rect width="100" height="100" fill="#fce3ea"/>
      ${[24, 36, 48, 60, 72, 84].map((y) => `<line x1="0" x2="100" y1="${y}" y2="${y}" stroke="#f2bfcd" stroke-width=".8"/>`).join('')}
      <line x1="14" x2="14" y1="0" y2="100" stroke="#e98aa8" stroke-width=".8" opacity=".7"/>`),
  },

  // Giấy kẻ ô vuông trắng ngà, gáy lò xo (xé từ sổ)
  {
    id: 'note-grid', cat: 'note', w: 280,
    svg: svg(100, 124, `
      <defs><linearGradient id="wire" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4f4f6"/><stop offset=".5" stop-color="#9a9ca6"/><stop offset="1" stop-color="#e2e3e8"/></linearGradient></defs>
      <path d="M0 10 L100 10 L100 124 L0 124 Z" fill="#fffdf6"/>
      <g stroke="#cfdbe6" stroke-width=".45"><line x1="0" x2="100" y1="22" y2="22"/><line x1="0" x2="100" y1="30" y2="30"/><line x1="0" x2="100" y1="38" y2="38"/><line x1="0" x2="100" y1="46" y2="46"/><line x1="0" x2="100" y1="54" y2="54"/><line x1="0" x2="100" y1="62" y2="62"/><line x1="0" x2="100" y1="70" y2="70"/><line x1="0" x2="100" y1="78" y2="78"/><line x1="0" x2="100" y1="86" y2="86"/><line x1="0" x2="100" y1="94" y2="94"/><line x1="0" x2="100" y1="102" y2="102"/><line x1="0" x2="100" y1="110" y2="110"/><line x1="0" x2="100" y1="118" y2="118"/><line y1="14" y2="124" x1="6" x2="6"/><line y1="14" y2="124" x1="14" x2="14"/><line y1="14" y2="124" x1="22" x2="22"/><line y1="14" y2="124" x1="30" x2="30"/><line y1="14" y2="124" x1="38" x2="38"/><line y1="14" y2="124" x1="46" x2="46"/><line y1="14" y2="124" x1="54" x2="54"/><line y1="14" y2="124" x1="62" x2="62"/><line y1="14" y2="124" x1="70" x2="70"/><line y1="14" y2="124" x1="78" x2="78"/><line y1="14" y2="124" x1="86" x2="86"/><line y1="14" y2="124" x1="94" x2="94"/></g>
      <path d="M0 10 L100 10 L100 16 L0 16 Z" fill="#f1ebe0"/>
      <g transform="translate(10 0)"><circle cx="0" cy="12" r="2.1" fill="#d9cfc4"/><path d="M-1.6 12 C-1.6 4 3 2 3.4 7" fill="none" stroke="url(#wire)" stroke-width="1.6" stroke-linecap="round"/></g><g transform="translate(19 0)"><circle cx="0" cy="12" r="2.1" fill="#d9cfc4"/><path d="M-1.6 12 C-1.6 4 3 2 3.4 7" fill="none" stroke="url(#wire)" stroke-width="1.6" stroke-linecap="round"/></g><g transform="translate(28 0)"><circle cx="0" cy="12" r="2.1" fill="#d9cfc4"/><path d="M-1.6 12 C-1.6 4 3 2 3.4 7" fill="none" stroke="url(#wire)" stroke-width="1.6" stroke-linecap="round"/></g><g transform="translate(37 0)"><circle cx="0" cy="12" r="2.1" fill="#d9cfc4"/><path d="M-1.6 12 C-1.6 4 3 2 3.4 7" fill="none" stroke="url(#wire)" stroke-width="1.6" stroke-linecap="round"/></g><g transform="translate(46 0)"><circle cx="0" cy="12" r="2.1" fill="#d9cfc4"/><path d="M-1.6 12 C-1.6 4 3 2 3.4 7" fill="none" stroke="url(#wire)" stroke-width="1.6" stroke-linecap="round"/></g><g transform="translate(55 0)"><circle cx="0" cy="12" r="2.1" fill="#d9cfc4"/><path d="M-1.6 12 C-1.6 4 3 2 3.4 7" fill="none" stroke="url(#wire)" stroke-width="1.6" stroke-linecap="round"/></g><g transform="translate(64 0)"><circle cx="0" cy="12" r="2.1" fill="#d9cfc4"/><path d="M-1.6 12 C-1.6 4 3 2 3.4 7" fill="none" stroke="url(#wire)" stroke-width="1.6" stroke-linecap="round"/></g><g transform="translate(73 0)"><circle cx="0" cy="12" r="2.1" fill="#d9cfc4"/><path d="M-1.6 12 C-1.6 4 3 2 3.4 7" fill="none" stroke="url(#wire)" stroke-width="1.6" stroke-linecap="round"/></g><g transform="translate(82 0)"><circle cx="0" cy="12" r="2.1" fill="#d9cfc4"/><path d="M-1.6 12 C-1.6 4 3 2 3.4 7" fill="none" stroke="url(#wire)" stroke-width="1.6" stroke-linecap="round"/></g><g transform="translate(91 0)"><circle cx="0" cy="12" r="2.1" fill="#d9cfc4"/><path d="M-1.6 12 C-1.6 4 3 2 3.4 7" fill="none" stroke="url(#wire)" stroke-width="1.6" stroke-linecap="round"/></g>`),
  },
  // Giấy note trơn màu bơ, góc dưới hơi quăn
  {
    id: 'note-butter', cat: 'note', w: 280,
    svg: svg(100, 100, `
      <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff4c4"/><stop offset="1" stop-color="#fbe9a2"/></linearGradient>
      <linearGradient id="c" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fffbe6"/><stop offset="1" stop-color="#e9d58b"/></linearGradient></defs>
      <path d="M0 0 H100 V86 Q99 99 86 100 H0 Z" fill="url(#g)"/>
      <rect width="100" height="12" fill="#f6df8a" opacity=".45"/>
      <path d="M86 100 Q88 90 100 86 Q93 94 86 100 Z" fill="url(#c)"/>`),
  },
  // Giấy note xanh pastel kẻ dòng mờ
  {
    id: 'note-blue', cat: 'note', w: 280,
    svg: svg(100, 100, `
      <rect width="100" height="100" fill="#dcebf8"/>
      <rect width="100" height="12" fill="#c3dcf2" opacity=".7"/>
      <line x1="8" x2="92" y1="30" y2="30" stroke="#b5cfe8" stroke-width=".7"/><line x1="8" x2="92" y1="42" y2="42" stroke="#b5cfe8" stroke-width=".7"/><line x1="8" x2="92" y1="54" y2="54" stroke="#b5cfe8" stroke-width=".7"/><line x1="8" x2="92" y1="66" y2="66" stroke="#b5cfe8" stroke-width=".7"/><line x1="8" x2="92" y1="78" y2="78" stroke="#b5cfe8" stroke-width=".7"/><line x1="8" x2="92" y1="90" y2="90" stroke="#b5cfe8" stroke-width=".7"/>`),
  },
  // Mẩu băng keo trong mờ (dán chéo góc ảnh)
  {
    id: 'tape-clear', cat: 'washi', w: 150, soft: true,
    svg: svg(120, 40, `
      <path d="M4 2 L116 0 L119 6 L115 12 L120 19 L115 26 L119 33 L116 40 L4 38 L1 32 L5 26 L0 19 L5 12 L0 6 Z"
        fill="#ffffff" fill-opacity=".52" stroke="#ffffff" stroke-opacity=".8" stroke-width=".8"/>
      <path d="M10 8 L110 6" stroke="#ffffff" stroke-opacity=".7" stroke-width="2.2" stroke-linecap="round"/>`),
  },
  // Kẹp bướm (hồng / đen): thân sơn lì hơi thang, 2 mép dưới gập, khía giữa; 1 vòng tay cầm thép hình giọt
  ...[['clip-binder-pink', '#f7b9cd', '#eb9cb7', '#c97894'], ['clip-binder-black', '#554c50', '#332b2e', '#171214']].map(([id, hi, mid, lo]) => ({
    id, cat: 'pin', w: 96,
    svg: svg(60, 72, `
      <defs>
        <linearGradient id="b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${hi}"/><stop offset=".5" stop-color="${mid}"/><stop offset="1" stop-color="${lo}"/></linearGradient>
        <linearGradient id="s" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7d808a"/><stop offset=".35" stop-color="#ffffff"/><stop offset=".6" stop-color="#c9ccd3"/><stop offset="1" stop-color="#6f727b"/></linearGradient>
      </defs>
      <path d="M21 40 C21 31 25.5 27 26 21 C26.5 15 21 11 23 6 Q30 -1.5 37 6 C39 11 33.5 15 34 21 C34.5 27 39 31 39 40"
        fill="none" stroke="#5b5e66" stroke-opacity=".35" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round" transform="translate(.8 1)"/>
      <path d="M21 40 C21 31 25.5 27 26 21 C26.5 15 21 11 23 6 Q30 -1.5 37 6 C39 11 33.5 15 34 21 C34.5 27 39 31 39 40"
        fill="none" stroke="url(#s)" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M8 37 Q8 35 10 35 L50 35 Q52 35 52 37 L55 62 Q55 64 53 64 L7 64 Q5 64 5 62 Z" fill="url(#b)"/>
      <path d="M10 37.5 L50 37.5" stroke="#ffffff" stroke-opacity=".5" stroke-width="1.4" stroke-linecap="round"/>
      <path d="M11 42 L9.5 58" stroke="#ffffff" stroke-opacity=".28" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M5 60 L18 60 L18 67 Q18 68 17 68 L6 68 Q5 68 5 67 Z" fill="${lo}"/>
      <path d="M42 60 L55 60 L55 67 Q55 68 54 68 L43 68 Q42 68 42 67 Z" fill="${lo}"/>
      <path d="M6 60.5 H17 M43 60.5 H54" stroke="#ffffff" stroke-opacity=".35" stroke-width="1"/>
      <path d="M25 64 L25 66 Q25 67 26 67 L34 67 Q35 67 35 66 L35 64 Z" fill="${lo}"/>
      <path d="M18.5 35.2 Q21 33.6 23.5 35.2 M36.5 35.2 Q39 33.6 41.5 35.2" fill="none" stroke="url(#s)" stroke-width="1.6"/>`),
  })),
  // Kẹp tròn hồng (bulldog): vòng tròn có lỗ, cổ đứng có chốt 2 bên, miệng kẹp ngang mép lượn sóng
  {
    id: 'clip-bulldog-pink', cat: 'pin', w: 80,
    svg: svg(60, 64, `
      <defs>
        <linearGradient id="p" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f8d3df"/><stop offset=".5" stop-color="#eab4c7"/><stop offset="1" stop-color="#d295ab"/></linearGradient>
        <linearGradient id="j" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6cddb"/><stop offset=".55" stop-color="#e8b0c3"/><stop offset="1" stop-color="#d397ad"/></linearGradient>
      </defs>
      <circle cx="17.5" cy="37" r="3.4" fill="#dba2b6"/><circle cx="16.8" cy="36.3" r="1.4" fill="#f4cdda"/>
      <rect x="38" y="35.8" width="9" height="2.6" rx="1.2" fill="#d99fb4"/>
      <path d="M21 28 L39 28 L41 44 L19 44 Z" fill="url(#p)"/>
      <path d="M13 17 a17 17 0 1 0 34 0 a17 17 0 1 0 -34 0 Z M23.5 17 a6.5 6.5 0 1 1 13 0 a6.5 6.5 0 1 1 -13 0 Z" fill="url(#p)" fill-rule="evenodd"/>
      <circle cx="30" cy="17" r="10.5" fill="none" stroke="#c98aa1" stroke-opacity=".35" stroke-width="2"/>
      <circle cx="30" cy="17" r="6.5" fill="none" stroke="#b97a91" stroke-opacity=".5" stroke-width="1"/>
      <path d="M17 10 Q21 3 29 2" fill="none" stroke="#ffffff" stroke-opacity=".55" stroke-width="1.8" stroke-linecap="round"/>
      <path d="M8 43 Q8 40.5 10.5 40.5 L49.5 40.5 Q52 40.5 52 43 L52 55 Q49.5 60 46.5 56.5 Q43.5 60 40.5 56.5 Q37.5 60 34.5 56.5 Q31.5 60 28.5 56.5 Q25.5 60 22.5 56.5 Q19.5 60 16.5 56.5 Q13.5 60 10.5 56.5 Q8 58 8 55 Z" fill="url(#j)"/>
      <path d="M10.5 43.5 L49.5 43.5" stroke="#ffffff" stroke-opacity=".5" stroke-width="1.4" stroke-linecap="round"/>
      <path d="M8.5 50 L51.5 50" stroke="#c98aa1" stroke-opacity=".25" stroke-width="1"/>`),
  },
  // Kẹp gỗ nhỏ (kẹp phơi) có lò xo
  {
    id: 'clip-wood', cat: 'pin', w: 46, hidden: true, // đã bỏ khỏi ngăn; giữ để bảng cũ vẫn mở được
    svg: svg(24, 90, `
      <defs><linearGradient id="w" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#c99a68"/><stop offset=".4" stop-color="#ecc895"/><stop offset="1" stop-color="#b78550"/></linearGradient>
      <linearGradient id="s" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7c7f88"/><stop offset=".5" stop-color="#f4f5f8"/><stop offset="1" stop-color="#7c7f88"/></linearGradient></defs>
      <path d="M3 2 Q3 0 5 0 L11 0 L11 88 Q8 90 6 88 Z" fill="url(#w)"/>
      <path d="M13 0 L19 0 Q21 0 21 2 L18 88 Q16 90 13 88 Z" fill="url(#w)"/>
      <path d="M11 2 L13 2 L13 88 L11 88 Z" fill="#8a6440" opacity=".6"/>
      <g stroke="#c49a6a" stroke-width=".5" opacity=".7"><path d="M6 10 Q7 40 6 80"/><path d="M17 14 Q16 44 17 78"/></g>
      <rect x="1" y="34" width="22" height="9" rx="3" fill="url(#s)"/>
      <path d="M2 38.5 H22" stroke="#5f626a" stroke-width=".8"/>`),
  },];

// ---- Sticker Microsoft Fluent Emoji 3D (PNG 256×256) ----
// [id, file, nhóm, cỡ]. Các id cũ (pin-pink, bow, heart…) giữ nguyên để bảng đã lưu vẫn mở được,
// chỉ thay hình tự vẽ bằng hình Fluent 3D. hidden: trùng hình với sticker khác → không hiện trong ngăn.
const BASE = import.meta.env.BASE_URL;
const F3D = [
  ['pin-pink', 'round_pushpin', 'pin', 70], ['pin-mint', 'pushpin', 'pin', 70], ['pin-butter', 'paperclip', 'pin', 80],
  ['envelope', 'envelope', 'note', 150],
  ['bow', 'ribbon', 'sticker'], ['heart', 'red_heart', 'sticker'], ['fl-pink-heart', 'pink_heart', 'sticker'],
  ['fl-heart-with-ribbon', 'heart_with_ribbon', 'sticker'], ['star', 'star', 'sticker'], ['sparkle', 'sparkles', 'sticker'],
  ['fl-teddy-bear', 'teddy_bear', 'sticker'], ['bunny', 'rabbit_face', 'sticker'], ['fl-cat-face', 'cat_face', 'sticker'],
  ['fl-dog-face', 'dog_face', 'sticker'], ['fl-bear', 'bear', 'sticker'], ['fl-hatching-chick', 'hatching_chick', 'sticker'],
  ['fl-wing', 'wing', 'sticker'], ['fl-halo', 'smiling_face_with_halo', 'sticker'], ['fl-butterfly', 'butterfly', 'sticker'],
  ['clover', 'four_leaf_clover', 'sticker'], ['flower', 'blossom', 'sticker'], ['fl-hibiscus', 'hibiscus', 'sticker'],
  ['fl-bouquet', 'bouquet', 'sticker'], ['fl-gift', 'wrapped_gift', 'sticker'], ['fl-mushroom', 'mushroom', 'sticker'],
  ['fl-camera', 'camera', 'sticker'], ['fl-paw-prints', 'paw_prints', 'sticker'],
  ['fl-books', 'books', 'study'], ['fl-notebook', 'notebook', 'study'], ['fl-pencil', 'pencil', 'study'], ['fl-laptop', 'laptop', 'study'],
  ['fl-hot-beverage', 'hot_beverage', 'study'], ['fl-spiral-calendar', 'spiral_calendar', 'study'], ['fl-light-bulb', 'light_bulb', 'study'],
  ['fl-graduation-cap', 'graduation_cap', 'study'],
  ['fl-sun-with-face', 'sun_with_face', 'nature'], ['fl-cloud', 'cloud', 'nature'], ['fl-sun-behind-cloud', 'sun_behind_cloud', 'nature'],
  ['fl-rainbow', 'rainbow', 'nature'], ['fl-crescent-moon', 'crescent_moon', 'nature'], ['fl-cherry-blossom', 'cherry_blossom', 'nature'],
  ['fl-tulip', 'tulip', 'nature'], ['fl-seedling', 'seedling', 'nature'],
  ['fl-bubble-tea', 'bubble_tea', 'food'], ['fl-shortcake', 'shortcake', 'food'], ['fl-soft-ice-cream', 'soft_ice_cream', 'food'],
  ['fl-rice-ball', 'rice_ball', 'food'], ['fl-doughnut', 'doughnut', 'food'], ['fl-strawberry', 'strawberry', 'food'],
  ['fl-peach', 'peach', 'food'], ['fl-cookie', 'cookie', 'food'], ['pudding', 'custard', 'food'], ['cherry', 'cherries', 'food'],
  ['fl-lollipop', 'lollipop', 'food'], ['fl-candy', 'candy', 'food'],
  ['fl-smiling-face-with-hearts', 'smiling_face_with_hearts', 'mood'], ['fl-star-struck', 'star-struck', 'mood'],
  ['fl-sparkling-heart', 'sparkling_heart', 'mood'], ['fl-two-hearts', 'two_hearts', 'mood'], ['fl-speech-balloon', 'speech_balloon', 'mood'],
  ['fl-love-letter', 'love_letter', 'mood'], ['fl-party-popper', 'party_popper', 'mood'], ['fl-hundred-points', 'hundred_points', 'mood'],
  ['fl-glowing-star', 'glowing_star', 'mood'],
];
for (const [id, file, cat, w = 110] of F3D) {
  LIST.push({ id, cat, w, url: `${BASE}assets/stickers/fluent3d/${file}.png`, ratio: 1 });
}

// ---- Đổi màu ghim / kẹp ----
// tintMode: phần nào được tô màu mới – 'sat': điểm ảnh có màu (bỏ kim / thép xám);
// 'dark': phần tối (kẹp bướm đen, chừa tay cầm thép); 'all': cả hình (kẹp giấy kim loại).
const TINT_MODES = {
  'pin-pink': 'sat', 'pin-mint': 'sat', 'pin-butter': 'all',
  'clip-binder-pink': 'sat', 'clip-binder-black': 'dark', 'clip-bulldog-pink': 'sat',
};
for (const s of LIST) if (TINT_MODES[s.id]) s.tintMode = TINT_MODES[s.id];
// chỉ hiện 1 kẹp bướm (mặc định màu đen, đổi được 12 màu); kẹp hồng ẩn khỏi ngăn – bảng / mẫu cũ vẫn vẽ được
LIST.find((s) => s.id === 'clip-binder-pink').hidden = true;
/** 12 màu pastel cho ghim: hồng, đỏ, cam, vàng, xanh lá, xanh ngọc, xanh dương, tím, nâu, xám, đen dịu, trắng kem. */
export const PIN_COLORS = ['#f6b6c8', '#f08a8a', '#f8b98a', '#f7dc8a', '#a8d8a0', '#96d8cf', '#9cc7ee', '#c3b1ec', '#d2b39a', '#c9c4c8', '#4a4347', '#f7f3ee'];
// bảng cũ có 'strawberry' / 'cloud' (tự vẽ) → dùng hình Fluent, không hiện trùng trong ngăn
LIST.push({ id: 'strawberry', cat: 'food', w: 110, url: `${BASE}assets/stickers/fluent3d/strawberry.png`, ratio: 1, hidden: true });
LIST.push({ id: 'cloud', cat: 'nature', w: 110, url: `${BASE}assets/stickers/fluent3d/cloud.png`, ratio: 1, hidden: true });

// ---- Sticker động (Noto Animated Emoji, GIF 160×160) ----
for (const n of [
  'heart-eyes', 'smiling-hearts', 'blow-kiss', 'blush', 'pleading', 'hug', 'cat-heart-eyes', 'cat-kiss',
  'party-face', 'sparkles', 'glowing-star', 'sparkling-heart', 'pink-heart', 'beating-heart', 'revolving-hearts',
  'heart-hands', 'finger-heart', 'love-letter', 'bouquet', 'butterfly', 'rainbow', 'birthday-cake', 'gift',
  'balloon', 'party-popper', 'wave', 'hundred',
]) {
  LIST.push({ id: `an-${n}`, cat: 'anim', w: 110, url: `${BASE}assets/stickers/anim/${n}.gif`, ratio: 1, anim: true });
}

// ---- Thư viện đầy đủ (danh sách sinh tự động ở emojiLib.js) ----
// Fluent Emoji 3D (MIT): WebP 256px; Noto Animated Emoji (CC BY 4.0): GIF 160px + ảnh tĩnh nhỏ cho ngăn chọn
for (const [slug, cat, tags] of FLUENT_LIB) {
  LIST.push({ id: `fe-${slug}`, cat, w: 110, url: `${BASE}assets/stickers/fluent3d-all/${slug}.webp`, ratio: 1, tags });
}
// 27 hình động chọn sẵn ở trên cũng là Noto → ẩn bản trùng trong thư viện (bảng cũ vẫn mở được)
const NOTO_PICKED = new Set(['1f60d', '1f970', '1f618', '1f60a', '1f97a', '1f917', '1f63b', '1f63d', '1f973', '2728', '1f31f',
  '1f496', '1fa77', '1f493', '1f49e', '1faf6', '1faf0', '1f48c', '1f490', '1f98b', '1f308', '1f382', '1f381', '1f388', '1f389', '1f44b', '1f4af']);
for (const [cp, tags] of NOTO_LIB) {
  LIST.push({
    id: `nt-${cp}`, cat: 'anim', hidden: NOTO_PICKED.has(cp), w: 110, ratio: 1, anim: true, tags: `${tags} dong animated`,
    url: `${BASE}assets/stickers/noto-anim/${cp}.gif`, thumb: `${BASE}assets/stickers/noto-anim/thumb/${cp}.webp`,
  });
}

export const STICKER_CATS = ['pin', 'washi', 'note', 'sticker', 'study', 'nature', 'food', 'mood', 'anim',
  'e-smile', 'e-people', 'e-animal', 'e-food', 'e-travel', 'e-activity', 'e-object', 'e-symbol'];

const SIZE_BOOST = 1.35; // phóng to chung cho dễ nhìn trên điện thoại
const ANIM_MAX_SIDE = 200; // khung hình sticker động trên bảng

const byId = new Map();
for (const s of LIST) {
  s.w = Math.round(s.w * SIZE_BOOST);
  if (s.svg) {
    const m = s.svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/);
    s.h = Math.round((s.w * Number(m[2])) / Number(m[1]));
    s.url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(s.svg)}`;
  } else {
    s.h = Math.round(s.w / s.ratio);
  }
  byId.set(s.id, s);
}

// Từ khóa tìm kiếm (Việt + Anh) cho từng sticker
const TAGS = {
  'pin-pink': 'ghim tron do pin pushpin red', 'pin-mint': 'ghim do pin pushpin red', 'pin-butter': 'kep giay ghim paperclip clip',
  'washi-pink': 'bang dinh washi tape hong pink', 'washi-mint': 'bang dinh washi tape xanh cham bi mint dots', 'washi-lav': 'bang dinh washi tape tim caro lavender',
  'washi-stripe-blue': 'washi soc xanh duong blue stripe', 'washi-dots-pink': 'washi cham bi hong polka dots pink', 'washi-gingham': 'washi caro hong gingham',
  'washi-hearts': 'washi tim trai tim hong heart pink', 'washi-stars': 'washi sao ngoi sao dem navy star night', 'washi-grid': 'washi ke o luoi grid giay',
  'washi-kraft': 'washi giay kraft nau brown', 'washi-rainbow': 'washi cau vong rainbow pastel soc', 'washi-lemon': 'washi vang chanh soc yellow lemon stripe',
  'washi-cloud': 'washi may troi xanh cloud sky', 'washi-flower': 'washi hoa xanh mint flower', 'washi-checker': 'washi caro den trang checker black white',
  'washi-red-hearts': 'washi tim do red heart', 'washi-polka-lav': 'washi cham bi tim lavender polka', 'washi-zigzag': 'washi zigzag cam dao peach',
  'washi-gold': 'washi vang kim tuyen lap lanh gold glitter', 'washi-mint-stripe': 'washi soc xanh mint stripe', 'washi-sakura': 'washi hoa anh dao sakura hong',
  bow: 'no ruy bang bow ribbon hong pink', heart: 'tim trai tim yeu love heart', star: 'sao ngoi sao star',
  clover: 'co bon la may man clover luck', strawberry: 'dau tay strawberry trai cay fruit', pudding: 'banh pudding flan dessert',
  cloud: 'may troi cloud', flower: 'hoa flower', bunny: 'tho bunny rabbit con vat animal', cherry: 'anh dao cherry trai cay fruit',
  sparkle: 'lap lanh sparkle', 'note-yellow': 'giay ghi chu note vang yellow', 'note-pink': 'giay ghi chu note hong pink',
  'note-grid': 'giay o vuong ke o so lo xo note grid notebook', 'note-butter': 'giay ghi chu note vang bo butter yellow', 'note-blue': 'giay ghi chu note xanh blue',
  'tape-clear': 'bang keo trong suot clear tape', 'clip-binder-pink': 'kep buom hong binder clip pink', 'clip-binder-black': 'kep buom den hong binder clip black pink',
  'clip-bulldog-pink': 'kep tron hong bulldog clip pink',
  'clip-wood': 'kep go kep phoi wooden clip clothespin', envelope: 'phong bi thu letter envelope',
  'fl-books': 'sach books hoc study', 'fl-notebook': 'vo so tay notebook hoc', 'fl-pencil': 'but chi pencil viet hoc study', 'fl-laptop': 'may tinh laptop lam viec work hoc study',
  'fl-hot-beverage': 'ca phe tra nong coffee tea hoc study', 'fl-spiral-calendar': 'lich calendar ngay deadline hoc study', 'fl-light-bulb': 'bong den y tuong idea hoc study', 'fl-graduation-cap': 'mu tot nghiep graduation thi hoc study',
  'fl-sun-with-face': 'mat troi nang sun', 'fl-cloud': 'may cloud troi', 'fl-sun-behind-cloud': 'nang may thoi tiet weather', 'fl-rainbow': 'cau vong rainbow',
  'fl-crescent-moon': 'trang mat trang dem moon night', 'fl-cherry-blossom': 'hoa anh dao sakura flower', 'fl-tulip': 'hoa tulip flower', 'fl-seedling': 'mam cay la plant leaf',
  'fl-bubble-tea': 'tra sua tran chau bubble tea boba', 'fl-shortcake': 'banh kem cake', 'fl-soft-ice-cream': 'kem ice cream', 'fl-rice-ball': 'com nam onigiri',
  'fl-doughnut': 'banh donut doughnut', 'fl-strawberry': 'dau tay strawberry', 'fl-peach': 'dao trai cay peach', 'fl-cookie': 'banh quy cookie',
  'fl-smiling-face-with-hearts': 'mat cuoi vui yeu tim happy love heart smile', 'fl-star-struck': 'mat ngoi sao wow ngac nhien', 'fl-sparkling-heart': 'tim lap lanh yeu love heart',
  'fl-two-hearts': 'hai trai tim yeu love hearts', 'fl-speech-balloon': 'bong bong loi noi chat tin nhan message', 'fl-love-letter': 'thu tinh love letter',
  'fl-party-popper': 'phao giay chuc mung party', 'fl-hundred-points': '100 diem tuyet voi perfect', 'fl-glowing-star': 'sao lap lanh star',
  'an-heart-eyes': 'mat tim yeu love heart dong', 'an-party-face': 'tiec party sinh nhat birthday dong', 'an-sparkles': 'lap lanh sparkles dong',
  'an-sparkling-heart': 'tim lap lanh love heart dong', 'an-party-popper': 'phao giay chuc mung party dong', 'an-rainbow': 'cau vong rainbow dong',
  'an-wave': 'vay tay xin chao hello hi dong', 'an-hundred': '100 diem tuyet voi dong',
  'fl-pink-heart': 'tim hong yeu love heart pink', 'fl-heart-with-ribbon': 'tim no qua yeu love heart ribbon gift',
  'fl-teddy-bear': 'gau bong teddy bear con vat de thuong', 'fl-cat-face': 'meo cat con vat animal', 'fl-dog-face': 'cho cun dog puppy con vat animal',
  'fl-bear': 'gau bear con vat animal', 'fl-hatching-chick': 'ga con chick con vat animal', 'fl-wing': 'canh thien than wing angel',
  'fl-halo': 'thien than hao quang angel halo', 'fl-butterfly': 'buom butterfly', 'fl-hibiscus': 'hoa dam but hibiscus flower',
  'fl-bouquet': 'bo hoa bouquet flower', 'fl-gift': 'qua hop qua gift present sinh nhat', 'fl-mushroom': 'nam mushroom',
  'fl-camera': 'may anh camera chup photo', 'fl-paw-prints': 'dau chan meo cho paw', 'fl-lollipop': 'keo mut lollipop candy', 'fl-candy': 'keo candy sweet',
  'an-smiling-hearts': 'mat cuoi tim yeu love heart dong', 'an-blow-kiss': 'hon gio kiss dong', 'an-blush': 'ma hong cuoi blush smile dong',
  'an-pleading': 'nai ni cun con pleading dong', 'an-hug': 'om hug dong', 'an-cat-heart-eyes': 'meo mat tim cat love dong', 'an-cat-kiss': 'meo hon cat kiss dong',
  'an-glowing-star': 'sao lap lanh star dong', 'an-pink-heart': 'tim hong heart pink dong', 'an-beating-heart': 'tim dap heart dong',
  'an-revolving-hearts': 'tim xoay hearts dong', 'an-heart-hands': 'tay tim heart hands dong', 'an-finger-heart': 'tim ngon tay finger heart dong',
  'an-love-letter': 'thu tinh love letter dong', 'an-bouquet': 'bo hoa bouquet flower dong', 'an-butterfly': 'buom butterfly dong',
  'an-birthday-cake': 'banh sinh nhat birthday cake dong', 'an-gift': 'qua gift present dong', 'an-balloon': 'bong bay balloon dong',
};
for (const s of LIST) s.tags = TAGS[s.id] || s.tags || s.id.replace(/-/g, ' ');

export const STICKERS = LIST.filter((s) => !s.hidden);
export const getSticker = (id) => byId.get(id);
/** Ghim / kẹp này đổi màu được không. */
export const isTintable = (id) => !!byId.get(id)?.tintMode;

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = url;
  });
}

// ---------- Tô lại màu (giữ nguyên bóng sáng / tối của hình gốc) ----------
function rgbToHsl(r, g, b) {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h;
  if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return [h / 6, s, l];
}
function hslToRgb(h, s, l) {
  if (s === 0) return [l, l, l];
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const f = (t) => {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  return [f(h + 1 / 3), f(h), f(h - 1 / 3)];
}
const hexRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

/**
 * Tô hình theo màu tint: điểm ảnh thuộc thân ghim (theo mode) lấy sắc độ của tint,
 * độ sáng được kéo giãn sao cho độ sáng trung bình của thân = độ sáng của tint (giữ chỗ bóng / chỗ sáng).
 */
function tintImage(img, hex, mode) {
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, w, h);
  const data = ctx.getImageData(0, 0, w, h);
  const px = data.data;
  const isBody = (hs, a) => a > 8 && (mode === 'all' || (mode === 'sat' ? hs[1] > 0.22 : hs[2] < 0.36));
  // độ sáng / độ đậm trung bình của thân (trọng số theo độ trong suốt)
  let sumL = 0, sumS = 0, sumA = 0;
  for (let i = 0; i < px.length; i += 4) {
    const hs = rgbToHsl(px[i] / 255, px[i + 1] / 255, px[i + 2] / 255);
    if (!isBody(hs, px[i + 3])) continue;
    const a = px[i + 3] / 255;
    sumL += hs[2] * a;
    sumS += hs[1] * a;
    sumA += a;
  }
  if (!sumA) return c;
  const refL = Math.min(0.97, Math.max(0.03, sumL / sumA));
  const refS = sumS / sumA;
  const [H, S, L] = rgbToHsl(...hexRgb(hex));
  for (let i = 0; i < px.length; i += 4) {
    const hs = rgbToHsl(px[i] / 255, px[i + 1] / 255, px[i + 2] / 255);
    if (!isBody(hs, px[i + 3])) continue;
    const l = hs[2];
    const nl = l <= refL ? (l / refL) * L : L + ((l - refL) / (1 - refL)) * (1 - L);
    // ghim có màu sẵn: giữ độ đậm nhạt tương đối; thân xám / đen: dùng thẳng độ đậm của tint
    const ns = mode === 'sat' && refS > 0.05 ? Math.min(1, S * (hs[1] / refS)) : S;
    const [r, g, b] = hslToRgb(H, ns, Math.min(1, Math.max(0, nl)));
    px[i] = Math.round(r * 255);
    px[i + 1] = Math.round(g * 255);
    px[i + 2] = Math.round(b * 255);
  }
  ctx.putImageData(data, 0, 0);
  return c;
}

// Ảnh của sticker được tải một lần rồi dùng lại (sticker động: 1 canvas tự chuyển khung)
const cache = new Map();
export function getStickerImage(id, tint) {
  const s0 = byId.get(id);
  if (tint && s0?.tintMode) {
    const key = `${id}|${tint}`;
    if (!cache.has(key)) {
      const base = getStickerImage(id);
      const entry = { el: null, ready: null };
      entry.ready = base.ready.then((img) => (entry.el = tintImage(img, tint, s0.tintMode)));
      cache.set(key, entry);
    }
    return cache.get(key);
  }
  if (!cache.has(id)) {
    const s = byId.get(id);
    const entry = { el: null, ready: null };
    const load = s.anim
      ? fetch(s.url)
          .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error('load'))))
          .then((buf) => decodeGif(buf, ANIM_MAX_SIDE))
          .then((anim) => {
            if (!anim) return loadImage(s.url);
            addAnimSource(anim);
            return anim.canvas;
          })
      : loadImage(s.url);
    entry.ready = load.then((el) => {
      entry.el = el;
      return el;
    });
    cache.set(id, entry);
  }
  return cache.get(id);
}
