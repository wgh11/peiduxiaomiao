// stickman.js — 极简火柴人：红围巾作为唯一记忆点
import { clamp, lerp } from './core.js';

const IVORY = '#f3ece1';
const IVORY_DIM = 'rgba(238,230,218,0.78)';
const SCARF = '#c8453a';
const SCARF_DARK = '#7e2620';

function ribbon(ctx, pts, w0, w1, fill) {
  const left = [], right = [];
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const n = pts[Math.min(i + 1, pts.length - 1)];
    const pv = pts[Math.max(i - 1, 0)];
    let dx = n[0] - pv[0], dy = n[1] - pv[1];
    const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
    const w = lerp(w0, w1, i / (pts.length - 1)) / 2;
    left.push([p[0] - dy * w, p[1] + dx * w]);
    right.push([p[0] + dy * w, p[1] - dx * w]);
  }
  ctx.beginPath();
  ctx.moveTo(left[0][0], left[0][1]);
  for (let i = 1; i < left.length; i++) ctx.lineTo(left[i][0], left[i][1]);
  for (let i = right.length - 1; i >= 0; i--) ctx.lineTo(right[i][0], right[i][1]);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function quadPts(x0, y0, cx, cy, x1, y1, n = 10) {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = 1 - t;
    out.push([u * u * x0 + 2 * u * t * cx + t * t * x1, u * u * y0 + 2 * u * t * cy + t * t * y1]);
  }
  return out;
}

// 四肢：两段式，带自然膝/肘弯曲
function limb(ctx, ax, ay, l1, l2, a1, a2, w) {
  const kx = ax + Math.sin(a1) * l1, ky = ay + Math.cos(a1) * l1;
  const fx = kx + Math.sin(a2) * l2, fy = ky + Math.cos(a2) * l2;
  ctx.lineWidth = w;
  ctx.beginPath();
  ctx.moveTo(ax, ay); ctx.lineTo(kx, ky); ctx.lineTo(fx, fy);
  ctx.stroke();
  return { fx, fy, kx, ky };
}

/**
 * 绘制火柴人。原点在双脚中点，向上为负 y。
 * facing: 1 朝右, -1 朝左。pose: stand | walk | run | lie | sit | reach
 */
