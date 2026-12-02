// Bộ vẽ bảng bằng Konva. Tọa độ dùng kích thước chuẩn của tỷ lệ (xem ARCHITECTURE.md mục 4),
// rồi co lại cho vừa khung hiển thị.
import Konva from 'konva';

export const RATIOS = {
  phone: { width: 1080, height: 2340 },
  desktop: { width: 1920, height: 1080 },
};

export function createBoardStage(container, ratio = 'phone') {
  const size = RATIOS[ratio];
  const stage = new Konva.Stage({ container, width: size.width, height: size.height });
  const layer = new Konva.Layer();
  stage.add(layer);

  // Nền tạm + bảng bần tạm (sẽ thay bằng các kiểu bảng/nền thật ở Ngày 1)
  layer.add(new Konva.Rect({ width: size.width, height: size.height, fill: '#fde9ee' }));
  const m = size.width * 0.05;
  layer.add(new Konva.Rect({
    x: m, y: size.height * 0.2, width: size.width - 2 * m, height: size.height * 0.62,
    fill: '#c9a27a', stroke: '#d9b48a', strokeWidth: 30, cornerRadius: 6,
  }));

  const fit = () => {
    const scale = Math.min(container.clientWidth / size.width, container.clientHeight / size.height);
    stage.scale({ x: scale, y: scale });
    stage.size({ width: size.width * scale, height: size.height * scale });
  };
  fit();
  new ResizeObserver(fit).observe(container);
  return stage;
}
