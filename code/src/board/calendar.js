// Lịch tháng và đồng hồ kim – 2 món trang trí vẽ bằng Konva (không dùng ảnh).
// Lịch: chọn tháng/năm bất kỳ, kiểu giấy, đầu lịch ngày to, đánh dấu ngày (khoanh tròn / tim / sao), màu chữ & màu nhấn.
// Đồng hồ: giờ cố định do người dùng đặt (hình nền là ảnh tĩnh), màu mặt & kim, có/không số.
import Konva from 'konva';
import { addPaperGrain, shadowedRect, syncShadowTwin } from './material.js';
import { FONTS, fontReady, loadFont } from './fonts.js';

export const CAL_PAPERS = ['gingham', 'cream', 'clear'];
export const CAL_MARKS = ['circle', 'heart', 'star'];
export const CAL_INK = ['#5b4a4f', '#3b3a4a', '#8a5a3c', '#d4789b', '#2f5d9e', '#2e8b57', '#ffffff', '#000000'];
export const CAL_ACCENTS = ['#e8879f', '#f4a6bd', '#e8507a', '#f6c453', '#f08a5d', '#6fbf95', '#5fa8d3', '#9a7fd1', '#c9b8a6', '#3b3a4a'];
/** Màu giấy: caro → màu ô caro; giấy kem → màu nền giấy (pastel). Chưa chọn → caro theo màu nhấn, giấy kem #fffaf1. */
export const GINGHAM_COLORS = ['#e8879f', '#e8507a', '#f08a5d', '#f6c453', '#6fbf95', '#5fa8d3', '#9a7fd1', '#c9b8a6', '#3b3a4a'];
export const SOLID_PAPERS = ['#fffaf1', '#ffffff', '#fde2e4', '#fff3c4', '#e8f5e9', '#e3f2fd', '#ede7f6', '#f3e5d8'];
export const paperColor = (item) =>
  item.paper === 'gingham' ? item.paperColor || item.accent : item.paper === 'cream' ? item.paperColor || SOLID_PAPERS[0] : null;
export const CLOCK_FACES = ['#efe6da', '#ffffff', '#fde2e4', '#fff8dc', '#e3f2fd', '#e8f5e9', '#ede7f6', '#3b3a4a'];
export const CLOCK_HANDS = ['#5b4a4f', '#3b3a4a', '#8a5a3c', '#d4789b', '#e8507a', '#2f5d9e', '#ffffff', '#000000'];
/** Ghi chú sự kiện cho ngày đã đánh dấu: tối đa bao nhiêu ký tự (1 dòng dưới lịch). */
export const NOTE_MAX = 40;
export const YEAR_MIN = 1900;
export const YEAR_MAX = 2100;

const FONT_BIG = 'playfair';
const FONT_UI = 'round';
const fam = (k) => FONTS[k].family;
const sty = (k) => FONTS[k].style;

/** Số ngày trong tháng (month 1–12). */
export const daysIn = (year, month) => new Date(year, month, 0).getDate();

/** Lịch mới: tháng/năm hiện tại, đầu lịch là hôm nay. */
export function newCalendar(lang) {
  const d = new Date();
  return {
    type: 'calendar', year: d.getFullYear(), month: d.getMonth() + 1, paper: 'gingham', header: true,
    headerDay: d.getDate(), weekStart: lang === 'vi' ? 1 : 0, lang: lang === 'vi' ? 'vi' : 'en',
    color: CAL_INK[0], accent: CAL_ACCENTS[0], marks: {}, notes: {},
  };
}
export const newClock = () => ({ type: 'clock', hour: 10, minute: 10, face: CLOCK_FACES[0], hand: CLOCK_HANDS[0], numbers: true });

/** Tên tháng / thứ theo ngôn ngữ của lịch (không theo ngôn ngữ giao diện → ảnh không đổi khi đổi giao diện). */
const VI_DOW = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
const VI_DOW_LONG = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'];
const EN_DOW = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const EN_DOW_LONG = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const EN_MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const monthName = (lang, m) => (lang === 'vi' ? `Tháng ${m}` : EN_MONTH[m - 1]);

