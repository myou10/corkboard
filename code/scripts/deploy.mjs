// Đưa web lên Cloudflare Pages bằng một lệnh: npm run deploy
// Các bước: kiểm tra code đã commit → build → quét khóa bí mật → tải lên Pages → kiểm tra web đã chạy bản mới.
// Bước nào lỗi thì dừng ngay, không đưa gì lên. Cần đã `wrangler login` trên máy này (một lần).
// Tùy chọn: --allow-dirty  vẫn đưa lên khi còn thay đổi chưa commit (không khuyến khích).
import { execSync, spawnSync } from 'node:child_process';
import { readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { checkSecrets } from './check-secrets.mjs';

const PROJECT = 'corkboard-studio';
const SITE = `https://${PROJECT}.pages.dev/`;
const WRANGLER = 'wrangler@4.173.0'; // khóa phiên bản, khớp share-worker/package.json
const CODE_DIR = fileURLToPath(new URL('..', import.meta.url));
const DIST = fileURLToPath(new URL('../dist', import.meta.url));
const allowDirty = process.argv.includes('--allow-dirty');

const step = (n, msg) => console.log(`\n[${n}/5] ${msg}`);
const fail = (msg) => {
  console.error(`\n✖ ${msg}\nChưa đưa gì lên mạng.`);
  process.exit(1);
};
// shell: true để Windows tìm được npm/npx (.cmd)
const run = (cmd) => spawnSync(cmd, { cwd: CODE_DIR, stdio: 'inherit', shell: true }).status === 0;

// 1. Code đã commit hết chưa (để bản trên mạng luôn khớp một commit, dễ quay lại)
step(1, 'Kiểm tra thay đổi chưa commit');
let dirty = '';
try {
  dirty = execSync('git status --porcelain -- .', { cwd: CODE_DIR, encoding: 'utf8' }).trim();
} catch {
  fail('Không chạy được git. Cài Git hoặc chạy trong thư mục dự án.');
}
let commit = '';
try {
  commit = execSync('git rev-parse --short HEAD', { cwd: CODE_DIR, encoding: 'utf8' }).trim();
} catch {}
if (dirty && !allowDirty) fail(`Còn thay đổi chưa commit trong code/:\n${dirty}\nCommit trước (hoặc thêm --allow-dirty).`);
console.log(dirty ? '⚠ Có thay đổi chưa commit – vẫn tiếp tục do --allow-dirty' : `✔ Sạch, commit ${commit}`);

// 2. Build
step(2, 'Build bản web');
if (!run('npm run build')) fail('Build lỗi – xem thông báo phía trên.');

// 3. Quét khóa bí mật trong bản build
step(3, 'Quét khóa bí mật trong dist/');
if (!(await checkSecrets(DIST))) fail('Bản build có thứ giống khóa bí mật.');

// 4. Tải lên Cloudflare Pages (chạy trong code/: không có file cấu hình wrangler nào ở đây,
//    tránh việc wrangler tự đọc cấu hình của thư mục khác)
step(4, `Tải lên Cloudflare Pages (${PROJECT})`);
const msg = `${commit || 'local'}${dirty ? '-dirty' : ''}`;
// --commit-dirty=true: wrangler xét cả repo (vd. input/ chưa theo dõi, không thuộc web); code/ đã kiểm ở bước 1
if (!run(`npx --yes ${WRANGLER} pages deploy dist --project-name ${PROJECT} --branch main --commit-hash ${commit || 'local'} --commit-message "${msg}" --commit-dirty=true`)) {
  fail('Tải lên lỗi. Đã `npx wrangler login` chưa? Mạng có ổn không?');
}

// 5. Web thật đã chạy bản mới chưa (so tên file index-*.js với bản vừa build)
step(5, `Kiểm tra ${SITE}`);
const built = (await readdir(`${DIST}/assets`)).find((f) => /^index-.*\.js$/.test(f));
let live = '';
for (let i = 0; i < 6 && live !== built; i++) {
  if (i) await new Promise((r) => setTimeout(r, 5000));
  try {
    const html = await (await fetch(`${SITE}?v=${Date.now()}`, { signal: AbortSignal.timeout(15000) })).text();
    live = html.match(/index-[\w-]+\.js/)?.[0] || '';
  } catch {
    live = '';
  }
}
if (live === built) console.log(`✔ Web đang chạy bản mới (${built})`);
else console.warn(`⚠ Đã tải lên nhưng web chưa trả bản mới (web: ${live || 'không đọc được'}, bản build: ${built}). Thử mở lại sau 1–2 phút.`);

console.log(`\n✔ Xong: ${SITE}`);
console.log('Nhớ `git push` để địa chỉ cũ github.io (tự chuyển hướng) cũng cập nhật.');
