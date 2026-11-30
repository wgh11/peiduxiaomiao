// scenes.js — 第一集《找不到的星期天》七个镜头
import {
  W, H, clamp, lerp, seg, smooth, easeOut, easeIn, easeInOut, easeOutBack,
  cam, radial, lin, glow, bloomScreen, rrect, text, mulberry32, hash01, pulse,
} from './core.js';
import { drawStick, drawLying } from './stickman.js';
import {
  drawMoon, drawClock, drawCalendar, drawDrawerWall, drawPocketWatch, drawLedger,
  drawPaperPlane, rain, goldMotes, stars, cloudBand, grassField, motes,
} from './props.js';

const IVORY = '#f3ece1';
const CAPTION = 'rgba(244,238,227,0.94)';

function chapter(ctx, label, alpha = 0.42) {
  text(ctx, '午夜失物招领处', 76, 128, { size: 22, font: 'SerifSC', color: 'rgba(236,228,212,0.9)', align: 'left', spacing: 4, alpha });
  text(ctx, label, W - 76, 128, { size: 22, font: 'SerifSC', color: 'rgba(236,228,212,0.8)', align: 'right', spacing: 4, alpha });
}

function caption(ctx, lines, alpha, y = 1690, size = 40) {
  if (alpha <= 0.001) return;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.75)';
  ctx.shadowBlur = 26;
  lines.forEach((ln, i) => {
    text(ctx, ln, W / 2, y + i * (size * 1.75), {
      size, font: 'SerifSC', color: CAPTION, alpha, spacing: 3, tracking: 2.5,
    });
  });
  ctx.restore();
}

function fades(t, inA, inB, outA, outB) {
  return smooth(seg(t, inA, inB)) * (1 - smooth(seg(t, outA, outB)));
}

