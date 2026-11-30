// scenes.js — 九个分镜
const C = require('./core');
const F = require('./figures');
const { W, H, PAL, clamp, lerp, inv, smooth, easeOut, easeIn, easeInOut, rgb, vgrad, hgrad, rgrad, glow, text, rnd, fillRR, rr } = C;

const COUNTER_X = 400, COUNTER_Y = 1480;
const GROUND = 1810;

const cam = (ctx, t, amp = 100) => {
  ctx.translate(Math.sin(t * 0.83) * amp * 0.45, Math.cos(t * 0.61) * amp * 0.35);
};

// ============ 通用背景 ============
function nightBg(ctx, warm) {
  ctx.fillStyle = vgrad(ctx, 0, 0, W, H, [[0, '#050a14'], [0.5, '#0c1726'], [1, '#04070d']]);
  ctx.fillRect(0, 0, W, H);
  if (warm) glow(ctx, 780, 1240, 720, '#c98b3f', 0.10);
}

function sunShape(ctx, x, y, r, t, k = 1) {
  ctx.save();
  glow(ctx, x, y, r * 4.6, PAL.amber, 0.22 * k);
  glow(ctx, x, y, r * 2.3, PAL.amberHot, 0.45 * k);
  ctx.translate(x, y);
  ctx.rotate(t * 0.10);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const len = r * (1.55 + 0.35 * Math.sin(t * 1.2 + i * 1.7));
    ctx.beginPath();
    ctx.moveTo(Math.cos(a - 0.055) * r * 1.02, Math.sin(a - 0.055) * r * 1.02);
    ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
    ctx.lineTo(Math.cos(a + 0.055) * r * 1.02, Math.sin(a + 0.055) * r * 1.02);
    ctx.closePath();
    ctx.fillStyle = rgb(PAL.amber, 0.22 * k);
    ctx.fill();
  }
  const g = rgrad(ctx, 0, 0, 0, r, [[0, '#fffaea', 1], [0.42, '#ffe3ac', 1], [0.78, '#f6b968', 1], [1, '#e79a43', 1]]);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.restore();
}

// 店内背景：墙、货架、吊灯
function shopBack(ctx, t, o = {}) {
  const lamp = o.lamp === undefined ? 1 : o.lamp;
  ctx.fillStyle = vgrad(ctx, 0, 0, W, COUNTER_Y + 20, [[0, '#101c22'], [0.45, '#182a2c'], [1, '#1d2c27']]);
  ctx.fillRect(0, 0, W, COUNTER_Y + 20);

  // 墙板
  ctx.strokeStyle = 'rgba(0,0,0,0.20)';
  ctx.lineWidth = 2;
  for (let x = 90; x < W; x += 170) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, COUNTER_Y); ctx.stroke();
  }

  // 货架
  const shelfY = [760, 960, 1160];
  shelfY.forEach((sy, si) => {
    ctx.fillStyle = '#3a2a1c';
    ctx.fillRect(120, sy, 840, 16);
    ctx.fillStyle = 'rgba(255,210,150,0.10)';
    ctx.fillRect(120, sy, 840, 4);
    // 架上杂物
    for (let i = 0; i < 6; i++) {
      const bx = 150 + i * 138 + rnd(si * 9 + i) * 26;
      const bh = 52 + rnd(si * 5 + i * 2.3) * 74;
      const bw = 44 + rnd(si * 3 + i) * 46;
      const kind = Math.floor(rnd(si * 11 + i) * 3);
      const by = sy - bh;
      if (kind === 0) {
        fillRR(ctx, bx, by, bw, bh, 8, '#5c4630');
        ctx.fillStyle = 'rgba(240,180,94,0.20)';
        ctx.fillRect(bx + 4, by + 6, bw - 8, 8);
      } else if (kind === 1) {
        // 玻璃罐
        fillRR(ctx, bx, by, bw, bh, 10, 'rgba(150,190,180,0.26)');
        ctx.strokeStyle = 'rgba(220,240,230,0.35)';
        ctx.lineWidth = 2;
        rr(ctx, bx, by, bw, bh, 10);
        ctx.stroke();
        ctx.fillStyle = 'rgba(240,180,94,0.45)';
        ctx.fillRect(bx + 6, by + bh * 0.55, bw - 12, bh * 0.4);
      } else {
        // 旧箱子
        fillRR(ctx, bx, by, bw + 14, bh * 0.8, 4, '#6b5236');
        ctx.strokeStyle = 'rgba(30,20,10,0.5)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(bx + (bw + 14) / 2, by); ctx.lineTo(bx + (bw + 14) / 2, by + bh * 0.8);
        ctx.stroke();
      }
    }
  });

  // 吊灯
  if (lamp > 0.02) {
    ctx.save();
    ctx.globalAlpha = lamp;
    ctx.strokeStyle = '#1a1410';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(560, 0); ctx.lineTo(560, 300); ctx.stroke();
    ctx.fillStyle = '#2b2018';
    ctx.beginPath();
    ctx.moveTo(462, 300); ctx.lineTo(658, 300); ctx.lineTo(612, 396); ctx.lineTo(508, 396);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,214,150,0.85)';
    ctx.beginPath(); ctx.ellipse(560, 398, 84, 20, 0, 0, Math.PI * 2); ctx.fill();
    glow(ctx, 560, 400, 190, PAL.amber, 0.5);
    // 光池
    ctx.fillStyle = rgrad(ctx, 560, 1300, 40, 760, [[0, '#ffca7a', 0.16], [1, '#ffca7a', 0]]);
    ctx.fillRect(0, 600, W, 900);
    ctx.restore();
  }
}

