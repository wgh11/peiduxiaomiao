const { Canvas } = require("skia-canvas");

const W = 1080;
const H = 1920;
const FPS = 30;
const DUR = 48;

const FONT = '"Noto Sans CJK SC", "Noto Sans CJK JP", sans-serif';

const PAL = {
  night0: "#0A1220",
  night1: "#142238",
  night2: "#1D304B",
  ivory: "#F2EAD9",
  ivoryDim: "#CFC5B4",
  red: "#C7433A",
  redDeep: "#9E2F2A",
  gold: "#D9B36C",
  brass: "#B08D4F",
  amber: "#E8B36A",
  wood0: "#2A1A10",
  wood1: "#4A3120",
  wood2: "#5C3D26",
  teal: "#3E6B66",
  paper: "#F4EFE2",
  ink: "#332B22",
  grass: "#09111C",
};

function makeCanvas(w = W, h = H) {
  return new Canvas(w, h);
}

function clamp(x, a = 0, b = 1) {
  return Math.max(a, Math.min(b, x));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function smooth(t) {
  t = clamp(t);
  return t * t * (3 - 2 * t);
}

function smoothstep(a, b, x) {
  if (a === b) return x >= b ? 1 : 0;
  return smooth((x - a) / (b - a));
}

function easeOut(t) {
  t = clamp(t);
  return 1 - Math.pow(1 - t, 3);
}

function easeInOut(t) {
  t = clamp(t);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function pulse(t, a, b) {
  return Math.sin(clamp((t - a) / (b - a)) * Math.PI);
}

function rng(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function rgba(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

function rounded(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function vgrad(ctx, y0, y1, stops) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  for (const [p, c] of stops) g.addColorStop(p, c);
  return g;
}

function rgrad(ctx, x, y, r0, r1, stops) {
  const g = ctx.createRadialGradient(x, y, r0, x, y, r1);
  for (const [p, c] of stops) g.addColorStop(p, c);
  return g;
}

function drawHeader(ctx, t, alpha = 0.34) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = PAL.ivory;
  ctx.font = `500 27px ${FONT}`;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText("午夜失物招领处", 58, 74);
  ctx.textAlign = "right";
  ctx.font = `500 25px ${FONT}`;
  ctx.fillStyle = PAL.gold;
  ctx.fillText("EP.01", W - 58, 74);
  ctx.restore();
}

function drawCaption(ctx, text, t, t0, t1, opts = {}) {
  const a = smoothstep(t0, t0 + 0.35, t) * (1 - smoothstep(t1 - 0.4, t1, t));
  if (a <= 0.001) return;
  const size = opts.size || 46;
  const y = opts.y || 1690;
  ctx.save();
  ctx.globalAlpha = a * (opts.alpha == null ? 1 : opts.alpha);
  ctx.fillStyle = opts.color || PAL.ivory;
  ctx.font = `${opts.weight || 400} ${size}px ${FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.shadowColor = "rgba(0,0,0,0.65)";
  ctx.shadowBlur = 18;
  ctx.fillText(text, W / 2, y);
  ctx.restore();
}

function drawVignette(ctx, strength = 0.55) {
  const g = ctx.createRadialGradient(W / 2, H * 0.46, 220, W / 2, H * 0.5, 1180);
  g.addColorStop(0, "rgba(0,0,0,0)");
  g.addColorStop(0.58, "rgba(0,0,0,0)");
  g.addColorStop(1, `rgba(0,0,0,${strength})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

let noiseTiles = null;
function getNoise() {
  if (noiseTiles) return noiseTiles;
  noiseTiles = [];
  for (let k = 0; k < 3; k++) {
    const c = makeCanvas(270, 480);
    const x = c.getContext("2d");
    const img = x.createImageData(270, 480);
    const r = rng(91 + k * 37);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = 100 + Math.floor(r() * 120);
      img.data[i] = v;
      img.data[i + 1] = v;
      img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    x.putImageData(img, 0, 0);
    noiseTiles.push(c);
  }
  return noiseTiles;
}

function drawGrain(ctx, frame, alpha = 0.035) {
  const tiles = getNoise();
  const c = tiles[frame % tiles.length];
  const r = rng(frame * 131 + 7);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.globalCompositeOperation = "overlay";
  ctx.drawImage(c, -30 - r() * 40, -30 - r() * 40, W + 140, H + 140);
  ctx.restore();
}

function starField(seed, count, x0, y0, x1, y1) {
  const r = rng(seed);
  const pts = [];
  for (let i = 0; i < count; i++) {
    pts.push({
      x: x0 + r() * (x1 - x0),
      y: y0 + r() * (y1 - y0),
      r: 0.6 + r() * 1.8,
      a: 0.25 + r() * 0.65,
      p: r() * Math.PI * 2,
    });
  }
  return pts;
}

module.exports = {
  W, H, FPS, DUR, FONT, PAL,
  makeCanvas, clamp, lerp, smooth, smoothstep, easeOut, easeInOut, pulse,
  rng, rgba, rounded, vgrad, rgrad,
  drawHeader, drawCaption, drawVignette, drawGrain, starField,
};
