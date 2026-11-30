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
    glow(ctx, 560, 400, 120, PAL.amber, 0.55);
    // 光锥
    const cone = ctx.createLinearGradient(0, 390, 0, 1460);
    cone.addColorStop(0, 'rgba(255,205,135,0.20)');
    cone.addColorStop(1, 'rgba(255,205,135,0)');
    ctx.fillStyle = cone;
    ctx.beginPath();
    ctx.moveTo(492, 396);
    ctx.lineTo(628, 396);
    ctx.lineTo(840, 1470);
    ctx.lineTo(280, 1470);
    ctx.closePath();
    ctx.fill();
    // 光池
    ctx.fillStyle = rgrad(ctx, 560, 1300, 40, 700, [[0, '#ffca7a', 0.16], [1, '#ffca7a', 0]]);
    ctx.fillRect(0, 600, W, 900);
    ctx.restore();
  }
}

function counter(ctx, t) {
  const cw = W - COUNTER_X + 60;

  // 台面
  ctx.fillStyle = vgrad(ctx, 0, COUNTER_Y - 26, W, 44, [[0, '#a9793f'], [0.25, '#c99a5c'], [1, '#6d4522']]);
  ctx.fillRect(COUNTER_X - 30, COUNTER_Y - 26, cw, 44);
  ctx.fillStyle = 'rgba(255,226,170,0.55)';
  ctx.fillRect(COUNTER_X - 30, COUNTER_Y - 26, cw, 4);
  // 台面前沿铜条
  ctx.fillStyle = vgrad(ctx, 0, COUNTER_Y + 12, W, 10, [[0, '#d8ad63'], [1, '#8d6428']]);
  ctx.fillRect(COUNTER_X - 30, COUNTER_Y + 12, cw, 10);

  // 柜台立面
  ctx.fillStyle = vgrad(ctx, 0, COUNTER_Y + 18, W, H - COUNTER_Y, [[0, '#4a3018'], [0.4, '#3c2612'], [1, '#22160b']]);
  ctx.fillRect(COUNTER_X - 30, COUNTER_Y + 18, cw, H - COUNTER_Y - 18);

  // 木纹
  ctx.save();
  ctx.strokeStyle = 'rgba(0,0,0,0.16)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 7; i++) {
    const y = COUNTER_Y + 40 + i * 58;
    ctx.beginPath();
    ctx.moveTo(COUNTER_X - 20, y);
    ctx.bezierCurveTo(COUNTER_X + 220, y - 7, COUNTER_X + 460, y + 8, W, y - 3);
    ctx.stroke();
  }
  ctx.restore();

  // 面板 + 铜把手
  for (let i = 0; i < 3; i++) {
    const px = COUNTER_X + 96 + i * 192;
    fillRR(ctx, px, COUNTER_Y + 78, 164, 256, 10, '#452c15');
    ctx.save();
    ctx.strokeStyle = 'rgba(0,0,0,0.45)';
    ctx.lineWidth = 3;
    rr(ctx, px, COUNTER_Y + 78, 164, 256, 10);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,206,140,0.16)';
    ctx.lineWidth = 2;
    rr(ctx, px + 5, COUNTER_Y + 83, 154, 246, 8);
    ctx.stroke();
    // 铜把手
    const hx = px + 82, hy = COUNTER_Y + 118;
    ctx.fillStyle = vgrad(ctx, 0, hy, 0, 34, [[0, '#e5bf78'], [1, '#8a6026']]);
    fillRR(ctx, hx - 34, hy, 68, 16, 8, '#c99a4e');
    ctx.fillStyle = 'rgba(255,240,205,0.55)';
    ctx.fillRect(hx - 26, hy + 3, 52, 3);
    ctx.beginPath();
    ctx.arc(hx - 30, hy + 8, 5, 0, Math.PI * 2);
    ctx.arc(hx + 30, hy + 8, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#6c4a1e';
    ctx.fill();
    ctx.restore();
  }

  // 台面下阴影
  ctx.fillStyle = vgrad(ctx, 0, COUNTER_Y + 18, W, 90, [[0, 'rgba(0,0,0,0.55)'], [1, 'rgba(0,0,0,0)']]);
  ctx.fillRect(COUNTER_X - 30, COUNTER_Y + 18, cw, 90);
  // 侧边厚度
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(COUNTER_X - 30, COUNTER_Y + 18, 14, H - COUNTER_Y - 18);
}