function counter(ctx, t) {
  // 台面
  ctx.fillStyle = vgrad(ctx, 0, COUNTER_Y - 26, W, 44, [[0, '#a9793f'], [0.25, '#c99a5c'], [1, '#6d4522']]);
  ctx.fillRect(COUNTER_X - 30, COUNTER_Y - 26, W - COUNTER_X + 60, 44);
  ctx.fillStyle = 'rgba(255,226,170,0.55)';
  ctx.fillRect(COUNTER_X - 30, COUNTER_Y - 26, W - COUNTER_X + 60, 4);

  // 柜台立面
  ctx.fillStyle = vgrad(ctx, 0, COUNTER_Y + 18, W, H - COUNTER_Y, [[0, '#4a3018'], [0.4, '#3c2612'], [1, '#22160b']]);
  ctx.fillRect(COUNTER_X - 30, COUNTER_Y + 18, W - COUNTER_X + 60, H - COUNTER_Y - 18);
  // 面板线
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 3; i++) {
    const px = COUNTER_X + 100 + i * 190;
    rr(ctx, px, COUNTER_Y + 80, 160, 250, 10);
    ctx.stroke();
  }
  // 台面下阴影
  ctx.fillStyle = vgrad(ctx, 0, COUNTER_Y + 18, W, 90, [[0, 'rgba(0,0,0,0.55)'], [1, 'rgba(0,0,0,0)']]);
  ctx.fillRect(COUNTER_X - 30, COUNTER_Y + 18, W - COUNTER_X + 60, 90);
  // 侧边厚度
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(COUNTER_X - 30, COUNTER_Y + 18, 14, H - COUNTER_Y - 18);
}

// ============ 1. 日历被吞噬 ============
function scene1(ctx, t) {
  nightBg(ctx);
  glow(ctx, 250, 460, 700, '#3f6488', 0.22);
  glow(ctx, 860, 1500, 620, '#c98b3f', 0.10);

  // 挂绳与钉子
  const cx = 190, cy = 540, cw = 720, ch = 820;
  ctx.strokeStyle = 'rgba(210,200,180,0.34)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(cx + cw * 0.42, cy); ctx.lineTo(cx + cw * 0.5, cy - 52);
  ctx.lineTo(cx + cw * 0.58, cy); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx + cw * 0.5, cy - 58, 7, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(210,200,180,0.4)'; ctx.fill();

  const prog = smooth(inv(0.75, 2.5, t));

  F.calendar(ctx, {
    x: cx, y: cy, w: cw, h: ch,
    missing: prog * 0.98,
    highlight: prog > 0.02 ? (1 - prog) * 0.9 : 0.55
  });

  // 从右侧涌来的黑暗
  ctx.save();
  const dx = cx + cw * (6 / 7);
  ctx.globalAlpha = 0.92;
  ctx.fillStyle = vgrad(ctx, 0, 0, 0, 0, [[0, '#000', 0], [1, '#000', 0]]);
  const g2 = ctx.createLinearGradient(dx - 120, 0, W, 0);
  g2.addColorStop(0, 'rgba(2,4,8,0)');
  g2.addColorStop(0.55, 'rgba(2,4,8,0.86)');
  g2.addColorStop(1, 'rgba(2,4,8,1)');
  ctx.fillStyle = g2;
  ctx.fillRect(dx - 120, 0, W - dx + 140, H);
  ctx.restore();

  // 触须
  for (let i = 0; i < 4; i++) {
    const ph = i * 1.9;
    const reach = lerp(0.35, 1, prog) * (0.6 + rnd(i) * 0.5);
    ctx.save();
    ctx.strokeStyle = 'rgba(2,4,8,0.95)';
    ctx.lineWidth = 46 - i * 6;
    ctx.lineCap = 'round';
    ctx.shadowColor = 'rgba(0,0,0,0.9)';
    ctx.shadowBlur = 30;
    ctx.beginPath();
    const sx = W + 40, sy = cy + 120 + i * 170;
    const ex = dx + 60 + Math.sin(t * 1.4 + ph) * 40;
    const ey = cy + 160 + i * 190;
    ctx.moveTo(sx, sy + 40);
    ctx.bezierCurveTo(sx - 220, sy - 80 + Math.sin(t + ph) * 60, ex + 200 * reach, ey + 120, ex, ey);
    ctx.stroke();
    ctx.restore();
  }

  // 飘落纸屑
  for (let i = 0; i < 9; i++) {
    const p = inv(0.5 + rnd(i) * 0.7, 3.0, t);
    if (p <= 0 || p >= 1) continue;
    const px = dx + 20 + rnd(i * 3.3) * 90 - p * (120 + rnd(i) * 90);
    const py = cy + 160 + p * (520 + rnd(i * 5.1) * 420);
    ctx.save();
    ctx.globalAlpha = (1 - p) * 0.85;
    ctx.translate(px, py);
    ctx.rotate(p * 6 * (rnd(i) > 0.5 ? 1 : -1));
    ctx.fillStyle = '#efe3c8';
    ctx.fillRect(-13, -17, 26, 34);
    ctx.restore();
  }
}

