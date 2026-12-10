// Chuẩn bị file cho tính năng Tách nền (chạy tự động trước dev / build):
// 1) chép bộ chạy WebAssembly của MediaPipe từ node_modules vào public/cutout/ (không commit, luôn khớp bản đã cài)
// 2) nếu chưa có mô hình magic_touch.tflite thì tải về public/cutout/ (bản sao đã commit sẵn – chỉ tải lại khi bị xóa)
// Lý do tự phục vụ: web chỉ tải tài nguyên từ chính nó (ảnh người dùng không đi đâu, không phụ thuộc CDN).
import { copyFileSync, existsSync, mkdirSync, writeFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'public', 'cutout');
const wasmDir = join(root, 'node_modules', '@mediapipe', 'tasks-vision', 'wasm');
const MODEL_URL = 'https://storage.googleapis.com/mediapipe-models/interactive_segmenter/magic_touch/float32/1/magic_touch.tflite';
const MODEL_SIZE = 6227884; // byte – kiểm tra tải đủ

mkdirSync(out, { recursive: true });
for (const f of ['vision_wasm_internal.js', 'vision_wasm_internal.wasm']) copyFileSync(join(wasmDir, f), join(out, f));

const model = join(out, 'magic_touch.tflite');
if (!existsSync(model) || statSync(model).size !== MODEL_SIZE) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 60000);
  try {
    const res = await fetch(MODEL_URL, { signal: ctrl.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length !== MODEL_SIZE) throw new Error(`sai dung lượng: ${buf.length}`);
    writeFileSync(model, buf);
    console.log('setup-cutout: đã tải magic_touch.tflite');
  } catch (e) {
    console.error(`setup-cutout: không tải được mô hình (${e.message}). Tách nền tự động sẽ báo lỗi; cọ cắt tay vẫn dùng được.`);
  } finally {
    clearTimeout(timer);
  }
}