/** Màu hex + độ trong (0–1) → rgba. */
function alpha(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
}
const isLight = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255) > 170;
};

/** Ô caro (gingham) theo màu nhấn – vẽ 1 lần mỗi màu. */
const ginghamCache = new Map();
function ginghamTile(color) {
  if (ginghamCache.has(color)) return ginghamCache.get(color);
  const c = document.createElement('canvas');
  c.width = c.height = 36;
  const g = c.getContext('2d');
  g.fillStyle = '#fffaf7';
  g.fillRect(0, 0, 36, 36);
  g.fillStyle = alpha(color, 0.22);
  g.fillRect(0, 0, 18, 36);
  g.fillRect(0, 0, 36, 18);
  if (ginghamCache.size > 8) ginghamCache.delete(ginghamCache.keys().next().value);
  ginghamCache.set(color, c);
  return c;
}

/** Viền ren trắng: hàng hạt tròn dọc 4 cạnh. */
function addLace(g, w, h) {
  const r = 9;
  const step = r * 1.6;
  const lace = new Konva.Shape({
    listening: false,
    sceneFunc(ctx) {
      const c = ctx._context;
      c.fillStyle = '#ffffff';
      const dot = (x, y) => { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); };
      for (let x = 0; x <= w; x += step) { dot(x, 0); dot(x, h); }
      for (let y = 0; y <= h; y += step) { dot(0, y); dot(w, y); }
      c.fillStyle = alpha('#c9b8a6', 0.5);
      for (let x = step / 2; x < w; x += step) { c.beginPath(); c.arc(x, r * 0.2, 1.8, 0, 7); c.fill(); c.beginPath(); c.arc(x, h - r * 0.2, 1.8, 0, 7); c.fill(); }
    },
  });
  g.add(lace);
}

function heartPath(cx, cy, s) {
  return `M ${cx} ${cy + s * 0.9} C ${cx - s * 1.5} ${cy - s * 0.1}, ${cx - s * 0.6} ${cy - s * 1.2}, ${cx} ${cy - s * 0.35} C ${cx + s * 0.6} ${cy - s * 1.2}, ${cx + s * 1.5} ${cy - s * 0.1}, ${cx} ${cy + s * 0.9} Z`;
}

export const CAL = { w: 480, pad: 32, cellH: 52 };

/** Dấu nhỏ đầu dòng ghi chú, cùng kiểu với dấu trên ngày. */
function markGlyph(group, m, gx, gy, acc) {
  if (m === 'circle') group.add(new Konva.Circle({ x: gx, y: gy, radius: 9, stroke: acc, strokeWidth: 2.5, listening: false }));
  else if (m === 'heart') group.add(new Konva.Path({ data: heartPath(gx, gy + 1, 8), fill: acc, listening: false }));
  else group.add(new Konva.Star({ x: gx, y: gy + 1, numPoints: 5, innerRadius: 5, outerRadius: 11, fill: acc, listening: false }));
}

/** Các ngày đánh dấu có ghi chú, theo thứ tự ngày. */
function noteDays(item) {
  const days = daysIn(item.year, item.month);
  return Object.keys(item.marks || {})
    .map(Number)
    .filter((d) => d <= days && (item.notes?.[d] || '').trim())
    .sort((a, b) => a - b);
}

