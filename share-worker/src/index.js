// Máy chủ chia sẻ bảng CorkBoard: nhận file bảng (.json), cấp link, trả lại bảng, xóa; link sống 7 ngày.
// Chỉ kiểm tra nhẹ ở đây (nguồn gửi, dung lượng, đầu file) để tiết kiệm CPU của gói miễn phí;
// web người nhận kiểm tra kỹ nội dung bằng cleanBoard như khi mở file sao lưu.

const MAX_BYTES = 15 * 1024 * 1024; // 15 MB / bảng
const DEFAULT_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 ngày
const HEAD = '{"app":"corkboard"'; // file bảng do web tạo luôn bắt đầu như vậy
const ID_RE = /^[A-Za-z0-9_-]{22}$/;

const b64url = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const randomToken = (n) => b64url(crypto.getRandomValues(new Uint8Array(n)));

async function sha256Hex(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** So sánh không lộ thời gian (tránh đoán dần chìa khóa xóa qua độ trễ). */
function sameText(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function corsHeaders(origin, env) {
  const allowed = (env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim());
  if (!origin || !allowed.includes(origin)) return {};
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, X-Delete-Key',
    'Access-Control-Max-Age': '86400',
    'Access-Control-Expose-Headers': 'X-Expires-At',
    Vary: 'Origin',
  };
}

const json = (data, status, cors) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...cors } });

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get('Origin');
    const cors = corsHeaders(origin, env);
    const allowedOrigin = 'Access-Control-Allow-Origin' in cors;
    const ttl = Number(env.TTL_MS) > 0 ? Number(env.TTL_MS) : DEFAULT_TTL_MS; // TTL_MS chỉ dùng khi chạy thử

    if (request.method === 'OPTIONS') return new Response(null, { status: allowedOrigin ? 204 : 403, headers: cors });

    // POST /s – tạo link
    if (url.pathname === '/s' && request.method === 'POST') {
      if (!allowedOrigin) return json({ error: 'forbidden' }, 403, cors);
      const ip = request.headers.get('CF-Connecting-IP') || 'local';
      if (env.CREATE_LIMIT) {
        const { success } = await env.CREATE_LIMIT.limit({ key: ip });
        if (!success) return json({ error: 'rate-limited' }, 429, cors);
      }
      const len = Number(request.headers.get('Content-Length'));
      if (!len) return json({ error: 'length-required' }, 411, cors);
      if (len > MAX_BYTES) return json({ error: 'too-large' }, 413, cors);
      const body = await request.arrayBuffer();
      if (body.byteLength > MAX_BYTES) return json({ error: 'too-large' }, 413, cors);
      const head = new TextDecoder().decode(body.slice(0, HEAD.length));
      if (head !== HEAD) return json({ error: 'bad-file' }, 400, cors);

      const id = randomToken(16);
      const deleteKey = randomToken(32);
      const created = Date.now();
      await env.SHARES.put(id, body, {
        httpMetadata: { contentType: 'application/json' },
        customMetadata: { created: String(created), del: await sha256Hex(deleteKey) },
      });
      return json({ id, deleteKey, expiresAt: new Date(created + ttl).toISOString() }, 201, cors);
    }

    // GET / DELETE /s/:id
    const m = url.pathname.match(/^\/s\/([^/]+)$/);
    if (m) {
      const id = m[1];
      if (!ID_RE.test(id)) return json({ error: 'not-found' }, 404, cors);

      if (request.method === 'GET') {
        const obj = await env.SHARES.get(id);
        if (!obj) return json({ error: 'not-found' }, 404, cors);
        const created = Number(obj.customMetadata?.created);
        if (!created || Date.now() - created > ttl) {
          await env.SHARES.delete(id); // quá hạn: chặn ngay, không chờ quy tắc dọn của R2
          return json({ error: 'expired' }, 410, cors);
        }
        return new Response(obj.body, {
          headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Expires-At': new Date(created + ttl).toISOString(), ...cors },
        });
      }

      if (request.method === 'DELETE') {
        if (!allowedOrigin) return json({ error: 'forbidden' }, 403, cors);
        const key = request.headers.get('X-Delete-Key') || '';
        const obj = await env.SHARES.head(id);
        if (!obj) return new Response(null, { status: 204, headers: cors }); // đã xóa / hết hạn: coi như xong
        if (!key || !sameText(await sha256Hex(key), obj.customMetadata?.del || '')) return json({ error: 'forbidden' }, 403, cors);
        await env.SHARES.delete(id);
        return new Response(null, { status: 204, headers: cors });
      }
    }

    return json({ error: 'not-found' }, 404, cors);
  },
};