// ============ 2. 循环工作 ============
function scene2(ctx, t) {
  nightBg(ctx);
  glow(ctx, 540, 300, 760, '#2b4c70', 0.22);

  // 墙上的巨大时钟
  const kx = 540, ky = 360, kr = 208;
  ctx.save();
  ctx.beginPath(); ctx.arc(kx, ky, kr, 0, Math.PI * 2);
  ctx.fillStyle = '#0d1622'; ctx.fill();
  ctx.strokeStyle = 'rgba(230,220,200,0.22)';
  ctx.lineWidth = 5; ctx.stroke();
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2;
    const big = i % 5 === 0;
    ctx.strokeStyle = big ? 'rgba(240,230,210,0.55)' : 'rgba(240,230,210,0.20)';
    ctx.lineWidth = big ? 5 : 2;
    ctx.beginPath();
    ctx.moveTo(kx + Math.cos(a) * kr * (big ? 0.80 : 0.88), ky + Math.sin(a) * kr * (big ? 0.80 : 0.88));
    ctx.lineTo(kx + Math.cos(a) * kr * 0.94, ky + Math.sin(a) * kr * 0.94);
    ctx.stroke();
  }
  // 疯狂旋转的指针
  const spin = t * 9.5;
  ctx.strokeStyle = PAL.ivory;
  ctx.lineCap = 'round';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(kx, ky);
  ctx.lineTo(kx + Math.cos(spin - Math.PI / 2) * kr * 0.5, ky + Math.sin(spin - Math.PI / 2) * kr * 0.5);
  ctx.stroke();
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(kx, ky);
  ctx.lineTo(kx + Math.cos(spin * 0.16 - Math.PI / 2) * kr * 0.72, ky + Math.sin(spin * 0.16 - Math.PI / 2) * kr * 0.72);
  ctx.stroke();
  ctx.beginPath(); ctx.arc(kx, ky, 10, 0, Math.PI * 2); ctx.fillStyle = PAL.amber; ctx.fill();
  ctx.restore();

  // 飘过的星期标签
  for (let i = 0; i < 7; i++) {
    const p = ((t * 0.24 + i / 7) % 1);
    const y = 1520 - p * 1150;
    ctx.save();
    ctx.globalAlpha = 0.16 * Math.sin(p * Math.PI);
    text(ctx, ['周一', '周二', '周三', '周四', '周五', '周六', '周一'][i], 120 + (i % 3) * 300, y, {
      size: 78, color: PAL.ivory, font: C.SERIF, weight: 'bold'
    });
    ctx.restore();
  }

  // 传送带
  const beltY = 1780;
  ctx.fillStyle = '#101a24';
  ctx.fillRect(0, beltY, W, H - beltY);
  ctx.strokeStyle = 'rgba(240,180,94,0.25)';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(0, beltY); ctx.lineTo(W, beltY); ctx.stroke();
  for (let i = 0; i < 26; i++) {
    const x = ((i * 60 - t * 340) % (W + 120) + W + 120) % (W + 120) - 60;
    ctx.fillStyle = 'rgba(200,210,220,0.10)';
    ctx.fillRect(x, beltY + 12, 34, 10);
  }

  // 人物：原地踏步，手臂摆动
  const step = Math.sin(t * 4.6);
  const bob = Math.abs(step) * 10;
  F.adult(ctx, {
    x: 540, y: 1790 - bob, h: 810,
    stride: step * 0.95,
    arms: [0.22 + step * 0.30, 0.42 + step * 0.18],
    armLen: [1, 1.05],
    scarf: PAL.red,
    face: step > 0 ? 'sad' : 'open',
    parts: { body: '#cfd8dc', arm: '#cfd8dc', leg: '#8fa0ad', head: PAL.ivory, hair: '#241d18' }
  });

  // 飞来飞去的纸
  for (let i = 0; i < 7; i++) {
    const p = ((t * 0.42 + i / 7) % 1);
    const x = lerp(-80, W + 80, p);
    const y = 560 + Math.sin(p * 6 + i) * 180 + i * 40;
    ctx.save();
    ctx.globalAlpha = 0.55 * Math.sin(p * Math.PI);
    ctx.translate(x, y);
    ctx.rotate(Math.sin(p * 9 + i) * 0.6);
    ctx.fillStyle = '#efe6d2';
    ctx.fillRect(-22, -28, 44, 56);
    ctx.fillStyle = 'rgba(60,60,60,0.35)';
    for (let l = 0; l < 3; l++) ctx.fillRect(-14, -16 + l * 12, 28, 4);
    ctx.restore();
  }
}

