// Xem bảng người khác gửi (file bảng .json): mở ở chế độ Xem, không ghi đè bảng của mình.
// Ảnh của bảng được gửi chỉ nằm trong bộ nhớ; chỉ lưu xuống máy khi bấm "Lưu thành bảng của tôi".
import { t } from '../i18n/index.js';
import { getBoard, openGuest, closeGuest, adoptGuest, ownBoard } from '../store/boardState.js';
import { readBackup } from '../store/backup.js';
import { getImage, dropImages } from '../store/images.js';
import { saveImageBlob } from '../store/db.js';
import { resetHistory } from '../store/history.js';
import { itemImageIds } from '../board/items.js';
import { toast } from './toast.js';
import { confirmDialog } from './confirmDialog.js';

let tempIds = []; // ảnh chỉ bảng được gửi dùng → bỏ khỏi bộ nhớ khi đóng

/** Chọn file bảng từ máy rồi mở ở chế độ Xem. */
export function pickGuestBoard(onOpen) {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.json,application/json';
  input.onchange = async () => {
    const file = input.files[0];
    if (!file) return;
    const added = [];
    try {
      const board = await readBackup(file, { persist: false, added });
      tempIds = added;
      openGuest(board);
      onOpen?.();
    } catch (err) {
      dropImages(added);
      toast(err.message === 'bad-file' ? t('guest.badFile') : t('save.error'), 'error');
    }
  };
  input.click();
}

/** Đóng bảng được gửi, quay về bảng của mình. */
export function leaveGuest() {
  closeGuest();
  dropImages(tempIds);
  tempIds = [];
}

/** Giữ bảng được gửi làm bảng của mình (hỏi trước nếu đang có bảng). Trả về true nếu đã giữ. */
export async function keepGuestBoard() {
  if (ownBoard()?.items.length && !(await confirmDialog({ title: t('guest.keepTitle'), message: t('guest.keepConfirm'), confirmText: t('guest.keepOk') }))) return false;
  try {
    const ids = [...new Set(getBoard().items.flatMap(itemImageIds))];
    await Promise.all(ids.map((id) => getImage(id) && saveImageBlob(id, getImage(id).blob)));
  } catch {
    toast(t('save.error'), 'error');
    return false;
  }
  adoptGuest();
  resetHistory();
  tempIds = [];
  toast(t('guest.kept'));
  return true;
}
