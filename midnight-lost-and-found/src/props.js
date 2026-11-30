// props.js — 超现实道具：巨钟、日历、抽屉墙、怀表、登记册、雨与金色粒子
import {
  W, H, clamp, lerp, seg, smooth, easeOut, radial, lin, glow, rrect, text,
  mulberry32, rngList, hash01,
} from './core.js';

const BRASS = '#c9a066';
const BRASS_DIM = '#8a6a3e';
const PAPER = '#efe5d1';
const PAPER_DARK = '#d8cab0';
const INK = '#3b3128';

/* ———————————————————— 月亮 ———————————————————— */
export function drawMoon(ctx, x, y, r, alpha = 1, warm = 0) {
  ctx.save();
  ctx.globalAlpha *= alpha;
  const halo = radial(ctx, x, y, r * 3.6, [
    [0, `rgba(210,226,255,${0.20 + warm * 0.08})`],
    [0.3, 'rgba(170,198,240,0.10)'],
    [1, 'rgba(120,150,210,0)'],
  ]);
  ctx.fillStyle = halo;
  ctx.fillRect(x - r * 3.6, y - r * 3.6, r * 7.2, r * 7.2);
  const body = radial(ctx, x - r * 0.25, y - r * 0.3, r * 1.5, [
    [0, warm ? '#fff4de' : '#f4f1e6'],
    [0.65, warm ? '#f3e4c8' : '#dfe4ea'],
    [1, warm ? '#d9c4a0' : '#b9c4d4'],
  ]);
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = body; ctx.fill();
  // 月面斑驳
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip();
  for (const [dx, dy, rr, al] of [[-0.25, -0.18, 0.24, 0.16], [0.24, 0.08, 0.17, 0.13], [-0.05, 0.35, 0.1, 0.1], [0.1, -0.36, 0.09, 0.09]]) {
    const cx0 = x + dx * r, cy0 = y + dy * r, cr = rr * r;
    const cg = ctx.createRadialGradient(cx0 - cr * 0.3, cy0 - cr * 0.3, 0, cx0, cy0, cr);
    cg.addColorStop(0, `rgba(142,152,176,${al})`);
    cg.addColorStop(0.7, `rgba(150,158,178,${al * 0.7})`);
    cg.addColorStop(1, 'rgba(160,168,186,0)');
    ctx.fillStyle = cg;
    ctx.beginPath(); ctx.arc(cx0, cy0, cr, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  ctx.restore();
}

/* ———————————————————— 巨钟 ———————————————————— */
export function drawClock(ctx, o = {}) {
  const {
    x = 540, y = 800, r = 760, rot = 0, hourA = -1.1, minA = 0.4,
    alpha = 1, numerals = true, ghost = 0, warm = 0, faceA = 0.94, rim = 30,
  } = o;
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y); ctx.rotate(rot);

  // 表盘
  const face = radial(ctx, 0, 0, r, [
    [0, `rgba(16,23,38,${faceA * 0.96})`],
    [0.55, `rgba(11,17,29,${faceA})`],
    [1, `rgba(6,10,18,${faceA})`],
  ]);
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fillStyle = face; ctx.fill();

  // 表圈
  ctx.lineWidth = rim;
  ctx.strokeStyle = 'rgba(52,64,88,0.85)';
  ctx.beginPath(); ctx.arc(0, 0, r - rim / 2, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = `rgba(206,224,255,${0.24 + warm * 0.3})`;
  ctx.beginPath(); ctx.arc(0, 0, r - rim + 3, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, r - 3, 0, Math.PI * 2); ctx.stroke();
  // 表圈刻度齿
  ctx.save();
  for (let i = 0; i < 120; i++) {
    const a = (i / 120) * Math.PI * 2;
    const r0 = r - rim + 2, r1 = r - 8;
    ctx.strokeStyle = i % 10 === 0 ? 'rgba(220,232,255,0.42)' : 'rgba(160,180,215,0.16)';
    ctx.lineWidth = i % 10 === 0 ? 3 : 1.4;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
    ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
    ctx.stroke();
  }
  ctx.restore();

  // 分钟刻度
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2;
    const major = i % 5 === 0;
    const r0 = r * (major ? 0.80 : 0.86), r1 = r * 0.915;
    ctx.strokeStyle = major ? 'rgba(240,232,214,0.65)' : 'rgba(200,205,220,0.24)';
    ctx.lineWidth = major ? 5 : 2;
    ctx.beginPath();
    ctx.moveTo(Math.sin(a) * r0, -Math.cos(a) * r0);
    ctx.lineTo(Math.sin(a) * r1, -Math.cos(a) * r1);
    ctx.stroke();
  }

  // 数字
  if (numerals) {
    for (let i = 1; i <= 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const rr = r * 0.70;
      ctx.save();
      ctx.translate(Math.sin(a) * rr, -Math.cos(a) * rr);
      text(ctx, String(i), 0, 0, {
        size: r * 0.085, font: 'serif', color: 'rgba(238,230,212,0.82)', spacing: 0,
      });
      ctx.restore();
    }
  }

  // 内圈刻度环（小人奔跑的轨道）
  ctx.strokeStyle = 'rgba(176,198,232,0.14)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, 0, r * 0.90, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(176,198,232,0.07)';
  ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.arc(0, 0, r * 0.88, 0, Math.PI * 2); ctx.stroke();

  // 指针（附运动残影）
  const drawHand = (a, len, wdt, color, tail = 0.12) => {
    ctx.save();
    ctx.rotate(a);
    ctx.fillStyle = color;
    rrect(ctx, -wdt / 2, -len, wdt, len + r * tail, wdt * 0.4);
    ctx.fill();
    ctx.restore();
  };
  if (ghost > 0) {
    ctx.save();
    ctx.globalAlpha *= 0.075 * ghost;
    for (let i = 1; i <= 4; i++) {
      const k = i * 0.018;
      drawHand(minA - k, r * 0.76, r * 0.024, 'rgba(245,235,215,0.9)');
      drawHand(hourA - k * 0.6, r * 0.5, r * 0.033, 'rgba(245,235,215,0.7)');
    }
    ctx.restore();
  }
  // 分针
  drawHand(minA, r * 0.76, r * 0.026, '#f1e7d3');
  // 时针
  drawHand(hourA, r * 0.5, r * 0.038, '#e6d8bf');
  // 轴心
  const hub = radial(ctx, 0, 0, r * 0.055, [[0, '#f6edd9'], [0.6, '#c9a066'], [1, 'rgba(120,90,50,0)']]);
  ctx.beginPath(); ctx.arc(0, 0, r * 0.05, 0, Math.PI * 2); ctx.fillStyle = hub; ctx.fill();
  ctx.beginPath(); ctx.arc(0, 0, r * 0.012, 0, Math.PI * 2); ctx.fillStyle = '#3a2f22'; ctx.fill();

  // 玻璃反光
  ctx.save();
  ctx.beginPath(); ctx.arc(0, 0, r - rim, 0, Math.PI * 2); ctx.clip();
  const sheen = ctx.createLinearGradient(-r, -r, r * 0.3, r * 0.4);
  sheen.addColorStop(0, 'rgba(190,215,255,0.09)');
  sheen.addColorStop(0.45, 'rgba(190,215,255,0.02)');
  sheen.addColorStop(1, 'rgba(190,215,255,0)');
  ctx.fillStyle = sheen;
  ctx.beginPath(); ctx.ellipse(-r * 0.2, -r * 0.45, r * 0.9, r * 0.5, -0.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  ctx.restore();
}

/* ———————————————————— 日历卡 ———————————————————— */
/* 一整页月历：日一二三四五六 七列；hole 表示“星期天”整列被撕掉 */
export function drawCalendar(ctx, o = {}) {
  const {
    x = 280, y = 1330, w = 300, h = 370, rot = -0.08, alpha = 1,
    hole = 0, holeGlow = 0,
  } = o;
  if (alpha <= 0) return;
  const k = w / 300;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y); ctx.rotate(rot);

  // 纸卡
  ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 14;
  ctx.fillStyle = PAPER;
  rrect(ctx, -w / 2, -h / 2, w, h, 10); ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = lin(ctx, 0, -h / 2, 0, h / 2, [[0, 'rgba(255,252,242,0.92)'], [1, 'rgba(212,198,172,0.62)']]);
  rrect(ctx, -w / 2, -h / 2, w, h, 10); ctx.fill();

  // 装订孔
  ctx.fillStyle = 'rgba(90,76,58,0.48)';
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath(); ctx.arc(i * w * 0.17, -h / 2 + 15 * k, 4.4 * k, 0, Math.PI * 2); ctx.fill();
  }

  // 红色页眉：十月 2026
  const headH = h * 0.155;
  ctx.fillStyle = 'rgba(156,52,40,0.93)';
  rrect(ctx, -w / 2, -h / 2, w, headH, 8); ctx.fill();
  ctx.fillRect(-w / 2, -h / 2 + headH * 0.55, w, headH * 0.45);
  text(ctx, '十月', -w / 2 + 18 * k, -h / 2 + headH * 0.52, {
    size: 29 * k, font: 'SerifSC', color: 'rgba(255,242,224,0.96)', align: 'left', spacing: 2 * k,
  });
  text(ctx, '2026', w / 2 - 18 * k, -h / 2 + headH * 0.54, {
    size: 16 * k, font: 'sans-serif', color: 'rgba(255,238,220,0.72)', align: 'right', spacing: 1 * k,
  });

  // 列布局
  const pad = 20 * k;
  const gridX0 = -w / 2 + pad;
  const gridW = w - pad * 2;
  const colW = gridW / 7;
  const weekY = -h / 2 + headH + 27 * k;

  // 星期标题：日 一 二 三 四 五 六
  const torn = hole > 0.05;
  const labels = ['日', '一', '二', '三', '四', '五', '六'];
  for (let c = 0; c < 7; c++) {
    if (torn && c === 0) continue;
    text(ctx, labels[c], gridX0 + colW * (c + 0.5), weekY, {
      size: 18 * k, font: 'SerifSC',
      color: c === 0 ? 'rgba(156,52,40,0.96)' : 'rgba(70,54,40,0.72)',
      spacing: 0,
      weight: c === 0 ? '600' : '',
    });
  }
  ctx.strokeStyle = 'rgba(140,118,90,0.28)'; ctx.lineWidth = Math.max(1, 1.1 * k);
  ctx.beginPath();
  ctx.moveTo(gridX0, weekY + 15 * k); ctx.lineTo(gridX0 + gridW, weekY + 15 * k);
  ctx.stroke();

  // 日期网格
  const gridTop = weekY + 25 * k;
  const gridBot = h / 2 - 18 * k;
  const rowH = (gridBot - gridTop) / 5;
  ctx.strokeStyle = 'rgba(140,118,90,0.17)'; ctx.lineWidth = Math.max(1, 1.05 * k);
  for (let c = 0; c <= 7; c++) {
    ctx.beginPath();
    ctx.moveTo(gridX0 + c * colW, gridTop);
    ctx.lineTo(gridX0 + c * colW, gridBot);
    ctx.stroke();
  }
  for (let r = 0; r <= 5; r++) {
    ctx.beginPath();
    ctx.moveTo(gridX0, gridTop + r * rowH);
    ctx.lineTo(gridX0 + gridW, gridTop + r * rowH);
    ctx.stroke();
  }

  // 日期数字：2026-10-01 是周四，所以 1 号落在第五列
  const offset = 4;
  for (let d = 1; d <= 31; d++) {
    const idx = offset + d - 1;
    const r = Math.floor(idx / 7), c = idx % 7;
    if (r > 4) continue;
    if (torn && c === 0) continue;
    text(ctx, String(d), gridX0 + colW * (c + 0.5), gridTop + rowH * (r + 0.5), {
      size: 15 * k, font: 'sans-serif',
      color: c === 0 ? 'rgba(158,54,42,0.72)' : 'rgba(70,54,40,0.5)',
      spacing: 0,
    });
  }

  // 被撕掉的“星期天”整列
  if (hole > 0.02) {
    const kk = smooth(hole);
    const hx0 = gridX0 - 1.5 * k;
    const hx1 = gridX0 + colW * (0.25 + 0.76 * kk);
    const top = weekY - 20 * k;
    const bot = h / 2 - 8 * k;
    const rr = mulberry32(77);
    const pts = [];
    const j = () => (rr() - 0.5);
    for (let i = 0; i <= 5; i++) {
      pts.push([lerp(hx0, hx1, i / 5) + j() * 3 * k, top + j() * 5 * k]);
    }
    for (let i = 1; i <= 12; i++) {
      pts.push([hx1 + j() * 6 * k, lerp(top, bot, i / 12)]);
    }
    for (let i = 4; i >= 0; i--) {
      pts.push([lerp(hx0, hx1, i / 5) + j() * 3 * k, bot + j() * 6 * k]);
    }
    for (let i = 11; i >= 0; i--) {
      pts.push([hx0 + j() * 5 * k, lerp(top, bot, i / 12)]);
    }
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
    ctx.fillStyle = `rgba(9,8,10,${Math.min(1, 0.98 * kk)})`;
    ctx.fill();

    if (holeGlow > 0.01) {
      ctx.save();
      ctx.clip();
      const gg = radial(ctx, gridX0 + colW * 0.5, (top + bot) / 2, colW * 5.5, [
        [0, `rgba(255,198,112,${0.6 * holeGlow})`],
        [0.45, `rgba(255,170,80,${0.22 * holeGlow})`],
        [1, 'rgba(255,160,70,0)'],
      ]);
      ctx.fillStyle = gg;
      ctx.fillRect(hx0 - colW * 3, top, colW * 7, bot - top);
      ctx.restore();
    }

    // 撕口的亮纸纤维
    ctx.strokeStyle = `rgba(252,246,232,${0.5 + 0.35 * holeGlow})`;
    ctx.lineWidth = 2.1 * k;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.strokeStyle = 'rgba(90,72,50,0.45)';
    ctx.lineWidth = 0.9 * k;
    ctx.stroke();

    // 几片挂在撕口上的碎纸
    ctx.fillStyle = 'rgba(240,232,216,0.9)';
    for (let i = 0; i < 4; i++) {
      const py = lerp(top + 30 * k, bot - 20 * k, i / 3);
      const px = hx1 - (i % 2 ? 7 : -6) * k;
      ctx.save();
      ctx.translate(px, py); ctx.rotate(-0.3 + i * 0.35);
      ctx.fillRect(-3 * k, 0, 6 * k, (8 + i * 2) * k);
      ctx.restore();
    }
    ctx.restore();
  }

  // 纸张边缘压暗
  ctx.strokeStyle = 'rgba(120,96,66,0.28)';
  ctx.lineWidth = 2;
  rrect(ctx, -w / 2 + 1, -h / 2 + 1, w - 2, h - 2, 9);
  ctx.stroke();
  ctx.restore();
}

