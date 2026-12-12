// Thử nhanh máy chủ chia sẻ đang chạy ở máy (npm run dev:short – link sống 4 giây).
// Chạy: npm test   (đặt BASE=... để thử máy chủ khác)
const BASE = process.env.BASE || 'http://localhost:8787';
const ORIGIN = 'http://localhost:5180';
let fails = 0;
const check = (name, ok, extra = '') => {
  console.log(`${ok ? 'ĐẠT ' : 'LỖI '} ${name}${extra ? ' – ' + extra : ''}`);
  if (!ok) fails++;
};
const post = (body, origin = ORIGIN) =>
  fetch(`${BASE}/s`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(origin ? { Origin: origin } : {}) }, body });
const board = JSON.stringify({ app: 'corkboard', format: 1, board: { items: [] }, images: {} });

const pre = await fetch(`${BASE}/s`, { method: 'OPTIONS', headers: { Origin: ORIGIN, 'Access-Control-Request-Method': 'POST' } });
check('CORS cho trang web', pre.status === 204 && pre.headers.get('access-control-allow-origin') === ORIGIN);
check('Chặn gửi không có nguồn', (await post(board, null)).status === 403);
check('Chặn trang web lạ', (await post(board, 'https://evil.example')).status === 403);
check('Chặn file không phải bảng', (await post('{"hello":1}')).status === 400);
const big = '{"app":"corkboard"' + ' '.repeat(16 * 1024 * 1024);
check('Chặn file > 15 MB', (await post(big)).status === 413);

const r = await post(board);
const made = await r.json();
check('Tạo link', r.status === 201 && /^[\w-]{22}$/.test(made.id) && made.deleteKey?.length > 30, made.expiresAt);
const g = await fetch(`${BASE}/s/${made.id}`, { headers: { Origin: ORIGIN } });
check('Đọc lại đúng nội dung', g.status === 200 && (await g.text()) === board && !!g.headers.get('x-expires-at'));
check('Mã sai → 404', (await fetch(`${BASE}/s/AAAAAAAAAAAAAAAAAAAAAA`)).status === 404);
const del = (key) => fetch(`${BASE}/s/${made.id}`, { method: 'DELETE', headers: { Origin: ORIGIN, 'X-Delete-Key': key } });
check('Xóa với chìa sai → 403', (await del('sai')).status === 403);
check('Xóa với chìa đúng', (await del(made.deleteKey)).status === 204);
check('Đã xóa → 404', (await fetch(`${BASE}/s/${made.id}`)).status === 404);

const r2 = await (await post(board)).json();
await new Promise((ok) => setTimeout(ok, 5000));
check('Quá hạn → 410', (await fetch(`${BASE}/s/${r2.id}`)).status === 410);

let limited = false;
for (let i = 0; i < 8 && !limited; i++) limited = (await post(board)).status === 429;
check('Giới hạn số lần tạo link', limited);

console.log(fails ? `\n${fails} mục LỖI` : '\nTất cả đạt');
process.exit(fails ? 1 : 0);
