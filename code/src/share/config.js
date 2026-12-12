// Địa chỉ máy chủ chia sẻ bằng link (thư mục share-worker/, xem docs/SHARE_LINK.md).
// Không phải bí mật – chỉ là địa chỉ công khai. Rỗng = ẩn tính năng link, chỉ còn gửi file bảng.
const PRODUCTION_API = 'https://corkboard-share.myou-lab.workers.dev'; // Worker trong share-worker/ (subdomain tài khoản: myou-lab)

export const SHARE_API = import.meta.env.VITE_SHARE_API || (import.meta.env.DEV ? 'http://localhost:8787' : PRODUCTION_API);
export const shareLinkEnabled = () => !!SHARE_API;

export const SHARE_MAX_BYTES = 15 * 1024 * 1024; // khớp giới hạn của máy chủ
export const SHARE_DAYS = 7;
