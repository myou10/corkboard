// Danh sách mẫu bảng có ảnh xem trước (dùng ở màn Bắt đầu và ngăn Mẫu trong màn trang trí).
// Ảnh xem trước vẽ thật từ dữ liệu mẫu (không cần file ảnh riêng), vẽ lần lượt cho đỡ nặng máy.
import { t } from '../i18n/index.js';
import { TEMPLATES, TEMPLATE_TONES, templateBoard } from '../board/templates.js';
import { renderBoardCanvas } from '../board/export.js';
import { boardLabels } from '../screens/labels.js';

/**
 * kind: 'deco' | 'vision' → chỉ hiện mẫu nhóm đó; bỏ trống = tất cả.
 * Mẫu gom theo tông màu (hồng → xanh → be ấm → trầm) để lướt thấy liền mạch; nhóm trống thì bỏ.
 */
export const templateGridHtml = (ratio, kind) =>
  TEMPLATE_TONES.map((tone) => {
    const list = TEMPLATES.filter((tp) => (!kind || tp.kind === kind) && tp.tone === tone.key);
    if (!list.length) return '';
    return `<div class="tpl-group">
      <p class="tpl-tone"><i style="background:${tone.dot}"></i>${t(`tplTone.${tone.key}`)}</p>
      <div class="tpl-grid ratio-${ratio}">
        ${list.map((tp) => `<button type="button" class="tpl-pick" data-template="${tp.id}" title="${t(`tpl.${tp.id}`)}">
          <span class="tpl-thumb"><i>✿</i></span><span class="tpl-name">${t(`tpl.${tp.id}`)}</span>
        </button>`).join('')}
      </div>
    </div>`;
  }).join('');

const cache = new Map(); // `${id}-${ratio}` → dataURL

/** Vẽ ảnh xem trước cho các nút mẫu trong container (bỏ qua nếu container đã bị thay). */
export async function drawTemplateThumbs(container, ratio) {
  for (const btn of container.querySelectorAll('[data-template]')) {
    const key = `${btn.dataset.template}-${ratio}`;
    if (!cache.has(key)) {
      try {
        const tp = TEMPLATES.find((x) => x.id === btn.dataset.template);
        const board = templateBoard(tp, ratio);
        const target = ratio === 'phone' ? { w: 270, h: 585 } : { w: 480, h: 270 };
        const canvas = await renderBoardCanvas(board, target, { labels: boardLabels(), preview: true });
        cache.set(key, canvas.toDataURL('image/jpeg', 0.85));
        canvas.width = canvas.height = 0;
      } catch {
        continue; // lỗi vẽ → giữ ô trống, không chặn các mẫu khác
      }
    }
    if (!btn.isConnected) return;
    btn.querySelector('.tpl-thumb').innerHTML = `<img src="${cache.get(key)}" alt="" draggable="false">`;
  }
}