export function drawStick(ctx, o = {}) {
  const {
    x = 0, y = 0, scale = 1, facing = 1, alpha = 1,
    walk = 0, run = 0, phase = 0, lean = 0, headDrop = 0, headTilt = 0,
    pose = 'stand', child = 0, time = 0, scarfFlow = 1, scarf = 1,
    color = IVORY, lineW = 9, shadow = 0, glowA = 0, lookUp = 0,
    armL = null, armR = null, revive = 1,
    hat = 0, monocle = 0, beard = 0,
  } = o;

  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  ctx.scale(facing * scale, scale);

  if (shadow) {
    ctx.save();
    ctx.globalAlpha *= shadow * 0.5;
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.ellipse(0, 4, 62 + run * 22, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const c = clamp(child);
  const legTotal = 146 * (1 - 0.10 * c);
  const thigh = legTotal * 0.52, shin = legTotal * 0.48;
  const torso = 102 * (1 - 0.06 * c);
  const headR = 24 * (1 + 0.34 * c);
  const armTotal = 120 * (1 - 0.08 * c);
  const upper = armTotal * 0.52, fore = armTotal * 0.48;
  const lw = lineW * (1 + 0.12 * c);

  const hipX = 0, hipY = -legTotal;
  const sw = clamp(walk + run * 1.3);
  const ph = phase;
  const leanA = lean + run * 0.16 * revive;

  const shX = hipX + Math.sin(leanA) * torso;
  const shY = hipY - Math.cos(leanA) * torso;
  const neckX = shX + Math.sin(leanA) * 9;
  const neckY = shY - 8;
  const hdX = neckX + Math.sin(leanA + headTilt) * (headR + 8) + headDrop * 10;
  const hdY = neckY - Math.cos(leanA + headTilt) * (headR + 7) + headDrop * 12 - lookUp * 4;

  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (glowA > 0.01) {
    ctx.save();
    ctx.shadowColor = 'rgba(255,232,196,0.85)';
    ctx.shadowBlur = 26 * glowA;
  }

  // —— 围巾尾（身体后面）
  if (scarf > 0) {
    const wave = Math.sin(time * 2.1 + 0.4) * 0.5 + Math.sin(time * 3.3) * 0.18;
    const fl = scarfFlow;
    const tail1 = quadPts(neckX - 6, neckY + 6,
      neckX - 26 - fl * 26, neckY + 26 + wave * 16,
      neckX - 46 - fl * 52, neckY + 10 + wave * 30, 12);
    const tail2 = quadPts(neckX - 4, neckY + 12,
      neckX - 18 - fl * 18, neckY + 40 - wave * 10,
      neckX - 30 - fl * 36, neckY + 62 + wave * 20, 12);
    ribbon(ctx, tail2, 13, 2, SCARF_DARK);
    ribbon(ctx, tail1, 17, 3, SCARF_DARK);
    ribbon(ctx, tail1, 11, 1, SCARF);
    ribbon(ctx, tail2, 8, 1, SCARF);
  }

  // —— 腿
  const swing = sw * 0.52;
  let a1l = Math.sin(ph) * swing;
  let a1r = Math.sin(ph + Math.PI) * swing;
  let kneeL = Math.max(0, Math.sin(ph + 1.0)) * sw * 0.95;
  let kneeR = Math.max(0, Math.sin(ph + Math.PI + 1.0)) * sw * 0.95;
  // 站立时双脚微微分开，避免叠成一根柱子
  const idle = 1 - clamp(sw * 5);
  a1l += 0.085 * idle;
  a1r -= 0.075 * idle;
  kneeL += 0.03 * idle;
  kneeR += 0.015 * idle;
  if (pose === 'lie' || pose === 'sit') { a1l = -1.15; a1r = -0.85; kneeL = 0.9; kneeR = 1.2; }
  if (pose === 'reach') { a1l *= 0.2; a1r *= 0.2; }

  ctx.globalAlpha *= 1;
  const legFar = limb(ctx, hipX - 4, hipY, thigh, shin, a1r, a1r - kneeR, lw * 0.92);
  const legNear = limb(ctx, hipX + 2, hipY, thigh, shin, a1l, a1l - kneeL, lw);

  // —— 躯干
  ctx.lineWidth = lw * 1.12;
  ctx.beginPath();
  ctx.moveTo(hipX, hipY); ctx.lineTo(neckX, neckY);
  ctx.stroke();

  // —— 手臂
  const armSwing = sw * 0.46;
  let aeL = Math.sin(ph + Math.PI) * armSwing + leanA * 0.7;
  let aeR = Math.sin(ph) * armSwing + leanA * 0.7;
  let elbowL = 0.35 + Math.max(0, Math.sin(ph + Math.PI)) * 0.5 * sw;
  let elbowR = 0.35 + Math.max(0, Math.sin(ph)) * 0.5 * sw;
  if (pose === 'reach') { aeL = 1.15; elbowL = 0.05; aeR = 0.85; elbowR = 0.15; }
  if (pose === 'lie') { aeL = 1.5; elbowL = 0.5; aeR = 0.9; elbowR = 1.3; }
  if (armL) { aeL = armL.a; elbowL = armL.b ?? 0.2; }
  if (armR) { aeR = armR.a; elbowR = armR.b ?? 0.2; }

  const armFar = limb(ctx, shX - 3, shY + 3, upper, fore, aeR, aeR + elbowR, lw * 0.85);
  const armNear = limb(ctx, shX + 3, shY + 3, upper, fore, aeL, aeL + elbowL, lw * 0.9);

  // —— 头
  ctx.lineWidth = lw;
  ctx.beginPath();
  ctx.arc(hdX, hdY, headR, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  // 头部与颈的连接
  ctx.beginPath(); ctx.moveTo(neckX, neckY - 2); ctx.lineTo(hdX, hdY + headR * 0.55); ctx.stroke();

  // —— 白胡子（店长）：挂在下巴上，让剪影一眼认出是老人
  if (beard > 0.01) {
    ctx.save();
    ctx.globalAlpha *= clamp(beard);
    ctx.fillStyle = 'rgba(233,225,209,0.97)';
    ctx.strokeStyle = 'rgba(84,74,60,0.32)';
    ctx.lineWidth = lw * 0.16;
    ctx.beginPath();
    ctx.moveTo(hdX - headR * 0.62, hdY + headR * 0.18);
    ctx.bezierCurveTo(
      hdX - headR * 0.84, hdY + headR * 1.12,
      hdX - headR * 0.18, hdY + headR * 1.62,
      hdX + headR * 0.16, hdY + headR * 1.5,
    );
    ctx.bezierCurveTo(
      hdX + headR * 0.74, hdY + headR * 1.08,
      hdX + headR * 0.78, hdY + headR * 0.4,
      hdX + headR * 0.6, hdY + headR * 0.15,
    );
    ctx.quadraticCurveTo(hdX, hdY + headR * 0.74, hdX - headR * 0.62, hdY + headR * 0.18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // 胡须纹理
    ctx.strokeStyle = 'rgba(130,116,94,0.28)';
    ctx.lineWidth = lw * 0.07;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(hdX + i * headR * 0.16, hdY + headR * 0.9);
      ctx.quadraticCurveTo(hdX + i * headR * 0.24, hdY + headR * 1.2, hdX + i * headR * 0.12, hdY + headR * 1.4);
      ctx.stroke();
    }
    // 上唇短须
    ctx.fillStyle = 'rgba(242,236,222,0.95)';
    ctx.beginPath();
    ctx.ellipse(hdX + headR * 0.05, hdY + headR * 0.36, headR * 0.36, headR * 0.13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 眼睛：极小的暗点，给一点生命感（朝向决定位置）
  ctx.save();
  ctx.fillStyle = 'rgba(20,22,30,0.62)';
  ctx.beginPath();
  ctx.ellipse(hdX + headR * 0.42, hdY - headR * 0.05, 1.8, 2.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // —— 圆眼镜（单目铜镜）：店长的第二个识别符号
  if (monocle > 0.01) {
    ctx.save();
    ctx.globalAlpha *= clamp(monocle);
    const ex = hdX + headR * 0.40, ey = hdY - headR * 0.04;
    ctx.strokeStyle = 'rgba(224,188,120,0.95)';
    ctx.lineWidth = Math.max(1.6, lw * 0.16);
    ctx.beginPath(); ctx.arc(ex, ey, headR * 0.33, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = 'rgba(214,232,255,0.13)';
    ctx.beginPath(); ctx.arc(ex, ey, headR * 0.30, 0, Math.PI * 2); ctx.fill();
    // 细链垂到胸前
    ctx.strokeStyle = 'rgba(224,188,120,0.55)';
    ctx.lineWidth = Math.max(1, lw * 0.085);
    ctx.beginPath();
    ctx.moveTo(ex + headR * 0.26, ey + headR * 0.20);
    for (let i = 1; i <= 5; i++) {
      ctx.lineTo(ex + headR * 0.26 + Math.sin(i * 1.5) * headR * 0.06, ey + headR * 0.20 + i * headR * 0.22);
    }
    ctx.stroke();
    ctx.restore();
  }

  // —— 鸭舌帽（店长）：帽冠 + 前伸帽檐，剪影明显
  if (hat > 0.01) {
    ctx.save();
    ctx.globalAlpha *= clamp(hat);
    const capY = hdY - headR * 0.30;
    ctx.fillStyle = 'rgba(216,206,188,0.98)';
    ctx.strokeStyle = 'rgba(74,66,54,0.42)';
    ctx.lineWidth = lw * 0.15;
    ctx.beginPath();
    ctx.arc(hdX, capY, headR * 1.03, Math.PI * 0.98, Math.PI * 2.02);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    // 帽箍
    ctx.fillStyle = 'rgba(188,176,158,0.95)';
    ctx.beginPath();
    ctx.ellipse(hdX, capY - headR * 0.02, headR * 1.02, headR * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
    // 帽檐
    ctx.fillStyle = 'rgba(206,194,174,0.98)';
    ctx.beginPath();
    ctx.ellipse(hdX + headR * 0.5, capY + headR * 0.02, headR * 0.72, headR * 0.16, -0.06, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    // 帽顶小扣
    ctx.fillStyle = 'rgba(150,136,116,0.9)';
    ctx.beginPath(); ctx.arc(hdX, capY - headR * 0.9, headR * 0.07, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  // —— 围巾结
  if (scarf > 0) {
    ctx.fillStyle = SCARF;
    ctx.beginPath();
    ctx.ellipse(neckX + 1, neckY + 5, 13, 8.5, -0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = SCARF_DARK;
    ctx.beginPath();
    ctx.ellipse(neckX + 1, neckY + 8.5, 12, 3.2, -0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = SCARF;
    ctx.beginPath();
    ctx.ellipse(neckX + 2, neckY + 2.5, 9, 4.5, -0.1, 0, Math.PI * 2);
    ctx.fill();
  }

  if (glowA > 0.01) ctx.restore();
  ctx.restore();

  return { head: [x + facing * hdX * scale, y + hdY * scale], hand: [x + facing * armNear.fx * scale, y + armNear.fy * scale] };
}

// 躺姿：仰卧草地，一只膝盖抬起，手枕在脑后（童年镜头）
export function drawLying(ctx, o = {}) {
  const {
    x = 0, y = 0, scale = 1, facing = 1, alpha = 1, time = 0,
    color = IVORY, lineW = 9, child = 0, breath = 0, glowA = 0,
  } = o;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  ctx.scale(facing * scale, scale);
  ctx.strokeStyle = color; ctx.fillStyle = color;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (glowA > 0.01) { ctx.shadowColor = 'rgba(255,228,186,0.7)'; ctx.shadowBlur = 20 * glowA; }
  const c = clamp(child);
  const headR = 26 * (1 + 0.26 * c);
  const lw = lineW;
  const br = Math.sin(time * 1.35) * 1.4 * breath;

  // 地面阴影
  ctx.save();
  ctx.globalAlpha *= 0.18;
  ctx.fillStyle = '#000';
  ctx.beginPath(); ctx.ellipse(-16, 2, 170, 13, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // 远侧腿（伸直）
  ctx.save();
  ctx.globalAlpha *= 0.66;
  ctx.lineWidth = lw * 0.9;
  ctx.beginPath();
  ctx.moveTo(-26, -24); ctx.lineTo(-88, -18); ctx.lineTo(-150, -7);
  ctx.stroke();
  ctx.restore();

  // 远侧手臂（枕在脑后）
  ctx.save();
  ctx.globalAlpha *= 0.7;
  ctx.lineWidth = lw * 0.88;
  ctx.beginPath();
  ctx.moveTo(70, -42); ctx.quadraticCurveTo(112, -16, 96, -54);
  ctx.stroke();
  ctx.restore();

  // 躯干
  ctx.lineWidth = lw * 1.22;
  ctx.beginPath();
  ctx.moveTo(-24, -26);
  ctx.quadraticCurveTo(20, -44 + br, 70, -46);
  ctx.stroke();

  // 近侧腿：膝盖抬起
  ctx.lineWidth = lw;
  ctx.beginPath();
  ctx.moveTo(-22, -24);
  ctx.lineTo(-62, -96 + br * 0.5);
  ctx.lineTo(-96, -16);
  ctx.stroke();

  // 头与颈
  const hx = 104, hy = -64 + br * 0.5;
  ctx.lineWidth = lw * 1.05;
  ctx.beginPath();
  ctx.moveTo(68, -46); ctx.lineTo(hx - headR * 0.8, hy + headR * 0.45);
  ctx.stroke();
  ctx.beginPath(); ctx.arc(hx, hy, headR, 0, Math.PI * 2); ctx.fill();
  // 闭着的眼睛（一小段弧）
  ctx.strokeStyle = 'rgba(30,32,40,0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(hx + 2, hy + 2, 8, 0.15, Math.PI - 0.15); ctx.stroke();
  ctx.strokeStyle = color;

  // 围巾：从颈部顺着胸口向脚的方向飘
  const wave = Math.sin(time * 1.6) * 5;
  const tail = quadPts(78, -50, 34, -26 + wave, -16, -38 + wave * 1.4, 12);
  ribbon(ctx, tail, 17, 2, SCARF_DARK);
  ribbon(ctx, tail, 11, 1, SCARF);
  ctx.fillStyle = SCARF;
  ctx.beginPath(); ctx.ellipse(82, -48, 13, 8.5, 0.25, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = SCARF_DARK;
  ctx.beginPath(); ctx.ellipse(82, -45, 12, 3, 0.25, 0, Math.PI * 2); ctx.fill();

  // 近侧手臂：搭在腹部（画在最上层，保证可读）
  ctx.lineWidth = lw * 0.95;
  ctx.beginPath();
  ctx.moveTo(62, -42);
  ctx.quadraticCurveTo(36, -16, 8, -10);
  ctx.stroke();

  if (glowA > 0.01) ctx.restore();
  ctx.restore();
}

export const PALETTE = { IVORY, IVORY_DIM, SCARF };
