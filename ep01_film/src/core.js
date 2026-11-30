const { Canvas } = require("skia-canvas");

const W = 1080;
const H = 1920;
const FPS = 30;
const DUR = 48;
const FONT = '"Noto Sans CJK SC", sans-serif';

const PAL = {
  ivory: "#F2EAD9",
  paper: "#EDE3CE",
  ink: "#171310",
  gold: "#D9B36C",
  amber: "#E8B36A",
  red: "#B4472F",
  teal: "#355C58",
  night: "#0A1220",
};

function makeCanvas(w = W, h = H) {
  return new Canvas(w, h);
}

const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, k) => a + (b - a) * k;
const smoothstep = (a, b, v) => {
  if (a === b) return v < a ? 0 : 1;
  const x = clamp((v - a) / (b - a));
  return x * x * (3 - 2 * x);
};
const smooth = smoothstep;
const easeOut = (x) => 1 - Math.pow(1 - clamp(x), 3);
const easeInOut = (x) => {
  const k = clamp(x);
  return k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
};
const pulse = (t, a, b) => Math.sin(clamp((t - a) / (b - a)) * Math.PI);

function rng(seed) {
  let s = seed >>> 0;
  return function () {
    s |= 0;
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function rgba(hex, a) {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

function vgrad(ctx, y0, y1, stops) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  for (const [p, c] of stops) g.addColorStop(clamp(p), c);
  return g;
}

function rgrad(ctx, cx, cy, r0, r1, stops) {
  const g = ctx.createRadialGradient(cx, cy, r0, cx, cy, r1);
  for (const [p, c] of stops) g.addColorStop(clamp(p), c);
  return g;
}

function circle(ctx, x, y, r, color) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  if (color) {
    ctx.fillStyle = color;
    ctx.fill();
  }
}

function rounded(ctx, x, y, w, h, r) {
  const k = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + k, y);
  ctx.lineTo(x + w - k, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + k);
  ctx.lineTo(x + w, y + h - k);
  ctx.quadraticCurveTo(x + w, y + h, x + w - k, y + h);
  ctx.lineTo(x + k, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - k);
  ctx.lineTo(x, y + k);
  ctx.quadraticCurveTo(x, y, x + k, y);
  ctx.closePath();
}

function starField(seed, count, x, y, w, h) {
  const r = rng(seed);
  return Array.from({ length: count }, () => ({
    x: x + r() * w,
    y: y + r() * h,
    r: 0.6 + r() * 1.7,
    a: 0.15 + r() * 0.6,
    p: r() * Math.PI * 2,
  }));
}

function drawStars(ctx, stars, t, alpha = 1) {
  ctx.save();
  for (const s of stars) {
    const tw = 0.65 + 0.35 * Math.sin(t * 1.6 + s.p);
    ctx.globalAlpha = alpha * s.a * tw;
    circle(ctx, s.x, s.y, s.r, PAL.ivory);
  }
  ctx.restore();
}

function drawVignette(ctx, strength = 0.5) {
  const g = ctx.createRadialGradient(W / 2, H * 0.46, H * 0.3, W / 2, H * 0.46, H * 0.82);
  g.addColorStop(0, "rgba(0,0,0,0)");
  g.addColorStop(0.62, "rgba(0,0,0,0)");
  g.addColorStop(1, `rgba(0,0,0,${strength})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

function drawGrain(ctx, seed, alpha = 0.04) {
  const r = rng(seed);
  ctx.save();
  for (let i = 0; i < 1100; i++) {
    const x = r() * W;
    const y = r() * H;
    const v = r();
    ctx.fillStyle = v > 0.5 ? `rgba(255,255,255,${alpha})` : `rgba(0,0,0,${alpha * 0.9})`;
    ctx.fillRect(x, y, 1.4, 1.4);
  }
  ctx.restore();
}

function drawHeader(ctx, t, alpha = 0.34) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = PAL.ivory;
  ctx.font = `500 26px ${FONT}`;
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  ctx.fillText("午夜失物招领处", 56, 78);
  ctx.textAlign = "right";
  ctx.fillStyle = rgba("#D9B36C", 0.85);
  ctx.font = `400 24px ${FONT}`;
  ctx.fillText("EP.01", W - 56, 78);
  ctx.restore();
}

function drawCaption(ctx, text, t, t0, t1, opts = {}) {
  const fi = 0.35;
  let a = Math.min(smoothstep(t0, t0 + fi, t), 1 - smoothstep(t1 - fi, t1, t));
  a *= opts.alpha == null ? 1 : opts.alpha;
  if (a <= 0.001) return;
  const size = opts.size || 44;
  const y = opts.y || 1690;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `400 ${size}px ${FONT}`;
  ctx.shadowColor = "rgba(0,0,0,0.75)";
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 3;
  ctx.fillStyle = opts.color || PAL.ivory;
  ctx.fillText(text, W / 2, y);
  ctx.restore();
}

module.exports = {
  W, H, FPS, DUR, FONT, PAL,
  makeCanvas, clamp, lerp, smoothstep, smooth, easeOut, easeInOut, pulse,
  rng, rgba, vgrad, rgrad, circle, rounded, starField, drawStars,
  drawVignette, drawGrain, drawHeader, drawCaption,
};
