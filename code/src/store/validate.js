// Kiểm tra và làm sạch dữ liệu bảng đọc từ máy hoặc từ file sao lưu.
// File sao lưu có thể bị sửa tay / hỏng → chỉ giữ những trường hợp lệ, bỏ vật lạ.
import { RATIOS, BOARD_STYLES, BACKGROUNDS } from '../board/styles.js';
import { cleanSun } from '../board/sunlight.js';
import { DRAPE_STYLES, LEGACY_DRAPES, drapeHasColor } from '../board/drape.js';
import { getSticker, isTintable } from '../board/stickers.js';
import { BOOTHS, BOOTH_COLORS } from '../board/booths.js';
import { CAL_PAPERS, CAL_MARKS, NOTE_MAX, YEAR_MIN, YEAR_MAX, daysIn, CAL_INK, CAL_ACCENTS, CLOCK_FACES, CLOCK_HANDS } from '../board/calendar.js';
import { FONTS, FRAMES, TEXT_COLORS, TEXT_CURVES, SLOT_ZOOM_MAX, GOAL_ICONS, isHexColor, BEND_DEFAULT, BEND_MIN, BEND_MAX, TEXT_PAPERS } from '../board/items.js';

const num = (v, min, max, def) => (Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : def);
const str = (v, maxLen) => (typeof v === 'string' ? v.slice(0, maxLen) : '');
const ID_RE = /^[a-z]+-[a-z0-9]{4,40}$/i;
export const MAX_GOAL_ROWS = 12;

/**
 * Thông tin ảnh đã tách nền: orig = ảnh gốc (để "Về ảnh gốc" / sửa lại), prev = khung + tỷ lệ ảnh gốc trước khi tách,
 * crop = vùng đã cắt trên ảnh gốc (0..1), outline = viền trắng kiểu sticker.
 */
function cleanCutout(raw) {
  const c = raw && typeof raw === 'object' ? raw : {};
  const box = c.prev?.box;
  const view = c.prev?.view;
  return {
    ...(ID_RE.test(c.orig) ? { orig: c.orig } : {}),
    prev: {
      frame: FRAMES.includes(c.prev?.frame) ? c.prev.frame : 'polaroid',
      aspect: num(c.prev?.aspect, 0.1, 10, 1),
      ...(Number.isFinite(box?.w) && Number.isFinite(box?.h) ? { box: { w: num(box.w, 40, 3000, 320), h: num(box.h, 40, 3000, 320) } } : {}),
      ...(view && typeof view === 'object'
        ? { view: { z: num(view.z, 1, SLOT_ZOOM_MAX, 1), x: num(view.x, 0, 1, 0.5), y: num(view.y, 0, 1, 0.5) } }
        : {}),
    },
    crop: { x: num(c.crop?.x, 0, 1, 0), y: num(c.crop?.y, 0, 1, 0), w: num(c.crop?.w, 0.001, 1, 1), h: num(c.crop?.h, 0.001, 1, 1) },
    outline: c.outline !== false,
  };
}

