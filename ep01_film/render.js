'use strict';
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const { createCanvas } = require('canvas');
const C = require('./src/core');
const { drawFrame, DUR } = require('./src/frame');
const S = require('./src/scenes');
const F = require('./src/figures');
const { W, H, text, inv, smooth, rgb, vgrad } = C;

const OUT = path.join(__dirname, 'out');
fs.mkdirSync(OUT, { recursive: true });
const canvas = createCanvas(W, H);
const ctx = canvas.getContext('2d');

function one(t) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  drawFrame(ctx, t);
}

function still(t, file) {
  one(t);
  fs.writeFileSync(file, canvas.toBuffer('image/png'));
  console.log('still', t, file);
}

function cover(file) {
  ctx.fillStyle = '#0a0c14'; ctx.fillRect(0, 0, W, H);
  C.glow(ctx, 540, 780, 820, '#3d3550', 0.30);
  C.glow(ctx, 540, 900, 620, '#c98a45', 0.18);
  // calendar, tilted, Sunday torn out
  ctx.save();
  ctx.translate(540, 940); ctx.rotate(-0.025); ctx.translate(-540, -940);
  F.calendar(ctx, { x: 84, y: 420, w: 912, h: 980, missing: 1 });
  ctx.restore();
  // deepen the torn gap + glowing question mark
  const gg = ctx.createLinearGradient(866, 0, 996, 0);
  gg.addColorStop(0, 'rgba(18,11,6,0.70)'); gg.addColorStop(0.55, 'rgba(14,8,4,0.82)'); gg.addColorStop(1, 'rgba(18,11,6,0.70)');
  ctx.fillStyle = gg; ctx.fillRect(866, 547, 130, 852);
  C.glow(ctx, 930, 900, 230, '#ffb35c', 0.55);
  text(ctx, '?', 930, 900, 150, 'rgba(255,226,180,0.8)', { font: C.SERIF, shadow: 'rgba(255,180,90,0.6)', shadowBlur: 30 });
  // title block
  C.vgrad(ctx, 0, 0, W, 400, [[0, 'rgba(8,9,14,0.96)'], [0.7, 'rgba(8,9,14,0.82)'], [1, 'rgba(8,9,14,0)']]);
  text(ctx, '午夜失物招领处', 540, 176, 104, '#f7ecd6', { weight: 700, shadow: 'rgba(255,180,90,0.30)', shadowBlur: 28 });
  text(ctx, 'EP.01 · 找不到的星期天', 540, 268, 38, '#e0b27a', { font: C.SERIF });
  ctx.strokeStyle = 'rgba(230,184,120,0.5)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(370, 312); ctx.lineTo(710, 312); ctx.stroke();
  // bottom block
  C.vgrad(ctx, 0, 1380, W, 540, [[0, 'rgba(8,9,14,0)'], [0.35, 'rgba(8,9,14,0.72)'], [1, 'rgba(8,9,14,0.96)']]);
  text(ctx, '我弄丢了星期天。', 540, 1580, 82, '#fdf7ea', { weight: 700, shadow: 'rgba(0,0,0,0.8)', shadowBlur: 24, stroke: 'rgba(10,10,12,0.45)', strokeWidth: 9 });
  text(ctx, '这个星期天，留给自己。', 540, 1670, 38, 'rgba(240,215,180,0.9)', { font: C.SERIF });
  text(ctx, 'SILENT SHORT  ·  2026', 540, 1838, 24, 'rgba(220,205,185,0.5)', { font: C.SERIF });
  C.grain(ctx, 0.06, 3.1);
  C.vignette(ctx, 0.5);
  fs.writeFileSync(file, canvas.toBuffer('image/png'));
  console.log('cover', file);
}

async function video(file) {
  const fps = C.FPS, total = Math.round(DUR * fps);
  const ff = spawn('ffmpeg', ['-y', '-v', 'error',
    '-f', 'rawvideo', '-pix_fmt', 'bgra', '-s', `${W}x${H}`, '-r', String(fps), '-i', '-',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', '-movflags', '+faststart',
    file], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let i = 0; i < total; i++) {
    one(i / fps);
    const buf = canvas.toBuffer('raw');
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if (i % 120 === 0) process.stdout.write(`frame ${i}/${total}\n`);
  }
  ff.stdin.end();
  await new Promise((res, rej) => ff.on('close', c => c === 0 ? res() : rej(new Error('ffmpeg ' + c))));
  console.log('video done', file);
}

(async () => {
  const [mode, arg, arg2] = process.argv.slice(2);
  if (mode === 'still') still(parseFloat(arg), arg2 || path.join(OUT, `still_${arg}.png`));
  else if (mode === 'cover') cover(arg || path.join(OUT, 'cover.png'));
  else if (mode === 'video') await video(arg || path.join(OUT, 'ep01_missing_sunday.mp4'));
  else console.log('usage: node render.js still <t> [file] | video [file] | cover [file]');
})();
