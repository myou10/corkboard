// Tải một file (Blob) về máy người dùng – trình duyệt tự hỏi / lưu vào thư mục Tải về.
export function downloadBlob(blob, filename) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

export const today = () => new Date().toISOString().slice(0, 10);
