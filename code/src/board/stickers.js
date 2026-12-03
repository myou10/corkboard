// Thư viện vật trang trí. Washi tape + giấy ghi chú tự vẽ bằng SVG (thuộc dự án).
// Mỗi vật: id, nhóm (cat), kích thước chuẩn trên bảng (w, h) và mã SVG.
// Màu theo bảng màu pastel ở UI_DESIGN.md.
// Ngoài ra có sticker lấy từ nguồn miễn phí (file trong public/assets/stickers/, nguồn ghi ở CREDITS.md):
//   - Microsoft Fluent Emoji (bản 3D, PNG 256px) – giấy phép MIT
//   - Google Noto Animated Emoji (GIF, đã thu nhỏ 160px) – giấy phép CC BY 4.0
import { decodeGif, addAnimSource } from './anim.js';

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
];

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
  'pin-pink': 'ghim tron do pin pushpin red', 'pin-mint': 'ghim do pin pushpin red', 'pin-butter': 'kep giay ghim paperclip clip',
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
for (const s of LIST) s.tags = TAGS[s.id] || s.id.replace(/-/g, ' ');

export const STICKERS = LIST.filter((s) => !s.hidden);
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
