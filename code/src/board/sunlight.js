// Hiệu ứng bóng nắng: ánh nắng chiếu qua cửa sổ / rèm, đổ bóng chéo lên cả hình nền, bảng và đồ trang trí.
// Vẽ 1 lớp phủ: tối nhẹ ở mọi chỗ, trừ các ô nắng (sáng, hơi ấm). Mép bóng mềm nhờ shadowBlur.
// Mẹo làm mềm: vẽ hình lệch hẳn ra ngoài khung, chỉ để phần "bóng mờ" của nó rơi đúng chỗ
// (shadowBlur/shadowOffset tính theo điểm ảnh thật → đổi theo tỉ lệ đang vẽ để ảnh xuất ở cỡ nào cũng giống nhau).
import Konva from 'konva';

export const SUNLIGHT_STYLES = ['window', 'blinds'];

const SHADE = 'rgba(52, 36, 24, 0.30)'; // màu bóng (nâu ấm, không đen xám)
const GLOW = 'rgba(255, 214, 150, 0.16)'; // nắng vàng nhẹ trong ô sáng

/** Các ô nắng (tứ giác) theo kích thước W×H; light: từ góc trên trái chiếu xuống, hơi nghiêng. */
function panes(style, W, H) {
  const portrait = H > W;
  // khung chiếu sáng: vị trí, cỡ, độ nghiêng (dịch ngang theo chiều cao)
  const box = portrait
    ? { x: W * 0.02, y: H * 0.16, w: W * 0.92, h: H * 0.62, skew: W * 0.32 }
    : { x: W * 0.1, y: -H * 0.05, w: W * 0.66, h: H * 1.0, skew: W * 0.2 };
  const at = (u, v) => [box.x + u * box.w + v * box.skew, box.y + v * box.h];
  const quad = (u0, v0, u1, v1) => [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)];
  const out = [];
  if (style === 'blinds') {
    // rèm sáo: nhiều dải nắng ngang mảnh
    const n = portrait ? 16 : 11;
    for (let i = 0; i < n; i++) {
      const v0 = i / n;
      out.push(quad(0, v0 + 0.012, 1, v0 + 0.62 / n));
    }
  } else {
    // cửa sổ 2×2 ô kính, song cửa dày
    const bar = 0.035;
    const cols = [[0, 0.5 - bar / 2], [0.5 + bar / 2, 1]];
    const rows = [[0, 0.48 - bar / 2], [0.48 + bar / 2, 1]];
    for (const [v0, v1] of rows) for (const [u0, u1] of cols) out.push(quad(u0, v0, u1, v1));
  }
  return out;
}

const OFF = 100000; // đẩy hình ra ngoài khung, chỉ giữ lại bóng mờ

/** Thêm lớp bóng nắng (nếu bảng có bật) vào layer. */
export function drawSunlight(layer, board, size) {
  const style = board.sunlight;
  if (!SUNLIGHT_STYLES.includes(style)) return;
  const W = size.width;
  const H = size.height;
  const list = panes(style, W, H);
  const blur = Math.min(W, H) * (style === 'blinds' ? 0.012 : 0.02);
  const path = (c, withOuter) => {
    c.beginPath();
    if (withOuter) {
      // hình chữ nhật lớn hơn khung (để mép khung không bị sáng do làm mềm)
      c.moveTo(-W, -H); c.lineTo(2 * W, -H); c.lineTo(2 * W, 2 * H); c.lineTo(-W, 2 * H); c.closePath();
    }
    for (const q of list) {
      // vẽ ngược chiều để luật evenodd khoét lỗ
      c.moveTo(...q[0]); c.lineTo(...q[3]); c.lineTo(...q[2]); c.lineTo(...q[1]); c.closePath();
    }
  };
  layer.add(new Konva.Shape({
    listening: false,
    sceneFunc(ctx) {
      const c = ctx._context;
      const m = c.getTransform();
      const k = Math.hypot(m.a, m.b); // tỉ lệ đang vẽ (màn hình / ảnh xuất)
      const soft = (color, withOuter) => {
        c.save();
        c.shadowColor = color;
        c.shadowBlur = blur * k;
        c.shadowOffsetX = OFF * k;
        c.translate(-OFF, 0);
        path(c, withOuter);
        c.fillStyle = '#000';
        c.fill('evenodd');
        c.restore();
      };
      soft(SHADE, true); // bóng ở mọi chỗ trừ ô nắng
      soft(GLOW, false); // ô nắng hơi vàng ấm
    },
  }));
}