/** Vẽ lịch vào nhóm; trả về kích thước. withNotes = false: ghi chú nằm ở mặt sau (không in dưới lưới). */
function drawCalendar(group, item, withNotes = true) {
  const { w, pad, cellH } = CAL;
  const ink = item.color;
  const acc = item.accent;
  const paper = item.paper;
  const days = daysIn(item.year, item.month);
  const first = new Date(item.year, item.month - 1, 1).getDay(); // 0 = CN
  const lead = (first - item.weekStart + 7) % 7;
  const rows = Math.ceil((lead + days) / 7);
  const headerDay = Math.min(item.headerDay || 1, days);

  // Khung nền vẽ trước (chiều cao cập nhật cuối hàm)
  let card = null;
  let grain = null;
  if (paper === 'cream') {
    card = shadowedRect(group, { width: w, height: 100, fill: paperColor(item), cornerRadius: 18 });
    grain = addPaperGrain(group, { w, h: 100, cornerRadius: 18 });
  } else if (paper === 'gingham') {
    card = shadowedRect(group, { width: w, height: 100, fillPatternImage: ginghamTile(paperColor(item)), fillPatternRepeat: 'repeat' });
  } else {
    card = new Konva.Rect({ width: w, height: 100, fill: 'rgba(0,0,0,0)' }); // vùng chạm cho lịch trong suốt
    group.add(card);
  }

  let y = pad;
  const text = (attrs) => {
    const n = new Konva.Text({ listening: false, ...attrs });
    group.add(n);
    return n;
  };
  if (item.header) {
    const dow = new Date(item.year, item.month - 1, headerDay).getDay();
    const dowName = item.lang === 'vi' ? VI_DOW_LONG[dow] : EN_DOW_LONG[dow];
    const top = text({ x: pad, y, text: dowName, fontFamily: fam(FONT_UI), fontStyle: sty(FONT_UI), fontSize: 36, fill: ink });
    text({ x: pad + top.width() + 12, y, text: monthName(item.lang, item.month), fontFamily: fam(FONT_UI), fontStyle: sty(FONT_UI), fontSize: 36, fill: acc });
    y += 44;
    const big = text({ x: pad - 4, y, text: String(headerDay), fontFamily: fam(FONT_BIG), fontStyle: sty(FONT_BIG), fontSize: 150, lineHeight: 1, fill: ink });
    y += big.height() + 18;
  }
  // Tiêu đề tháng nhỏ: "THÁNG 5 · 2026"
  text({
    x: pad, y, width: w - pad * 2, text: `${monthName(item.lang, item.month)} · ${item.year}`.toUpperCase(),
    fontFamily: fam(FONT_UI), fontStyle: sty(FONT_UI), fontSize: 22, letterSpacing: 2, fill: alpha(ink, 0.75),
  });
  y += 38;
  const cw = (w - pad * 2) / 7;
  const names = item.lang === 'vi' ? VI_DOW : EN_DOW;
  for (let i = 0; i < 7; i++) {
    const d = (i + item.weekStart) % 7;
    text({ x: pad + i * cw, y, width: cw, align: 'center', text: names[d], fontFamily: fam(FONT_UI), fontStyle: sty(FONT_UI), fontSize: 20, fill: d === 0 ? acc : alpha(ink, 0.7) });
  }
  y += 34;
  for (let day = 1; day <= days; day++) {
    const idx = lead + day - 1;
    const cx = pad + (idx % 7) * cw + cw / 2;
    const cy = y + Math.floor(idx / 7) * cellH + cellH / 2;
    const mark = item.marks?.[day];
    const isHead = item.header && day === headerDay;
    let fill = ink;
    if (isHead) {
      group.add(new Konva.Circle({ x: cx, y: cy, radius: 21, fill: ink, listening: false }));
      fill = isLight(ink) ? '#3b3a4a' : '#ffffff';
    } else if (mark === 'circle') {
      group.add(new Konva.Circle({ x: cx, y: cy, radius: 21, stroke: acc, strokeWidth: 3.5, listening: false }));
    } else if (mark === 'heart') {
      group.add(new Konva.Path({ data: heartPath(cx, cy + 1, 17), fill: alpha(acc, 0.55), listening: false }));
    } else if (mark === 'star') {
      group.add(new Konva.Star({ x: cx, y: cy + 1, numPoints: 5, innerRadius: 12, outerRadius: 25, fill: alpha(acc, 0.55), listening: false }));
    }
    text({ x: cx - cw / 2, y: cy - 12, width: cw, align: 'center', text: String(day), fontFamily: fam(FONT_UI), fontStyle: sty(FONT_UI), fontSize: 24, fill });
  }
  // Ghi chú sự kiện: mỗi ngày đánh dấu có chữ → 1 dòng dưới lưới, mở đầu bằng dấu nhỏ cùng kiểu
  let ny = y + rows * cellH;
  const notes = withNotes ? noteDays(item) : [];
  if (notes.length) {
    ny += 8;
    group.add(new Konva.Line({ points: [pad, ny, w - pad, ny], stroke: alpha(ink, 0.18), strokeWidth: 1.5, dash: [4, 5], listening: false }));
    ny += 16;
    for (const d of notes) {
      const gx = pad + 12;
      const gy = ny + 13;
      markGlyph(group, item.marks[d], gx, gy, acc);
      const num = text({ x: pad + 32, y: ny + 1, text: String(d), fontFamily: fam(FONT_UI), fontStyle: sty(FONT_UI), fontSize: 22, fill: ink });
      const nx = pad + 32 + Math.max(num.width(), 26) + 12;
      text({
        x: nx, y: ny + 1, width: w - pad - nx, text: item.notes[d].trim(), wrap: 'none', ellipsis: true,
        fontFamily: fam(FONT_UI), fontStyle: sty(FONT_UI), fontSize: 22, fill: alpha(ink, 0.85),
      });
      ny += 34;
    }
    ny += 4;
  }
  const h = ny + pad - 8;
  card.height(h);
  if (card.getAttr('shadowTwin')) syncShadowTwin(card);
  grain?.height(h);
  if (paper === 'gingham') addLace(group, w, h);
  return { w, h };
}

