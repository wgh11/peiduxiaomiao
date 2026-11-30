// scene.js — 时间轴、镜头调度、全局质感
import {
  W, H, FPS, DURATION, clamp, lerp, seg, smooth, easeInOut, vignette, grain,
  makeNoiseCanvas, radial,
} from './core.js';
import { scene1, scene2, scene3, scene4, scene5, scene6, scene7 } from './scenes.js';

let grainTile = null;

export function initAssets(createCanvas) {
  grainTile = makeNoiseCanvas(createCanvas, 256);
}

function flash(ctx, k, color = '255,232,196') {
  if (k <= 0.001) return;
  ctx.save();
  ctx.globalAlpha = clamp(k);
  ctx.fillStyle = `rgba(${color},1)`;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

export function drawFrame(ctx, t) {
  t = clamp(t, 0, DURATION);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.filter = 'none';
  ctx.fillStyle = '#04060b';
  ctx.fillRect(0, 0, W, H);

  if (t < 4.0) scene1(ctx, t);
  else if (t < 10.0) scene2(ctx, t);
  else if (t < 16.0) scene3(ctx, t);
  else if (t < 23.0) scene4(ctx, t);
  else if (t < 33.0) scene5(ctx, t);
  else if (t < 41.0) scene6(ctx, t);
  else scene7(ctx, t);

  // —— 转场光
  flash(ctx, 0.5 * Math.max(0, 1 - Math.abs(t - 4.0) / 0.22), '255,236,206');
  flash(ctx, 0.34 * Math.max(0, 1 - Math.abs(t - 10.0) / 0.3), '255,198,128');
  flash(ctx, 0.3 * Math.max(0, 1 - Math.abs(t - 16.0) / 0.25), '255,206,150');
  flash(ctx, 0.22 * Math.max(0, 1 - Math.abs(t - 33.0) / 0.35), '255,214,160');
  flash(ctx, 0.16 * Math.max(0, 1 - Math.abs(t - 41.0) / 0.3), '255,238,214');

  // —— 电影质感
  vignette(ctx, 0.95);
  if (grainTile) grain(ctx, grainTile, t, 0.032);

  // 轻微暗角呼吸
  ctx.save();
  const g = ctx.createRadialGradient(540, 800, 400, 540, 960, 1300);
  g.addColorStop(0, 'rgba(255,190,120,0)');
  g.addColorStop(1, 'rgba(255,170,90,0.03)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();

  // —— 开场与收尾
  const fadeIn = 1 - smooth(seg(t, 0, 0.9));
  const fadeOut = smooth(seg(t, 47.2, 48));
  const k = Math.max(fadeIn, fadeOut);
  if (k > 0.001) {
    ctx.save();
    ctx.fillStyle = `rgba(3,5,9,${k})`;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
}