function cleanItem(raw, size) {
  if (!raw || typeof raw !== 'object' || !ID_RE.test(raw.id)) return null;
  const base = {
    id: raw.id,
    x: num(raw.x, 0, size.width, size.width / 2),
    y: num(raw.y, 0, size.height, size.height / 2),
    rotation: num(raw.rotation, -360, 360, 0),
    scale: num(raw.scale, 0.25, 4, 1),
    ...(raw.locked === true ? { locked: true } : {}), // khóa vị trí (không kéo / xoay / xóa được)
    ...(raw.overDrape === true ? { overDrape: true } : {}), // nằm trên rèm (lớp trên lớp rèm)
  };
  switch (raw.type) {
    case 'photo':
      if (!ID_RE.test(raw.imageId)) return null;
      return {
        ...base,
        type: 'photo',
        frame: FRAMES.includes(raw.frame) || raw.frame === 'cutout' ? raw.frame : 'polaroid',
        imageId: raw.imageId,
        ...(raw.frame === 'cutout' ? { cutout: cleanCutout(raw.cutout) } : {}),
        aspect: num(raw.aspect, 0.1, 10, 1),
        // kích thước khung do người dùng kéo cạnh (không có = mặc định theo kiểu khung)
        ...(Number.isFinite(raw.box?.w) && Number.isFinite(raw.box?.h)
          ? { box: { w: num(raw.box.w, 40, 3000, 320), h: num(raw.box.h, 40, 3000, 320) } }
          : {}),
        // vị trí + độ phóng ảnh bên trong khung (người dùng chỉnh)
        ...(raw.view && typeof raw.view === 'object'
          ? { view: { z: num(raw.view.z, 1, SLOT_ZOOM_MAX, 1), x: num(raw.view.x, 0, 1, 0.5), y: num(raw.view.y, 0, 1, 0.5) } }
          : {}),
        back: { note: str(raw.back?.note, 500), date: str(raw.back?.date, 20) },
      };
    case 'sticker':
      if (!getSticker(raw.assetId)) return null;
      return {
        ...base, type: 'sticker', assetId: raw.assetId,
        // màu ghim do người dùng chọn (chỉ ghim / kẹp đổi màu được)
        ...(isTintable(raw.assetId) && isHexColor(raw.tint) ? { tint: raw.tint.toLowerCase() } : {}),
      };
    case 'text':
      return {
        ...base,
        type: 'text',
        text: str(raw.text, 300) || ' ',
        font: FONTS[raw.font] ? raw.font : 'hand',
        color: isHexColor(raw.color) ? raw.color.toLowerCase() : TEXT_COLORS[0],
        ...(TEXT_CURVES.includes(raw.curve) && raw.curve !== 'none' ? { curve: raw.curve } : {}),
        ...(TEXT_PAPERS.includes(raw.paper) ? { paper: raw.paper } : {}),
        ...(Number.isFinite(raw.bend) && raw.bend !== BEND_DEFAULT ? { bend: Math.round(num(raw.bend, BEND_MIN, BEND_MAX, BEND_DEFAULT)) } : {}),
      };
    case 'booth': {
      const t = BOOTHS[raw.template];
      if (!t) return null;
      const slots = Array.isArray(raw.slots) ? raw.slots : [];
      return {
        ...base,
        type: 'booth',
        template: raw.template,
        slots: t.slots.map((_, i) => (ID_RE.test(slots[i]) ? slots[i] : null)),
        // vị trí + độ phóng ảnh trong từng ô (người dùng kéo / phóng to trong ô)
        ...(Array.isArray(raw.views)
          ? {
              views: t.slots.map((_, i) => {
                const v = raw.views[i];
                return v && typeof v === 'object'
                  ? { z: num(v.z, 1, SLOT_ZOOM_MAX, 1), x: num(v.x, 0, 1, 0.5), y: num(v.y, 0, 1, 0.5) }
                  : null;
              }),
            }
          : {}),
        // dòng "to / from" của khung lá thư (chỉ khung có names) – chữ thuần, ngắn
        ...(t.names && (str(raw.names?.to, 24) || str(raw.names?.from, 24))
          ? { names: { to: str(raw.names?.to, 24), from: str(raw.names?.from, 24) } }
          : {}),
        ...(t.plain ? { color: BOOTH_COLORS.some((c) => c.hex === raw.color) ? raw.color : BOOTH_COLORS[0].hex } : {}),
        // mặt sau khung (lật ở chế độ Xem) – chỉ lưu khi có ghi chú / ngày
        ...(raw.back?.note || raw.back?.date ? { back: { note: str(raw.back?.note, 500), date: str(raw.back?.date, 20) } } : {}),
      };
    }
    case 'goal':
      return {
        ...base,
        type: 'goal',
        title: str(raw.title, 120),
        ...(GOAL_ICONS.includes(raw.icon) && raw.icon !== 'target' ? { icon: raw.icon } : {}),
        // font tiêu đề / dòng việc – chỉ lưu khi khác mặc định
        ...(FONTS[raw.titleFont] && raw.titleFont !== 'hand' ? { titleFont: raw.titleFont } : {}),
        ...(FONTS[raw.rowFont] && raw.rowFont !== 'beviet' ? { rowFont: raw.rowFont } : {}),
        checklist: Array.isArray(raw.checklist)
          ? raw.checklist.slice(0, MAX_GOAL_ROWS).map((r) => ({ text: str(r?.text, 120), done: r?.done === true }))
          : [],
      };
    case 'calendar': {
      const year = Math.round(num(raw.year, YEAR_MIN, YEAR_MAX, new Date().getFullYear()));
      const month = Math.round(num(raw.month, 1, 12, 1));
      const days = daysIn(year, month);
      const marks = {};
      if (raw.marks && typeof raw.marks === 'object') {
        for (const [k, v] of Object.entries(raw.marks)) {
          const d = Number(k);
          if (Number.isInteger(d) && d >= 1 && d <= days && CAL_MARKS.includes(v)) marks[d] = v;
        }
      }
      // ghi chú chỉ giữ cho ngày còn dấu; chữ thường, cắt độ dài
      const notes = {};
      if (raw.notes && typeof raw.notes === 'object') {
        for (const [k, v] of Object.entries(raw.notes)) {
          const d = Number(k);
          const s = str(v, NOTE_MAX).trim();
          if (marks[d] && s) notes[d] = s;
        }
      }
      return {
        ...base, type: 'calendar', year, month,
        paper: CAL_PAPERS.includes(raw.paper) ? raw.paper : CAL_PAPERS[0],
        ...(isHexColor(raw.paperColor) && raw.paper !== 'clear' ? { paperColor: raw.paperColor.toLowerCase() } : {}),
        header: raw.header !== false,
        headerDay: Math.round(num(raw.headerDay, 1, days, 1)),
        weekStart: raw.weekStart === 0 ? 0 : 1,
        lang: raw.lang === 'en' ? 'en' : 'vi',
        color: isHexColor(raw.color) ? raw.color.toLowerCase() : CAL_INK[0],
        accent: isHexColor(raw.accent) ? raw.accent.toLowerCase() : CAL_ACCENTS[0],
        marks,
        notes,
        // ghi chú in dưới lịch (mặc định) hay để ở mặt sau (lật ở chế độ Xem)
        ...(raw.notesAt === 'back' ? { notesAt: 'back' } : {}),
      };
    }
    case 'clock':
      return {
        ...base, type: 'clock',
        hour: Math.round(num(raw.hour, 0, 23, 10)),
        minute: Math.round(num(raw.minute, 0, 59, 10)),
        face: isHexColor(raw.face) ? raw.face.toLowerCase() : CLOCK_FACES[0],
        hand: isHexColor(raw.hand) ? raw.hand.toLowerCase() : CLOCK_HANDS[0],
        numbers: raw.numbers !== false,
      };
    default:
      return null; // loại vật chưa biết (vd. từ phiên bản mới hơn) → bỏ qua
  }
}

