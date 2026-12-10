// Bảng đang mở (theo cấu trúc dữ liệu ở ARCHITECTURE.md mục 4).
// Bảng chỉ giữ trong bộ nhớ; Ngày 3 sẽ tự lưu xuống IndexedDB.

import { drapeHasColor } from '../board/drape.js';

let current = null;
const listeners = new Set();

export const newId = (prefix) =>
  `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

const setupOf = ({ ratio, boardStyle, background, bgColor, checkColor, frameColor }) => ({
  ratio,
  boardStyle,
  background,
  ...(background === 'plain' && bgColor ? { bgColor } : {}),
  ...(background === 'check-pastel' && checkColor ? { checkColor } : {}),
  ...(frameColor ? { frameColor } : {}),
});

/** Rèm, màu rèm, bóng nắng có trong setup (vd. mẫu bảng) – chỉ giữ giá trị hợp lệ. */
const effectsOf = ({ drape, drapeColor, sunlight, sunTime }) => ({
  ...(drape ? { drape } : {}),
  ...(drape && drapeColor && drapeHasColor(drape) ? { drapeColor } : {}),
  ...(sunlight ? { sunlight } : {}),
  ...(sunlight && sunTime ? { sunTime } : {}),
});
const EFFECT_KEYS = ['drape', 'drapeColor', 'sunlight', 'sunTime', 'sunX', 'sunY', 'sunScale'];

/** Bảng mới; items: vật có sẵn (bảng tạo từ mẫu – giữ cả rèm / bóng nắng của mẫu). */
export function newBoard(setup, items = []) {
  current = {
    version: 1,
    id: newId('board'),
    ...setupOf(setup),
    ...effectsOf(setup),
    updatedAt: new Date().toISOString(),
    items,
  };
  changed();
  return current;
}

/** Thay kiểu bảng / nền / viền / tỷ lệ và toàn bộ vật, giữ nguyên id bảng (đổi cỡ, đổi mẫu). */
export function reshapeBoard(setup, items) {
  for (const k of ['bgColor', 'checkColor', 'frameColor']) delete current[k];
  Object.assign(current, setupOf(setup));
  // rèm / bóng nắng: chỉ đổi khi setup có nhắc tới (đổi mẫu); đổi cỡ bảng thì giữ nguyên
  if (EFFECT_KEYS.some((k) => k in setup)) {
    for (const k of EFFECT_KEYS) delete current[k];
    Object.assign(current, effectsOf(setup));
  }
  current.items = items;
  changed();
}

/** Mở một bảng có sẵn (đọc từ máy hoặc từ file sao lưu – đã kiểm tra hợp lệ). */
export function setBoard(board) {
  current = board;
  changed();
}

export const getBoard = () => current;

// Chế độ khách: xem bảng người khác gửi (file bảng) mà không đụng tới bảng của mình.
// Bảng của mình được cất riêng; autosave bỏ qua mọi thay đổi khi đang là khách.
let own = null;
let guest = false;
export const isGuest = () => guest;
/** Bảng của chính người dùng (kể cả khi đang xem bảng được gửi). */
export const ownBoard = () => (guest ? own : current);

/** Mở bảng được gửi để xem (đã kiểm tra hợp lệ). */
export function openGuest(board) {
  if (!guest) own = current;
  guest = true;
  current = board;
  changed();
}

/** Thoát chế độ khách, trả lại bảng của mình như cũ (không báo thay đổi → không lưu lại). */
export function closeGuest() {
  if (!guest) return;
  guest = false;
  current = own;
  own = null;
}

/** Giữ bảng được gửi làm bảng của mình (thay bảng cũ) → từ đây tự lưu như bình thường. */
export function adoptGuest() {
  if (!guest) return;
  guest = false;
  own = null;
  changed();
}

// "Diện mạo" bảng: những gì đổi được ở ngăn Nền (không gồm tỷ lệ và vật trang trí)
const LOOK_KEYS = ['boardStyle', 'background', 'bgColor', 'checkColor', 'frameColor', 'drape', 'drapeColor', 'sunlight', 'sunTime', 'sunX', 'sunY', 'sunScale'];

/** Bản sao diện mạo bảng (chỉ các khoá đang có). */
export function lookOf(board = current) {
  const look = {};
  for (const k of LOOK_KEYS) if (board[k]) look[k] = board[k];
  return look;
}

/** Đặt lại toàn bộ diện mạo bảng (màu chỉ giữ khi đúng kiểu nền). */
export function setLook(look) {
  for (const k of LOOK_KEYS) delete current[k];
  const { ratio } = current;
  Object.assign(current, setupOf({ ...look, ratio }));
  if (look.drape) current.drape = look.drape;
  if (look.drape && look.drapeColor && drapeHasColor(look.drape)) current.drapeColor = look.drapeColor; // màu rèm / mái caro
  if (look.sunlight) current.sunlight = look.sunlight;
  if (look.sunlight && look.sunTime) current.sunTime = look.sunTime; // thời điểm chỉ có nghĩa khi đang bật bóng
  // vị trí + cỡ vùng nắng (người dùng kéo / chỉnh) – cũng chỉ có nghĩa khi đang bật bóng
  if (look.sunlight) for (const k of ['sunX', 'sunY', 'sunScale']) if (Number.isFinite(look[k])) current[k] = look[k];
  changed();
}

/** Bật/tắt hiệu ứng bóng nắng ('window' | 'blinds' | null). */
export function setSunlight(style) {
  if (style) current.sunlight = style;
  else {
    delete current.sunlight;
    delete current.sunTime;
    delete current.sunX;
    delete current.sunY;
    delete current.sunScale;
  }
  changed();
}

/** Rèm treo / mái che ('curtain-bow' | 'curtain-gingham' | 'awning' | null). */
export function setDrape(style) {
  if (style) current.drape = style;
  else delete current.drape;
  changed();
}

/** Đăng ký nghe khi bảng thay đổi. Trả về hàm hủy đăng ký. */
export function onBoardChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function changed() {
  current.updatedAt = new Date().toISOString();
  listeners.forEach((fn) => fn(current));
}

export const findItem = (id) => current?.items.find((i) => i.id === id);

export function addItem(item) {
  current.items.push(item);
  changed();
}

export function updateItem(id, patch) {
  const item = findItem(id);
  if (!item) return;
  Object.assign(item, patch);
  changed();
}

export function removeItem(id) {
  current.items = current.items.filter((i) => i.id !== id);
  changed();
}

/** Đưa vật lên trên cùng (cuối mảng = lớp trên cùng). */
export function bringToFront(id) {
  const i = current.items.findIndex((x) => x.id === id);
  if (i < 0 || i === current.items.length - 1) return;
  current.items.push(current.items.splice(i, 1)[0]);
  changed();
}

/** Đưa vật xuống dưới cùng (đầu mảng = lớp dưới cùng). */
export function sendToBack(id) {
  const i = current.items.findIndex((x) => x.id === id);
  if (i <= 0) return;
  current.items.unshift(current.items.splice(i, 1)[0]);
  changed();
}

/** Thay toàn bộ danh sách vật (dùng cho hoàn tác / làm lại). */
export function replaceItems(items) {
  current.items = items;
  changed();
}
