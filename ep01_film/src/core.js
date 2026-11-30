// core.js — 基础常量、色彩、渐变、文字与噪点
const { createCanvas } = require('@napi-rs/canvas');

const W = 1080, H = 1920, FPS = 30, DUR = 48;
const SANS = '"Smiley Sans","Noto Sans CJK SC",sans-serif';
const SERIF = '"Noto Serif CJK SC","Songti SC",serif';

const PAL = {
  nightDeep: '#080e1a',
  night: '#0f1b2e',
  nightSoft: '#16263f',
  room: '#13202f',
  wall: '#1b2b3c',
  floor: '#0c1522',
  ivory: '#f4ecdc',
  paper: '#f0e6d2',
  paperShade: '#dbccb0',
  amber: '#f0b45e',
  amberHot: '#ffd8a3',
  amberDeep: '#b97a2f',
  brown: '#7a4f2a',
  brownDark: '#452b15',
  wood: '#8d5f36',
  green: '#5f8663',
  greenDark: '#3f5f45',
  red: '#b8402f',
  ink: '#12181f',
  line: '#e8dcc6',
  blue: '#3c5a7d',
  dark: '#070c14'
};

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const inv = (a, b, v) => clamp((v - a) / (b - a));
const smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
const easeIn = (t) => Math.pow(clamp(t), 3);
const easeInOut = (t) => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
const backOut = (t) => { const c = 1.70158; t = clamp(t); return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
const rnd = (s) => { const x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

const hex = (c) => {
  const s = String(c).replace('#', '');
  return [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)];
};

const rgb = (c, a = 1) => {
  if (Array.isArray(c)) return `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
  if (typeof c === 'string' && c.trim().startsWith('rgb')) return c;
  const v = hex(c);
  return `rgba(${v[0]},${v[1]},${v[2]},${a})`;
};

const mixc = (c1, c2, t) => {
  const a = Array.isArray(c1) ? c1 : hex(c1);
  const b = Array.isArray(c2) ? c2 : hex(c2);
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
};

const rr = (ctx, x, y, w, h, r) => {
  r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
};

const fillRR = (ctx, x, y, w, h, r, fill) => { rr(ctx, x, y, w, h, r); ctx.fillStyle = fill; ctx.fill(); };

const vgrad = (ctx, x, y, w, h, stops) => {
  const g = ctx.createLinearGradient(x, y, x, y + h);
  stops.forEach(([p, c]) => g.addColorStop(clamp(p), c));
  return g;
};

const hgrad = (ctx, x, y, w, h, stops) => {
  const g = ctx.createLinearGradient(x, y, x + w, y);
  stops.forEach(([p, c]) => g.addColorStop(clamp(p), c));
  return g;
};

const rgrad = (ctx, x, y, r0, r1, stops) => {
  const g = ctx.createRadialGradient(x, y, r0, x, y, r1);
  stops.forEach((s) => g.addColorStop(clamp(s[0]), rgb(s[1], s[2] === undefined ? 1 : s[2])));
  return g;
};

const glow = (ctx, x, y, r, color, alpha = 1) => {
  ctx.save();
  ctx.fillStyle = rgrad(ctx, x, y, 0, r, [[0, color, alpha], [0.45, color, alpha * 0.45], [1, color, 0]]);
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.restore();
};

const text = (ctx, str, x, y, o = {}) => {
  const size = o.size || 48;
  ctx.save();
  ctx.font = `${o.weight ? o.weight + ' ' : ''}${size}px ${o.font || SANS}`;
  ctx.textAlign = o.align || 'center';
  ctx.textBaseline = o.baseline || 'middle';
  if (o.alpha !== undefined) ctx.globalAlpha = o.alpha;
  if (o.letter) ctx.letterSpacing = o.letter;
  if (o.shadow) { ctx.shadowColor = o.shadow; ctx.shadowBlur = o.shadowBlur || 30; ctx.shadowOffsetY = o.shadowY || 0; }
  if (o.stroke) {
    ctx.lineJoin = 'round';
    ctx.lineWidth = o.strokeW || size * 0.26;
    ctx.strokeStyle = o.stroke;
    ctx.strokeText(str, x, y);
  }
  ctx.fillStyle = typeof o.color === 'string' && o.color.startsWith('#') ? o.color : rgb(o.color || PAL.ivory);
  const w = ctx.measureText(str).width;
  ctx.fillText(str, x, y);
  ctx.restore();
  return w;
};

// 竖排文字（账本/封面用）
const vtext = (ctx, str, x, y, o = {}) => {
  const size = o.size || 40;
  const gap = o.gap || size * 1.16;
  [...str].forEach((ch, i) => text(ctx, ch, x, y + i * gap, Object.assign({}, o, { size })));
};

// 噪点：预生成灰度噪声，叠加 overlay
const _noise = [];
const noiseCanvas = () => {
  if (_noise.length) return _noise[0];
  const c = createCanvas(480, 854);
  const g = c.getContext('2d');
  const img = g.createImageData(480, 854);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 110 + Math.floor(Math.random() * 42);
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  _noise.push(c);
  return c;
};

const grain = (ctx, seed, alpha = 0.05) => {
  const n = noiseCanvas();
  const dx = -Math.floor(rnd(seed) * 120);
  const dy = -Math.floor(rnd(seed + 7.3) * 200);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.globalCompositeOperation = 'overlay';
  for (let y = dy; y < H; y += 854) for (let x = dx; x < W; x += 480) ctx.drawImage(n, x, y);
  ctx.restore();
};

const vignette = (ctx, alpha = 0.5) => {
  ctx.save();
  ctx.fillStyle = rgrad(ctx, W / 2, H * 0.46, H * 0.30, H * 0.92, [[0, '#000000', 0], [1, '#000000', alpha]]);
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
};

const cloud = (ctx, x, y, s, col) => {
  ctx.save();
  ctx.fillStyle = rgb(col, 1);
  ctx.beginPath();
  ctx.ellipse(x, y, s * 1.5, s * 0.72, 0, 0, Math.PI * 2);
  ctx.ellipse(x - s * 0.9, y + s * 0.12, s * 0.78, s * 0.55, 0, 0, Math.PI * 2);
  ctx.ellipse(x + s * 0.95, y + s * 0.1, s * 0.85, s * 0.6, 0, 0, Math.PI * 2);
  ctx.ellipse(x + s * 0.18, y - s * 0.52, s * 0.8, s * 0.7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
};

const rain = (ctx, t, n = 90, alpha = 0.22) => {
  ctx.save();
  ctx.strokeStyle = rgb('#9fb8d8', alpha);
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const sx = rnd(i * 3.1) * (W + 200) - 100;
    const sp = 900 + rnd(i * 7.7) * 700;
    const y = ((rnd(i * 1.7) * H + t * sp) % (H + 240)) - 120;
    const len = 60 + rnd(i * 5.3) * 70;
    ctx.beginPath();
    ctx.moveTo(sx, y);
    ctx.lineTo(sx - len * 0.22, y + len);
    ctx.stroke();
  }
  ctx.restore();
};

module.exports = {
  createCanvas, W, H, FPS, DUR, SANS, SERIF, PAL,
  clamp, lerp, inv, smooth, easeOut, easeIn, easeInOut, backOut, rnd,
  hex, rgb, mixc, rr, fillRR, vgrad, hgrad, rgrad, glow, text, vtext, grain, vignette, cloud, rain
};