/* ———————————————————— 纸飞机（童年道具） ———————————————————— */
export function drawPaperPlane(ctx, x, y, scale = 1, rot = 0, alpha = 1) {
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y); ctx.rotate(rot); ctx.scale(scale, scale);
  // 上翼
  ctx.fillStyle = 'rgba(244,238,224,0.97)';
  ctx.beginPath();
  ctx.moveTo(-38, 2); ctx.lineTo(34, -19); ctx.lineTo(7, 1);
  ctx.closePath(); ctx.fill();
  // 下翼
  ctx.fillStyle = 'rgba(224,214,194,0.95)';
  ctx.beginPath();
  ctx.moveTo(-38, 2); ctx.lineTo(7, 1); ctx.lineTo(34, 20);
  ctx.closePath(); ctx.fill();
  // 折痕
  ctx.strokeStyle = 'rgba(96,80,58,0.4)'; ctx.lineWidth = 1.6; ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-38, 2); ctx.lineTo(7, 1); ctx.lineTo(34, -19);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-38, 2); ctx.lineTo(7, 1); ctx.lineTo(34, 20);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,250,238,0.55)'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(-38, 2); ctx.lineTo(28, -14); ctx.stroke();
  ctx.restore();
}

/* ———————————————————— 抽屉墙（店内） ———————————————————— */
const drawerRng = mulberry32(2024);
const DRAWERS = (() => {
  const arr = [];
  const cols = 8, rows = 6;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const jitterX = (drawerRng() - 0.5) * 4;
      arr.push({ r, c, jx: jitterX, tint: 0.86 + drawerRng() * 0.28, hasLabel: drawerRng() > 0.35 });
    }
  }
  return arr;
})();

