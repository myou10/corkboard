// Tạo các ô hoa văn lặp lại (bần, giấy kẻ ô, sọc, caro) bằng canvas.
// Dùng số ngẫu nhiên có "hạt giống" cố định để lần nào vẽ cũng giống hệt nhau.

function seededRandom(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

export function corkTile() {
  const size = 160;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#c9a27a';
  ctx.fillRect(0, 0, size, size);
  const rnd = seededRandom(42);
  const tones = ['#b48a5f', '#a97f55', '#d8b48b', '#e0bf98', '#bf9568'];
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = tones[Math.floor(rnd() * tones.length)];
    ctx.globalAlpha = 0.35 + rnd() * 0.5;
    const r = 0.8 + rnd() * 2.2;
    ctx.beginPath();
    ctx.ellipse(rnd() * size, rnd() * size, r, r * (0.5 + rnd()), rnd() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  return c;
}

export function gridTile() {
  const size = 44;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fffdf9';
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = '#e6e0f3';
  ctx.fillRect(0, 0, size, 2);
  ctx.fillRect(0, 0, 2, size);
  return c;
}

export function stripeTile() {
  const stripes = [
    ['#fde9ee', 54], ['#fff7e8', 48], ['#e7f3ea', 36], ['#ffffff', 42], ['#efe8fb', 36],
  ];
  const w = stripes.reduce((s, [, sw]) => s + sw, 0);
  const c = makeCanvas(w, 4);
  const ctx = c.getContext('2d');
  let x = 0;
  for (const [color, sw] of stripes) {
    ctx.fillStyle = color;
    ctx.fillRect(x, 0, sw, 4);
    x += sw;
  }
  return c;
}

export function checkTile(color = '#f6d3dc') {
  const band = 66;
  const c = makeCanvas(band * 2, band * 2);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fffaf6';
  ctx.fillRect(0, 0, band * 2, band * 2);
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, band * 2, band); // dải ngang
  ctx.fillRect(0, 0, band, band * 2); // dải dọc (chỗ giao nhau đậm hơn)
  return c;
}
