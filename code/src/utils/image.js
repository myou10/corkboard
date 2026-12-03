// Nén ảnh ngay trên máy người dùng trước khi dùng (ARCHITECTURE.md mục 4):
// cạnh dài tối đa 1600px, lưu dạng JPEG chất lượng 0.85.

const MAX_SIDE = 1600;
const QUALITY = 0.85;

async function decode(file) {
  // Cách nhanh: createImageBitmap (tự xoay đúng chiều ảnh chụp điện thoại)
  try {
    return await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    // Dự phòng cho trình duyệt cũ
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      return img;
    } finally {
      URL.revokeObjectURL(url);
    }
  }
}

/**
 * @returns {Promise<{blob: Blob, width: number, height: number}>}
 * Ném lỗi nếu file không phải ảnh hoặc trình duyệt không đọc được (vd. HEIC trên Chrome).
 */
export async function compressImage(file) {
  if (!file.type.startsWith('image/')) throw new Error('not-image');
  const src = await decode(file);
  const w0 = src.width;
  const h0 = src.height;
  if (!w0 || !h0) throw new Error('empty-image');

  const k = Math.min(1, MAX_SIDE / Math.max(w0, h0));
  const width = Math.round(w0 * k);
  const height = Math.round(h0 * k);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff'; // ảnh PNG trong suốt → nền trắng khi chuyển sang JPEG
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(src, 0, 0, width, height);
  if (src.close) src.close();

  const blob = await new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('encode-failed'))), 'image/jpeg', QUALITY),
  );
  return { blob, width, height };
}

const GIF_MAX_BYTES = 10 * 1024 * 1024; // GIF lớn hơn → nén thành ảnh tĩnh

/**
 * Chuẩn bị ảnh người dùng chọn: GIF (≤10MB) giữ nguyên file để còn chuyển động,
 * các ảnh khác (và GIF quá lớn) nén như cũ.
 */
export async function prepareImage(file) {
  if (file.type === 'image/gif' && file.size <= GIF_MAX_BYTES) {
    const bmp = await decode(file);
    const { width, height } = bmp;
    if (bmp.close) bmp.close();
    if (!width || !height) throw new Error('empty-image');
    return { blob: file, width, height };
  }
  return compressImage(file);
}
