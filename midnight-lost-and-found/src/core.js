// core.js — 纯代码视觉基础：数学、确定性随机、镜头、纸张/胶片质感、文字
export const W = 1080;
export const H = 1920;
export const FPS = 30;
export const DURATION = 48;

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const seg = (t, a, b) => clamp((t - a) / (b - a));
export const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
export const easeOut = (x) => 1 - Math.pow(1 - clamp(x), 3);
export const easeIn = (x) => Math.pow(clamp(x), 3);
export const easeInOut = (x) => { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
export const easeOutBack = (x, s = 1.6) => { x = clamp(x) - 1; return 1 + (s + 1) * x * x * x + s * x * x; };
export const pulse = (t, speed = 1, phase = 0) => 0.5 + 0.5 * Math.sin(t * speed * Math.PI * 2 + phase);

// 确定性随机（同一帧任意次渲染结果一致）
export function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function rngList(n, seed, fn) {
  const r = mulberry32(seed); const out = [];
  for (let i = 0; i < n; i++) out.push(fn(r, i, n));
  return out;
}
export const hash01 = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// 镜头：以 (cx,cy) 为画面中心，zoom 缩放，rot 旋转
export function cam(ctx, cx = W / 2, cy = H / 2, zoom = 1, rot = 0) {
  ctx.translate(W / 2, H / 2);
  if (rot) ctx.rotate(rot);
  ctx.scale(zoom, zoom);
  ctx.translate(-cx, -cy);
}

export function radial(ctx, x, y, r, stops) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  for (const [p, c] of stops) g.addColorStop(p, c);
  return g;
}

export function lin(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [p, c] of stops) g.addColorStop(p, c);
  return g;
}

export function glow(ctx, x, y, r, color, alpha = 1) {
  if (alpha <= 0.001) return;
  const rx = color.match(/rgba?\(([^)]+)\)/);
  const base = rx ? `rgba(${rx[1].split(',').slice(0, 3).join(',')},` : `rgba(255,255,255,`;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.fillStyle = radial(ctx, x, y, r, [
    [0, base + '1)'], [0.25, base + '0.55)'], [0.6, base + '0.16)'], [1, base + '0)'],
  ]);
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.restore();
}

// —— 纸张 / 胶片纹理（一次生成，缓存复用）——
export function makeNoiseCanvas(canvasFactory, size = 256) {
  const c = canvasFactory(size, size);
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(size, size);
  const r = mulberry32(9137);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 128 + (r() - 0.5) * 255;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

export function grain(ctx, tile, t, alpha = 0.055, scale = 1) {
  if (!tile) return;
  const ox = -hash01(t * 13.17) * 900;
  const oy = -hash01(t * 7.31) * 1200;
  ctx.save();
  ctx.globalCompositeOperation = 'overlay';
  ctx.globalAlpha = alpha;
  ctx.drawImage(tile, ox, oy, W * 2.2 * scale, H * 2.2 * scale);
  ctx.restore();
}

export function vignette(ctx, strength = 0.85) {
  const g = ctx.createRadialGradient(W / 2, H * 0.46, H * 0.22, W / 2, H * 0.5, H * 0.82);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(0.62, `rgba(0,0,0,${0.18 * strength})`);
  g.addColorStop(1, `rgba(2,4,9,${0.82 * strength})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

// 逐字字距排版
export function text(ctx, str, x, y, opt = {}) {
  const {
    size = 40, font = 'serif', color = '#fff', alpha = 1, spacing = 0,
    align = 'center', weight = '', tracking = 0, baseline = 'middle',
  } = opt;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.font = `${weight ? weight + ' ' : ''}${size}px ${font}`;
  ctx.fillStyle = color;
  ctx.textBaseline = baseline;
  const chars = [...str];
  const widths = chars.map((c) => ctx.measureText(c).width);
  const total = widths.reduce((a, b) => a + b, 0) + spacing * (chars.length - 1) + tracking * (chars.length - 1);
  let cx = align === 'center' ? x - total / 2 : align === 'right' ? x - total : x;
  for (let i = 0; i < chars.length; i++) {
    ctx.fillText(chars[i], cx, y);
    cx += widths[i] + spacing + tracking;
  }
  ctx.restore();
  return total;
}

export function rrect(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function line(ctx, x0, y0, x1, y1) {
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
}

// 柔光叠加（用于窗口、月亮、门缝）
export function bloomScreen(ctx, x, y, r, color, a) {
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  glow(ctx, x, y, r, color, a);
  ctx.restore();
}
