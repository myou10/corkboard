// Tách nền tự động: MediaPipe Interactive Segmenter (mô hình magic_touch, Apache-2.0).
// Người dùng chạm vào nhân vật → mô hình trả về vùng của vật ở điểm chạm.
// Chạy hoàn toàn trên máy (WebAssembly); thư viện + mô hình nằm ngay trong web (public/cutout/),
// chỉ tải khi bấm "Tách nền" lần đầu → người không dùng tính năng này không phải tải ~10 MB.

const LOAD_TIMEOUT = 90000; // mạng chậm vẫn đủ tải ~10 MB; quá thì báo lỗi thay vì chờ mãi

let pending = null;

function withTimeout(promise, ms) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error('timeout')), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

/** Nạp mô hình (1 lần cho cả phiên). Lỗi (mất mạng, máy không hỗ trợ) → lần sau thử lại. */
export function loadSegmenter() {
  if (!pending) {
    pending = (async () => {
      const { FilesetResolver, InteractiveSegmenterLegacy } = await import('@mediapipe/tasks-vision');
      const base = new URL('cutout', new URL(import.meta.env.BASE_URL, location.href)).href;
      const fileset = await FilesetResolver.forVisionTasks(base);
      return InteractiveSegmenterLegacy.createFromOptions(fileset, {
        // CPU: chạy được trên mọi máy (không phụ thuộc WebGL); ảnh đã nhỏ (≤ 1600px) nên đủ nhanh
        baseOptions: { modelAssetPath: `${base}/magic_touch.tflite`, delegate: 'CPU' },
        outputConfidenceMasks: true,
        outputCategoryMask: false,
      });
    })();
    pending.catch(() => { pending = null; });
  }
  return withTimeout(pending, LOAD_TIMEOUT);
}

/**
 * Tìm vùng của vật tại điểm (nx, ny) – tọa độ 0..1 trên ảnh.
 * Trả về { data: Float32Array (độ tin cậy 0..1 từng điểm ảnh), width, height }.
 */
export function segmentAt(segmenter, source, nx, ny) {
  const result = segmenter.segment(source, { keypoint: { x: nx, y: ny } });
  const mask = result.confidenceMasks?.[0];
  if (!mask) throw new Error('no-mask');
  const out = { data: mask.getAsFloat32Array().slice(), width: mask.width, height: mask.height };
  result.confidenceMasks.forEach((m) => m.close());
  return out;
}