function dust(ctx, t, n, seed, box, alpha = 1) {
  const r = mulberry32(seed);
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < n; i++) {
    const x0 = box[0] + r() * box[2], y0 = box[1] + r() * box[3];
    const sp = 4 + r() * 12, sz = 0.8 + r() * 2.2, ph = r() * 9;
    const x = x0 + Math.sin(t * 0.3 + ph) * 22;
    const y = y0 - ((t * sp * 0.35) % (box[3] + 80));
    const a = alpha * (0.12 + 0.22 * (0.5 + 0.5 * Math.sin(t * 1.1 + ph)));
    ctx.fillStyle = `rgba(255,226,180,${a})`;
    ctx.beginPath(); ctx.arc(x, y, sz, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

/* ══════════════════ 01 · 消失的星期天 ══════════════════ */
export function scene1(ctx, t) {
  const lt = t;
  const CUT = 2.18;

  // 夜空底
  ctx.fillStyle = lin(ctx, 0, 0, 0, H, [[0, '#080d18'], [0.45, '#0b1220'], [1, '#05080f']]);
  ctx.fillRect(0, 0, W, H);

  if (lt < CUT) {
    // —— 广角：巨钟与在表盘里奔跑的人
    bloomScreen(ctx, 760, 360, 620, 'rgba(96,130,190,1)', 0.30);
    stars(ctx, t, 0.32, 12);

    const zoom = lerp(1.02, 1.05, easeInOut(seg(lt, 0, CUT)));
    ctx.save();
    cam(ctx, 540, 880, zoom, lerp(0.015, 0.004, seg(lt, 0, CUT)));

    const minA = 0.5 + lt * 0.62;
    drawClock(ctx, {
      x: 540, y: 820, r: 830, rot: -0.05, hourA: -1.15 + lt * 0.04, minA,
      ghost: 1, rim: 34,
    });

    // 在表盘内圈奔跑的小人（时间的滚轮）
    const R = 830 * 0.90;
    const px = 600 + Math.sin(lt * 1.1) * 8;
    const py = 820 + R + Math.abs(Math.sin(lt * 5.6)) * 2;
    const ph = lt * 10.5;
    const ar = Math.sin(ph);

    const baseAng = Math.asin(clamp((px - 540) / R, -1, 1));
    ctx.save();
    for (let i = 0; i < 3; i++) {
      const a0 = baseAng - 0.055 - i * 0.075;
      const a1 = baseAng - 0.015 - i * 0.075;
      ctx.strokeStyle = `rgba(214,228,255,${0.22 - i * 0.06})`;
      ctx.lineWidth = 2.6 - i * 0.5;
      ctx.beginPath();
      ctx.arc(540, 820, R, Math.PI / 2 - a1, Math.PI / 2 - a0);
      ctx.stroke();
    }
    ctx.restore();

    ctx.save();
    for (let i = 1; i <= 2; i++) {
      const gx = px - i * 13;
      const gph = ph - i * 0.55;
      const gar = Math.sin(gph);
      ctx.globalAlpha = 0.16 / i;
      drawStick(ctx, {
        x: gx, y: py, scale: 1.04, facing: 1, run: 1, walk: 0.06,
        phase: gph, lean: 0.42, headDrop: 0.16, time: t,
        shadow: 0, glowA: 0, lineW: 8.5,
        armL: { a: 0.05 + 0.45 * gar, b: 1.05 },
        armR: { a: 0.05 - 0.45 * gar, b: 1.05 },
      });
    }
    ctx.globalAlpha = 1;
    drawStick(ctx, {
      x: px, y: py, scale: 1.04, facing: 1, run: 1, walk: 0.06,
      phase: ph, lean: 0.42, headDrop: 0.16, time: t,
      shadow: 0.55, glowA: 0.9, lineW: 8.5,
      armL: { a: 0.05 + 0.45 * ar, b: 1.05 },
      armR: { a: 0.05 - 0.45 * ar, b: 1.05 },
    });
    for (let i = 0; i < 5; i++) {
      const k = (ph * 0.9 + i * 1.7) % 1;
      const dx = px - 34 - i * 22 - k * 26;
      const dy = py - 4 - k * 10;
      ctx.fillStyle = `rgba(226,232,244,${(1 - k) * 0.16})`;
      ctx.beginPath(); ctx.arc(dx, dy, 1.2 + k * 2.2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();

    // 他手里那张缺了星期天的日历
    ctx.save();
    ctx.translate(278, 1372);
    ctx.rotate(-0.085);
    drawCalendar(ctx, { x: 0, y: 0, w: 312, h: 386, rot: 0, hole: 0.92, holeGlow: 0.3 });
    ctx.restore();

    chapter(ctx, 'EP.01', 0.30);
  } else {
    // —— 插入特写：一张被撕掉“星期天”的月历（把故事前提说清楚）
    bloomScreen(ctx, 540, 760, 720, 'rgba(80,110,170,1)', 0.22);
    stars(ctx, t, 0.14, 12);
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    glow(ctx, 540, 900, 720, 'rgba(255,178,96,1)', 0.14 + 0.05 * Math.sin(t * 3.1));
    ctx.restore();

    const k = easeOut(seg(lt, CUT, CUT + 0.55));
    const cw = lerp(772, 836, k);
    const ch = cw * 1.235;
    ctx.save();
    ctx.translate(540, 872 + lerp(30, 0, k));
    ctx.rotate(lerp(-0.075, -0.03, k));
    drawCalendar(ctx, {
      x: 0, y: 0, w: cw, h: ch, rot: 0,
      hole: 1, holeGlow: 0.72 + 0.22 * Math.sin(t * 3.4),
    });
    ctx.restore();

    // 被撕下的“日”纸片飘走
    const pr = mulberry32(404);
    for (let i = 0; i < 10; i++) {
      const t0 = CUT + 0.18 + pr() * 0.7;
      const q = clamp((lt - t0) / 1.3);
      if (q <= 0) continue;
      const x = 250 + (pr() - 0.5) * 90 + q * (110 + pr() * 190);
      const y = 780 + (pr() - 0.5) * 300 - q * (70 + pr() * 130);
      ctx.save();
      ctx.globalAlpha = (1 - q) * 0.8;
      ctx.translate(x, y); ctx.rotate(q * (pr() - 0.5) * 5 + pr() * 2);
      const w = 12 + pr() * 16, h = 14 + pr() * 18;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(255,214,140,0.8)' : 'rgba(238,228,206,0.75)';
      ctx.fillRect(-w / 2, -h / 2, w, h);
      ctx.restore();
    }

    goldMotes(ctx, t, 540, 900, 1.1, 0.32, CUT);
    chapter(ctx, 'EP.01', 0.3);
    caption(ctx, ['我弄丢了星期天。'], fades(t, 2.5, 3.0, 3.7, 3.98), 1690, 46);
  }
}

/* ══════════════════ 02 · 午夜来客 ══════════════════ */
function streetBg(ctx, t, doorOpen) {
  ctx.fillStyle = lin(ctx, 0, 0, 0, H, [[0, '#060a12'], [0.5, '#0a1019'], [1, '#070a10']]);
  ctx.fillRect(0, 0, W, H);
  glow(ctx, 700, 520, 700, 'rgba(90,120,170,1)', 0.18);

  // 楼体
  ctx.fillStyle = '#0d1119';
  ctx.fillRect(0, 700, W, 640);
  ctx.fillStyle = lin(ctx, 0, 700, 0, 1330, [[0, '#121722'], [1, '#0a0d14']]);
  ctx.fillRect(0, 700, W, 630);

  // 远处窗（虚焦）
  const wr = mulberry32(88);
  ctx.save();
  for (let i = 0; i < 18; i++) {
    const x = 40 + wr() * 1000, y = 740 + wr() * 300, w = 24 + wr() * 26, h = 30 + wr() * 34;
    if (x > 520 && x < 900 && y > 830) continue;
    const a = 0.025 + wr() * 0.05;
    ctx.fillStyle = `rgba(${70 + wr() * 40},${90 + wr() * 40},${120 + wr() * 50},${a})`;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = 'rgba(130,160,200,0.05)'; ctx.lineWidth = 1;
    ctx.strokeRect(x, y, w, h);
  }
  ctx.restore();

  // 砖缝
  ctx.strokeStyle = 'rgba(220,230,255,0.020)';
  ctx.lineWidth = 1.2;
  for (let row = 0; row < 12; row++) {
    const y = 742 + row * 48;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    const off = row % 2 ? 46 : 0;
    for (let x = off; x < W; x += 92) {
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 48); ctx.stroke();
    }
  }
  // 墙裙与踢脚
  ctx.fillStyle = '#0a0d13';
  ctx.fillRect(0, 1262, W, 66);
  ctx.fillStyle = 'rgba(255,255,255,0.045)';
  ctx.fillRect(0, 1262, W, 2);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(0, 1322, W, 8);

  // 地面
  const g = lin(ctx, 0, 1325, 0, H, [[0, '#12161d'], [0.35, '#0b0f15'], [1, '#05070b']]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 1325, W, H - 1325);
  // 路缘
  ctx.fillStyle = '#171c24';
  ctx.fillRect(0, 1318, W, 14);
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  ctx.fillRect(0, 1318, W, 2);

  // 门与门牌
  const dx = 585, dy = 905, dw = 250, dh = 410;
  // 门框
  ctx.fillStyle = '#2a2016';
  ctx.fillRect(dx - 18, dy - 20, dw + 36, dh + 20);
  ctx.fillStyle = 'rgba(201,160,102,0.30)';
  ctx.fillRect(dx - 18, dy - 20, dw + 36, 4);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(dx - 18, dy - 16, 18, dh + 16);
  ctx.fillRect(dx + dw, dy - 16, 18, dh + 16);

  // 门内暖光（始终存在，开门时更亮）
  ctx.fillStyle = lin(ctx, 0, dy, 0, dy + dh, [
    [0, `rgba(255,226,178,${0.30 + doorOpen * 0.66})`],
    [0.45, `rgba(247,186,110,${0.26 + doorOpen * 0.62})`],
    [1, `rgba(196,124,66,${0.18 + doorOpen * 0.52})`],
  ]);
  ctx.fillRect(dx, dy, dw, dh);
  // 室内深处的剪影层次
  ctx.fillStyle = `rgba(120,72,36,${0.22 + doorOpen * 0.2})`;
  ctx.fillRect(dx + dw * 0.55, dy + 60, dw * 0.45, dh - 60);
  // 室内货架剪影
  ctx.fillStyle = 'rgba(96,58,28,0.34)';
  for (let i = 0; i < 3; i++) {
    ctx.fillRect(dx + dw * 0.16, dy + 128 + i * 74, dw * 0.62, 7);
    for (let k = 0; k < 5; k++) {
      const bw = 10 + ((i * 7 + k * 5) % 14);
      ctx.fillRect(dx + dw * 0.18 + k * dw * 0.12, dy + 108 + i * 74, bw, 20);
    }
  }
  // 吊灯
  ctx.strokeStyle = 'rgba(90,60,34,0.5)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(dx + dw * 0.72, dy); ctx.lineTo(dx + dw * 0.72, dy + 64); ctx.stroke();
  ctx.fillStyle = '#ffe7ba';
  ctx.beginPath(); ctx.ellipse(dx + dw * 0.72, dy + 72, 13, 8, 0, 0, Math.PI * 2); ctx.fill();

  // 门板（左侧合页，虚掩时向内旋转）
  const slabW = dw * (1 - 0.84 * doorOpen);
  ctx.save();
  ctx.beginPath(); ctx.rect(dx, dy, dw, dh); ctx.clip();
  ctx.fillStyle = lin(ctx, dx, 0, dx + slabW, 0, [[0, '#241a12'], [0.7, '#1a120d'], [1, '#3a2817']]);
  ctx.fillRect(dx, dy, slabW, dh);
  // 门板木纹
  ctx.strokeStyle = 'rgba(92,66,42,0.42)'; ctx.lineWidth = 2;
  for (let i = 1; i < 4; i++) {
    const px = dx + (slabW / 4) * i;
    ctx.beginPath(); ctx.moveTo(px, dy + 6); ctx.lineTo(px, dy + dh - 6); ctx.stroke();
  }
  // 门边高光
  ctx.strokeStyle = `rgba(255,204,136,${0.35 + doorOpen * 0.45})`;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(dx + slabW, dy); ctx.lineTo(dx + slabW, dy + dh); ctx.stroke();
  // 门把手
  ctx.beginPath(); ctx.arc(dx + Math.max(slabW - 30, 16), dy + dh * 0.56, 6, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(226,186,124,0.8)'; ctx.fill();
  ctx.restore();

  // 门槛与地垫
  ctx.fillStyle = '#2c2419';
  ctx.fillRect(dx - 24, dy + dh, dw + 48, 16);
  ctx.fillStyle = 'rgba(255,214,150,0.18)';
  ctx.fillRect(dx - 24, dy + dh, dw + 48, 2);
  ctx.fillStyle = 'rgba(92,52,40,0.85)';
  rrect(ctx, dx + 22, dy + dh + 18, dw - 44, 26, 4); ctx.fill();
  ctx.strokeStyle = 'rgba(200,150,90,0.2)'; ctx.lineWidth = 1;
  for (let i = 0; i < 5; i++) {
    ctx.beginPath(); ctx.moveTo(dx + 26, dy + dh + 23 + i * 4); ctx.lineTo(dx + dw - 26, dy + dh + 23 + i * 4); ctx.stroke();
  }

  // 门光
  if (doorOpen > 0.01) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    glow(ctx, dx + dw * 0.7, dy + dh * 0.45, 460, 'rgba(255,186,100,1)', doorOpen * 0.7);
    const pg = ctx.createLinearGradient(0, 1325, 0, 1780);
    pg.addColorStop(0, `rgba(255,188,108,${0.22 * doorOpen})`);
    pg.addColorStop(0.5, `rgba(255,176,96,${0.10 * doorOpen})`);
    pg.addColorStop(1, 'rgba(255,170,80,0)');
    ctx.save();
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.moveTo(dx - 10, 1325); ctx.lineTo(dx + dw + 10, 1325);
    ctx.lineTo(dx + dw + 150, 1790); ctx.lineTo(dx - 150, 1790);
    ctx.closePath(); ctx.fill();
    ctx.restore();
    // 门上方的溢光
    glow(ctx, dx + dw / 2, dy + 40, 300, 'rgba(255,198,120,1)', doorOpen * 0.4);
    ctx.restore();
  }

  // 门牌（垂直）
  const sx = dx + dw / 2, sy = dy - 34;
  ctx.save();
  ctx.strokeStyle = 'rgba(60,46,32,0.9)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(sx - 44, sy - 190); ctx.lineTo(sx - 44, sy - 214); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(sx + 44, sy - 190); ctx.lineTo(sx + 44, sy - 214); ctx.stroke();
  ctx.fillStyle = '#2f2317';
  rrect(ctx, sx - 56, sy - 190, 112, 208, 6); ctx.fill();
  ctx.strokeStyle = 'rgba(201,160,102,0.5)'; ctx.lineWidth = 1.5; ctx.stroke();
  for (let i = 0; i < 7; i++) {
    text(ctx, '午夜失物招领处'[i], sx, sy - 166 + i * 26, {
      size: 24, font: 'SerifSC', color: `rgba(255,226,178,${0.62 + doorOpen * 0.3})`, spacing: 0,
    });
  }
  ctx.restore();

  // 路灯
  const lx = 168, ly = 660;
  ctx.strokeStyle = '#20242c'; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(lx, 1320); ctx.lineTo(lx, ly + 30);
  ctx.quadraticCurveTo(lx, ly - 10, lx + 92, ly - 10); ctx.stroke();
  ctx.fillStyle = '#262b34';
  ctx.beginPath();
  ctx.moveTo(lx + 60, ly + 2); ctx.lineTo(lx + 132, ly + 2);
  ctx.lineTo(lx + 118, ly + 26); ctx.lineTo(lx + 74, ly + 26);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffe9bd';
  ctx.beginPath(); ctx.ellipse(lx + 96, ly + 28, 15, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  glow(ctx, lx + 96, ly + 30, 300, 'rgba(255,206,140,1)', 0.5);
  const cone = ctx.createLinearGradient(0, ly, 0, 1450);
  cone.addColorStop(0, 'rgba(255,206,140,0.13)');
  cone.addColorStop(0.5, 'rgba(255,198,130,0.06)');
  cone.addColorStop(1, 'rgba(255,190,110,0)');
  ctx.save();
  ctx.fillStyle = cone;
  ctx.beginPath();
  ctx.moveTo(lx + 78, ly + 26); ctx.lineTo(lx + 118, ly + 26);
  ctx.lineTo(lx + 300, 1460); ctx.lineTo(lx - 110, 1460);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,198,130,0.035)';
  ctx.beginPath();
  ctx.moveTo(lx + 70, ly + 26); ctx.lineTo(lx + 126, ly + 26);
  ctx.lineTo(lx + 360, 1460); ctx.lineTo(lx - 200, 1460);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  // 地面反光
  ctx.save();
  ctx.fillStyle = 'rgba(255,206,140,0.08)';
  ctx.beginPath(); ctx.ellipse(lx + 90, 1430, 210, 26, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.restore();

  // 门的倒影
  if (doorOpen > 0.02) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const rf = ctx.createLinearGradient(0, 1330, 0, 1560);
    rf.addColorStop(0, `rgba(255,190,110,${0.22 * doorOpen})`);
    rf.addColorStop(0.5, `rgba(250,170,90,${0.09 * doorOpen})`);
    rf.addColorStop(1, 'rgba(240,150,70,0)');
    ctx.fillStyle = rf;
    ctx.fillRect(dx + 8, 1330, dw - 16, 230);
    ctx.fillStyle = `rgba(255,206,140,${0.10 * doorOpen})`;
    ctx.fillRect(dx + 20, 1330, dw - 40, 160);
    ctx.restore();
  }
  // 灯下积水的一小片反光
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const lp = radial(ctx, lx + 95, 1425, 120, [
    [0, 'rgba(255,206,140,0.10)'], [0.5, 'rgba(255,196,126,0.04)'], [1, 'rgba(255,190,110,0)'],
  ]);
  ctx.fillStyle = lp;
  ctx.beginPath();
  ctx.ellipse(lx + 95, 1425, 120, 46, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // 雨滴涟漪
  const rp = mulberry32(707);
  for (let i = 0; i < 14; i++) {
    const bx = 60 + rp() * 960, by = 1360 + rp() * 460;
    const ph = ((t * (0.5 + rp() * 0.5) + rp()) % 1);
    const rad = 6 + ph * 34;
    ctx.strokeStyle = `rgba(190,210,240,${(1 - ph) * 0.16})`;
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.ellipse(bx, by, rad, rad * 0.28, 0, 0, Math.PI * 2); ctx.stroke();
  }
  // 潮湿反光条
  const rr = mulberry32(303);
  for (let i = 0; i < 40; i++) {
    const x = rr() * W, y = 1380 + rr() * 460, hh = 20 + rr() * 90;
    ctx.fillStyle = `rgba(150,180,220,${0.015 + rr() * 0.03})`;
    ctx.fillRect(x, y, 2 + rr() * 5, hh);
  }
}

export function scene2(ctx, t) {
  const lt = t - 4;
  const doorOpen = smooth(seg(lt, 1.0, 2.9)) * 0.72 + smooth(seg(lt, 5.2, 6.0)) * 0.28;
  const zoom = lerp(1.04, 1.16, easeInOut(seg(lt, 0, 6)));
  ctx.save();
  cam(ctx, 610, 1040, zoom, 0);
  streetBg(ctx, t, doorOpen);

  // 人物：从右侧走入
  let x = lerp(1250, 800, easeInOut(seg(lt, 0.25, 3.7)));
  const walking = lt < 3.75 ? 1 : 0;
  const bob = walking * Math.abs(Math.sin(lt * 4.4)) * 3;
  // 到门口后抬头
  const look = smooth(seg(lt, 3.9, 5.1));
  const reach = smooth(seg(lt, 4.6, 5.6));
  const arm = reach > 0.01 ? { a: lerp(0.1, 1.35, reach), b: 0.1 } : null;
  drawStick(ctx, {
    x, y: 1400 - bob, scale: 1.02, facing: -1, walk: walking, phase: lt * 4.6,
    lean: 0.06 + walking * 0.05, headDrop: 0.55 - look * 0.45,
    headTilt: -0.22 * look, time: t,
    shadow: 0.75, scarfFlow: 0.8 + walking * 0.7, lineW: 9, armL: arm,
  });

  // 地面倒影
  ctx.save();
  ctx.globalAlpha = 0.035;
  ctx.translate(0, 2800);
  ctx.scale(1, -1);
  drawStick(ctx, {
    x, y: 1400 - bob, scale: 1.02, facing: -1, walk: walking, phase: lt * 4.6,
    lean: 0.06, headDrop: 0.55 - look * 0.45, time: t, scarfFlow: 1.4, lineW: 9, alpha: 0.8,
  });
  ctx.restore();

  ctx.restore();

  rain(ctx, t, 1.0, 0.9);
  // 雨雾
  ctx.fillStyle = lin(ctx, 0, 900, 0, H, [[0, 'rgba(90,120,160,0.05)'], [1, 'rgba(40,60,90,0.10)']]);
  ctx.fillRect(0, 700, W, H - 700);

  // 地点卡：让观众一眼知道这是哪里
  const locA = fades(t, 4.35, 4.95, 6.5, 7.3);
  if (locA > 0.001) {
    text(ctx, '午夜 · 失物招领处', 540, 252, {
      size: 36, font: 'SerifSC', color: 'rgba(244,236,220,0.92)', spacing: 8, tracking: 4, alpha: locA,
    });
    ctx.save();
    ctx.strokeStyle = `rgba(201,160,102,${0.42 * locA})`;
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(400, 288); ctx.lineTo(680, 288); ctx.stroke();
    ctx.restore();
  }
  chapter(ctx, 'EP.01', 0.28);
}

function lgSeg(t, a, b) { return smooth(seg(t, a, b)); }

/* ══════════════════ 室内通用基底 ══════════════════ */
function interior(ctx, t, o = {}) {
  const { lampPulse = 1, warm = 0, zoom = 1, cx = 540, cy = 1150, blurWall = 0 } = o;
  const backY = 1450;
  // 背景
  ctx.fillStyle = lin(ctx, 0, 0, 0, H, [[0, '#0b0806'], [0.5, '#171009'], [1, '#090604']]);
  ctx.fillRect(0, 0, W, H);
  bloomScreen(ctx, 560, 700, 800, 'rgba(255,170,80,1)', 0.28 + warm * 0.1);

  ctx.save();
  cam(ctx, cx, cy, zoom, 0);

  // 抽屉墙
  drawDrawerWall(ctx, {
    x: 540, y: 640, w: 940, h: 740, alpha: 1,
    glowCell: o.glowCell ?? -1, glowA: o.glowA || 0, open: o.open || 0, t,
  });

  // 墙面压暗 + 暖光
  ctx.fillStyle = lin(ctx, 0, 250, 0, 1010, [[0, 'rgba(4,3,2,0.55)'], [0.45, 'rgba(4,3,2,0.18)'], [1, 'rgba(4,3,2,0.42)']]);
  ctx.fillRect(60, 250, 960, 770);
  const side = ctx.createLinearGradient(0, 0, W, 0);
  side.addColorStop(0, 'rgba(3,2,2,0.55)');
  side.addColorStop(0.2, 'rgba(3,2,2,0)');
  side.addColorStop(0.8, 'rgba(3,2,2,0)');
  side.addColorStop(1, 'rgba(3,2,2,0.55)');
  ctx.fillStyle = side;
  ctx.fillRect(0, 250, W, 770);
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  glow(ctx, 560, 660, 600, 'rgba(255,168,76,1)', 0.20 * lampPulse);
  ctx.restore();

  // 搁板 + 旧钥匙
  ctx.fillStyle = lin(ctx, 0, 1010, 0, 1042, [[0, '#4a3422'], [1, '#2a1c12']]);
  ctx.fillRect(90, 1010, 900, 32);
  ctx.fillStyle = 'rgba(255,214,160,0.12)';
  ctx.fillRect(90, 1010, 900, 3);
  const kr = mulberry32(515);
  for (let i = 0; i < 5; i++) {
    const kx = 180 + i * 170 + kr() * 40;
    const ky = 1042 + 6;
    const sway = Math.sin(t * 0.9 + i) * 2;
    ctx.save();
    ctx.translate(kx, ky); ctx.rotate(sway * 0.01);
    ctx.strokeStyle = 'rgba(190,160,110,0.35)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 28); ctx.stroke();
    ctx.strokeStyle = 'rgba(201,170,116,0.5)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 34, 7, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 41); ctx.lineTo(0, 58); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 52); ctx.lineTo(8, 52); ctx.stroke();
    ctx.restore();
  }
  // 搁板投影
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(90, 1042, 900, 16);

  // 地板
  ctx.fillStyle = lin(ctx, 0, 1400, 0, H, [[0, '#1a120c'], [1, '#070403']]);
  ctx.fillRect(-300, 1380, W + 600, 600);

  // 柜台下的地面
  ctx.fillStyle = lin(ctx, 0, 1580, 0, H, [[0, '#140d08'], [1, '#060303']]);
  ctx.fillRect(-200, 1580, W + 400, 500);

  // 吊灯
  const lx = 560, ly = 660;
  ctx.strokeStyle = '#1c150f'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(lx, 0); ctx.lineTo(lx, ly - 66); ctx.stroke();
  ctx.fillStyle = '#2a1e14';
  ctx.beginPath();
  ctx.moveTo(lx - 74, ly - 20); ctx.lineTo(lx + 74, ly - 20);
  ctx.lineTo(lx + 34, ly + 26); ctx.lineTo(lx - 34, ly + 26);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(201,160,102,0.35)';
  ctx.fillRect(lx - 74, ly - 23, 148, 4);
  ctx.fillStyle = '#ffe6b8';
  ctx.beginPath(); ctx.ellipse(lx, ly + 28, 26, 9, 0, 0, Math.PI * 2); ctx.fill();
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  glow(ctx, lx, ly + 24, 380, 'rgba(255,204,136,1)', 0.52 * lampPulse);
  const cone = ctx.createLinearGradient(0, ly, 0, backY);
  cone.addColorStop(0, 'rgba(255,200,130,0.15)');
  cone.addColorStop(1, 'rgba(255,180,100,0)');
  ctx.save();
  const layers = [[360, 0.35], [300, 0.45], [230, 0.6]];
  for (const [ww, aa] of layers) {
    const cg = ctx.createLinearGradient(0, ly, 0, backY);
    cg.addColorStop(0, `rgba(255,204,140,${0.13 * aa})`);
    cg.addColorStop(0.6, `rgba(255,190,120,${0.05 * aa})`);
    cg.addColorStop(1, 'rgba(255,180,100,0)');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.moveTo(lx - 70, ly + 10); ctx.lineTo(lx + 70, ly + 10);
    ctx.lineTo(lx + ww, backY); ctx.lineTo(lx - ww, backY);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  ctx.restore();

  // 顶部压暗，给字幕留出干净的暗区
  ctx.fillStyle = lin(ctx, 0, 0, 0, 440, [[0, 'rgba(4,3,2,0.92)'], [0.55, 'rgba(4,3,2,0.55)'], [1, 'rgba(4,3,2,0)']]);
  ctx.fillRect(-300, -200, W + 600, 640);

  dust(ctx, t, 60, 71, [220, 620, 640, 700], 0.8);
}

// 柜台：独立的旧木柜台，店长站在台子右侧（不再被挡住）
function counter(ctx, t) {
  const x0 = -80, x1 = 900, backY = 1468, frontY = 1504, faceBottom = 1680;
  // 地面投影
  ctx.save();
  const sh = radial(ctx, (x0 + x1) / 2, faceBottom + 24, 560, [
    [0, 'rgba(0,0,0,0.55)'], [0.55, 'rgba(0,0,0,0.28)'], [1, 'rgba(0,0,0,0)'],
  ]);
  ctx.fillStyle = sh;
  ctx.fillRect((x0 + x1) / 2 - 620, faceBottom - 60, 1240, 180);
  ctx.restore();
  // 台面
  ctx.fillStyle = lin(ctx, 0, backY, 0, frontY, [[0, '#6a4b2e'], [0.55, '#573a22'], [1, '#7d5634']]);
  ctx.fillRect(x0, backY, x1 - x0, frontY - backY);
  ctx.strokeStyle = 'rgba(50,34,20,0.30)'; ctx.lineWidth = 1.5;
  for (let i = 0; i < 5; i++) {
    const yy = backY + 7 + i * 7;
    ctx.beginPath(); ctx.moveTo(x0, yy); ctx.lineTo(x1, yy); ctx.stroke();
  }
  // 右端侧面
  ctx.fillStyle = lin(ctx, x1, 0, x1 + 28, 0, [[0, '#3a2616'], [1, '#1d120a']]);
  ctx.fillRect(x1, backY, 28, faceBottom - backY);
  // 正面
  ctx.fillStyle = lin(ctx, 0, frontY, 0, faceBottom, [[0, '#402a17'], [0.45, '#2a1b10'], [1, '#140d07']]);
  ctx.fillRect(x0, frontY, x1 - x0, faceBottom - frontY);
  ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 3;
  for (let i = 0; i < 3; i++) {
    const px = 30 + i * 290;
    ctx.strokeRect(px, frontY + 30, 240, 110);
    ctx.fillStyle = 'rgba(255,180,110,0.045)';
    ctx.fillRect(px, frontY + 30, 240, 110);
    ctx.fillStyle = 'rgba(190,150,96,0.4)';
    rrect(ctx, px + 96, frontY + 78, 48, 7, 3.5); ctx.fill();
  }
  // 顶沿高光
  ctx.fillStyle = 'rgba(255,222,170,0.45)';
  ctx.fillRect(x0, backY - 2, x1 - x0, 4);
  ctx.fillStyle = 'rgba(255,214,160,0.32)';
  ctx.fillRect(x0, frontY - 3, x1 - x0, 4);
  // 台面暖光
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const topG = ctx.createLinearGradient(0, backY, 0, frontY);
  topG.addColorStop(0, 'rgba(255,196,120,0.16)');
  topG.addColorStop(0.7, 'rgba(255,180,100,0.06)');
  topG.addColorStop(1, 'rgba(255,170,90,0)');
  ctx.fillStyle = topG;
  ctx.fillRect(x0, backY, x1 - x0, frontY - backY);
  ctx.restore();
}

function shopkeeper(ctx, t, o = {}) {
  const { x = 870, y = 1520, facing = -1, scale = 1.55, lean = 0, headShake = 0, arm = null, time = t, alpha = 1 } = o;
  // 旧围裙：给火柴人一个“店长”的体块
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  ctx.scale(facing * scale, scale);
  ctx.fillStyle = 'rgba(56,76,84,0.97)';
  ctx.beginPath();
  ctx.moveTo(-31, -254);
  ctx.lineTo(-40, -142);
  ctx.quadraticCurveTo(0, -128, 40, -142);
  ctx.lineTo(31, -254);
  ctx.quadraticCurveTo(0, -240, -31, -254);
  ctx.closePath();
  ctx.fill();
  // 灯光侧边缘，避免围裙在暗背景里糊掉
  ctx.strokeStyle = 'rgba(186,216,222,0.6)';
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(-31, -254); ctx.lineTo(-40, -142); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,198,132,0.30)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(31, -254); ctx.lineTo(40, -142); ctx.stroke();
  ctx.fillStyle = 'rgba(24,36,40,0.92)';
  rrect(ctx, -30, -214, 60, 52, 4); ctx.fill();
  ctx.strokeStyle = 'rgba(201,160,102,0.32)'; ctx.lineWidth = 2;
  rrect(ctx, -30, -214, 60, 52, 4); ctx.stroke();
  // 围裙肩带
  ctx.strokeStyle = 'rgba(44,58,62,0.95)'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-20, -252); ctx.lineTo(-10, -238); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(20, -252); ctx.lineTo(10, -238); ctx.stroke();
  ctx.restore();
  drawStick(ctx, {
    x, y, scale, facing, time, walk: 0, phase: 0, lean,
    headDrop: 0.12, headTilt: -headShake * 0.16,
    armL: arm, scarf: 0, scarfFlow: 0.22, shadow: 0, lineW: 8.5, alpha,
    hat: 1, monocle: 1, beard: 1,
  });
}

/* ══════════════════ 03 · 寻找失物 ══════════════════ */
export function scene3(ctx, t) {
  const lt = t - 10;
  const glowA = smooth(seg(lt, 3.5, 4.8));
  const open = smooth(seg(lt, 4.35, 5.15));
  const zoom = lerp(1.0, 1.055, easeInOut(seg(lt, 0, 4))) + 0.025 * smooth(seg(lt, 4, 6));
  const cy = lerp(1120, 1065, easeInOut(seg(lt, 3.2, 6)));
  ctx.save();
  interior(ctx, t, { glowCell: 22, glowA, open, cx: 540, cy, zoom });

  // 店长：柜台后侧；看见日历后抬头，转向抽屉墙
  const turn = smooth(seg(lt, 3.4, 4.6));
  const lean = smooth(seg(lt, 1.4, 2.5)) * 0.12;
  shopkeeper(ctx, t, {
    x: 840, y: 1672, scale: 1.76, lean: lean + turn * 0.05,
    arm: { a: lerp(0.55, 1.46, turn), b: lerp(0.95, 0.22, turn) },
  });

  counter(ctx, t);

  // 登记册（台面上，靠近店长）
  drawLedger(ctx, { x: 760, y: 1392, w: 260, h: 150, rot: -0.05 });

  // 顾客走进来（柜台前侧，靠近镜头）
  const cxs = lerp(-120, 280, easeInOut(seg(lt, 0.1, 1.7)));
  const walking = lt < 1.8 ? 1 : 0;
  const reach = smooth(seg(lt, 1.95, 2.65));
  drawStick(ctx, {
    x: cxs, y: 1780, scale: 2.0, facing: 1, walk: walking, phase: lt * 4.0,
    lean: 0.04, headDrop: 0.35, time: t, shadow: 0.5, scarfFlow: 0.7, lineW: 8.5,
    armL: reach > 0 ? { a: lerp(0.1, 1.05, reach), b: 0.75 } : null,
  });

  // 递出的日历：举高一点，让“缺了星期天”看得清
  const rise = smooth(seg(lt, 1.95, 2.7));
  if (rise > 0.01) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    glow(ctx, 486, 1300, 230, 'rgba(255,196,120,1)', 0.16 * rise);
    ctx.restore();
    drawCalendar(ctx, {
      x: lerp(430, 486, rise), y: lerp(1530, 1296, rise),
      w: lerp(150, 246, rise), h: lerp(186, 304, rise),
      rot: -0.05, hole: 1, holeGlow: 0.7, alpha: rise,
    });
  }

  // 抽屉打开，旧怀表从抽屉里浮出来
  if (glowA > 0.01) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    glow(ctx, 831, 600, 330, 'rgba(255,190,100,1)', 0.25 * glowA);
    ctx.restore();
  }
  const fly = seg(lt, 4.8, 5.9);
  if (fly > 0.01) {
    const u = 1 - fly;
    const wx = u * u * 831 + 2 * u * fly * 938 + fly * fly * 700;
    const wy = u * u * 606 + 2 * u * fly * 1010 + fly * fly * 1330;
    // 从抽屉到怀表的光路，交代“表是从这里拿出来的”
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.strokeStyle = `rgba(255,210,146,${0.30 * fly})`;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(831, 610);
    ctx.quadraticCurveTo(938, 1010, wx, wy);
    ctx.stroke();
    for (let i = 1; i < 6; i++) {
      const q = i / 6;
      const px = (1 - q) * (1 - q) * 831 + 2 * (1 - q) * q * 938 + q * q * wx;
      const py = (1 - q) * (1 - q) * 610 + 2 * (1 - q) * q * 1010 + q * q * wy;
      ctx.fillStyle = `rgba(255,226,178,${0.35 * fly})`;
      ctx.beginPath(); ctx.arc(px, py, 2.2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    drawPocketWatch(ctx, {
      x: wx, y: wy, r: lerp(34, 64, fly), rot: -0.2 + fly * 0.3,
      handA: 1.1 + fly * 0.4, secA: -lt * 6, glowA: 0.5 + 0.4 * fly, chain: false,
    });
    goldMotes(ctx, t, wx, wy, 0.5 + fly * 0.4, 0.3 * fly, 14.8);
  }
  ctx.restore();

  // 字幕：把动作说明白
  caption(ctx, ['店长找出了一只旧怀表。'], fades(t, 14.2, 14.8, 15.5, 15.95), 1710, 38);
  chapter(ctx, 'EP.01', 0.26);
}

/* ══════════════════ 04 · 怀表开启 ══════════════════ */
const debris = [
  { x: 210, y: 470, kind: 'clock', rot: -0.2, d: 0.2 },
  { x: 880, y: 430, kind: 'msg', rot: 0.14, d: 0.55 },
  { x: 180, y: 900, kind: 'list', rot: 0.1, d: 1.0 },
  { x: 900, y: 1010, kind: 'clock', rot: 0.3, d: 1.4 },
  { x: 300, y: 1290, kind: 'msg', rot: -0.13, d: 0.75 },
  { x: 840, y: 1420, kind: 'list', rot: -0.18, d: 1.2 },
];

function drawDebris(ctx, t, lt, push) {
  const appear = smooth(seg(lt, 2.2, 3.2));
  const dissolve = smooth(seg(lt, 5.2, 6.9));
  const a = appear * (1 - dissolve);
  if (a <= 0.01) return;
  for (const d of debris) {
    const k = clamp((lt - 2.0 - d.d) / 3.5);
    const pull = push * (0.25 + k * 0.9);
    const x = lerp(d.x, 540, pull), y = lerp(d.y, 1010, pull);
    const s = lerp(1, 0.25, pull);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.translate(x, y); ctx.rotate(d.rot + lt * 0.05); ctx.scale(s, s);
    ctx.shadowColor = 'rgba(255,190,110,0.55)';
    ctx.shadowBlur = 22;
    if (d.kind === 'clock') {
      ctx.fillStyle = 'rgba(18,22,32,0.85)';
      ctx.beginPath(); ctx.arc(0, 0, 74, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(220,230,250,0.5)'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(0, 0, 74, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(240,235,220,0.75)'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -50); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(34, 22); ctx.stroke();
    } else if (d.kind === 'msg') {
      ctx.fillStyle = 'rgba(228,232,240,0.92)';
      rrect(ctx, -88, -40, 176, 80, 18); ctx.fill();
      ctx.fillStyle = 'rgba(180,30,30,0.95)';
      ctx.beginPath(); ctx.arc(66, -28, 18, 0, Math.PI * 2); ctx.fill();
      text(ctx, '99+', 66, -27, { size: 18, font: 'sans-serif', color: '#fff' });
      text(ctx, '在吗？', -58, 0, { size: 26, font: 'SerifSC', color: '#3a4150', align: 'left' });
    } else {
      ctx.strokeStyle = 'rgba(230,232,238,0.9)'; ctx.lineWidth = 3;
      ctx.fillStyle = 'rgba(20,24,34,0.7)';
      rrect(ctx, -96, -64, 192, 128, 10); ctx.fill(); ctx.stroke();
      for (let i = 0; i < 3; i++) {
        ctx.strokeStyle = 'rgba(220,225,235,0.7)'; ctx.lineWidth = 2;
        ctx.strokeRect(-70, -42 + i * 34, 14, 14);
        ctx.beginPath(); ctx.moveTo(-44, -34 + i * 34); ctx.lineTo(70, -34 + i * 34); ctx.stroke();
      }
    }
    ctx.restore();
  }
}

export function scene4(ctx, t) {
  const lt = t - 16;
  // 暗场
  ctx.fillStyle = lin(ctx, 0, 0, 0, H, [[0, '#070606'], [0.5, '#120d09'], [1, '#050404']]);
  ctx.fillRect(0, 0, W, H);
  bloomScreen(ctx, 540, 1010, 900, 'rgba(255,170,80,1)', 0.22 + smooth(seg(lt, 2, 6)) * 0.28);

  const zoom = 1.06 + 3.7 * easeIn(seg(lt, 2.6, 6.4));
  const push = easeIn(seg(lt, 3.2, 6.2));
  const glowA = smooth(seg(lt, 0.8, 2.4));
  ctx.save();
  cam(ctx, 540, 1010, zoom, lt * 0.006);

  // 台面
  ctx.fillStyle = lin(ctx, 0, 1330, 0, 1700, [[0, '#241811'], [1, '#0b0705']]);
  ctx.fillRect(-1400, 1330, 3600, 900);
  ctx.fillStyle = 'rgba(255,196,128,0.10)';
  ctx.fillRect(-1400, 1330, 3600, 3);

  // 背后抽屉虚影
  ctx.save();
  ctx.globalAlpha = 0.14;
  drawDrawerWall(ctx, { x: 540, y: 520, w: 1100, h: 760, alpha: 1 });
  ctx.restore();

  // 怀表
  const handA = 1.9 - lt * 0.1 - Math.pow(clamp((lt - 2.6) / 2.2), 2) * 16;
  drawPocketWatch(ctx, {
    x: 540, y: 1010, r: 200, rot: -0.06, handA, secA: -lt * 8,
    glowA: 0.35 + glowA * 0.5, chain: true,
  });
  // 桌面倒影
  ctx.save();
  ctx.globalAlpha = 0.075;
  ctx.translate(0, 2420);
  ctx.scale(1, -1);
  drawPocketWatch(ctx, {
    x: 540, y: 1010, r: 200, rot: -0.06, handA, secA: -lt * 8, glowA: 0, chain: false,
  });
  ctx.restore();

  // 金色粒子
  goldMotes(ctx, t, 540, 1010, 1 + push * 0.6, 0.55 + push * 0.4, 16.9);

  // 逆向旋转的光弧：把“时间倒流”画出来
  const rev = smooth(seg(lt, 2.8, 3.8)) * (1 - smooth(seg(lt, 6.0, 6.8)));
  if (rev > 0.01) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const r0 = 238 + i * 32;
      const a0 = 0.5 + i * 0.8 + lt * 1.5;
      ctx.strokeStyle = `rgba(255,226,176,${0.18 * rev * (1 - i * 0.22)})`;
      ctx.lineWidth = 2.6 - i * 0.4;
      ctx.beginPath();
      ctx.arc(540, 1010, r0, a0, a0 + 1.55, true);
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();

  // 屏幕空间的时间碎片
  drawDebris(ctx, t, lt, push);

  // 中心光晕
  if (lt > 4.4) {
    const k = smooth(seg(lt, 4.4, 7));
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    glow(ctx, 540, 1010, 600 + k * 700, 'rgba(255,226,168,1)', 0.5 * k);
    ctx.restore();
  }
  chapter(ctx, 'EP.01', 0.2);
  caption(ctx, ['怀表倒转，时间开始倒流。'], fades(t, 17.5, 18.1, 19.3, 20.0), 1712, 38);

  // 金色转场
  const flash = smooth(seg(lt, 6.2, 7.0));
  if (flash > 0) {
    ctx.save();
    ctx.globalAlpha = flash;
    ctx.fillStyle = 'rgba(255,229,178,0.92)';
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
}

/* ══════════════════ 05 · 童年的星期天 ══════════════════ */
export function scene5(ctx, t) {
  const lt = t - 23;
  const sky = lin(ctx, 0, 0, 0, H, [[0, '#0a1426'], [0.35, '#122036'], [0.62, '#1b2c44'], [1, '#0a131c']]);
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  stars(ctx, t, 0.85, 44);

  const zoom = lerp(1.04, 1.0, easeInOut(seg(lt, 0, 6)));
  const cy = lerp(1040, 930, easeInOut(seg(lt, 0, 9)));
  ctx.save();
  cam(ctx, 540, cy, zoom, 0);

  // 月亮
  drawMoon(ctx, 540, 640, 310, 1, 0.55);
  // 云
  cloudBand(ctx, 300 + Math.sin(t * 0.08) * 60, 1010, 900, 90, 0.75, '18,28,46');
  cloudBand(ctx, 760 + Math.cos(t * 0.06) * 70, 1190, 800, 70, 0.65, '20,30,48');

  // 残余金色粒子
  const moteFade = 1 - smooth(seg(lt, 0, 2.6));
  if (moteFade > 0.01) goldMotes(ctx, t, 540, 760, 2.6, 0.55 * moteFade, 22.4);

  // 草地
  grassField(ctx, t, 1510, 1);

  // —— 人物：先看见“现在的他”，再看见“小时候的他”
  const groundY = 1600;
  const adultIn = smooth(seg(lt, 0.1, 0.9));
  const adultOut = smooth(seg(lt, 2.9, 4.7));
  const adultA = adultIn * (1 - adultOut);
  if (adultA > 0.01) {
    drawStick(ctx, {
      x: 272, y: groundY, scale: 1.36, facing: 1, walk: 0, phase: 0,
      lean: 0.03, headDrop: 0.06, headTilt: 0.08, time: t,
      shadow: 0.5, scarfFlow: 0.72 + Math.sin(t * 0.8) * 0.12,
      lineW: 8.5, alpha: adultA, glowA: 0.22 + adultOut * 1.1,
    });
  }
  // 成年身影化作金色粒子，只留下孩子
  if (adultOut > 0.01) {
    goldMotes(ctx, t, 272, 1440, 0.55, 0.62 * adultOut, 25.9);
  }

  const childIn = smooth(seg(lt, 1.0, 1.7));
  const walkIn = easeOut(seg(lt, 1.0, 3.3));
  const childX = lerp(1020, 612, walkIn);
  const running = lt < 3.35 ? 1 : 0;
  const turnK = smooth(seg(lt, 3.25, 3.8));
  const childFacing = lerp(-1, 1, turnK);
  const lieK = smooth(seg(lt, 5.7, 6.9));

  if (childIn > 0.01 && lieK < 0.99) {
    const armUp = smooth(seg(lt, 3.4, 3.9));
    const cres = drawStick(ctx, {
      x: childX, y: groundY, scale: 0.86, facing: childFacing,
      walk: running, run: running * 0.35, phase: lt * 4.2,
      lean: 0.05, headDrop: 0.1, time: t, shadow: 0.5,
      scarfFlow: 0.85 + Math.sin(t * 0.9) * 0.15, lineW: 8.5,
      child: 1, alpha: childIn * (1 - lieK), glowA: 0.35,
      armL: { a: lerp(0.62, 1.12, armUp), b: lerp(0.72, 0.16, armUp) },
    });
    // 手里的纸飞机（抛出前）
    if (lt < 4.05) {
      drawPaperPlane(
        ctx,
        cres.hand[0] + childFacing * 40, cres.hand[1] - 20,
        1.0, -0.22 + Math.sin(t * 2) * 0.04, childIn * (1 - lieK),
      );
    }
  }

  // 纸飞机飞出
  const flyP = seg(lt, 4.0, 6.6);
  if (flyP > 0 && flyP < 1) {
    const flyX = lerp(700, 910, flyP);
    const flyY = lerp(1424, 1070, flyP) - Math.sin(flyP * Math.PI) * 96;
    drawPaperPlane(ctx, flyX, flyY, lerp(1.05, 0.76, flyP), -0.32 - flyP * 0.46 + Math.sin(flyP * 12) * 0.05, 1 - smooth(seg(flyP, 0.75, 1)));
  }

  if (lieK > 0.02) {
    drawLying(ctx, {
      x: 576, y: groundY + 8, scale: 1.42, facing: 1, alpha: lieK, time: t,
      child: 1, breath: 1, lineW: 8, glowA: 0.5,
    });
  }

  // 萤火
  const fr = mulberry32(606);
  for (let i = 0; i < 15; i++) {
    const bx = 90 + fr() * 900, by = 1440 + fr() * 240, ph = fr() * 9;
    const a = 0.3 + 0.45 * (0.5 + 0.5 * Math.sin(t * 1.3 + ph));
    const x = bx + Math.sin(t * 0.5 + ph) * 22;
    const y = by + Math.cos(t * 0.4 + ph) * 14;
    const rr2 = 8 + fr() * 6;
    const g = radial(ctx, x, y, rr2, [[0, `rgba(255,226,158,${a})`], [0.3, `rgba(255,194,96,${a * 0.45})`], [1, 'rgba(255,180,80,0)']]);
    ctx.fillStyle = g; ctx.fillRect(x - rr2, y - rr2, rr2 * 2, rr2 * 2);
  }
  ctx.restore();

  chapter(ctx, 'EP.01', 0.18 * (1 - smooth(seg(lt, 8, 10))));
  caption(ctx, ['他回到了小时候的星期天。'], fades(t, 23.7, 24.4, 26.2, 26.9), 1712, 40);
  caption(ctx, ['那时候，星期天很长。'], fades(t, 27.2, 27.9, 29.8, 30.5), 1712, 40);

  // 收尾压暗
  const dark = smooth(seg(lt, 9.2, 10));
  if (dark > 0) {
    ctx.fillStyle = `rgba(3,5,9,${dark * 0.9})`;
    ctx.fillRect(0, 0, W, H);
  }
}

/* ══════════════════ 06 · 归还星期天 ══════════════════ */
export function scene6(ctx, t) {
  const lt = t - 33;
  const zoom = lerp(1.02, 1.085, easeInOut(seg(lt, 0, 8)));
  ctx.save();
  interior(ctx, t, { warm: 1, glowCell: 22, glowA: 0.18, cx: 540, cy: 1100, zoom });

  // 店长：柜台后侧，先画，之后被柜台前沿遮住下半身
  const shake = Math.sin(lt * 5.4) * smooth(seg(lt, 2.2, 2.7)) * (1 - smooth(seg(lt, 3.3, 3.7)));
  const armPush = smooth(seg(lt, 2.9, 3.6));
  shopkeeper(ctx, t, {
    x: 840, y: 1672, scale: 1.76, lean: 0.1, headShake: shake * 0.55,
    arm: { a: lerp(0.58, 0.88, armPush), b: lerp(0.72, 0.98, armPush) },
  });

  counter(ctx, t);

  // 登记册
  drawLedger(ctx, { x: 760, y: 1392, w: 260, h: 150, rot: -0.05 });

  // 顾客（柜台前侧，靠近镜头）
  drawStick(ctx, {
    x: 280, y: 1780, scale: 2.0, facing: 1, walk: 0, phase: 0,
    lean: 0.03, headDrop: 0.26, time: t, shadow: 0.5,
    scarfFlow: 0.72, lineW: 8.5,
    armL: { a: 0.95, b: 0.45 },
  });

  // 推回怀表
  const slide = easeInOut(seg(lt, 2.9, 4.0));
  const watchX = lerp(800, 730, slide);
  // 台面上的表链，提示这是怀表
  ctx.save();
  ctx.strokeStyle = 'rgba(201,160,102,0.6)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(watchX, 1412 - 62);
  ctx.quadraticCurveTo(watchX + 64, 1452, watchX + 102, 1432);
  ctx.stroke();
  ctx.restore();
  drawPocketWatch(ctx, {
    x: watchX, y: 1412, r: 62, rot: -0.12 + slide * 0.22, handA: 1.2,
    glowA: 0.5 + 0.3 * slide, chain: false,
  });
  // 推表轨迹
  if (slide > 0.01 && slide < 0.99) {
    ctx.save();
    ctx.globalAlpha = 0.22;
    ctx.strokeStyle = '#ffd9a0'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(800, 1412); ctx.lineTo(watchX, 1412); ctx.stroke();
    ctx.restore();
  }

  // 复原的日历
  drawCalendar(ctx, {
    x: 480, y: 1368, w: 164, h: 206, rot: -0.07, hole: 0, holeGlow: 0.4,
    alpha: 0.97,
  });
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  glow(ctx, 480, 1368, 200, 'rgba(255,198,120,1)', 0.30);
  ctx.restore();

  // 钱包：先递过去，被推回来
  const walletUp = smooth(seg(lt, 0.7, 1.5));
  const walletPush = smooth(seg(lt, 1.5, 2.4));
  const walletBack = smooth(seg(lt, 3.4, 4.6));
  const walletX = lerp(lerp(400, 646, walletPush), 402, walletBack);
  if (walletUp > 0.01) {
    ctx.save();
    ctx.translate(walletX, lerp(1620, 1466, walletUp));
    ctx.rotate(-0.16 + 0.06 * walletPush - 0.06 * walletBack);
    ctx.globalAlpha = walletUp;
    ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 20;
    ctx.fillStyle = '#3a2a1c';
    rrect(ctx, -48, -32, 96, 64, 7); ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = 'rgba(201,160,102,0.6)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = 'rgba(255,224,170,0.65)';
    ctx.fillRect(-40, -18, 80, 8);
    ctx.fillStyle = '#c8453a';
    ctx.beginPath(); ctx.arc(36, 16, 7, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  const ca1 = fades(t, 34.5, 35.1, 36.1, 36.7);
  const ca2 = fades(t, 37.0, 37.7, 40.2, 40.9);
  const ca = Math.max(ca1, ca2);
  if (ca > 0.01) {
    // 字幕区柔光压暗，保证在抽屉墙与灯线前的可读性
    const sg = lin(ctx, 0, 140, 0, 500, [
      [0, 'rgba(4,3,2,0)'], [0.28, `rgba(4,3,2,${0.46 * ca})`],
      [0.72, `rgba(4,3,2,${0.46 * ca})`], [1, 'rgba(4,3,2,0)'],
    ]);
    ctx.fillStyle = sg;
    ctx.fillRect(0, 140, W, 360);
  }
  caption(ctx, ['不要钱。'], ca1, 262, 48);
  caption(ctx, ['下一个星期天，留给自己。'], ca2, 348, 46);
  chapter(ctx, 'EP.01', 0.24);
}

/* ══════════════════ 07 · 失物档案 ══════════════════ */
function writeText(ctx, str, x, y, progress, opt = {}) {
  const { size = 48, font = 'SerifSC', color = '#3a2d20', align = 'left' } = opt;
  if (progress <= 0) return;
  ctx.save();
  ctx.font = `${size}px ${font}`;
  const w = ctx.measureText(str).width;
  const x0 = align === 'center' ? x - w / 2 : x;
  ctx.beginPath();
  ctx.rect(x0 - 4, y - size * 1.2, (w + 8) * clamp(progress), size * 2.4);
  ctx.clip();
  ctx.fillStyle = color;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x0, y);
  ctx.restore();
}

export function scene7(ctx, t) {
  const lt = t - 41;
  // 纸面
  ctx.fillStyle = '#d9cbb2'; ctx.fillRect(0, 0, W, H);
  const pg = ctx.createRadialGradient(400, 700, 100, 540, 960, 1300);
  pg.addColorStop(0, 'rgba(255,249,232,0.85)');
  pg.addColorStop(0.6, 'rgba(232,218,192,0.55)');
  pg.addColorStop(1, 'rgba(150,125,92,0.55)');
  ctx.fillStyle = pg; ctx.fillRect(0, 0, W, H);

  const shake = lt > 2.32 && lt < 2.62 ? (hash01(Math.floor(t * 30)) - 0.5) * 9 : 0;
  ctx.save();
  cam(ctx, 540 + shake, 960, 1.06 + lt * 0.004, -0.02);

  // 横线
  ctx.strokeStyle = 'rgba(130,104,74,0.22)'; ctx.lineWidth = 1.5;
  for (let i = 0; i < 26; i++) {
    ctx.beginPath(); ctx.moveTo(-120, 300 + i * 56); ctx.lineTo(1200, 300 + i * 56); ctx.stroke();
  }
  // 竖线
  ctx.strokeStyle = 'rgba(160,70,50,0.20)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(190, 180); ctx.lineTo(190, 1800); ctx.stroke();

  // 标题
  text(ctx, '失物登记册', 236, 300, { size: 74, font: 'SerifSC', color: 'rgba(52,40,28,0.92)', align: 'left', spacing: 8 });
  text(ctx, 'MIDNIGHT LOST & FOUND · LEDGER', 240, 358, { size: 20, font: 'sans-serif', color: 'rgba(90,72,52,0.55)', align: 'left', spacing: 3 });
  ctx.strokeStyle = 'rgba(60,44,30,0.5)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(236, 390); ctx.lineTo(940, 390); ctx.stroke();

  // 档案编号
  text(ctx, 'No. 000001', 930, 296, {
    size: 24, font: 'sans-serif', color: `rgba(158,52,40,${0.55 * seg(lt, 0.1, 0.5)})`,
    align: 'right', spacing: 2, weight: '',
  });

  // 条目
  const l1 = seg(lt, 0.25, 0.85);
  const l2 = seg(lt, 0.9, 1.5);
  writeText(ctx, '失物编号：001', 250, 552, l1, { size: 52 });
  writeText(ctx, '失物名称：星期天', 250, 672, l2, { size: 52 });
  writeText(ctx, '保管期限：永久', 250, 792, seg(lt, 1.6, 2.0), { size: 44, color: 'rgba(70,56,40,0.75)' });

  // 印章
  const st = easeOutBack(seg(lt, 2.35, 2.7), 2.4);
  if (st > 0.01) {
    ctx.save();
    ctx.translate(620, 1130);
    ctx.rotate(-0.14);
    ctx.scale(st, st);
    ctx.globalAlpha = clamp(st * 1.5);
    // 墨迹纹理
    const sr = mulberry32(99);
    ctx.strokeStyle = 'rgba(168,48,38,0.82)';
    ctx.lineWidth = 9;
    ctx.beginPath(); ctx.arc(0, 0, 138, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(0, 0, 116, 0, Math.PI * 2); ctx.stroke();
    text(ctx, '已归还', 0, 4, { size: 62, font: 'SerifSC', color: 'rgba(168,48,38,0.88)', spacing: 6, weight: '600' });
    text(ctx, 'RETURNED', 0, 62, { size: 20, font: 'sans-serif', color: 'rgba(168,48,38,0.7)', spacing: 4 });
    // 做旧缺口
    ctx.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 26; i++) {
      const a = sr() * Math.PI * 2, rr = 80 + sr() * 60;
      ctx.beginPath(); ctx.arc(Math.cos(a) * rr, Math.sin(a) * rr, 2 + sr() * 5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  // 落款
  text(ctx, '经手人：店长', 250, 1488, {
    size: 28, font: 'SerifSC', color: `rgba(80,62,44,${0.55 * seg(lt, 2.95, 3.35)})`, align: 'left', spacing: 3,
  });
  ctx.strokeStyle = `rgba(90,70,48,${0.28 * seg(lt, 2.95, 3.35)})`; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(250, 1508); ctx.lineTo(470, 1508); ctx.stroke();
  text(ctx, '——午夜失物招领处', 620, 1580, {
    size: 28, font: 'SerifSC', color: `rgba(90,72,50,${0.5 * seg(lt, 3.25, 3.65)})`, align: 'center', spacing: 3,
  });

  // 纸纹
  ctx.save();
  ctx.globalAlpha = 0.05;
  ctx.strokeStyle = '#5a462e';
  for (let i = 0; i < 200; i++) {
    const x = hash01(i) * 1300, y = hash01(i + 77) * 2000;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 14, y); ctx.stroke();
  }
  ctx.restore();
  ctx.restore();

  // 章落尘埃
  if (lt > 2.35 && lt < 3.45) {
    const k = seg(lt, 2.35, 3.45);
    const sr = mulberry32(25);
    for (let i = 0; i < 26; i++) {
      const a = sr() * Math.PI * 2, sp = 30 + sr() * 90;
      const x = 620 + Math.cos(a) * sp * k * 1.6;
      const y = 1130 + Math.sin(a) * sp * k * 1.6 + k * k * 40;
      ctx.fillStyle = `rgba(120,94,64,${(1 - k) * 0.5})`;
      ctx.beginPath(); ctx.arc(x, y, 1 + sr() * 2.4, 0, Math.PI * 2); ctx.fill();
    }
  }

  // 结尾片名（硬切入黑，避免纸面透出）
  if (lt > 4.05) {
    const title = smooth(seg(lt, 4.15, 4.8));
    ctx.save();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#05080e';
    ctx.fillRect(0, 0, W, H);
    // 夜空
    const sky = lin(ctx, 0, 0, 0, H, [[0, '#070c16'], [0.55, '#0b1220'], [1, '#04070c']]);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);
    bloomScreen(ctx, 540, 600, 660, 'rgba(120,150,210,1)', 0.20);
    drawMoon(ctx, 540, 596, 176, 0.95 * (0.4 + 0.6 * title), 0.1);

    text(ctx, '午夜失物招领处', 540, 1082, {
      size: 94, font: 'Smiley', color: 'rgba(246,240,228,0.97)', spacing: 9, alpha: title,
    });
    text(ctx, '找回那些长大以后，不小心弄丢的东西。', 540, 1190, {
      size: 30, font: 'SerifSC', color: 'rgba(224,214,198,0.72)', spacing: 3, alpha: title,
    });
    ctx.strokeStyle = `rgba(201,160,102,${0.40 * title})`; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(390, 1252); ctx.lineTo(690, 1252); ctx.stroke();
    text(ctx, 'EP.01  找不到的星期天', 540, 1310, {
      size: 26, font: 'SerifSC', color: 'rgba(201,176,140,0.68)', spacing: 4, alpha: title,
    });
    text(ctx, 'SILENT SHORT · 2026', 540, 1382, {
      size: 18, font: 'sans-serif', color: 'rgba(180,166,146,0.42)', spacing: 5, alpha: title,
    });
    ctx.restore();
    ctx.restore();
  }

}