// 墙面质感：壁纸竖纹 + 踢脚线
function wallTexture(ctx, y1 = 1500) {
  ctx.save();
  for (let x = 0; x < W; x += 54) {
    ctx.fillStyle = (x / 54) % 2 === 0 ? 'rgba(255,255,255,0.016)' : 'rgba(0,0,0,0.040)';
    ctx.fillRect(x, 0, 27, y1);
  }
  ctx.fillStyle = '#19242f';
  ctx.fillRect(0, y1 - 8, W, 26);
  ctx.fillStyle = 'rgba(255,210,150,0.12)';
  ctx.fillRect(0, y1 - 8, W, 3);
  ctx.restore();
}

// ============ 1. 日历被吞噬 ============
function scene1(ctx, t) {
  nightBg(ctx);
  wallTexture(ctx, 1500);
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
    missing: prog * 0.98
  });

  // 从右侧涌来的黑暗
  const dx = cx + cw * (6 / 7);
  const gx = lerp(cx + cw, dx, prog * 0.98);
  ctx.save();
  const g2 = ctx.createLinearGradient(gx - 90, 0, gx + 220, 0);
  g2.addColorStop(0, 'rgba(2,4,8,0)');
  g2.addColorStop(0.5, 'rgba(2,4,8,0.94)');
  g2.addColorStop(1, 'rgba(2,4,8,1)');
  ctx.fillStyle = g2;
  ctx.fillRect(gx - 90, 0, W - gx + 100, H);
  ctx.restore();

  // 几缕吞没的烟
  for (let i = 0; i < 3; i++) {
    ctx.save();
    ctx.globalAlpha = 0.5 * prog;
    ctx.strokeStyle = '#03060b';
    ctx.lineWidth = 13 - i * 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    const y0 = cy + 150 + i * 250;
    ctx.moveTo(W + 40, y0 + 90);
    ctx.bezierCurveTo(
      W - 250, y0 - Math.sin(t * 1.5 + i) * 110,
      gx + 270, y0 + Math.sin(t * 1.1 + i * 2.1) * 90,
      gx + 26 + i * 12, y0 - 80
    );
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
  glow(ctx, 540, 300, 760, '#2b4c70', 0.20);

  // 天花板的冷光（不画灯管，避免与角标打架）
  ctx.save();
  ctx.fillStyle = vgrad(ctx, 0, 0, W, 520, [[0, 'rgba(150,190,225,0.10)'], [1, 'rgba(150,190,225,0)']]);
  ctx.fillRect(0, 0, W, 520);
  // 隔断缝
  ctx.strokeStyle = 'rgba(0,0,0,0.22)';
  ctx.lineWidth = 3;
  [352, 1024].forEach((sx) => {
    ctx.beginPath(); ctx.moveTo(sx, 0); ctx.lineTo(sx, 1500); ctx.stroke();
  });
  ctx.restore();

  // 左侧软木板：钉着的单据
  ctx.save();
  const pb = { x: 40, y: 620, w: 258, h: 402 };
  fillRR(ctx, pb.x, pb.y, pb.w, pb.h, 8, '#5c4630');
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 4;
  rr(ctx, pb.x + 6, pb.y + 6, pb.w - 12, pb.h - 12, 6);
  ctx.stroke();
  for (let i = 0; i < 3; i++) {
    ctx.save();
    ctx.translate(pb.x + 56 + (i % 2) * 96, pb.y + 70 + i * 118);
    ctx.rotate((rnd(i * 5.1) - 0.5) * 0.16);
    ctx.fillStyle = '#e9dfc8';
    ctx.fillRect(-46, -56, 92, 112);
    ctx.fillStyle = 'rgba(60,60,60,0.30)';
    for (let l = 0; l < 5; l++) ctx.fillRect(-34, -38 + l * 17, 68 - (l % 2) * 20, 5);
    ctx.fillStyle = PAL.red;
    ctx.beginPath(); ctx.arc(0, -50, 6, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  // 右侧窗：城市夜景
  ctx.save();
  const wn = { x: 690, y: 220, w: 330, h: 440 };
  ctx.fillStyle = '#081321';
  ctx.fillRect(wn.x, wn.y, wn.w, wn.h);
  for (let i = 0; i < 5; i++) {
    const bx = wn.x + 6 + i * 66;
    const bh = 130 + rnd(i * 7.3) * 190;
    ctx.fillStyle = i % 2 ? '#122033' : '#0d1929';
    ctx.fillRect(bx, wn.y + wn.h - bh, 56, bh);
    for (let j = 0; j < 7; j++) {
      if (rnd(i * 13 + j * 3.7) > 0.55) {
        ctx.fillStyle = 'rgba(240,190,110,0.34)';
        ctx.fillRect(bx + 10 + (j % 2) * 26, wn.y + wn.h - bh + 16 + j * 26, 15, 15);
      }
    }
  }
  glow(ctx, wn.x + wn.w - 66, wn.y + 74, 96, '#cfe0f2', 0.20);
  ctx.beginPath(); ctx.arc(wn.x + wn.w - 66, wn.y + 74, 24, 0, Math.PI * 2);
  ctx.fillStyle = '#e2eaf4'; ctx.fill();
  ctx.fillStyle = 'rgba(150,190,230,0.05)';
  ctx.fillRect(wn.x, wn.y, wn.w, wn.h);
  ctx.strokeStyle = '#27323f';
  ctx.lineWidth = 16;
  ctx.strokeRect(wn.x - 8, wn.y - 8, wn.w + 16, wn.h + 16);
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(wn.x + wn.w / 2, wn.y); ctx.lineTo(wn.x + wn.w / 2, wn.y + wn.h);
  ctx.moveTo(wn.x, wn.y + wn.h * 0.52); ctx.lineTo(wn.x + wn.w, wn.y + wn.h * 0.52);
  ctx.stroke();
  ctx.restore();

  // 墙上的巨大时钟
  const kx = 396, ky = 352, kr = 192;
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
    const y = 1630 - p * 720;
    ctx.save();
    ctx.globalAlpha = 0.09 * Math.sin(p * Math.PI);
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

  // 月亮（真正的月牙：反向圆挖洞）
  ctx.save();
  glow(ctx, 220, 280, 250, '#cfe0f2', 0.16);
  ctx.beginPath();
  ctx.arc(220, 280, 86, 0, Math.PI * 2);
  ctx.arc(258, 258, 78, 0, Math.PI * 2, true);
  ctx.fillStyle = 'rgba(230,237,246,0.92)';
  ctx.fill('evenodd');
  ctx.restore();
  C.cloud(ctx, 420, 430, 88, '#0d1826');
  C.cloud(ctx, 120, 470, 66, '#0b1522');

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
  // 室内剪影：货架 + 吊灯
  ctx.fillStyle = 'rgba(60,32,10,0.45)';
  ctx.fillRect(doorX + 28, doorY + doorH * 0.54, doorW - 56, 10);
  ctx.fillRect(doorX + 28, doorY + doorH * 0.76, doorW - 56, 10);
  for (let i = 0; i < 3; i++) {
    ctx.fillRect(doorX + 48 + i * 64, doorY + doorH * 0.54 - 32, 26, 32);
    ctx.fillRect(doorX + 44 + i * 64, doorY + doorH * 0.76 - 42, 34, 42);
  }
  ctx.strokeStyle = 'rgba(60,32,10,0.45)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(doorX + doorW / 2, doorY);
  ctx.lineTo(doorX + doorW / 2, doorY + 66);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(doorX + doorW / 2, doorY + 84, 20, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,244,214,0.80)';
  ctx.fill();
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
  ctx.fillStyle = '#232d3d';
  ctx.fillRect(180, 620, 14, 700);
  ctx.fillStyle = 'rgba(255,225,180,0.20)';
  ctx.fillRect(180, 620, 4, 700);
  ctx.beginPath(); ctx.ellipse(187, 606, 82, 24, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#e8b76a'; ctx.fill();
  glow(ctx, 187, 606, 210, PAL.amber, 0.55);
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

  // 湿地面反光（竖直拉长的灯光倒影）
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  [[doorX + doorW / 2, 340, 'rgba(255,186,105,0.17)'], [186, 210, 'rgba(255,214,150,0.12)']].forEach(([sx, wd, colr]) => {
    const g = ctx.createLinearGradient(0, 1440, 0, 1900);
    g.addColorStop(0, colr);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(sx - wd / 2, 1440, wd, 460);
  });
  ctx.restore();

  // 雨滴涟漪
  for (let i = 0; i < 12; i++) {
    const ph = (t * 0.8 + i * 0.37) % 1;
    const rx = 60 + rnd(i * 9.1) * 940;
    const ry = 1480 + rnd(i * 4.3) * 380;
    ctx.save();
    ctx.globalAlpha = (1 - ph) * 0.18;
    ctx.strokeStyle = '#bcd3ea';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(rx, ry, 6 + ph * 46, 2 + ph * 13, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 地面雾
  ctx.save();
  ctx.fillStyle = vgrad(ctx, 0, 1330, W, 460, [[0, 'rgba(130,160,190,0)'], [0.55, 'rgba(130,160,190,0.07)'], [1, 'rgba(130,160,190,0)']]);
  ctx.fillRect(0, 1330, W, 460);
  ctx.restore();

  // 行人
  const walk = smooth(inv(0.2, 4.2, t));
  const px = lerp(150, 740, walk);
  const step = Math.sin(t * 5.2);
  shadow(ctx, px, 1812, 150, 26, 0.50);
  F.adult(ctx, {
    x: px, y: 1780, h: 720,
    stride: walk < 0.99 ? step * 0.7 : 0,
    armPose: {
      l: { a1: 0.18, a2: 0.24, m1: 1, m2: 1 },
      r: { a1: 0.30, a2: 1.05, m1: 1, m2: 1.1 }
    },
    scarf: PAL.amber,
    face: 'sad',
    flip: true,
    parts: { body: '#e6ddcc', arm: '#e6ddcc', leg: '#c3b49a', head: PAL.ivory, hair: '#2a2118' },
    alpha: 0.98
  });

  // 伞
  ctx.save();
  const ux = px + 122, uy = 1010, ur = 178;
  ctx.strokeStyle = '#d9cbb4';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(px + 88, 1440);
  ctx.quadraticCurveTo(ux - 16, 1260, ux, uy + 44);
  ctx.stroke();
  // 伞面
  ctx.beginPath();
  ctx.arc(ux, uy + 44, ur, Math.PI, 0);
  ctx.closePath();
  ctx.fillStyle = 'rgba(34,44,60,0.97)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(240,225,200,0.30)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(ux, uy + 44, ur, Math.PI, 0);
  ctx.stroke();
  // 伞骨与伞尖
  ctx.strokeStyle = 'rgba(225,210,186,0.26)';
  ctx.lineWidth = 3;
  for (let i = 1; i <= 4; i++) {
    const a = Math.PI + (i * Math.PI) / 5;
    ctx.beginPath();
    ctx.moveTo(ux, uy + 44);
    ctx.lineTo(ux + Math.cos(a) * ur, uy + 44 + Math.sin(a) * ur);
    ctx.stroke();
  }
  ctx.strokeStyle = '#d9cbb4';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(ux, uy + 44);
  ctx.lineTo(ux, uy - 26);
  ctx.stroke();
  ctx.restore();

  // 前景景深：右下角的垃圾桶（近景剪影，拉开层次）
  ctx.save();
  ctx.fillStyle = '#050a12';
  fillRR(ctx, 946, 1660, 150, 280, 12, '#050a12');
  fillRR(ctx, 936, 1636, 170, 34, 8, '#070d16');
  ctx.fillStyle = 'rgba(255,200,140,0.10)';
  ctx.fillRect(1000, 1700, 6, 200);
  ctx.restore();

  C.rain(ctx, t, 110, 0.20);
}

// 地面
function floor(ctx) {
  ctx.fillStyle = vgrad(ctx, 0, 1470, W, H - 1470, [[0, '#32261a'], [0.5, '#1d1610'], [1, '#0a0705']]);
  ctx.fillRect(0, 1470, W, H - 1470);
  ctx.strokeStyle = 'rgba(0,0,0,0.20)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    const y = 1500 + Math.pow(i / 5, 1.7) * 420;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(COUNTER_X - 10, y); ctx.stroke();
  }
}

function shadow(ctx, x, y, rx, ry, a = 0.5) {
  ctx.save();
  ctx.globalAlpha = a;
  ctx.fillStyle = rgrad(ctx, x, y, 0, rx, [[0, '#000000', 1], [1, '#000000', 0]]);
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// 柜台上的小木箱
function chest(ctx, x, y, w, h, open) {
  ctx.save();
  // 内部
  ctx.fillStyle = '#140b04';
  ctx.fillRect(x + 8, y + 30, w - 16, 34);
  if (open > 0.15) {
    ctx.save();
    ctx.globalAlpha = open;
    ctx.fillStyle = rgrad(ctx, x + w / 2, y + 44, 0, w * 0.55, [[0, '#ffd08a', 0.6], [1, '#ffd08a', 0]]);
    ctx.fillRect(x - 20, y - 30, w + 40, 130);
    ctx.restore();
  }
  // 箱体
  fillRR(ctx, x, y + 26, w, h - 26, 6, '#4a2f16');
  ctx.fillStyle = 'rgba(255,200,130,0.10)';
  ctx.fillRect(x + 6, y + 34, w - 12, 8);
  // 盖子（向后翻开）
  ctx.save();
  ctx.translate(x, y + 32);
  ctx.rotate(-open * 0.95);
  fillRR(ctx, 0, -26, w, 28, 5, '#5b3a1c');
  ctx.strokeStyle = 'rgba(240,190,120,0.32)';
  ctx.lineWidth = 2;
  rr(ctx, 0, -26, w, 28, 5);
  ctx.stroke();
  ctx.fillStyle = PAL.amberDeep;
  ctx.fillRect(w / 2 - 12, 0, 24, 12);
  ctx.restore();
  ctx.restore();
}

// ============ 4. 店内找表 ============
function scene4(ctx, t) {
  shopBack(ctx, t);
  cam(ctx, t, 50);
  floor(ctx);

  const openD = smooth(inv(0.55, 1.60, t));

  // 柜台上的小木箱
  chest(ctx, 560, 1358, 190, 96, openD);

  // 店长（柜台后）：开箱 → 手探入 → 把表放到台面
  const wPut = smooth(inv(1.98, 2.55, t));
  F.shopkeeper(ctx, 812, 1760, {
    lean: 0.10,
    armPose: {
      l: {
        a1: lerp(lerp(0.30, 0.14, openD), 0.06, wPut),
        a2: lerp(lerp(0.44, 0.26, openD), 0.06, wPut),
        m1: 1, m2: 1.05
      },
      r: { a1: 0.26, a2: 0.42, m1: 1, m2: 1 }
    },
    face: 'smile'
  });

  counter(ctx, t);

  // 怀表：握在手里取出，随手下落到台面（接触后才移动）
  const wApp = smooth(inv(1.50, 1.95, t));
  if (wApp > 0.02) {
    const wx = lerp(640, 742, easeOut(wPut));
    const wy = lerp(1382, 1406, easeOut(wPut)) - Math.sin(clamp(wPut) * Math.PI) * 18;
    const wr = lerp(26, 58, easeOut(wPut));
    ctx.save();
    ctx.globalAlpha = wApp;
    glow(ctx, wx, wy, wr * 2.8, PAL.amber, 0.45 * wApp);
    F.watch(ctx, { x: wx, y: wy, r: wr, open: 0, chainTo: [wx - 110, wy + 130] });
    ctx.restore();
  }

  // 顾客（左前方，全身）
  shadow(ctx, 220, 1866, 178, 34, 0.55);
  const leanIn = smooth(inv(0.5, 1.6, t));
  F.adult(ctx, {
    x: 220, y: 1852, h: 770,
    lean: 0.08 + leanIn * 0.14,
    armPose: {
      l: { a1: 0.16, a2: 0.22, m1: 1, m2: 1 },
      r: { a1: 0.48 + leanIn * 0.06, a2: 0.58, m1: 1.05, m2: 1.05 }
    },
    scarf: PAL.amber,
    face: 'sad',
    parts: { body: '#ded7c8', arm: '#ded7c8', leg: '#a99a83', head: PAL.ivory, hair: '#2a2118' }
  });

  if (wApp > 0.3) glow(ctx, 884, 1440, 260, PAL.amber, 0.16 * wApp);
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
  glow(ctx, 560, 900, 780, '#e8a95a', 0.10 + warm * 0.22);

  // 桌面
  const TABLE = 1300;
  ctx.fillStyle = vgrad(ctx, 0, TABLE, W, H - TABLE, [[0, '#3a2717'], [0.35, '#2a1b0f'], [1, '#0c0805']]);
  ctx.fillRect(0, TABLE, W, H - TABLE);
  ctx.strokeStyle = 'rgba(0,0,0,0.22)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 7; i++) {
    const y = TABLE + 40 + i * 62 + i * i * 2;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(300, y - 6, 700, y + 8, W, y - 4);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255,210,150,0.28)';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(0, TABLE + 2); ctx.lineTo(W, TABLE + 2); ctx.stroke();

  // 桌边小物：失物吊牌 / 铜钥匙
  shadow(ctx, 300, 1306, 96, 16, 0.5);
  ctx.save();
  ctx.translate(300, 1238);
  ctx.rotate(-0.12);
  ctx.strokeStyle = '#c9b78f';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(46, 26);
  ctx.quadraticCurveTo(70, 40, 96, 58);
  ctx.stroke();
  fillRR(ctx, -74, -36, 120, 80, 8, '#efe4cd');
  ctx.strokeStyle = 'rgba(90,70,40,0.42)';
  ctx.lineWidth = 2;
  rr(ctx, -74, -36, 120, 80, 8);
  ctx.stroke();
  text(ctx, '001', -14, -10, { size: 26, color: '#5b4630', font: C.SERIF, weight: 'bold' });
  text(ctx, '失物', -14, 18, { size: 17, color: 'rgba(91,70,48,0.78)', font: C.SERIF });
  ctx.restore();

  shadow(ctx, 836, 1300, 88, 14, 0.45);
  ctx.save();
  ctx.translate(836, 1272);
  ctx.rotate(0.22);
  ctx.strokeStyle = '#c8a24a';
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.arc(-48, 0, 20, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(-28, 0); ctx.lineTo(58, 0); ctx.stroke();
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(40, 0); ctx.lineTo(40, 18);
  ctx.moveTo(56, 0); ctx.lineTo(56, 12);
  ctx.stroke();
  ctx.restore();

  // 台面暖光与倒影
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = rgrad(ctx, 560, TABLE + 40, 20, 430, [[0, '#ffcf8a', 0.11], [1, '#ffcf8a', 0]]);
  ctx.fillRect(120, TABLE, 860, 380);
  ctx.restore();

  const open = smooth(inv(0.5, 2.6, t));
  const morph = smooth(inv(3.7, 5.9, t));

  const wx = lerp(560, 748, morph);
  const wy = lerp(1176, 560, morph);
  const wr = lerp(124, 236, morph);

  // 桌面接触阴影
  if (morph < 0.9) {
    shadow(ctx, 560, TABLE + 8, 180 * (1 - morph * 0.6), 26, 0.55 * (1 - morph));
  }

  // 光线爆发（裁到桌面以上）
  if (open > 0.05) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W, TABLE);
    ctx.clip();
    ctx.translate(wx, wy);
    ctx.rotate(t * 0.25);
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2;
      const l = wr * (1.25 + 1.25 * open * (0.6 + 0.4 * Math.sin(t * 2.6 + i)));
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a - 0.012) * l, Math.sin(a - 0.012) * l);
      ctx.lineTo(Math.cos(a + 0.012) * l, Math.sin(a + 0.012) * l);
      ctx.closePath();
      ctx.fillStyle = rgb('#ffd9a3', 0.13 * open * (1 - morph * 0.6));
      ctx.fill();
    }
    ctx.restore();
  }

  glow(ctx, wx, wy, wr * 3.2, PAL.amber, 0.5 * (0.35 + open * 0.65));

  if (morph > 0.02) sunShape(ctx, wx, wy, wr, t, morph);
  if (morph < 0.98) {
    F.watch(ctx, {
      x: wx, y: wy, r: wr,
      open,
      lidA: clamp(1 - morph * 1.8),
      alpha: clamp(1 - morph * 1.1),
      chainTo: [318, 1256]
    });
  }

  // 光尘
  for (let i = 0; i < 26; i++) {
    const px = rnd(i * 3.7) * W;
    const py = rnd(i * 5.9) * 1200;
    const tw = 0.35 + 0.65 * Math.sin(t * 2.2 + i * 1.3);
    ctx.save();
    ctx.globalAlpha = 0.32 * tw * (0.3 + open * 0.7);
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

  C.cloud(ctx, 210, 380, 78, 'rgba(255,228,204,0.42)');
  C.cloud(ctx, 900, 300, 64, 'rgba(255,220,190,0.34)');
  C.cloud(ctx, 560, 220, 52, 'rgba(255,236,212,0.26)');
  C.cloud(ctx, 330, 620, 60, 'rgba(255,212,170,0.24)');

  // 远山
  ctx.fillStyle = '#5b4150';
  ctx.beginPath();
  ctx.moveTo(0, 1080);
  ctx.quadraticCurveTo(220, 940, 460, 1050);
  ctx.quadraticCurveTo(700, 1140, 1080, 1000);
  ctx.lineTo(1080, 1300); ctx.lineTo(0, 1300);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,190,140,0.10)';
  ctx.beginPath();
  ctx.moveTo(0, 1080);
  ctx.quadraticCurveTo(220, 940, 460, 1050);
  ctx.quadraticCurveTo(700, 1140, 1080, 1000);
  ctx.lineTo(1080, 1040);
  ctx.quadraticCurveTo(700, 1180, 460, 1090);
  ctx.quadraticCurveTo(220, 985, 0, 1120);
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

  // —— 长大后与小时候的无声对话 ——
  const kidStand = 1 - smooth(inv(4.20, 4.70, t));
  const kidUp = smooth(inv(2.80, 3.45, t)) * (1 - smooth(inv(4.15, 4.70, t)));
  const lieA = smooth(inv(4.70, 5.40, t));
  const kidWave = smooth(inv(6.10, 6.65, t)) * (1 - smooth(inv(8.35, 8.90, t)));

  // 小时候：站着向太阳伸手
  if (kidStand > 0.01) {
    shadow(ctx, 520, 1450, 105, 17, 0.40 * kidStand);
    const kArm = 2.58 + 0.08 * Math.sin(t * 2.2);
    F.child(ctx, {
      x: 520, y: 1440, h: 430,
      alpha: kidStand,
      armPose: {
        l: { a1: 0.30, a2: 0.46, m1: 1, m2: 1 },
        r: { a1: lerp(0.28, kArm, kidUp), a2: lerp(0.44, kArm + 0.22, kidUp), m1: 1, m2: 1 }
      },
      scarf: PAL.amber,
      face: 'smile',
      parts: { body: '#f2dfbe', arm: '#f2dfbe', leg: '#e2c9a2', head: '#ffe3c2', hair: '#3a2a1c' }
    });
  }
  // 小时候：躺下，随后躺着挥手
  if (lieA > 0.01) {
    const wave = kidWave * (0.34 + 0.30 * Math.sin(t * 3.1));
    shadow(ctx, 790, 1446, 190, 24, 0.30 * lieA);
    ctx.save();
    ctx.globalAlpha = lieA;
    ctx.translate(620, 1380);
    ctx.rotate(-1.42);
    F.child(ctx, {
      x: 0, y: 0, h: 430,
      armPose: {
        l: { a1: 0.12, a2: 0.20, m1: 1, m2: 1 },
        r: { a1: 0.12 + wave, a2: 0.22 + wave * 1.35, m1: 1, m2: 1 }
      },
      face: 'sleep',
      scarf: PAL.amber,
      hair: null,
      parts: { body: '#f2dfbe', arm: '#f2dfbe', leg: '#e2c9a2', head: '#ffe3c2' }
    });
    ctx.restore();
  }

  // 长大后的自己：走进画面 → 一起伸手 → 挥手回应
  const aIn = smooth(inv(1.60, 3.00, t));
  const ax = lerp(1250, 936, easeOut(aIn));
  const aWalk = (1 - aIn) * Math.sin(t * 5.2) * 0.9;
  const aUp = smooth(inv(2.95, 3.60, t)) * (1 - smooth(inv(5.00, 5.55, t)));
  const aWave = smooth(inv(6.25, 6.85, t)) * (1 - smooth(inv(8.45, 9.00, t)));
  shadow(ctx, ax, 1482, 155, 26, 0.42);
  F.adult(ctx, {
    x: ax, y: 1470, h: 700,
    stride: aWalk,
    flip: true,
    armPose: {
      l: {
        a1: lerp(0.28, 2.52, aUp) + aWave * 1.30,
        a2: lerp(0.44, 2.80, aUp) + aWave * (1.55 + 0.35 * Math.sin(t * 3.0)),
        m1: 1, m2: 1
      },
      r: { a1: 0.30, a2: 0.46, m1: 1, m2: 1 }
    },
    scarf: PAL.amber,
    face: 'smile',
    parts: { body: '#ddd3c2', arm: '#ddd3c2', leg: '#b6a68c', head: PAL.ivory, hair: '#2a2118' }
  });

  // 前景草（制造层次）
  for (let i = 0; i < 7; i++) {
    const gx = rnd(i * 9.7) * W;
    const sway = Math.sin(t * 1.4 + i) * 8;
    ctx.save();
    ctx.strokeStyle = 'rgba(52,64,28,0.80)';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    for (let b = -1; b <= 1; b++) {
      ctx.beginPath();
      ctx.moveTo(gx + b * 18, 1935);
      ctx.quadraticCurveTo(gx + b * 28 + sway, 1800, gx + b * 44 + sway * 2, 1700);
      ctx.stroke();
    }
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
  cam(ctx, t, 36);
  floor(ctx);

  const up = smooth(inv(0.30, 1.10, t));                          // 顾客把钱包放上柜台
  const reach = smooth(inv(1.45, 1.98, t));                       // 店长伸手
  const pushK = smooth(inv(2.02, 3.05, t));                       // 手推动钱包
  const lift = smooth(inv(3.05, 3.35, t));                        // 手离开钱包
  const no = smooth(inv(3.35, 3.85, t)) * (1 - smooth(inv(4.05, 4.45, t))); // 摆手
  const give = smooth(inv(4.15, 5.35, t));                        // 递出怀表
  const back = smooth(inv(2.55, 3.30, t));                        // 顾客收回手

  // 店长近侧手臂：伸手 → 推 → 抬手 → 摆手 → 递表（角度连续，避免跳变）
  let a1 = lerp(0.30, 0.16, reach);
  let a2 = lerp(0.42, 0.30, reach);
  a1 = lerp(a1, 0.46, pushK); a2 = lerp(a2, 1.05, pushK);
  a1 = lerp(a1, 0.30, lift); a2 = lerp(a2, 0.42, lift);
  a1 = lerp(a1, 0.32, no); a2 = lerp(a2, 2.55, no);
  a1 = lerp(a1, 1.02, give); a2 = lerp(a2, 0.80, give);

  const shX = 812 - 0.062 * 840;
  const shY = 1760 - 0.77 * 840;
  const ARM = 0.175 * 840;
  const handX = shX - ARM * Math.sin(a1) - ARM * Math.sin(a2);
  const handY = shY + ARM * Math.cos(a1) + ARM * Math.cos(a2);

  F.shopkeeper(ctx, 812, 1760, {
    lean: 0.08 + no * Math.sin(t * 16) * 0.04,
    armPose: {
      l: { a1, a2, m1: 1, m2: 1 },
      r: { a1: 0.30 + give * 0.10, a2: 0.50 + give * 0.12, m1: 1, m2: 1 }
    },
    face: no > 0.35 ? 'sad' : 'smile'
  });

  counter(ctx, t);

  // 钱包：待在台面，直到手真正接触才被推走
  let wx = lerp(330, 522, up);
  if (pushK > 0) wx = lerp(wx, handX - 178, pushK);
  const wy = lerp(1400, 1372, up);
  shadow(ctx, wx + 6, wy + 86, 130, 20, 0.45);
  F.wallet(ctx, { x: wx, y: wy, w: 250, h: 150, open: up * 0.85 });

  // 怀表：握在手里，随手臂一起递到顾客一侧
  if (give > 0.02) {
    const watchX = lerp(892, handX - 20, give);
    const watchY = lerp(1404, handY - 20, give);
    F.watch(ctx, { x: watchX, y: watchY, r: 50, open: 0, chainTo: [watchX - 80, watchY + 120] });
    glow(ctx, watchX, watchY, 150, PAL.amber, 0.24 * give);
  }

  // 顾客（左前，推钱的手）
  shadow(ctx, 240, 1866, 178, 34, 0.55);
  F.adult(ctx, {
    x: 240, y: 1852, h: 770,
    lean: 0.10 + give * 0.03,
    armPose: {
      l: { a1: 0.16, a2: 0.22, m1: 1, m2: 1 },
      r: {
        a1: 0.62 + up * 0.34 - back * 0.30 + give * 0.22,
        a2: 0.66 + up * 0.34 - back * 0.20 + give * 0.10,
        m1: 1.05, m2: 1.05
      }
    },
    scarf: PAL.amber,
    face: t > 5.0 ? 'smile' : 'sad',
    parts: { body: '#ded7c8', arm: '#ded7c8', leg: '#a99a83', head: PAL.ivory, hair: '#2a2118' }
  });
}

// ============ 8. 星期天归还 ============
function scene8(ctx, t) {
  nightBg(ctx, true);
  wallTexture(ctx, 1560);
  glow(ctx, 540, 1000, 820, '#c98b3f', 0.14);

  const cw = 600, ch = 760, cx = 540, cy = 1150;
  const left = cx - cw / 2, top = cy - ch / 2;

  // 桌面 / 环境
  ctx.fillStyle = vgrad(ctx, 0, 1560, W, H - 1560, [[0, '#33251a'], [1, '#0a0705']]);
  ctx.fillRect(0, 1560, W, H - 1560);
  ctx.strokeStyle = 'rgba(255,210,150,0.18)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, 1562); ctx.lineTo(W, 1562); ctx.stroke();

  // 光带飞入
  const fly = smooth(inv(0.35, 1.75, t));
  const fill = smooth(inv(1.55, 2.75, t));
  const missing = clamp(1 - fill * 0.94 - (1 - fly) * 0.0);

  F.calendar(ctx, {
    x: left, y: top, w: cw, h: ch,
    missing: Math.max(0.08, missing),
    fill: fill * 0.65,
    highlight: 0.30 + fill * 0.30
  });

  const gapX = left + cw * (6.5 / 7);
  if (fly > 0.01 && fly < 0.999) {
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

  const rows = 1;
  const st = smooth(inv(1.00, 1.42, t));
  const stampS = lerp(1.9, 1, backOutS(st));
  const zoom = lerp(1.0, 1.30, smooth(inv(0.85, 2.85, t)));

  ctx.save();
  ctx.translate(540, 1108);
  ctx.scale(zoom, zoom);
  ctx.translate(-540, -1108);
  F.ledger(ctx, {
    x: 540, y: 960, w: 900, h: 1380,
    rows,
    stampA: st,
    stampS
  });
  ctx.restore();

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
