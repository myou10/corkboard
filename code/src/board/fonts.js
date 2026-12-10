// Font chữ cho chữ trên bảng. Tất cả là font miễn phí (SIL OFL 1.1) từ Google Fonts, cài qua gói npm
// @fontsource/*, đều có bộ chữ tiếng Việt (đã kiểm tra file "vietnamese" trong từng gói).
// Trình duyệt chỉ tải file font khi chữ thật sự dùng tới nó.
// weight: độ đậm để tải font; style: cách Konva vẽ; size: cỡ chữ gốc (font nét nhỏ → cỡ lớn hơn cho đều mắt).

import '@fontsource/patrick-hand/400.css';
import '@fontsource/itim/400.css';
import '@fontsource/pangolin/400.css';
import '@fontsource/sriracha/400.css';
import '@fontsource/mynerve/400.css';
import '@fontsource/shantell-sans/500.css';
import '@fontsource/playpen-sans/500.css';
import '@fontsource/sedgwick-ave/400.css';
import '@fontsource/quicksand/700.css';
import '@fontsource/mali/600.css';
import '@fontsource/baloo-2/700.css';
import '@fontsource/grandstander/700.css';
import '@fontsource/coiny/400.css';
import '@fontsource/gluten/600.css';
import '@fontsource/lemonada/600.css';
import '@fontsource/comfortaa/700.css';
import '@fontsource/kodchasan/600.css';
import '@fontsource/pacifico/400.css';
import '@fontsource/dancing-script/700.css';
import '@fontsource/lobster/400.css';
import '@fontsource/great-vibes/400.css';
import '@fontsource/alex-brush/400.css';
import '@fontsource/allura/400.css';
import '@fontsource/pinyon-script/400.css';
import '@fontsource/charm/700.css';
import '@fontsource/pattaya/400.css';
import '@fontsource/borel/400.css';
import '@fontsource/nunito/700.css';
import '@fontsource/be-vietnam-pro/600.css';
import '@fontsource/montserrat/700.css';
import '@fontsource/lexend/600.css';
import '@fontsource/josefin-sans/600.css';
import '@fontsource/chakra-petch/600.css';
import '@fontsource/space-mono/400.css';
import '@fontsource/playfair-display/700.css';
import '@fontsource/lora/600.css';
import '@fontsource/cormorant-garamond/600.css';
import '@fontsource/yeseva-one/400.css';
import '@fontsource/prata/400.css';
import '@fontsource/bungee/400.css';
import '@fontsource/paytone-one/400.css';
import '@fontsource/bangers/400.css';
import '@fontsource/anton/400.css';
import '@fontsource/oswald/600.css';

export const FONT_GROUPS = ['hand', 'cute', 'script', 'basic', 'serif', 'display'];

const F = (family, weight, size, group) => ({
  family, weight, size, group, style: weight >= 700 ? 'bold' : weight === 400 ? 'normal' : String(weight),
});
export const FONTS = {
  hand: F('Patrick Hand', 400, 96, 'hand'),
  itim: F('Itim', 400, 86, 'hand'),
  pangolin: F('Pangolin', 400, 84, 'hand'),
  sriracha: F('Sriracha', 400, 84, 'hand'),
  mynerve: F('Mynerve', 400, 90, 'hand'),
  shantell: F('Shantell Sans', 500, 78, 'hand'),
  playpen: F('Playpen Sans', 500, 78, 'hand'),
  sedgwick: F('Sedgwick Ave', 400, 88, 'hand'),
  round: F('Quicksand', 700, 80, 'cute'),
  soft: F('Mali', 600, 78, 'cute'),
  chubby: F('Baloo 2', 700, 86, 'cute'),
  grand: F('Grandstander', 700, 76, 'cute'),
  coiny: F('Coiny', 400, 76, 'cute'),
  gluten: F('Gluten', 600, 76, 'cute'),
  lemonada: F('Lemonada', 600, 66, 'cute'),
  comfortaa: F('Comfortaa', 700, 74, 'cute'),
  kodchasan: F('Kodchasan', 600, 78, 'cute'),
  brush: F('Pacifico', 400, 78, 'script'),
  dancing: F('Dancing Script', 700, 92, 'script'),
  lobster: F('Lobster', 400, 86, 'script'),
  vibes: F('Great Vibes', 400, 100, 'script'),
  alex: F('Alex Brush', 400, 100, 'script'),
  allura: F('Allura', 400, 104, 'script'),
  pinyon: F('Pinyon Script', 400, 86, 'script'),
  charm: F('Charm', 700, 88, 'script'),
  pattaya: F('Pattaya', 400, 84, 'script'),
  borel: F('Borel', 400, 60, 'script'),
  nunito: F('Nunito', 700, 80, 'basic'),
  beviet: F('Be Vietnam Pro', 600, 74, 'basic'),
  montserrat: F('Montserrat', 700, 72, 'basic'),
  lexend: F('Lexend', 600, 74, 'basic'),
  josefin: F('Josefin Sans', 600, 80, 'basic'),
  chakra: F('Chakra Petch', 600, 78, 'basic'),
  type: F('Space Mono', 400, 70, 'basic'),
  playfair: F('Playfair Display', 700, 80, 'serif'),
  lora: F('Lora', 600, 78, 'serif'),
  cormorant: F('Cormorant Garamond', 600, 90, 'serif'),
  yeseva: F('Yeseva One', 400, 76, 'serif'),
  prata: F('Prata', 400, 74, 'serif'),
  bungee: F('Bungee', 400, 66, 'display'),
  paytone: F('Paytone One', 400, 74, 'display'),
  bangers: F('Bangers', 400, 84, 'display'),
  anton: F('Anton', 400, 78, 'display'),
  oswald: F('Oswald', 600, 80, 'display'),
};

const fontSpec = (f) => `${f.weight} 40px "${f.family}"`;
const SAMPLE = 'Aa Tiếng Việt ✨';

/** Font đã tải xong chưa (để vẽ chữ trên canvas cho đúng). */
export const fontReady = (f) => document.fonts?.check(fontSpec(f), SAMPLE) ?? true;

/** Tải 1 font (theo khóa trong FONTS). */
export function loadFont(key) {
  const f = FONTS[key] || FONTS.hand;
  if (!document.fonts) return Promise.resolve();
  return document.fonts.load(fontSpec(f), SAMPLE).catch(() => {});
}

/** Tải các font mà bảng đang dùng (chỉ những font cần, không tải cả 44 font). */
export function loadFontsFor(items = []) {
  const keys = new Set(items.filter((i) => i.type === 'text').map((i) => i.font));
  // Lịch / đồng hồ dùng Quicksand (round) + Playfair (số ngày to)
  if (items.some((i) => i.type === 'calendar' || i.type === 'clock')) ['round', 'playfair'].forEach((k) => keys.add(k));
  // Thẻ mục tiêu: tiêu đề viết tay (hand), dòng việc Be Vietnam Pro (beviet), tem DONE Quicksand (round)
  if (items.some((i) => i.type === 'goal')) ['hand', 'beviet', 'round'].forEach((k) => keys.add(k));
  items.filter((i) => i.type === 'goal').forEach((i) => [i.titleFont, i.rowFont].forEach((k) => FONTS[k] && keys.add(k)));
  return Promise.all([...keys].map(loadFont));
}
