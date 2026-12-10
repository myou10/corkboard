// Bộ icon giao diện (topbar, thanh công cụ, thanh nhỏ, menu, hộp thoại): Lucide – nét mảnh, bo tròn, đơn sắc.
// Chỉ nhập đúng icon dùng → được gói sẵn vào app, chạy offline. Emoji chỉ còn cho đồ trang trí trên bảng.
import {
  ArrowLeft, Undo2, Redo2, Download, Ellipsis, Save, FolderOpen, FilePlus2, Smartphone, Monitor, ScrollText,
  Image, Film, Sticker, Type, Quote, ListChecks, CalendarDays, Palette, LayoutTemplate,
  BringToFront, SendToBack, Copy, Ribbon, Lock, LockOpen, NotebookPen, Frame, ImagePlus, Crop, Pencil, Trash2,
  Minus, Plus, RefreshCw, Check, Search, X, Languages, ZoomIn, ZoomOut, Share2, Info, Scissors, Sparkles,
  Flashlight, Camera, Folder, FileText, Globe, Mail, LayoutGrid, Move, RotateCcw,
  Clock, Circle, Heart, Star, CalendarCheck, SlidersHorizontal, Target, Sparkle, Flower2, Ban, User, BatteryFull, Sun, Rotate3d,
  WandSparkles, Eraser, Paintbrush, Hand, Scan, Eye,
} from 'lucide';

const ICONS = {
  back: ArrowLeft, undo: Undo2, redo: Redo2, export: Download, menu: Ellipsis,
  backup: Save, restore: FolderOpen, new: FilePlus2, phone: Smartphone, desktop: Monitor, credits: ScrollText,
  photo: Image, booth: Film, deco: Sticker, text: Type, quote: Quote, goal: ListChecks, cal: CalendarDays, look: Palette, tpl: LayoutTemplate,
  front: BringToFront, 'back-layer': SendToBack, duplicate: Copy, 'over-drape': Ribbon, lock: Lock, unlock: LockOpen,
  note: NotebookPen, frame: Frame, slot: ImagePlus, 'slot-edit': Crop, edit: Pencil, delete: Trash2,
  minus: Minus, plus: Plus, replace: RefreshCw, check: Check, search: Search, close: X, lang: Languages,
  'zoom-in': ZoomIn, 'zoom-out': ZoomOut, share: Share2, info: Info, scissors: Scissors, sparkles: Sparkles,
  move: Move, reset: RotateCcw, sun: Sun, off: Ban, flip: Rotate3d, clock: Clock, sliders: SlidersHorizontal,
  // tách nền ảnh: chạm chọn / tẩy / giữ lại / kéo / vừa khung
  'co-magic': WandSparkles, 'co-erase': Eraser, 'co-keep': Paintbrush, 'co-pan': Hand, 'co-fit': Scan, eye: Eye,
  // công cụ đánh dấu ngày trong ngăn Lịch
  'm-circle': Circle, 'm-heart': Heart, 'm-star': Star, 'm-head': CalendarCheck,
  // icon đầu thẻ mục tiêu
  'g-target': Target, 'g-heart': Heart, 'g-star': Star, 'g-sparkle': Sparkle, 'g-flower': Flower2, 'g-none': Ban,
  // khung máy giả lập ở hộp Xuất ảnh
  'm-flash': Flashlight, 'm-camera': Camera, 'm-folder': Folder, 'm-file': FileText, 'm-web': Globe, 'm-mail': Mail, 'm-start': LayoutGrid, 'm-user': User, 'm-battery': BatteryFull,
};

const attrs = (o) => Object.entries(o).map(([k, v]) => `${k}="${v}"`).join(' ');

/** SVG của icon (chuỗi HTML). size: cỡ px; stroke: độ dày nét. */
export function icon(name, { size = 20, stroke = 1.75, cls = '' } = {}) {
  const node = ICONS[name];
  if (!node) return '';
  const inner = node.map(([tag, a]) => `<${tag} ${attrs(a)}/>`).join('');
  return `<svg class="i${cls ? ` ${cls}` : ''}" xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${inner}</svg>`;
}
