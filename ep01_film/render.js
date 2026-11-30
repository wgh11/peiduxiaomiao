// render.js — 静帧 / 封面 / 成片
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const C = require('./src/core');
const { drawFrame } = require('./src/frame');
const F = require('./src/figures');
const { W, H, FPS, PAL, text, glow, vgrad, rgrad, fillRR } = C;

const OUT = path.join(__dirname, 'out');
if (!fs.existsSync(OUT)) fs.mkdirSync(OUT, { recursive: true });

function still(t, file) {
  const cv = C.createCanvas(W, H);
  const ctx = cv.getContext('2d');
  drawFrame(ctx, t);
  fs.writeFileSync(file, cv.toBuffer('image/png'));
  console.log('still ->', file);
}

function cover(file) {
  const cv = C.createCanvas(W, H);
  const ctx = cv.getContext('2d');

  ctx.fillStyle = vgrad(ctx, 0, 0, W, H, [[0, '#05080f'], [0.5, '#0c1624'], [1, '#04060b']]);
  ctx.fillRect(0, 0, W, H);
  glow(ctx, 820, 760, 720, '#c98b3f', 0.22);
  glow(ctx, 240, 420, 520, '#2f4f74', 0.18);
  C.grain(ctx, 3, 0.05);

  // 顶部标签
  text(ctx, '午夜失物招领处', W / 2, 150, { size: 46, color: PAL.amber, font: C.SERIF, weight: 'bold', letter: '6px' });
  text(ctx, 'MIDNIGHT  LOST  &  FOUND', W / 2, 208, { size: 20, color: 'rgba(240,180,94,0.55)', font: C.SANS, letter: '4px' });

  // 倾斜日历
  ctx.save();
  ctx.translate(W / 2, 760);
  ctx.rotate(-0.055);
  const cw = 760, ch = 900;
  F.calendar(ctx, { x: -cw / 2, y: -ch / 2, w: cw, h: ch, missing: 1, tear: 1 });
  // 缺口发光
  const gx = -cw / 2 + cw * (6.5 / 7);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = rgrad(ctx, gx, 0, 10, 300, [[0, '#ffca7a', 0.30], [1, '#ffca7a', 0]]);
  ctx.fillRect(gx - 300, -ch / 2, 600, ch);
  ctx.restore();
  text(ctx, '?', gx, -ch * 0.02, { size: 190, color: 'rgba(255,214,150,0.9)', font: C.SANS, weight: 'bold', shadow: 'rgba(240,160,60,0.9)', shadowBlur: 60 });
  ctx.restore();

  // 标题
  text(ctx, '找不到的星期天', W / 2, 1450, { size: 104, color: PAL.ivory, font: C.SERIF, weight: 'bold', shadow: 'rgba(0,0,0,0.8)', shadowBlur: 30 });
  text(ctx, 'E P 0 1', W / 2, 1552, { size: 38, color: PAL.amber, font: C.SANS, letter: '10px' });
  text(ctx, '你的星期天，被谁收走了？', W / 2, 1660, { size: 42, color: 'rgba(244,236,220,0.86)', font: C.SANS });
  text(ctx, '48 秒 · 竖屏动画短片', W / 2, 1770, { size: 28, color: 'rgba(244,236,220,0.45)', font: C.SANS, letter: '2px' });

  fs.writeFileSync(file, cv.toBuffer('image/png'));
  console.log('cover ->', file);
}

async function video(file) {
  const TOTAL = 1440;
  const args = [
    '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', String(FPS), '-i', '-',
    '-an', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18',
    '-pix_fmt', 'yuv420p', '-movflags', '+faststart', file
  ];
  const ff = spawn('ffmpeg', args, { stdio: ['pipe', 'inherit', 'inherit'] });
  const cv = C.createCanvas(W, H);
  const ctx = cv.getContext('2d');
  const t0 = Date.now();
  for (let i = 0; i < TOTAL; i++) {
    drawFrame(ctx, i / FPS);
    const buf = cv.data();
    if (!ff.stdin.write(buf)) {
      await new Promise((r) => ff.stdin.once('drain', r));
    }
    if (i % 120 === 0) {
      const el = (Date.now() - t0) / 1000;
      console.log(`frame ${i}/${TOTAL}  ${el.toFixed(1)}s`);
    }
  }
  ff.stdin.end();
  await new Promise((res, rej) => ff.on('close', (c) => (c === 0 ? res() : rej(new Error('ffmpeg exit ' + c)))));
  console.log('video ->', file);
}

const [mode, a, b] = process.argv.slice(2);
if (mode === 'still') still(parseFloat(a), b || path.join(OUT, `s_${a}.png`));
else if (mode === 'cover') cover(a || path.join(OUT, 'cover.png'));
else if (mode === 'video') video(a || path.join(OUT, 'ep01_silent.mp4'));
else console.log('usage: node render.js still <t> [file] | cover [file] | video [file]');
