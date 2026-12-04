// Chọn file sao lưu từ máy và mở lại bảng (dùng ở màn Bắt đầu và menu ⋯).
import { t } from '../i18n/index.js';
import { getBoard, setBoard } from '../store/boardState.js';
import { readBackup } from '../store/backup.js';
import { resetHistory } from '../store/history.js';
import { toast } from './toast.js';
import { confirmDialog } from './confirmDialog.js';

export function pickAndRestore(onDone) {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.json,application/json';
  input.onchange = async () => {
    const file = input.files[0];
    if (!file) return;
    if (getBoard()?.items.length && !(await confirmDialog({ title: t('confirm.restoreTitle'), message: t('restore.confirm'), confirmText: t('confirm.restore') }))) return;
    try {
      const board = await readBackup(file);
      setBoard(board);
      resetHistory();
      toast(t('restore.done'));
      onDone?.();
    } catch (err) {
      toast(err.message === 'bad-file' ? t('restore.badFile') : t('save.error'), 'error');
    }
  };
  input.click();
}
