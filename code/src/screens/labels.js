// Chữ hiển thị TRÊN bảng (vẽ bằng canvas), lấy theo ngôn ngữ đang chọn.
import { t } from '../i18n/index.js';

export const boardLabels = () => ({
  goalUntitled: t('goal.untitled'),
  goalEmpty: t('goal.emptyOnBoard'),
  done: 'DONE ✓',
  noteEmpty: t('note.emptyOnBoard'),
});
