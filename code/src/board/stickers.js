// Thư viện vật trang trí – tự vẽ bằng SVG, thuộc dự án (ghi trong CREDITS.md).
// Mỗi vật: id, nhóm (cat), kích thước chuẩn trên bảng (w, h) và mã SVG.
// Màu theo bảng màu pastel ở UI_DESIGN.md.
// Ngoài ra có sticker lấy từ nguồn miễn phí (file trong public/assets/stickers/, nguồn ghi ở CREDITS.md):
//   - Microsoft Fluent Emoji (bản Flat, SVG) – giấy phép MIT
//   - Google Noto Animated Emoji (GIF, đã thu nhỏ 160px) – giấy phép CC BY 4.0
import { decodeGif, addAnimSource } from './anim.js';

const WHITE = 'stroke="#fff" stroke-linejoin="round" paint-order="stroke"';

function svg(vbW, vbH, body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${vbW * 4}" height="${vbH * 4}" viewBox="0 0 ${vbW} ${vbH}">${body}</svg>`;
}

const pin = (main, light) =>
  svg(60, 62, `
    <ellipse cx="34" cy="54" rx="16" ry="5" fill="#000" opacity=".14"/>
    <circle cx="30" cy="28" r="22" fill="${main}"/>
    <circle cx="30" cy="26" r="14" fill="${light}"/>
    <circle cx="23" cy="19" r="5.5" fill="#fff" opacity=".75"/>`);

const WASHI_EDGE =
  'M6 0 L254 0 L260 7 L254 14 L260 21 L254 28 L260 35 L254 42 L260 49 L254 56 L6 56 L0 49 L6 42 L0 35 L6 28 L0 21 L6 14 L0 7 Z';

const washi = (defs, fill) =>
  svg(260, 56, `<defs>${defs}</defs><path d="${WASHI_EDGE}" fill="${fill}" opacity=".9"/>`);