// ============ 3. 午夜街道 ============
function scene3(ctx, t) {
  // 天空
  ctx.fillStyle = vgrad(ctx, 0, 0, W, H, [[0, '#050b16'], [0.45, '#0b1728'], [1, '#070c14']]);
  ctx.fillRect(0, 0, W, H);
  glow(ctx, 880, 560, 520, '#e0a34e', 0.30);
  glow(ctx, 200, 300, 420, '#2f4f74', 0.20);

  // 月亮被云遮
  ctx.save();
  ctx.globalAlpha = 0.5;
  ctx.beginPath(); ctx.arc(210, 280, 92, 0, Math.PI * 2);
  ctx.fillStyle = '#dfe7f0'; ctx.fill();
  ctx.restore();
  C.cloud(ctx, 300, 340, 90, '#0d1826');
  C.cloud(ctx, 120, 430, 70, '#0b1522');

  // 远景楼
  for (let i = 0; i < 6; i++) {
    const bx = 40 + i * 180;
    const bh = 460 + rnd(i * 3.1) * 360;
    ctx.fillStyle = i % 2 ? '#0c1624' : '#0a1320';
    ctx.fillRect(bx, 760 - bh + 300, 150, bh);
    for (let wy = 0; wy < 6; wy++) {
      for (let wx = 0; wx < 2; wx++) {
        if (rnd(i * 13 + wy * 3 + wx) > 0.72) {
          ctx.fillStyle = 'rgba(240,190,110,0.28)';
          ctx.fillRect(bx + 26 + wx * 52, 780 - bh + 300 + wy * 62, 30, 36);
        }
      }
    }
  }

  // 街道地面
  ctx.fillStyle = vgrad(ctx, 0, 1180, W, H - 1180, [[0, '#0a1220'], [1, '#05080f']]);
  ctx.fillRect(0, 1180, W, H - 1180);
  ctx.strokeStyle = 'rgba(150,170,200,0.10)';
  ctx.lineWidth = 3;
  for (let i = 1; i < 6; i++) {
    const y = 1180 + Math.pow(i / 6, 1.8) * 740;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
  }

  // 店内暖门（右侧）
  const doorX = 700, doorW = 300, doorY = 900, doorH = 760;
  ctx.save();
  ctx.fillStyle = vgrad(ctx, doorX, doorY, doorW, doorH, [[0, '#ffcf86'], [0.6, '#eaa24f'], [1, '#8a5620']]);
  ctx.fillRect(doorX, doorY, doorW, doorH);
  // 门框
  ctx.strokeStyle = '#2a1b0f';
  ctx.lineWidth = 18;
  ctx.strokeRect(doorX, doorY, doorW, doorH);
  // 室内剪影：货架
  ctx.fillStyle = 'rgba(60,32,10,0.5)';
  ctx.fillRect(doorX + 30, doorY + doorH * 0.55, doorW - 60, 12);
  ctx.fillRect(doorX + 60, doorY + doorH * 0.40, 46, doorH * 0.15);
  ctx.fillRect(doorX + 180, doorY + doorH * 0.32, 60, doorH * 0.23);
  ctx.restore();

  // 门口光池
  ctx.save();
  ctx.fillStyle = rgrad(ctx, doorX + doorW / 2, 1800, 20, 460, [[0, '#ffc370', 0.35], [1, '#ffc370', 0]]);
  ctx.beginPath();
  ctx.ellipse(doorX + doorW / 2, 1800, 460, 130, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 招牌
  F.shopSign(ctx, { x: doorX + doorW / 2, y: 790, w: 400, h: 104, alpha: 0.96 });

  // 路灯光柱
  ctx.save();
  ctx.fillStyle = 'rgba(255,214,150,0.07)';
  ctx.beginPath();
  ctx.moveTo(120, 640); ctx.lineTo(260, 640); ctx.lineTo(420, 1810); ctx.lineTo(-40, 1810);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#1a2230';
  ctx.fillRect(180, 620, 12, 640);
  ctx.beginPath(); ctx.ellipse(186, 610, 78, 26, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#e8b76a'; ctx.fill();
  glow(ctx, 186, 610, 200, PAL.amber, 0.55);
  ctx.restore();

  // 水洼与倒影
  for (let i = 0; i < 6; i++) {
    const px = 120 + rnd(i * 4.4) * 860;
    const py = 1520 + rnd(i * 2.2) * 320;
    ctx.save();
    ctx.globalAlpha = 0.20;
    ctx.fillStyle = i % 2 ? '#b98a4a' : '#2c4767';
    ctx.beginPath();
    ctx.ellipse(px, py, 90 + rnd(i) * 70, 16 + rnd(i * 3) * 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 行人
  const walk = smooth(inv(0.2, 4.2, t));
  const px = lerp(150, 760, walk);
  const step = Math.sin(t * 5.2);
  F.adult(ctx, {
    x: px, y: 1780, h: 720,
    stride: walk < 0.99 ? step * 0.9 : 0,
    arms: [0.24, 0.40],
    scarf: PAL.amber,
    face: 'sad',
    flip: true,
    parts: { body: '#d7cfc0', arm: '#d7cfc0', leg: '#9a8d78', head: PAL.ivory, hair: '#2a2118' },
    alpha: 0.98
  });

  // 伞
  ctx.save();
  ctx.strokeStyle = '#d9cbb4';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(px + 26, 1280);
  ctx.lineTo(px + 26, 1080);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(px + 26, 1110, 150, Math.PI, 0);
  ctx.fillStyle = 'rgba(38,52,70,0.96)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(240,225,200,0.35)';
  ctx.lineWidth = 4;
  ctx.stroke();
  for (let i = 0; i < 4; i++) {
    const a = Math.PI + (i + 1) * Math.PI / 5;
    ctx.beginPath();
    ctx.moveTo(px + 26 + Math.cos(a) * 150, 1110 + Math.sin(a) * 150);
    ctx.lineTo(px + 26, 1110);
    ctx.stroke();
  }
  ctx.restore();

  C.rain(ctx, t, 110, 0.20);
}

// ============ 4. 店内找表 ============
function scene4(ctx, t) {
  shopBack(ctx, t);
  cam(ctx, t, 60);

  const walk = smooth(inv(0.1, 1.0, t));
  const skX = lerp(760, 700, walk);
  const openD = smooth(inv(1.1, 1.9, t));

  // 抽屉（柜台立面上的）
  ctx.save();
  const dw = 210, dh = 96;
  const dx = 560, dy = COUNTER_Y + 120 - 0;
  fillRR(ctx, dx + openD * 46, dy, dw, dh, 8, '#2b1b0d');
  ctx.strokeStyle = 'rgba(240,190,120,0.35)';
  ctx.lineWidth = 3;
  rr(ctx, dx + openD * 46, dy, dw, dh, 8);
  ctx.stroke();
  // 抽屉内部
  if (openD > 0.02) {
    ctx.globalAlpha = openD;
    ctx.fillStyle = '#120a05';
    ctx.fillRect(dx + 12 + openD * 46, dy + 10, dw - 24, dh - 22);
    ctx.restore();
  } else ctx.restore();

  // 店长
  F.shopkeeper(ctx, skX, 1810, {
    lean: 0.12 - openD * 0.20,
    armPose: {
      l: { a1: lerp(0.3, 1.1, openD), a2: lerp(0.45, 1.5, openD), m1: 1, m2: 1.05 },
      r: { a1: 0.28, a2: 0.44, m1: 1, m2: 1 }
    },
    face: 'smile'
  });

  // 顾客（左侧，全身）
  F.adult(ctx, {
    x: 240, y: 1850, h: 800,
    lean: 0.30 * smooth(inv(0.4, 1.4, t)),
    arms: [0.34, 1.05],
    armLen: [1, 1.15],
    scarf: PAL.amber,
    face: 'sad',
    parts: { body: '#d9d2c4', arm: '#d9d2c4', leg: '#a1937c', head: PAL.ivory, hair: '#2a2118' }
  });

  // 柜台（前景，遮住下半）
  counter(ctx, t);

  // 怀表：从抽屉飞到台面
  const wApp = smooth(inv(1.85, 2.45, t));
  if (wApp > 0.02) {
    const wy = lerp(COUNTER_Y + 130, COUNTER_Y - 48, easeOut(wApp));
    const wx = lerp(660, 730, easeOut(wApp));
    const wr = lerp(26, 56, easeOut(wApp));
    ctx.save();
    ctx.globalAlpha = wApp;
    glow(ctx, wx, wy, wr * 2.6, PAL.amber, 0.5 * wApp);
    F.watch(ctx, { x: wx, y: wy, r: wr, open: 0, chainTo: [wx - 90, wy + 120] });
    ctx.restore();
  }

  // 顾客视线：低头看表（用小高光表示）
  if (wApp > 0.4) glow(ctx, 730, 1420, 220, PAL.amber, 0.22 * wApp);
}

// ============ 5. 怀表 → 太阳 ============
function scene5(ctx, t) {
  // 背景从夜蓝升温到暖橙
  const warm = smooth(inv(2.6, 5.6, t));
  ctx.fillStyle = vgrad(ctx, 0, 0, W, H, [
    [0, `rgba(${lerp(6, 58, warm) | 0},${lerp(10, 28, warm) | 0},${lerp(20, 30, warm) | 0},1)`],
    [0.6, `rgba(${lerp(14, 150, warm) | 0},${lerp(26, 80, warm) | 0},${lerp(42, 52, warm) | 0},1)`],
    [1, `rgba(${lerp(6, 92, warm) | 0},${lerp(10, 44, warm) | 0},${lerp(16, 30, warm) | 0},1)`]
  ]);
  ctx.fillRect(0, 0, W, H);

  // 左侧小日历（呼应）
  F.calendar(ctx, { x: -60, y: 1080, w: 300, h: 400, missing: 0.92, alpha: 0.75 * (1 - warm * 0.6) });

  // 台面
  ctx.fillStyle = vgrad(ctx, 0, 1330, W, H - 1330, [[0, 'rgba(40,26,14,0.9)'], [1, 'rgba(12,8,4,0.95)']]);
  ctx.fillRect(0, 1330, W, H - 1330);
  ctx.strokeStyle = 'rgba(255,210,150,0.30)';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(0, 1332); ctx.lineTo(W, 1332); ctx.stroke();

  const open = smooth(inv(0.5, 2.6, t));
  const morph = smooth(inv(3.7, 5.9, t));

  const wx = lerp(560, 760, morph);
  const wy = lerp(1010, 560, morph);
  const wr = lerp(120, 232, morph);

  // 光线爆发
  if (open > 0.05) {
    ctx.save();
    ctx.translate(wx, wy);
    ctx.rotate(t * 0.4);
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      const l = wr * (1.6 + 1.6 * open * (0.6 + 0.4 * Math.sin(t * 3 + i)));
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a - 0.02) * l, Math.sin(a - 0.02) * l);
      ctx.lineTo(Math.cos(a + 0.02) * l, Math.sin(a + 0.02) * l);
      ctx.closePath();
      ctx.fillStyle = rgb(PAL.amberHot, 0.18 * open * (1 - morph * 0.5));
      ctx.fill();
    }
    ctx.restore();
  }

  glow(ctx, wx, wy, wr * 3.4, PAL.amber, 0.55 * (0.4 + open * 0.6));

  if (morph > 0.02) sunShape(ctx, wx, wy, wr, t, morph);
  if (morph < 0.98) {
    F.watch(ctx, {
      x: wx, y: wy, r: wr,
      open,
      lidA: clamp(1 - morph * 1.8),
      alpha: clamp(1 - morph * 1.1),
      chainTo: [wx - 260, wy + 300]
    });
  }

  // 漂浮尘埃 → 光点
  for (let i = 0; i < 26; i++) {
    const px = rnd(i * 3.7) * W;
    const py = rnd(i * 5.9) * 1300;
    const tw = 0.35 + 0.65 * Math.sin(t * 2.2 + i * 1.3);
    ctx.save();
    ctx.globalAlpha = 0.35 * tw * (0.3 + open * 0.7);
    ctx.fillStyle = PAL.amberHot;
    ctx.beginPath(); ctx.arc(px, py - t * 14, 2.6 + rnd(i) * 3, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

// ============ 6. 童年 ============
function scene6(ctx, t) {
  // 黄昏天空
  ctx.fillStyle = vgrad(ctx, 0, 0, W, 1300, [[0, '#3b2c63'], [0.35, '#8b4a58'], [0.68, '#e08a4e'], [1, '#f7c078']]);
  ctx.fillRect(0, 0, W, 1300);
  sunShape(ctx, 760, 620, 210, t * 0.6, 1);

  C.cloud(ctx, 210, 380, 78, 'rgba(255,214,180,0.30)');
  C.cloud(ctx, 900, 300, 64, 'rgba(255,206,170,0.24)');
  C.cloud(ctx, 560, 220, 52, 'rgba(255,226,196,0.18)');
  C.cloud(ctx, 330, 620, 60, 'rgba(255,196,150,0.18)');

  // 远山
  ctx.fillStyle = '#4a3a54';
  ctx.beginPath();
  ctx.moveTo(0, 1080);
  ctx.quadraticCurveTo(220, 940, 460, 1050);
  ctx.quadraticCurveTo(700, 1140, 1080, 1000);
  ctx.lineTo(1080, 1300); ctx.lineTo(0, 1300);
  ctx.closePath();
  ctx.fill();

  // 草地
  ctx.fillStyle = vgrad(ctx, 0, 1180, W, H - 1180, [[0, '#6d7a3c'], [0.45, '#4e5a2c'], [1, '#2a3118']]);
  ctx.fillRect(0, 1180, W, H - 1180);

  // 草叶
  for (let i = 0; i < 64; i++) {
    const gx = rnd(i * 2.9) * (W + 60) - 30;
    const depth = rnd(i * 4.3);
    const gy = 1200 + depth * 690;
    const s = 0.35 + depth * 1.1;
    const sway = Math.sin(t * 1.2 + i * 0.7) * 5 * s;
    ctx.save();
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(168,186,96,0.75)' : 'rgba(96,116,52,0.85)';
    ctx.lineWidth = 3.5 * s;
    ctx.lineCap = 'round';
    for (let b = -1; b <= 1; b++) {
      ctx.beginPath();
      ctx.moveTo(gx + b * 5 * s, gy);
      ctx.quadraticCurveTo(gx + b * 12 * s + sway, gy - 40 * s, gx + b * 16 * s + sway * 1.6, gy - 78 * s);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 萤火虫
  for (let i = 0; i < 16; i++) {
    const px = 80 + rnd(i * 6.1) * 920 + Math.sin(t * 0.8 + i) * 40;
    const py = 1000 + rnd(i * 3.3) * 620 + Math.cos(t * 0.7 + i * 1.3) * 30;
    const tw = 0.4 + 0.6 * Math.sin(t * 2.6 + i * 1.9);
    ctx.save();
    ctx.globalAlpha = 0.5 * tw;
    glow(ctx, px, py, 26, '#ffe9a8', 0.9);
    ctx.restore();
  }

  const toLie = smooth(inv(2.35, 3.35, t));
  const standA = 1 - smooth(inv(2.35, 2.85, t));
  const lieA = smooth(inv(2.85, 3.55, t));

  // 站立
  if (standA > 0.01) {
    F.child(ctx, {
      x: 560, y: 1600, h: 430,
      alpha: standA,
      arms: [0.30, 1.15],
      scarf: '#e9d2a0',
      face: 'smile',
      parts: { body: '#f2dfbe', arm: '#f2dfbe', leg: '#e2c9a2', head: '#ffe3c2', hair: '#3a2a1c' }
    });
  }
  // 躺下（同一人物旋转）
  if (lieA > 0.01) {
    ctx.save();
    ctx.globalAlpha = lieA;
    ctx.translate(620, 1620);
    ctx.rotate(-1.42);
    F.child(ctx, {
      x: 0, y: 0, h: 430,
      arms: [0.55, 0.2],
      face: 'sleep',
      scarf: '#e9d2a0',
      hair: null,
      parts: { body: '#f2dfbe', arm: '#f2dfbe', leg: '#e2c9a2', head: '#ffe3c2' }
    });
    ctx.restore();
  }

  // 飘浮的草籽
  for (let i = 0; i < 10; i++) {
    const px = ((rnd(i * 8.2) * W + t * 24) % W);
    const py = 700 + rnd(i * 2.4) * 700 - ((t * 18) % 260);
    ctx.save();
    ctx.globalAlpha = 0.32;
    ctx.fillStyle = '#fff0c8';
    ctx.beginPath(); ctx.arc(px, py, 3, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

// ============ 7. 拒收钱 ============
function scene7(ctx, t) {
  shopBack(ctx, t, { lamp: 1 });
  cam(ctx, t, 40);

  const up = smooth(inv(0.5, 1.4, t));
  const push = smooth(inv(2.0, 2.9, t));
  const reject = smooth(inv(2.4, 3.2, t));

  // 店长靠近
  const near = smooth(inv(0.2, 1.2, t));
  const skX = lerp(820, 720, near);

  F.shopkeeper(ctx, skX, 1810, {
    lean: 0.06 + reject * 0.06,
    armPose: {
      l: { a1: lerp(0.3, 1.05, up) - push * 0.10, a2: lerp(0.4, 1.55, up), m1: 1, m2: 1.05 },
      r: { a1: 0.3 + Math.sin(t * 9) * 0.18 * reject, a2: 0.55 + Math.sin(t * 9 + 1) * 0.3 * reject, m1: 1, m2: 1 }
    },
    face: 'smile'
  });

  // 顾客
  F.adult(ctx, {
    x: 230, y: 1850, h: 800,
    lean: 0.26,
    arms: [0.34, 1.0],
    armLen: [1, 1.2],
    scarf: PAL.amber,
    face: 'sad',
    parts: { body: '#d9d2c4', arm: '#d9d2c4', leg: '#a1937c', head: PAL.ivory, hair: '#2a2118' }
  });

  counter(ctx, t);

  // 钱包
  const wx = lerp(300, 640, up) - push * 150;
  const wy = lerp(1500, 1432, up) - push * 26;
  F.wallet(ctx, { x: wx, y: wy, w: 250, h: 158, open: up * 0.8 });

  // 怀表滑向顾客
  const ws = smooth(inv(3.4, 4.6, t));
  if (ws > 0.02) {
    const px = lerp(860, 470, ws);
    const py = COUNTER_Y - 44;
    F.watch(ctx, { x: px, y: py, r: 46, open: 0, chainTo: [px - 70, py + 110] });
    glow(ctx, px, py, 140, PAL.amber, 0.3 * ws);
  }
}

// ============ 8. 星期天归还 ============
function scene8(ctx, t) {
  nightBg(ctx, true);
  glow(ctx, 540, 1000, 820, '#c98b3f', 0.14);

  const cw = 520, ch = 660, cx = 540, cy = 1210;
  const left = cx - cw / 2, top = cy - ch / 2;

  // 光带飞入
  const fly = smooth(inv(0.35, 1.75, t));
  const fill = smooth(inv(1.55, 2.75, t));
  const missing = clamp(1 - fill * 0.94 - (1 - fly) * 0.0);

  F.calendar(ctx, {
    x: left, y: top, w: cw, h: ch,
    missing: Math.max(0.08, missing),
    fill,
    highlight: 0.55 + fill * 0.45
  });

  const gapX = left + cw * (6.5 / 7);
  if (fly > 0.01 && fly < 1.01) {
    const sx = left - 40, sy = top + ch + 90;
    const px = lerp(sx, gapX, easeInOut(fly));
    const py = lerp(sy, cy, easeInOut(fly));
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(fly * 2.2);
    glow(ctx, 0, 0, 150, PAL.amberHot, 0.85);
    fillRR(ctx, -46, -70, 92, 140, 8, '#f6ecd6');
    ctx.strokeStyle = rgb(PAL.amber, 0.9);
    ctx.lineWidth = 4;
    ctx.strokeRect(-46, -70, 92, 140);
    text(ctx, '日', 0, 0, { size: 62, color: PAL.red, font: C.SERIF, weight: 'bold' });
    ctx.restore();
  }

  // 补回时的星屑
  if (fill > 0.05 && fill < 1) {
    for (let i = 0; i < 18; i++) {
      const a = rnd(i * 4.7) * Math.PI * 2;
      const rr2 = 40 + rnd(i * 2.1) * 260;
      const px = gapX + Math.cos(a) * rr2 * fill;
      const py = cy + Math.sin(a) * rr2 * fill;
      ctx.save();
      ctx.globalAlpha = (1 - fill) * 0.9;
      ctx.fillStyle = PAL.amberHot;
      ctx.beginPath(); ctx.arc(px, py, 3 + rnd(i) * 4, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }

  // 完成后的光晕
  if (fill > 0.6) {
    const k = smooth(inv(0.6, 1, fill));
    ctx.save();
    ctx.globalAlpha = k * (0.7 + 0.3 * Math.sin(t * 3));
    glow(ctx, gapX, cy, 300, PAL.amberHot, 0.5 * k);
    ctx.restore();
  }
}

// ============ 9. 账本盖章 ============
function scene9(ctx, t) {
  nightBg(ctx);
  glow(ctx, 540, 620, 900, '#c98b3f', 0.16);

  // 桌面
  ctx.fillStyle = vgrad(ctx, 0, 1500, W, H - 1500, [[0, '#1b1410'], [1, '#0a0705']]);
  ctx.fillRect(0, 1500, W, H - 1500);

  const rows = 1 + t * 2.4;
  const st = smooth(inv(1.2, 1.62, t));
  const stampS = lerp(1.9, 1, backOutS(st));

  F.ledger(ctx, {
    x: 540, y: 960, w: 900, h: 1380,
    rows,
    stampA: st,
    stampS
  });

  // 台灯光
  ctx.save();
  ctx.fillStyle = rgrad(ctx, 900, 120, 0, 900, [[0, '#ffd79a', 0.18], [1, '#ffd79a', 0]]);
  ctx.fillRect(0, 0, W, 1500);
  ctx.restore();

  if (st > 0.9) {
    glow(ctx, 540, 1112, 260 + 60 * Math.sin(t * 4), PAL.amber, 0.22);
  }
}

function backOutS(t) {
  const c = 1.70158;
  return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2);
}

module.exports = {
  scene1, scene2, scene3, scene4, scene5, scene6, scene7, scene8, scene9,
  sun: sunShape, cam
};