/** Trả về bảng đã làm sạch, hoặc null nếu dữ liệu không dùng được. */
export function cleanBoard(raw) {
  if (!raw || typeof raw !== 'object' || raw.version !== 1) return null;
  if (!RATIOS[raw.ratio]) return null;
  const size = RATIOS[raw.ratio];
  const items = Array.isArray(raw.items) ? raw.items.slice(0, 300).map((i) => cleanItem(i, size)).filter(Boolean) : [];
  return {
    version: 1,
    id: ID_RE.test(raw.id) ? raw.id : `board-${Date.now().toString(36)}`,
    ratio: raw.ratio,
    boardStyle: BOARD_STYLES.includes(raw.boardStyle) ? raw.boardStyle : BOARD_STYLES[0],
    background: BACKGROUNDS.includes(raw.background) ? raw.background : BACKGROUNDS[0],
    ...(raw.background === 'plain' && isHexColor(raw.bgColor) ? { bgColor: raw.bgColor.toLowerCase() } : {}),
    ...(raw.background === 'check-pastel' && isHexColor(raw.checkColor) ? { checkColor: raw.checkColor.toLowerCase() } : {}),
    ...(isHexColor(raw.frameColor) ? { frameColor: raw.frameColor.toLowerCase() } : {}),
    ...cleanSun(raw),
    ...cleanDrape(raw),
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : new Date().toISOString(),
    items,
  };
}

/** Rèm / mái: kiểu cũ (mái đỏ / mái hồng) đổi sang "mái caro" + màu tương ứng; màu chỉ giữ cho kiểu caro. */
function cleanDrape(raw) {
  const legacy = LEGACY_DRAPES[raw.drape];
  const drape = legacy ? legacy[0] : raw.drape;
  if (!DRAPE_STYLES.includes(drape)) return {};
  const color = isHexColor(raw.drapeColor) ? raw.drapeColor.toLowerCase() : legacy?.[1];
  return { drape, ...(color && drapeHasColor(drape) ? { drapeColor: color } : {}) };
}