// ---------- Đồng hồ kim ----------
export const CLOCK_SIZE = 300;

function drawClock(group, item) {
  const S = CLOCK_SIZE;
  const c = S / 2;
  const R = c - 10;
  const face = item.face;
  const dark = !isLight(face);
  const ink = item.hand;
  const tick = dark ? 'rgba(255,255,255,0.75)' : alpha('#5b4a4f', 0.6);
  group.add(new Konva.Circle({
    x: c, y: c, radius: R, fill: face, stroke: dark ? '#55546a' : '#d9cbbd', strokeWidth: 10,
    shadowColor: '#5b4a4f', shadowBlur: 18, shadowOpacity: 0.25, shadowOffset: { x: 0, y: 6 },
  }));
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2;
    const big = i % 5 === 0;
    const r1 = R - 14;
    const r2 = r1 - (big ? 14 : 6);
    group.add(new Konva.Line({
      points: [c + Math.sin(a) * r1, c - Math.cos(a) * r1, c + Math.sin(a) * r2, c - Math.cos(a) * r2],
      stroke: tick, strokeWidth: big ? 4 : 1.6, lineCap: 'round', listening: false,
    }));
  }
  if (item.numbers) {
    for (let n = 1; n <= 12; n++) {
      const a = (n / 12) * Math.PI * 2;
      const r = R - 50;
      group.add(new Konva.Text({
        x: c + Math.sin(a) * r - 25, y: c - Math.cos(a) * r - 13, width: 50, align: 'center',
        text: String(n), fontFamily: fam(FONT_UI), fontStyle: sty(FONT_UI), fontSize: 26, fill: dark ? '#ffffff' : ink, listening: false,
      }));
    }
  }
  const hand = (deg, len, width) =>
    group.add(new Konva.Line({
      points: [c, c, c + Math.sin((deg * Math.PI) / 180) * len, c - Math.cos((deg * Math.PI) / 180) * len],
      stroke: ink, strokeWidth: width, lineCap: 'round', listening: false,
    }));
  hand(((item.hour % 12) + item.minute / 60) * 30, R * 0.5, 10);
  hand(item.minute * 6, R * 0.72, 6);
  group.add(new Konva.Circle({ x: c, y: c, radius: 9, fill: ink, listening: false }));
  return { w: S, h: S };
}

/**
 * Mặt sau lịch (ghi chú để ở mặt sau): giấy kẻ dòng, tiêu đề tháng, từng dòng "dấu + ngày + ghi chú".
 * Cùng kích thước mặt trước; nhiều ghi chú quá thì dòng cuối báo "+N".
 */