const LIST = [
  // ---- Ghim ----
  { id: 'pin-pink', cat: 'pin', w: 70, svg: pin('#e98aa8', '#f4a9c0') },
  { id: 'pin-mint', cat: 'pin', w: 70, svg: pin('#7fbf95', '#a6d8b5') },
  { id: 'pin-butter', cat: 'pin', w: 70, svg: pin('#e9bf4f', '#f6d97f') },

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

  // ---- Sticker ----
  {
    id: 'bow', cat: 'sticker', w: 160,
    svg: svg(120, 92, `
      <g ${WHITE} stroke-width="5">
        <path d="M56 46 L38 86 L49 81 L56 90 L63 50 Z" fill="#f4a6bd"/>
        <path d="M64 46 L82 86 L71 81 L64 90 L57 50 Z" fill="#f4a6bd"/>
        <path d="M60 40 C40 8 6 12 10 40 C14 64 44 58 60 44 Z" fill="#f4a6bd"/>
        <path d="M60 40 C80 8 114 12 110 40 C106 64 76 58 60 44 Z" fill="#f4a6bd"/>
      </g>
      <path d="M58 40 C44 24 26 22 22 36" stroke="#e98aa8" stroke-width="3" fill="none" stroke-linecap="round"/>
      <path d="M62 40 C76 24 94 22 98 36" stroke="#e98aa8" stroke-width="3" fill="none" stroke-linecap="round"/>
      <rect x="51" y="31" width="18" height="20" rx="7" fill="#e98aa8" stroke="#fff" stroke-width="3"/>`),
  },
  {
    id: 'heart', cat: 'sticker', w: 130,
    svg: svg(100, 90, `
      <path d="M50 82 C20 62 5 45 5 27 C5 13 16 5 28 5 C38 5 46 11 50 19 C54 11 62 5 72 5 C84 5 95 13 95 27 C95 45 80 62 50 82 Z"
        fill="#f4a6bd" ${WHITE} stroke-width="7"/>
      <ellipse cx="28" cy="25" rx="9" ry="5" fill="#fff" opacity=".65" transform="rotate(-35 28 25)"/>`),
  },
  {
    id: 'star', cat: 'sticker', w: 130,
    svg: svg(100, 96, `
      <polygon points="50,7 62,36 94,38 69,58 78,90 50,73 22,90 31,58 6,38 38,36"
        fill="#fbe08a" ${WHITE} stroke-width="7"/>
      <ellipse cx="42" cy="38" rx="6" ry="3.5" fill="#fff" opacity=".7" transform="rotate(-30 42 38)"/>`),
  },
  {
    id: 'clover', cat: 'sticker', w: 130,
    svg: svg(100, 104, `
      <path d="M50 52 Q62 74 56 98" stroke="#7fbf8e" stroke-width="6" fill="none" stroke-linecap="round"/>
      <g fill="#9ed3a8" ${WHITE} stroke-width="5">
        ${[0, 90, 180, 270]
          .map((r) => `<path transform="rotate(${r} 50 50)" d="M50 50 C38 40 28 30 35 19 C42 9 50 15 50 23 C50 15 58 9 65 19 C72 30 62 40 50 50 Z"/>`)
          .join('')}
      </g>
      <circle cx="50" cy="50" r="4" fill="#7fbf8e"/>`),
  },
  {
    id: 'strawberry', cat: 'sticker', w: 115,
    svg: svg(90, 100, `
      <path d="M45 96 C20 86 8 62 10 44 C12 30 26 26 45 30 C64 26 78 30 80 44 C82 62 70 86 45 96 Z"
        fill="#f28aa0" ${WHITE} stroke-width="6"/>
      ${[[30, 48], [45, 44], [60, 48], [26, 62], [40, 60], [54, 62], [66, 60], [36, 74], [50, 76], [44, 86]]
        .map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="2" ry="3" fill="#ffe8a3"/>`)
        .join('')}
      <path d="M45 33 L33 20 L44 25 L48 10 L53 25 L65 19 L56 33 Z" fill="#8ccba3" stroke="#fff" stroke-width="3" stroke-linejoin="round"/>`),
  },
  {
    id: 'pudding', cat: 'sticker', w: 140,
    svg: svg(110, 100, `
      <ellipse cx="55" cy="88" rx="50" ry="9" fill="#fff" stroke="#eadbd3" stroke-width="2"/>
      <path d="M25 84 L32 40 Q55 32 78 40 L85 84 Q55 92 25 84 Z" fill="#fbe08a" ${WHITE} stroke-width="4"/>
      <path d="M32 40 Q55 32 78 40 L80 52 Q70 58 62 50 Q55 60 46 50 Q38 58 30 52 Z" fill="#b97a45"/>
      <ellipse cx="55" cy="34" rx="14" ry="7" fill="#fff"/>
      <path d="M57 26 Q60 14 68 10" stroke="#7fbf8e" stroke-width="2.5" fill="none" stroke-linecap="round"/>
      <circle cx="55" cy="25" r="7" fill="#e25a7a"/><circle cx="52.5" cy="22.5" r="2" fill="#fff" opacity=".8"/>`),
  },
  {
    id: 'cloud', cat: 'sticker', w: 170,
    svg: svg(120, 80, `
      <path d="M30 70 C14 70 6 58 10 46 C14 34 28 32 34 36 C38 20 54 12 68 18 C80 8 100 16 100 34 C112 36 116 50 110 60 C106 68 98 70 92 70 Z"
        fill="#fff" stroke="#dcd3f2" stroke-width="4"/>
      <circle cx="50" cy="48" r="3.2" fill="#5b4a4f"/><circle cx="72" cy="48" r="3.2" fill="#5b4a4f"/>
      <ellipse cx="42" cy="56" rx="5" ry="3" fill="#f6c5d2"/><ellipse cx="80" cy="56" rx="5" ry="3" fill="#f6c5d2"/>
      <path d="M57 53 Q61 57 65 53" stroke="#5b4a4f" stroke-width="2" fill="none" stroke-linecap="round"/>`),
  },
  {
    id: 'flower', cat: 'sticker', w: 125,
    svg: svg(100, 100, `
      <g fill="#f6c5d2" ${WHITE} stroke-width="5">
        ${[0, 72, 144, 216, 288].map((r) => `<ellipse cx="50" cy="27" rx="16" ry="22" transform="rotate(${r} 50 50)"/>`).join('')}
      </g>
      <circle cx="50" cy="50" r="14" fill="#fbe08a" stroke="#fff" stroke-width="3"/>`),
  },
  {
    id: 'bunny', cat: 'sticker', w: 130,
    svg: svg(100, 110, `
      <g stroke="#eadbd3" stroke-width="3" fill="#fff">
        <ellipse cx="34" cy="32" rx="12" ry="28" transform="rotate(-10 34 32)"/>
        <ellipse cx="66" cy="32" rx="12" ry="28" transform="rotate(10 66 32)"/>
      </g>
      <ellipse cx="34" cy="34" rx="5.5" ry="19" fill="#f6c5d2" transform="rotate(-10 34 34)"/>
      <ellipse cx="66" cy="34" rx="5.5" ry="19" fill="#f6c5d2" transform="rotate(10 66 34)"/>
      <circle cx="50" cy="72" r="34" fill="#fff" stroke="#eadbd3" stroke-width="3"/>
      <ellipse cx="38" cy="70" rx="3.5" ry="4.5" fill="#5b4a4f"/><ellipse cx="62" cy="70" rx="3.5" ry="4.5" fill="#5b4a4f"/>
      <ellipse cx="30" cy="82" rx="6" ry="3.5" fill="#f6c5d2"/><ellipse cx="70" cy="82" rx="6" ry="3.5" fill="#f6c5d2"/>
      <path d="M44 81 q3 4 6 0 q3 4 6 0" stroke="#5b4a4f" stroke-width="2" fill="none" stroke-linecap="round"/>`),
  },
  {
    id: 'cherry', cat: 'sticker', w: 120,
    svg: svg(100, 100, `
      <path d="M38 70 Q46 30 70 12" stroke="#7fbf8e" stroke-width="5" fill="none" stroke-linecap="round"/>
      <path d="M66 72 Q64 40 70 12" stroke="#7fbf8e" stroke-width="5" fill="none" stroke-linecap="round"/>
      <path d="M70 12 Q86 4 92 16 Q80 22 70 12 Z" fill="#9ed3a8"/>
      <g fill="#e25a7a" ${WHITE} stroke-width="5"><circle cx="36" cy="74" r="17"/><circle cx="66" cy="76" r="17"/></g>
      <circle cx="30" cy="68" r="4" fill="#fff" opacity=".7"/><circle cx="60" cy="70" r="4" fill="#fff" opacity=".7"/>`),
  },
  {
    id: 'sparkle', cat: 'sticker', w: 110,
    svg: svg(100, 100, `
      <path d="M44 10 Q50 46 86 52 Q50 58 44 94 Q38 58 4 52 Q38 46 44 10 Z" fill="#dcd3f2" ${WHITE} stroke-width="6"/>
      <path d="M82 6 Q84 18 96 20 Q84 22 82 34 Q80 22 68 20 Q80 18 82 6 Z" fill="#fbe08a" ${WHITE} stroke-width="4"/>`),
  },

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
  {
    id: 'envelope', cat: 'note', w: 230,
    svg: svg(200, 140, `
      <rect x="3" y="3" width="194" height="134" rx="8" fill="#fff4e6" stroke="#eadbd3" stroke-width="4"/>
      <path d="M6 10 L100 82 L194 10" fill="none" stroke="#eadbd3" stroke-width="4" stroke-linejoin="round"/>
      <path d="M100 96 C88 88 84 82 84 76 C84 70 89 67 93 67 C96 67 99 69 100 72 C101 69 104 67 107 67 C111 67 116 70 116 76 C116 82 112 88 100 96 Z"
        fill="#e98aa8" stroke="#fff" stroke-width="3"/>`),
  },
];

// ---- Sticker từ Fluent Emoji (SVG 32×32) ----
const BASE = import.meta.env.BASE_URL;
const FLUENT = {
  study: ['books', 'notebook', 'pencil', 'laptop', 'hot_beverage', 'spiral_calendar', 'light_bulb', 'graduation_cap'],
  nature: ['sun_with_face', 'cloud', 'sun_behind_cloud', 'rainbow', 'crescent_moon', 'cherry_blossom', 'tulip', 'seedling'],
  food: ['bubble_tea', 'shortcake', 'soft_ice_cream', 'rice_ball', 'doughnut', 'strawberry', 'peach', 'cookie'],
  mood: ['smiling_face_with_hearts', 'star-struck', 'sparkling_heart', 'two_hearts', 'speech_balloon', 'love_letter', 'party_popper', 'hundred_points', 'glowing_star'],
};
for (const [cat, names] of Object.entries(FLUENT)) {
  for (const n of names) {
    LIST.push({ id: `fl-${n.replace(/_/g, '-')}`, cat, w: 110, url: `${BASE}assets/stickers/fluent/${n}.svg`, ratio: 1 });
  }
}

// ---- Sticker động (Noto Animated Emoji, GIF 160×160) ----
for (const n of ['heart-eyes', 'party-face', 'sparkles', 'sparkling-heart', 'party-popper', 'rainbow', 'wave', 'hundred']) {
  LIST.push({ id: `an-${n}`, cat: 'anim', w: 110, url: `${BASE}assets/stickers/anim/${n}.gif`, ratio: 1, anim: true });
}

export const STICKER_CATS = ['pin', 'washi', 'sticker', 'note', 'study', 'nature', 'food', 'mood', 'anim'];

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
  'pin-pink': 'ghim hong pin pink', 'pin-mint': 'ghim xanh bac ha pin mint green', 'pin-butter': 'ghim vang pin yellow',
  'washi-pink': 'bang dinh washi tape hong pink', 'washi-mint': 'bang dinh washi tape xanh cham bi mint dots', 'washi-lav': 'bang dinh washi tape tim caro lavender',
  bow: 'no ruy bang bow ribbon hong pink', heart: 'tim trai tim yeu love heart', star: 'sao ngoi sao star',
  clover: 'co bon la may man clover luck', strawberry: 'dau tay strawberry trai cay fruit', pudding: 'banh pudding flan dessert',
  cloud: 'may troi cloud', flower: 'hoa flower', bunny: 'tho bunny rabbit con vat animal', cherry: 'anh dao cherry trai cay fruit',
  sparkle: 'lap lanh sparkle', 'note-yellow': 'giay ghi chu note vang yellow', 'note-pink': 'giay ghi chu note hong pink', envelope: 'phong bi thu letter envelope',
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
};
for (const s of LIST) s.tags = TAGS[s.id] || s.id.replace(/-/g, ' ');

export const STICKERS = LIST;
export const getSticker = (id) => byId.get(id);

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = url;
  });
}

// Ảnh của sticker được tải một lần rồi dùng lại (sticker động: 1 canvas tự chuyển khung)
const cache = new Map();
export function getStickerImage(id) {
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
