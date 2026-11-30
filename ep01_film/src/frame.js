// frame.js — 时间轴、字幕、画面叠加
const C = require('./core');
const S = require('./scenes');
const F = require('./figures');
const { createCanvas, W, H, PAL, clamp, inv, smooth, rgb, vgrad, rgrad, glow, text } = C;

const CUTS = [
  [0.0, S.scene1],
  [3.2, S.scene2],
  [8.2, S.scene3],
  [13.0, S.scene4],
  [18.6, S.scene5],
  [24.6, S.scene6],
  [34.0, S.scene7],
  [40.0, S.scene8],
  [45.0, S.scene9]
];

const CAPTIONS = [
  { t0: 0.55, t1: 3.05, s: '我弄丢了星期天。', size: 72, y: 1520 },
  { t0: 3.95, t1: 7.45, s: '自从上班以后。', size: 66, y: 1520 },
  { t0: 26.5, t1: 31.6, s: '小时候，星期天只属于我。', size: 62, y: 1560 },
  { t0: 36.7, t1: 39.4, s: '不要钱。', size: 82, y: 1520 },
  { t0: 42.3, t1: 45.0, s: '下一个星期天，留给自己。', size: 60, y: 1660 }
];

function drawScene(ctx, t) {
  let fn = CUTS[0][1], local = t;
  for (let i = 0; i < CUTS.length; i++) {
    if (t >= CUTS[i][0]) {
      fn = CUTS[i][1];
      local = t - CUTS[i][0];
    }
  }
  fn(ctx, local);
}

function caption(ctx, t) {
  for (const c of CAPTIONS) {
    if (t < c.t0 || t > c.t1) continue;
    const fin = smooth(inv(c.t0, c.t0 + 0.32, t));
    const fout = 1 - smooth(inv(c.t1 - 0.34, c.t1, t));
    const a = Math.min(fin, fout);
    const rise = (1 - fin) * 26;

    // 底衬
    ctx.save();
    ctx.font = `${c.size}px ${C.SANS}`;
    const tw = ctx.measureText(c.s).width;
    ctx.globalAlpha = a * 0.42;
    ctx.shadowColor = 'rgba(0,0,0,0.9)';
    ctx.shadowBlur = 30;
    ctx.fillStyle = '#05080d';
    C.fillRR(ctx, W / 2 - tw / 2 - 34, c.y - c.size * 0.72 + rise, tw + 68, c.size * 1.44, 20, '#05080d');
    ctx.restore();

    text(ctx, c.s, W / 2, c.y + rise, {
      size: c.size,
      font: C.SANS,
      weight: 'bold',
      color: PAL.ivory,
      alpha: a,
      stroke: 'rgba(4,7,11,0.92)',
      strokeW: c.size * 0.22
    });
  }
}

function drawFrame(ctx, t) {
  ctx.save();
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, H);

  drawScene(ctx, t);

  // 系列角标
  ctx.save();
  ctx.globalAlpha = 0.42;
  text(ctx, '午夜失物招领处 · EP01', 64, 96, { size: 30, color: PAL.ivory, font: C.SANS, align: 'left', letter: '2px' });
  ctx.restore();

  C.grain(ctx, Math.floor(t * 30), 0.05);
  C.vignette(ctx, 0.52);

  caption(ctx, t);

  // 首尾黑场
  const fadeIn = 1 - smooth(inv(0, 0.55, t));
  const fadeOut = smooth(inv(47.15, 48, t));
  const f = Math.max(fadeIn, fadeOut);
  if (f > 0.001) {
    ctx.fillStyle = `rgba(0,0,0,${f})`;
    ctx.fillRect(0, 0, W, H);
  }
  ctx.restore();
}

module.exports = { drawFrame, drawScene, CAPTIONS, CUTS };