function drawCalendarBack(group, item, { w, h }) {
  const pad = 30;
  const ink = item.color === '#ffffff' ? CAL_INK[0] : item.color; // giấy sáng → chữ trắng sẽ không đọc được
  const acc = item.accent;
  shadowedRect(group, { width: w, height: h, fill: '#fffdf6', cornerRadius: 6 });
  addPaperGrain(group, { w, h, cornerRadius: 6 });
  const text = (attrs) => {
    const n = new Konva.Text({ listening: false, fontFamily: fam(FONT_UI), fontStyle: sty(FONT_UI), ...attrs });
    group.add(n);
    return n;
  };
  const title = item.lang === 'vi' ? 'Sự kiện' : 'Events';
  text({ x: pad, y: pad, width: w - pad * 2, text: title, fontSize: 34, fill: ink });
  text({ x: pad, y: pad + 6, width: w - pad * 2, align: 'right', text: `${monthName(item.lang, item.month)} · ${item.year}`.toUpperCase(), fontSize: 20, letterSpacing: 2, fill: alpha(ink, 0.6) });
  const top = pad + 58;
  const lineGap = 44;
  for (let y = top + lineGap; y < h - 16; y += lineGap) {
    group.add(new Konva.Line({ points: [18, y, w - 18, y], stroke: alpha(acc, 0.28), strokeWidth: 1.5, listening: false }));
  }
  const days = noteDays(item);
  if (!days.length) {
    text({ x: pad, y: top + 8, width: w - pad * 2, text: item.lang === 'vi' ? '(chưa có ghi chú)' : '(no notes yet)', fontSize: 24, fill: alpha(ink, 0.45) });
    return;
  }
  const fit = Math.max(1, Math.floor((h - top - 16) / lineGap));
  const shown = days.length > fit ? days.slice(0, fit - 1) : days;
  shown.forEach((d, i) => {
    const y = top + i * lineGap + 8; // chữ ngồi trên dòng kẻ
    markGlyph(group, item.marks[d], pad + 12, y + 14, acc);
    const num = text({ x: pad + 32, y, text: String(d), fontSize: 24, fill: ink });
    const nx = pad + 32 + Math.max(num.width(), 28) + 12;
    text({ x: nx, y, width: w - pad - nx, text: item.notes[d].trim(), wrap: 'none', ellipsis: true, fontSize: 24, fill: alpha(ink, 0.88) });
  });
  if (shown.length < days.length) {
    text({ x: pad + 32, y: top + shown.length * lineGap + 8, text: `+${days.length - shown.length}…`, fontSize: 24, fill: alpha(ink, 0.55) });
  }
}

/** Vẽ một lịch / đồng hồ vào nhóm. Lịch để ghi chú ở mặt sau → nhóm 'front' + 'back' (chế độ Xem lật được như ảnh). */
function paint(group, item) {
  if (item.type === 'clock') return drawClock(group, item);
  if (item.notesAt !== 'back') return drawCalendar(group, item);
  const front = new Konva.Group({ name: 'front' });
  group.add(front);
  const size = drawCalendar(front, item, false);
  const back = new Konva.Group({ name: 'back', visible: false });
  group.add(back);
  drawCalendarBack(back, item, size);
  return size;
}

/** Dựng lịch / đồng hồ; font chưa tải thì vẽ lại khi xong (kích thước cố định nên chỉ cần vẽ lại). */
export function buildCalendarLike(group, item) {
  const size = paint(group, item);
  const need = [FONT_UI, ...(item.type === 'calendar' && item.header ? [FONT_BIG] : [])];
  if (!need.every((k) => fontReady(FONTS[k]))) {
    Promise.all(need.map(loadFont)).then(() => {
      if (!group.getParent()) return;
      const showBack = !!group.findOne('.back')?.visible(); // đang lật ở chế độ Xem → giữ mặt đang xem
      group.destroyChildren();
      paint(group, item);
      if (showBack) {
        group.findOne('.back').visible(true);
        group.findOne('.front').visible(false);
      }
      group.getLayer()?.batchDraw();
    });
  }
  return size;
}

/** Font mà lịch / đồng hồ cần (để xuất ảnh chờ tải xong). */
export const CALENDAR_FONTS = [FONT_UI, FONT_BIG];
