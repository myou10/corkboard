// Quét bản build (dist/) tìm thứ trông giống khóa bí mật trước khi đưa lên mạng.
// Web chạy trên trình duyệt: mọi thứ trong dist/ ai cũng đọc được → không được có khóa, mật khẩu, token.
// Chạy riêng: npm run check:secrets   (hoặc node scripts/check-secrets.mjs <thư-mục>)
// Có lỗi → in file + loại khóa (che bớt giá trị), thoát mã 1. Script deploy gọi hàm này và dừng nếu có lỗi.
import { readdir, readFile } from 'node:fs/promises';
import { join, relative, extname, basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// Chỉ quét file chữ; ảnh / font / wasm là nhị phân, bỏ qua để nhanh và tránh báo nhầm
const TEXT_EXT = new Set(['.js', '.mjs', '.css', '.html', '.json', '.txt', '.xml', '.map', '.svg', '.webmanifest', '.md']);

// File không bao giờ được nằm trong bản build
const FORBIDDEN_FILES = [/^\.env(\..*)?$/, /^\.dev\.vars$/, /\.pem$/, /\.key$/, /^id_(rsa|ed25519)/, /credentials?\.json$/i];

// Mẫu khóa phổ biến. Chỉ mẫu có tiền tố đặc trưng → ít báo nhầm trong code đã nén.
const PATTERNS = [
  ['Khóa riêng (private key)', /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ['AWS access key', /\b(AKIA|ASIA)[0-9A-Z]{16}\b/],
  ['GitHub token', /\b(ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{36,}\b|\bgithub_pat_[A-Za-z0-9_]{60,}/],
  ['Anthropic API key', /\bsk-ant-[A-Za-z0-9_-]{20,}/],
  ['OpenAI API key', /\bsk-(proj-)?[A-Za-z0-9]{32,}\b/],
  ['Google API key', /\bAIza[0-9A-Za-z_-]{35}\b/],
  ['Stripe secret key', /\b(sk|rk)_live_[0-9A-Za-z]{20,}/],
  ['Slack token', /\bxox[abprs]-[0-9A-Za-z-]{10,}/],
  ['Cloudflare API token (biến môi trường)', /CLOUDFLARE_API_(TOKEN|KEY)\s*[:=]\s*["'`][^"'`\s]{20,}/],
  ['Khóa gán trực tiếp', /\b(api[_-]?key|secret|password|passwd|access[_-]?token|auth[_-]?token)\b["']?\s*[:=]\s*["'`][A-Za-z0-9_\-+/=]{16,}["'`]/i],
];

const mask = (s) => (s.length <= 10 ? '***' : `${s.slice(0, 6)}…${s.slice(-2)} (${s.length} ký tự)`);

async function* walk(dir) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) yield* walk(p);
    else yield p;
  }
}

/** Trả về danh sách lỗi [{ file, kind, sample }]; rỗng = sạch. */
export async function scanDir(dir) {
  const problems = [];
  let scanned = 0;
  for await (const file of walk(dir)) {
    const rel = relative(dir, file).replaceAll('\\', '/');
    if (FORBIDDEN_FILES.some((re) => re.test(basename(file)))) {
      problems.push({ file: rel, kind: 'File bí mật không được đưa lên', sample: basename(file) });
      continue;
    }
    if (!TEXT_EXT.has(extname(file).toLowerCase())) continue;
    scanned++;
    const text = await readFile(file, 'utf8');
    for (const [kind, re] of PATTERNS) {
      const m = text.match(re);
      if (m) problems.push({ file: rel, kind, sample: mask(m[0]) });
    }
  }
  return { problems, scanned };
}

/** In kết quả; trả về true nếu sạch. */
export async function checkSecrets(dir) {
  const { problems, scanned } = await scanDir(dir);
  if (!problems.length) {
    console.log(`✔ Không thấy khóa bí mật (đã quét ${scanned} file chữ trong ${dir})`);
    return true;
  }
  console.error(`✖ Tìm thấy ${problems.length} chỗ nghi là khóa bí mật – KHÔNG đưa lên:`);
  for (const p of problems) console.error(`  - ${p.file}: ${p.kind} → ${p.sample}`);
  console.error('  Gỡ khóa khỏi code (để ở máy chủ / biến môi trường), build lại rồi chạy lại.');
  return false;
}

// Chạy trực tiếp: node scripts/check-secrets.mjs [thư-mục] (mặc định dist/)
if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  const dir = process.argv[2] || fileURLToPath(new URL('../dist', import.meta.url));
  checkSecrets(dir).then(
    (ok) => process.exit(ok ? 0 : 1),
    (err) => {
      console.error(`✖ Không quét được ${dir}: ${err.message} (đã build chưa?)`);
      process.exit(1);
    },
  );
}
