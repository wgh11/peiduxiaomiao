// render.mjs — 逐帧渲染：静帧检查 / 完整 MP4 输出
import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { drawFrame, initAssets } from './src/scene.js';
import { W, H, FPS, DURATION } from './src/core.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
GlobalFonts.registerFromPath('/usr/share/fonts/opentype/smiley-sans/SmileySans-Oblique.otf', 'Smiley');
GlobalFonts.registerFromPath('/usr/share/fonts/opentype/noto-cjk-otf/NotoSerifCJKsc-Regular.otf', 'SerifSC');
GlobalFonts.registerFromPath('/usr/share/fonts/opentype/noto-cjk-otf/NotoSerifCJKsc-Bold.otf', 'SerifSCBold');

const canvas = createCanvas(W, H);
const ctx = canvas.getContext('2d');
initAssets((w, h) => createCanvas(w, h));

const args = process.argv.slice(2);
const outDir = path.join(__dirname, 'out');
fs.mkdirSync(path.join(outDir, 'stills'), { recursive: true });

function still(t, file) {
  drawFrame(ctx, t);
  fs.writeFileSync(file, canvas.toBuffer('image/png'));
  console.log('still', t.toFixed(2), file);
}

if (args[0] === '--stills') {
  const times = args[1].split(',').map(Number);
  for (const t of times) still(t, path.join(outDir, 'stills', `t${t.toFixed(2).padStart(6, '0')}.png`));
  process.exit(0);
}

if (args[0] === '--cover') {
  const t = Number(args[1] || 30.5);
  drawFrame(ctx, t);
  // 顶部压暗，承载片名
  const g = ctx.createLinearGradient(0, 0, 0, 470);
  g.addColorStop(0, 'rgba(6,10,17,0.97)');
  g.addColorStop(0.55, 'rgba(6,10,17,0.82)');
  g.addColorStop(1, 'rgba(6,10,17,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, 470);
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 30;
  ctx.font = '70px Smiley';
  ctx.fillStyle = 'rgba(246,240,228,0.97)';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  const title = '午夜失物招领处';
  const sp = 9;
  let total = 0;
  for (const ch of title) total += ctx.measureText(ch).width + sp;
  total -= sp;
  let x = W / 2 - total / 2;
  for (const ch of title) {
    ctx.fillText(ch, x + ctx.measureText(ch).width / 2, 168);
    x += ctx.measureText(ch).width + sp;
  }
  ctx.shadowColor = 'transparent';
  ctx.font = '25px SerifSC';
  ctx.fillStyle = 'rgba(224,212,194,0.78)';
  ctx.fillText('EP.01  ·  找不到的星期天', W / 2, 246);
  ctx.restore();
  // 底部压暗与标语
  const gb = ctx.createLinearGradient(0, H - 420, 0, H);
  gb.addColorStop(0, 'rgba(3,6,11,0)');
  gb.addColorStop(1, 'rgba(3,6,11,0.92)');
  ctx.fillStyle = gb;
  ctx.fillRect(0, H - 420, W, 420);
  ctx.font = '26px SerifSC';
  ctx.fillStyle = 'rgba(226,216,200,0.8)';
  ctx.textAlign = 'center';
  ctx.fillText('找回那些长大以后，不小心弄丢的东西。', W / 2, H - 150);
  ctx.font = '17px sans-serif';
  ctx.fillStyle = 'rgba(180,166,146,0.5)';
  ctx.fillText('S I L E N T   S H O R T   ·   2 0 2 6', W / 2, H - 96);
  fs.writeFileSync(path.join(outDir, 'cover.png'), canvas.toBuffer('image/png'));
  console.log('cover →', path.join(outDir, 'cover.png'));
  process.exit(0);
}

if (args[0] === '--testperf') {
  const t0 = Date.now();
  const N = 60;
  for (let i = 0; i < N; i++) drawFrame(ctx, 6 + i * 0.1);
  const ms = (Date.now() - t0) / N;
  console.log(`avg ${ms.toFixed(1)} ms/frame → full 1350 frames ≈ ${((ms * 1350) / 60000).toFixed(1)} min single-thread`);
  process.exit(0);
}

// —— 视频渲染
const audio = path.join(__dirname, 'audio', 'score.wav');
const outFile = path.join(outDir, 'ep01_missing_sunday.mp4');
const ffArgs = [
  '-y', '-hide_banner', '-loglevel', 'error',
  '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', String(FPS), '-i', 'pipe:0',
];
if (fs.existsSync(audio)) ffArgs.push('-i', audio);
ffArgs.push(
  '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '19', '-threads', '2', '-pix_fmt', 'yuv420p',
  '-profile:v', 'high', '-level', '4.2', '-movflags', '+faststart',
);
if (fs.existsSync(audio)) ffArgs.push('-c:a', 'aac', '-b:a', '192k', '-shortest');
ffArgs.push(outFile);

const ff = spawn('ffmpeg', ffArgs, { stdio: ['pipe', 'inherit', 'inherit'] });
const limitArg = args.indexOf('--limit');
const startArg = args.indexOf('--start');
const startFrame = startArg >= 0 ? Number(args[startArg + 1]) : 0;
const total = limitArg >= 0 ? Number(args[limitArg + 1]) : Math.round(DURATION * FPS);
const t0 = Date.now();
for (let i = 0; i < total; i++) {
  const t = (startFrame + i) / FPS;
  drawFrame(ctx, t);
  const buf = canvas.data();
  if (!ff.stdin.write(buf)) await once(ff.stdin, 'drain');
  if (i % 60 === 0) {
    const el = (Date.now() - t0) / 1000;
    const eta = (el / (i + 1)) * (total - i - 1);
    process.stdout.write(`\rframe ${i}/${total}  ${(i / el).toFixed(1)} fps  eta ${eta.toFixed(0)}s   `);
  }
}
ff.stdin.end();
const [code] = await once(ff, 'close');
console.log(`\nffmpeg exit ${code} in ${((Date.now() - t0) / 1000).toFixed(0)}s → ${outFile}`);
process.exit(code ?? 0);
