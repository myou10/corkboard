// Kiểm tra và làm sạch dữ liệu bảng đọc từ máy hoặc từ file sao lưu.
// File sao lưu có thể bị sửa tay / hỏng → chỉ giữ những trường hợp lệ, bỏ vật lạ.
import { RATIOS, BOARD_STYLES, BACKGROUNDS } from '../board/styles.js';
import { cleanSun } from '../board/sunlight.js';
import { DRAPE_STYLES, LEGACY_DRAPES, drapeHasColor } from '../board/drape.js';
import { getSticker, isTintable } from '../board/stickers.js';
import { BOOTHS, BOOTH_COLORS } from '../board/booths.js';
import { FONTS, FRAMES, TEXT_COLORS, TEXT_CURVES, SLOT_ZOOM_MAX, isHexColor, BEND_DEFAULT, BEND_MIN, BEND_MAX, TEXT_PAPERS } from '../board/items.js';

const num = (v, min, max, def) => (Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : def);
const str = (v, maxLen) => (typeof v === 'string' ? v.slice(0, maxLen) : '');
const ID_RE = /^[a-z]+-[a-z0-9]{4,40}$/i;
export const MAX_GOAL_ROWS = 12;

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
        frame: FRAMES.includes(raw.frame) ? raw.frame : 'polaroid',
        imageId: raw.imageId,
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
        ...(t.plain ? { color: BOOTH_COLORS.some((c) => c.hex === raw.color) ? raw.color : BOOTH_COLORS[0].hex } : {}),
      };
    }
    case 'goal':
      return {
        ...base,
        type: 'goal',
        title: str(raw.title, 120),
        checklist: Array.isArray(raw.checklist)
          ? raw.checklist.slice(0, MAX_GOAL_ROWS).map((r) => ({ text: str(r?.text, 120), done: r?.done === true }))
          : [],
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