export function drawDrawerWall(ctx, o = {}) {
  const { x = 540, y = 660, w = 900, h = 780, alpha = 1, glowCell = -1, glowA = 0, t = 0, open = 0 } = o;
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha *= alpha;

  // 墙板
  ctx.fillStyle = lin(ctx, 0, y - h / 2, 0, y + h / 2, [[0, '#241b16'], [0.5, '#33261d'], [1, '#1d1512']]);
  rrect(ctx, x - w / 2, y - h / 2, w, h, 14); ctx.fill();

  const cols = 8, rows = 6;
  const gap = 9;
  const dw = (w - gap * (cols + 1)) / cols;
  const dh = (h - gap * (rows + 1)) / rows;
  for (let i = 0; i < DRAWERS.length; i++) {
    const d = DRAWERS[i];
    const dx = x - w / 2 + gap + d.c * (dw + gap) + d.jx;
    const dy = y - h / 2 + gap + d.r * (dh + gap);
    const idx = d.r * cols + d.c;
    const isGlow = idx === glowCell;
    // 抽屉面
    ctx.fillStyle = lin(ctx, dx, dy, dx, dy + dh, [[0, `rgba(${74 * d.tint | 0},${54 * d.tint | 0},${40 * d.tint | 0},1)`], [0.15, `rgba(${61 * d.tint | 0},${44 * d.tint | 0},${33 * d.tint | 0},1)`], [1, '#2a1e17']]);
    rrect(ctx, dx, dy, dw, dh, 3); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.lineWidth = 2;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,215,160,0.07)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(dx + 2, dy + 2); ctx.lineTo(dx + dw - 2, dy + 2); ctx.stroke();

    // 拉手 + 标签牌
    const cx = dx + dw / 2, cy = dy + dh / 2;
    ctx.fillStyle = 'rgba(190,150,96,0.5)';
    rrect(ctx, cx - 17, cy + 12, 34, 7, 3.5); ctx.fill();
    if (d.hasLabel) {
      ctx.fillStyle = 'rgba(214,200,170,0.32)';
      rrect(ctx, cx - 16 + d.jx, cy - 25, 32, 20, 2); ctx.fill();
      ctx.strokeStyle = 'rgba(60,46,34,0.5)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(cx - 10 + d.jx, cy - 18); ctx.lineTo(cx + 8 + d.jx, cy - 18); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx - 10 + d.jx, cy - 12); ctx.lineTo(cx + 4 + d.jx, cy - 12); ctx.stroke();
    }
    if (isGlow && glowA > 0.01) {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const g = radial(ctx, cx, cy, dw * 1.4, [
        [0, `rgba(255,196,108,${0.75 * glowA})`],
        [0.35, `rgba(255,160,70,${0.28 * glowA})`],
        [1, 'rgba(255,140,50,0)'],
      ]);
      ctx.fillStyle = g;
      ctx.fillRect(cx - dw * 1.4, cy - dw * 1.4, dw * 2.8, dw * 2.8);
      ctx.strokeStyle = `rgba(255,214,150,${0.85 * glowA})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(dx, dy + 12); ctx.lineTo(dx, dy); ctx.lineTo(dx + dw, dy); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx, cy, 44 + Math.sin(t * 3) * 3, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
  }

  // 打开的抽屉：店长从这里取出怀表
  if (open > 0.01 && glowCell >= 0) {
    const d = DRAWERS[glowCell];
    if (d) {
      const dx = x - w / 2 + gap + d.c * (dw + gap) + d.jx;
      const dy = y - h / 2 + gap + d.r * (dh + gap);
      const cx = dx + dw / 2, cy = dy + dh / 2;
      const pull = open * dh * 0.62;
      ctx.save();
      // 洞口
      ctx.fillStyle = '#0a0705';
      rrect(ctx, dx, dy, dw, dh, 3); ctx.fill();
      ctx.save();
      ctx.beginPath(); rrect(ctx, dx, dy, dw, dh, 3); ctx.clip();
      const ig = radial(ctx, cx, cy + dh * 0.1, dw * 1.15, [
        [0, `rgba(255,206,130,${0.55 * open})`],
        [0.5, `rgba(230,150,70,${0.18 * open})`],
        [1, 'rgba(180,110,50,0)'],
      ]);
      ctx.fillStyle = ig; ctx.fillRect(dx, dy, dw, dh);
      ctx.restore();
      // 抽出的抽屉体
      ctx.translate(0, pull);
      ctx.fillStyle = '#1b120c';
      rrect(ctx, dx, dy, dw, dh, 3); ctx.fill();
      ctx.strokeStyle = `rgba(255,214,150,${0.45 * open})`;
      ctx.lineWidth = 2;
      rrect(ctx, dx + 4, dy + 4, dw - 8, dh - 8, 2); ctx.stroke();
      // 面板
      ctx.fillStyle = lin(ctx, dx, dy + dh * 0.4, dx, dy + dh, [[0, `rgba(${74 * d.tint | 0},${54 * d.tint | 0},${40 * d.tint | 0},1)`], [1, '#2a1e17']]);
      rrect(ctx, dx, dy + dh * 0.42, dw, dh * 0.58, 3); ctx.fill();
      ctx.fillStyle = 'rgba(190,150,96,0.5)';
      rrect(ctx, cx - 17, dy + dh * 0.72, 34, 7, 3.5); ctx.fill();
      ctx.restore();
    }
  }

  // 整体光影：顶部暗、灯下暖
  ctx.fillStyle = lin(ctx, 0, y - h / 2, 0, y + h / 2, [[0, 'rgba(4,6,12,0.75)'], [0.35, 'rgba(4,6,12,0.15)'], [1, 'rgba(4,6,12,0.55)']]);
  rrect(ctx, x - w / 2, y - h / 2, w, h, 14); ctx.fill();
  ctx.restore();
}

/* ———————————————————— 怀表 ———————————————————— */
export function drawPocketWatch(ctx, o = {}) {
  const {
    x = 540, y = 1000, r = 170, rot = 0, alpha = 1, handA = 0, secA = 0,
    glowA = 0, rim = 18, chain = true,
  } = o;
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y); ctx.rotate(rot);

  if (glowA > 0.01) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    glow(ctx, 0, 0, r * 3.2, 'rgba(255,190,96,1)', glowA * 0.55);
    ctx.restore();
  }

  // 链条
  if (chain) {
    ctx.strokeStyle = 'rgba(201,160,102,0.75)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    const n = 14;
    for (let i = 0; i < n; i++) {
      const yy = -r - 8 - i * 15;
      const xx = Math.sin(i * 0.7) * 7;
      ctx.ellipse(xx, yy, 7, 4.6, i % 2 ? 0.5 : 0, 0, Math.PI * 2);
    }
    ctx.stroke();
    ctx.beginPath(); ctx.arc(0, -r - 6, 16, 0, Math.PI * 2); ctx.stroke();
  }

  // 外壳
  const shell = radial(ctx, -r * 0.3, -r * 0.4, r * 1.6, [[0, '#f0d9a8'], [0.5, '#c9a066'], [1, '#7a5a32']]);
  ctx.beginPath(); ctx.arc(0, 0, r + rim * 0.6, 0, Math.PI * 2); ctx.fillStyle = shell; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,236,196,0.65)'; ctx.stroke();

  // 表盘
  const face = radial(ctx, 0, -r * 0.15, r * 1.5, [[0, '#f6ecd8'], [0.7, '#e8dbc0'], [1, '#d3c1a1']]);
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fillStyle = face; ctx.fill();
  ctx.strokeStyle = 'rgba(120,92,52,0.55)'; ctx.lineWidth = 2;
  ctx.stroke();

  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2;
    const major = i % 5 === 0;
    ctx.strokeStyle = major ? 'rgba(70,52,34,0.8)' : 'rgba(90,70,48,0.35)';
    ctx.lineWidth = major ? 3 : 1;
    ctx.beginPath();
    ctx.moveTo(Math.sin(a) * r * (major ? 0.8 : 0.88), -Math.cos(a) * r * (major ? 0.8 : 0.88));
    ctx.lineTo(Math.sin(a) * r * 0.94, -Math.cos(a) * r * 0.94);
    ctx.stroke();
  }
  for (const [i, s] of [[12, 'XII'], [3, 'III'], [6, 'VI'], [9, 'IX']]) {
    const a = (i / 12) * Math.PI * 2;
    ctx.save();
    ctx.translate(Math.sin(a) * r * 0.68, -Math.cos(a) * r * 0.68);
    text(ctx, s, 0, 0, { size: r * 0.11, font: 'serif', color: 'rgba(62,46,30,0.85)', spacing: 0 });
    ctx.restore();
  }

  // 指针
  ctx.save(); ctx.rotate(handA);
  ctx.fillStyle = '#2f2519';
  rrect(ctx, -r * 0.016, -r * 0.66, r * 0.032, r * 0.72, r * 0.016); ctx.fill();
  ctx.restore();
  ctx.save(); ctx.rotate(handA * 12 + 0.6);
  ctx.fillStyle = '#2f2519';
  rrect(ctx, -r * 0.012, -r * 0.78, r * 0.024, r * 0.84, r * 0.012); ctx.fill();
  ctx.restore();
  // 小秒盘
  ctx.beginPath(); ctx.arc(0, r * 0.36, r * 0.16, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(245,235,214,0.9)'; ctx.fill();
  ctx.strokeStyle = 'rgba(110,86,56,0.5)'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.save(); ctx.translate(0, r * 0.36); ctx.rotate(secA);
  ctx.strokeStyle = '#3a2c1c'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -r * 0.13); ctx.stroke();
  ctx.restore();

  // 轴心与玻璃反光
  ctx.beginPath(); ctx.arc(0, 0, r * 0.035, 0, Math.PI * 2); ctx.fillStyle = '#3a2c1c'; ctx.fill();
  const sh = ctx.createLinearGradient(-r, -r, r * 0.4, r * 0.4);
  sh.addColorStop(0, 'rgba(255,255,255,0.35)');
  sh.addColorStop(0.4, 'rgba(255,255,255,0.06)');
  sh.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fillStyle = sh; ctx.fill();
  ctx.restore();
}

/* ———————————————————— 失物登记册 ———————————————————— */
export function drawLedger(ctx, o = {}) {
  const { x = 540, y = 1300, w = 700, h = 380, rot = 0, alpha = 1, flip = 0 } = o;
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y); ctx.rotate(rot);
  // 书页阴影
  ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 20;
  ctx.fillStyle = '#2a1d14';
  rrect(ctx, -w / 2 - 10, -h / 2 - 8, w + 20, h + 20, 10); ctx.fill();
  ctx.shadowColor = 'transparent';
  // 左右页
  for (const side of [-1, 1]) {
    const px = side * w / 4;
    ctx.fillStyle = side < 0 ? '#e8dcc4' : '#efe5d1';
    rrect(ctx, px - w / 4 + 4, -h / 2 + 4, w / 2 - 8, h - 8, 6); ctx.fill();
    ctx.fillStyle = lin(ctx, px - w / 4, 0, px + w / 4, 0, [[0, 'rgba(120,95,64,0.14)'], [0.5, 'rgba(255,250,236,0.12)'], [1, 'rgba(120,95,64,0.14)']]);
    rrect(ctx, px - w / 4 + 4, -h / 2 + 4, w / 2 - 8, h - 8, 6); ctx.fill();
  }
  // 书脊
  ctx.fillStyle = lin(ctx, -18, 0, 18, 0, [[0, 'rgba(90,70,48,0)'], [0.5, 'rgba(70,52,34,0.4)'], [1, 'rgba(90,70,48,0)']]);
  ctx.fillRect(-18, -h / 2 + 4, 36, h - 8);
  // 横线
  ctx.strokeStyle = 'rgba(120,96,66,0.18)'; ctx.lineWidth = 1;
  for (let i = 0; i < 9; i++) {
    const yy = -h / 2 + 60 + i * 30;
    ctx.beginPath(); ctx.moveTo(-w / 2 + 34, yy); ctx.lineTo(-24, yy); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(24, yy); ctx.lineTo(w / 2 - 34, yy); ctx.stroke();
  }
  ctx.restore();
}

/* ———————————————————— 雨 ———————————————————— */
const drops = rngList(150, 551, (r) => ({
  x: -140 + r() * 1360, y: r(), sp: 0.55 + r() * 0.75, len: 30 + r() * 70,
  a: 0.04 + r() * 0.16, w: 0.7 + r() * 1.3,
}));

export function rain(ctx, t, intensity = 1, alpha = 1) {
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.lineCap = 'round';
  for (const d of drops) {
    const p = (d.y + t * d.sp * 0.55) % 1;
    const y = -100 + p * (H + 300);
    const x = d.x + Math.sin(t * 0.4 + d.y * 10) * 8;
    ctx.strokeStyle = `rgba(190,214,240,${d.a * intensity})`;
    ctx.lineWidth = d.w;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 9, y + d.len); ctx.stroke();
  }
  ctx.restore();
}

/* ———————————————————— 金色粒子 ———————————————————— */
export const motes = rngList(200, 8123, (r) => ({
  a: r() * Math.PI * 2, rad: 60 + r() * 430, sp: 0.12 + r() * 0.55,
  size: 1 + r() * 3.2, ph: r() * 8, yf: r(), rise: 0.4 + r(),
}));

export function goldMotes(ctx, t, cx, cy, spread = 1, alpha = 1, t0 = 0) {
  const k = clamp((t - t0) / 1.2);
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (const m of motes) {
    const ang = m.a + t * m.sp * 1.4;
    const rr = (m.rad * spread) * (0.35 + 0.65 * k);
    const yy = cy + Math.sin(ang) * rr * 0.62 - (t - t0) * 14 * m.rise + Math.sin(t * 1.3 + m.ph) * 16;
    const xx = cx + Math.cos(ang) * rr;
    const s = m.size * (0.7 + 0.3 * Math.sin(t * 2 + m.ph));
    const a = alpha * k * (0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 1.6 + m.ph)));
    const g = radial(ctx, xx, yy, s * 7, [
      [0, `rgba(255,232,176,${0.85 * a})`], [0.4, `rgba(255,190,100,${0.35 * a})`], [1, 'rgba(255,170,80,0)'],
    ]);
    ctx.fillStyle = g;
    ctx.fillRect(xx - s * 7, yy - s * 7, s * 14, s * 14);
  }
  ctx.restore();
}

/* ———————————————————— 星点 / 云 ———————————————————— */
export function stars(ctx, t, alpha = 1, seed = 3) {
  const r = mulberry32(seed);
  ctx.save();
  ctx.globalAlpha *= alpha;
  for (let i = 0; i < 150; i++) {
    const x = r() * W, y = r() * H * 0.8, s = 0.6 + r() * 1.8, ph = r() * 10;
    const a = 0.25 + 0.6 * (0.5 + 0.5 * Math.sin(t * 0.8 + ph));
    ctx.fillStyle = `rgba(220,232,255,${a})`;
    ctx.beginPath(); ctx.arc(x, y, s, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  return r;
}

export function cloudBand(ctx, x, y, w, h, alpha, color = '22,32,52') {
  ctx.save();
  ctx.globalAlpha *= alpha;
  const puffs = 9;
  for (let i = 0; i < puffs; i++) {
    const k = i / (puffs - 1);
    const cx = x + (k - 0.5) * w + Math.sin(i * 2.3) * w * 0.03;
    const cy = y + Math.sin(k * 3.4 + 0.9) * h * 0.22;
    const rw = w * (0.14 + 0.1 * Math.sin(k * 5.1 + 1.2));
    const rh = h * (0.42 + 0.32 * Math.cos(k * 3.7));
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, rh / rw);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rw);
    g.addColorStop(0, `rgba(${color},0.55)`);
    g.addColorStop(0.55, `rgba(${color},0.32)`);
    g.addColorStop(1, `rgba(${color},0)`);
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, rw, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

/* ———————————————————— 草地 ———————————————————— */
export function grassField(ctx, t, baseY = 1560, alpha = 1) {
  ctx.save();
  ctx.globalAlpha *= alpha;
  // 远山丘
  const hill = () => {
    ctx.beginPath();
    ctx.moveTo(0, baseY);
    ctx.bezierCurveTo(180, baseY - 90, 380, baseY - 30, 540, baseY - 60);
    ctx.bezierCurveTo(760, baseY - 100, 900, baseY - 40, W, baseY - 80);
  };
  ctx.fillStyle = lin(ctx, 0, baseY - 100, 0, baseY + 200, [[0, '#122130'], [1, '#070d14']]);
  hill();
  ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
  // 山脊月光
  ctx.save();
  ctx.shadowColor = 'rgba(150,185,235,0.5)';
  ctx.shadowBlur = 12;
  ctx.strokeStyle = 'rgba(155,185,225,0.30)';
  ctx.lineWidth = 2.4;
  hill(); ctx.stroke();
  ctx.restore();

  // 近草地
  ctx.fillStyle = lin(ctx, 0, baseY + 40, 0, H, [[0, '#0b151d'], [0.55, '#060d13'], [1, '#03070b']]);
  ctx.beginPath();
  ctx.moveTo(0, baseY + 60);
  ctx.bezierCurveTo(260, baseY + 20, 760, baseY + 90, W, baseY + 30);
  ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();

  // 草叶
  const r = mulberry32(31);
  for (let i = 0; i < 340; i++) {
    const x = r() * W;
    const y = baseY - 10 + r() * 380;
    const depth = clamp((y - baseY) / 380);
    const hh = 16 + r() * 64 * (0.4 + depth);
    const sway = Math.sin(t * 0.9 + x * 0.02) * (4 + depth * 8);
    ctx.strokeStyle = `rgba(${26 + depth * 10},${46 + depth * 14},${50 + depth * 12},${0.28 + r() * 0.35})`;
    ctx.lineWidth = 1 + depth * 2.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + sway * 0.4, y - hh * 0.6, x + sway, y - hh);
    ctx.stroke();
  }

  // 前景压暗，形成层次
  const fg = ctx.createLinearGradient(0, H - 380, 0, H);
  fg.addColorStop(0, 'rgba(3,6,9,0)');
  fg.addColorStop(1, 'rgba(2,4,7,0.92)');
  ctx.fillStyle = fg;
  ctx.fillRect(0, H - 380, W, 380);
  ctx.restore();
}
