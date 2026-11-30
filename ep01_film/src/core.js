'use strict';
const path = require('path');
const W = 1080, H = 1920, FPS = 30;
const SANS = '"Smiley Sans","Noto Sans CJK SC",sans-serif';
const SERIF = '"Noto Serif CJK SC",serif';

const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const inv = (a, b, v) => clamp((v - a) / (b - a));
const smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); };
const easeOut = t => 1 - Math.pow(1 - clamp(t), 3);
const easeIn = t => Math.pow(clamp(t), 3);
const easeInOut = t => { t = clamp(t); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
const backOut = t => { t = clamp(t); const c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };

function hex(c) {
  c = c.replace('#', '');
  if (c.length === 3) c = c.split('').map(x => x + x).join('');
  return [parseInt(c.slice(0, 2), 16), parseInt(c.slice(2, 4), 16), parseInt(c.slice(4, 6), 16)];
}
const rgb = (c, a = 1) => {
  if (Array.isArray(c)) return `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
  if (typeof c === 'string' && c.trim().startsWith('rgb')) return c;
  return `rgba(${hex(c).join(',')},${a})`;
};
function mixc(a, b, t) {
  const A = Array.isArray(a) ? a : hex(a), B = Array.isArray(b) ? b : hex(b);
  t = clamp(t);
  return [lerp(A[0], B[0], t), lerp(A[1], B[1], t), lerp(A[2], B[2], t)];
}

function rr(ctx, x, y, w, h, r) {
  r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}
function fillRR(ctx, x, y, w, h, r, fill) { ctx.fillStyle = rgb(fill); rr(ctx, x, y, w, h, r); ctx.fill(); }

function vgrad(ctx, x, y, w, h, stops) {
  const g = ctx.createLinearGradient(x, y, x, y + h);
  stops.forEach(s => g.addColorStop(s[0], Array.isArray(s[1]) ? rgb(s[1], s[2] === undefined ? 1 : s[2]) : s[1]));
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
}
function rgrad(ctx, x, y, r0, r1, stops) {
  const g = ctx.createRadialGradient(x, y, r0, x, y, r1);
  stops.forEach(s => g.addColorStop(s[0], rgb(s[1], s[2] === undefined ? 1 : s[2])));
  return g;
}
function glow(ctx, x, y, r, color, a = 1) {
  const g = rgrad(ctx, x, y, 0, r, [[0, color, a], [0.45, color, a * 0.35], [1, color, 0]]);
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

function text(ctx, str, x, y, size, color, opt = {}) {
  ctx.save();
  ctx.font = `${opt.weight || 400} ${size}px ${opt.font || SANS}`;
  ctx.textAlign = opt.align || 'center';
  ctx.textBaseline = opt.baseline || 'middle';
  ctx.fillStyle = Array.isArray(color) ? rgb(color, opt.alpha === undefined ? 1 : opt.alpha) : rgb(color, opt.alpha === undefined ? 1 : opt.alpha);
  if (opt.shadow) { ctx.shadowColor = opt.shadow; ctx.shadowBlur = opt.shadowBlur || 18; ctx.shadowOffsetY = opt.shadowY || 0; }
  if (opt.rot) { ctx.translate(x, y); ctx.rotate(opt.rot); x = 0; y = 0; }
  if (opt.stroke) { ctx.lineWidth = opt.strokeWidth || 8; ctx.strokeStyle = opt.stroke; ctx.lineJoin = 'round'; ctx.strokeText(str, x, y); }
  ctx.fillText(str, x, y);
  ctx.restore();
}
function vtext(ctx, str, x, y, size, color, gap, opt = {}) {
  const chars = [...str];
  chars.forEach((c, i) => text(ctx, c, x, y + i * (size + gap), size, color, opt));
}

// film grain
let _grain = null;
function grain(ctx, alpha = 0.05, t = 0) {
  const nc = require('canvas');
  if (!_grain) {
    _grain = nc.createCanvas(270, 480);
    const g = _grain.getContext('2d');
    const img = g.createImageData(270, 480);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = 128 + (Math.random() - 0.5) * 255;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
  }
  ctx.save();
  ctx.globalAlpha = alpha; ctx.globalCompositeOperation = 'overlay';
  const ox = (t * 137) % 1080, oy = (t * 211) % 1920;
  ctx.drawImage(_grain, -ox, -oy, 1080, 1920);
  ctx.drawImage(_grain, 1080 - ox, -oy, 1080, 1920);
  ctx.restore();
}
function vignette(ctx, a = 0.55) {
  const g = ctx.createRadialGradient(540, 960, 300, 540, 960, 1150);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(0.65, `rgba(0,0,0,${a * 0.25})`);
  g.addColorStop(1, `rgba(0,0,0,${a})`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}

function cloud(ctx, x, y, s, color, a = 1) {
  ctx.save();
  ctx.globalAlpha = a; ctx.fillStyle = rgb(color);
  const puffs = [[0, 0, 1], [-0.85, 0.22, 0.68], [0.85, 0.25, 0.62], [-0.45, -0.35, 0.6], [0.42, -0.3, 0.58], [0.05, 0.42, 0.75]];
  ctx.beginPath();
  puffs.forEach(p => { ctx.moveTo(x + p[0] * s, y + p[1] * s); ctx.arc(x + p[0] * s, y + p[1] * s, p[2] * s * 0.55, 0, Math.PI * 2); });
  ctx.fill();
  ctx.restore();
}

function rain(ctx, t, n = 130, color = '#8fb4cf', a = 0.28, speed = 1) {
  ctx.save(); ctx.strokeStyle = rgb(color, a); ctx.lineWidth = 2;
  for (let i = 0; i < n; i++) {
    const sx = (i * 733 + 91) % 1180 - 50;
    const y = ((i * 337 + t * 900 * speed) % 2000) - 60;
    const len = 42 + (i % 5) * 16;
    ctx.beginPath(); ctx.moveTo(sx, y); ctx.lineTo(sx - 10, y + len); ctx.stroke();
  }
  ctx.restore();
}

module.exports = { W, H, FPS, SANS, SERIF, clamp, lerp, inv, smooth, easeOut, easeIn, easeInOut, backOut, hex, rgb, mixc, rr, fillRR, vgrad, rgrad, glow, text, vtext, grain, vignette, cloud, rain };
