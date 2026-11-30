'use strict';
const C = require('./core');
const S = require('./scenes');
const { W, H, clamp, lerp, inv, smooth, easeOut, rgb, text, vgrad, SERIF, SANS } = C;

const DUR = 48.0;

const CAPTIONS = [
  { t0: 0.55, t1: 3.05, s: '我弄丢了星期天。', y: 1272, size: 78 },
  { t0: 3.95, t1: 7.45, s: '自从上班以后。', y: 1740, size: 74 },
  { t0: 26.50, t1: 31.60, s: '小时候，星期天只属于我。', y: 1688, size: 66 },
  { t0: 36.70, t1: 39.40, s: '不要钱。', y: 1690, size: 88 },
  { t0: 42.30, t1: 45.00, s: '下一个星期天，留给自己。', y: 1704, size: 64 }
];

function scrim(ctx, y, w, alpha) {
  const h = 150;
  const g = ctx.createLinearGradient(0, y - h / 2, 0, y + h / 2);
  g.addColorStop(0, 'rgba(6,8,10,0)');
  g.addColorStop(0.5, `rgba(6,8,10,${alpha})`);
  g.addColorStop(1, 'rgba(6,8,10,0)');
  ctx.fillStyle = g;
  ctx.fillRect(540 - w / 2 - 80, y - h / 2, w + 160, h);
}

function captions(ctx, t) {
  CAPTIONS.forEach(cp => {
    const a = Math.min(inv(cp.t0, cp.t0 + 0.32, t), 1 - inv(cp.t1 - 0.34, cp.t1, t));
    if (a <= 0) return;
    ctx.save();
    ctx.font = `700 ${cp.size}px ${SANS}`;
    const w = ctx.measureText(cp.s).width;
    ctx.globalAlpha = a;
    scrim(ctx, cp.y, Math.min(w, 940), 0.46);
    const rise = (1 - easeOut(inv(cp.t0, cp.t0 + 0.4, t))) * 16;
    text(ctx, cp.s, 540, cp.y + rise, cp.size, '#fdf7ea', {
      weight: 700, shadow: 'rgba(0,0,0,0.75)', shadowBlur: 22, shadowY: 4,
      stroke: 'rgba(10,10,12,0.55)', strokeWidth: 10
    });
    ctx.restore();
  });
}

function drawScene(ctx, t) {
  if (t < 3.2) return S.scene1(ctx, t);
  if (t < 8.2) return S.scene2(ctx, t);
  if (t < 13.0) return S.scene3(ctx, t - 8.2 + 8.2);
  if (t < 18.6) return S.scene4(ctx, t);
  if (t < 24.6) return S.scene5(ctx, t);
  if (t < 34.0) return S.scene6(ctx, t);
  if (t < 40.0) return S.scene7(ctx, t);
  if (t < 45.0) return S.scene8(ctx, t);
  return S.scene9(ctx, t);
}

function drawFrame(ctx, t) {
  t = clamp(t, 0, DUR);
  ctx.save();
  drawScene(ctx, t);
  ctx.restore();
  captions(ctx, t);
  // global grade
  C.grain(ctx, 0.048, t);
  C.vignette(ctx, 0.5);
  // fade in / out
  const fin = 1 - inv(0, 0.5, t), fout = inv(47.55, 48.0, t);
  const f = Math.max(fin, fout);
  if (f > 0) { ctx.fillStyle = `rgba(0,0,0,${f})`; ctx.fillRect(0, 0, W, H); }
}

module.exports = { drawFrame, DUR, CAPTIONS };
