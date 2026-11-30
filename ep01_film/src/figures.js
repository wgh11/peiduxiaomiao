// figures.js — 人物与道具（全部程序化绘制）
const C = require('./core');
const { PAL, clamp, lerp, rgb, fillRR, rr, text, vgrad, rgrad, glow, rnd, SANS, SERIF } = C;

const DARK = 'rgba(6,10,16,0.94)';
const OUT = 5; // 描边加宽量（1080 空间）

// ---------- 通用人物骨架 ----------
// o: {x,y,h,lean,stride,arms,armLen,armPose,parts,face,scarf,apron,cap,monocle,hair,child,alpha,flip}
function body(ctx, o) {
  const x = o.x, y = o.y, h = o.h || 760;
  const kid = !!o.child;
  const lean = o.lean || 0;
  const stride = clamp(o.stride || 0, -1, 1);
  const dir = o.flip ? -1 : 1;
  const alpha = o.alpha === undefined ? 1 : o.alpha;

  const headR = h * (kid ? 0.150 : 0.114);
  const shoulderY = y - h * (kid ? 0.735 : 0.778);
  const hipY = y - h * (kid ? 0.430 : 0.455);
  const footY = y;

  // 上身随 lean 剪切
  const S = (px, py) => [px + lean * (hipY - py) * 0.85, py];

  const shoulderHalf = h * (kid ? 0.055 : 0.062);
  const hipHalf = h * 0.040;

  const feetGap = h * (kid ? 0.062 : 0.055);
  const fL = [x - feetGap - stride * h * 0.105, footY];
  const fR = [x + feetGap + stride * h * 0.105, footY];
  const hipL = S(x - hipHalf, hipY);
  const hipR = S(x + hipHalf, hipY);
  const shL = S(x - shoulderHalf, shoulderY);
  const shR = S(x + shoulderHalf, shoulderY);
  const headC = S(x, y - h + headR);

  const parts = Object.assign({
    head: PAL.ivory, body: PAL.ivory, arm: PAL.ivory, leg: PAL.ivory, foot: PAL.ink, hair: '#2b2119'
  }, o.parts || {});

  const arms = o.arms || [0.26, 0.46];
  const armLen = o.armLen || [1, 1];

  const draw = (out) => {
    const col = (c) => (out ? DARK : c);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // 带粗细变化的肢体：沿折线生成多边形 + 两端圆头
    const limbT = (pts, widths, color) => {
      const n = pts.length;
      const LL = [], RR = [];
      for (let i = 0; i < n; i++) {
        let dx = 0, dy = 0;
        if (i > 0) { dx += pts[i][0] - pts[i - 1][0]; dy += pts[i][1] - pts[i - 1][1]; }
        if (i < n - 1) { dx += pts[i + 1][0] - pts[i][0]; dy += pts[i + 1][1] - pts[i][1]; }
        const len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len, ny = dx / len;
        const w = (widths[i] + (out ? OUT * 2 : 0)) / 2;
        LL.push([pts[i][0] + nx * w, pts[i][1] + ny * w]);
        RR.push([pts[i][0] - nx * w, pts[i][1] - ny * w]);
      }
      ctx.beginPath();
      ctx.moveTo(LL[0][0], LL[0][1]);
      for (let i = 1; i < n; i++) ctx.lineTo(LL[i][0], LL[i][1]);
      for (let i = n - 1; i >= 0; i--) ctx.lineTo(RR[i][0], RR[i][1]);
      ctx.closePath();
      ctx.fillStyle = col(color);
      ctx.fill();
      if (out) { ctx.lineWidth = OUT; ctx.strokeStyle = DARK; ctx.stroke(); }
      else { ctx.lineWidth = 1.6; ctx.strokeStyle = 'rgba(46,32,18,0.14)'; ctx.stroke(); }
      // 关节圆角（含肘/膝）
      for (let i = 0; i < n; i++) {
        ctx.beginPath();
        ctx.arc(pts[i][0], pts[i][1], (widths[i] + (out ? OUT * 2 : 0)) / 2, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const limb = (pts, w, color) => {
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.lineWidth = out ? w + OUT : w;
      ctx.strokeStyle = col(color);
      ctx.stroke();
    };

    const dot = (p, r, color) => {
      ctx.beginPath();
      ctx.arc(p[0], p[1], r, 0, Math.PI * 2);
      ctx.fillStyle = col(color);
      ctx.fill();
    };

    // ---- 腿：髋 -> 膝 -> 脚，脚掌前伸 ----
    const leg = (hip, foot, side, back) => {
      const kneeBend = h * 0.017 * side;
      const kx = lerp(hip[0], foot[0], 0.5) + kneeBend;
      const ky = lerp(hip[1], foot[1], 0.5) + h * 0.006;
      const legCol = back ? mixDark(parts.leg, 0.30) : parts.leg;
      const footCol = back ? mixDark(parts.foot, 0.20) : parts.foot;
      limbT([hip, [kx, ky], [foot[0], foot[1] - h * 0.016]], [h * 0.058, h * 0.048, h * 0.037], legCol);
      limbT([[foot[0], foot[1] - h * 0.016], [foot[0] + dir * h * 0.090, foot[1] - h * 0.030]], [h * 0.032, h * 0.023], footCol);
    };

    // ---- 手臂：肩粗、腕细 ----
    const arm = (sh, sgn, a1, a2, m1, m2, back) => {
      const e = [sh[0] + sgn * Math.sin(a1) * h * 0.175 * m1, sh[1] + Math.cos(a1) * h * 0.175 * m1];
      const wr = [e[0] + sgn * Math.sin(a2) * h * 0.175 * m2, e[1] + Math.cos(a2) * h * 0.175 * m2];
      const armCol = back ? mixDark(parts.arm, 0.22) : parts.arm;
      limbT([sh, e, wr], [h * 0.056, h * 0.045, h * 0.031], armCol);
      dot(wr, h * 0.024, armCol);
      return wr;
    };

    // 手臂姿态
    const pose = o.armPose || {};
    const pL = pose.l || { a1: arms[0], a2: arms[1], m1: armLen[0], m2: armLen[1] };
    const pR = pose.r || { a1: arms[0], a2: arms[1], m1: armLen[0], m2: armLen[1] };

    // 远侧（先画）
    if (dir > 0) {
      leg(hipL, fL, -1, true);
      arm(shL, -1, pL.a1, pL.a2, pL.m1, pL.m2, true);
    } else {
      leg(hipR, fR, 1, true);
      arm(shR, 1, pR.a1, pR.a2, pR.m1, pR.m2, true);
    }

    // ---- 前腿（先于躯干绘制，髋部被躯干压住） ----
    if (dir > 0) leg(hipR, fR, 1, false); else leg(hipL, fL, -1, false);

    // ---- 骨盆（衔接双腿） ----
    ctx.beginPath();
    ctx.ellipse(x, hipY + h * 0.006, h * 0.058, h * 0.032, 0, 0, Math.PI * 2);
    ctx.fillStyle = col(parts.body);
    ctx.fill();
    if (out) { ctx.lineWidth = OUT; ctx.strokeStyle = DARK; ctx.stroke(); }

    // ---- 躯干（腰部微收、肩部圆润，带竖向明暗） ----
    const midY = lerp(hipY, shoulderY, 0.5);
    const neckX = x + lean * (hipY - shoulderY) * 0.85;
    ctx.beginPath();
    ctx.moveTo(hipL[0] - h * 0.003, hipY + h * 0.012);
    ctx.quadraticCurveTo(lerp(hipL[0], shL[0], 0.5) + h * 0.012, midY, shL[0] - h * 0.008, shoulderY + h * 0.026);
    ctx.quadraticCurveTo(neckX, shoulderY - h * 0.026, shR[0] + h * 0.008, shoulderY + h * 0.026);
    ctx.quadraticCurveTo(lerp(shR[0], hipR[0], 0.5) - h * 0.012, midY, hipR[0] + h * 0.003, hipY + h * 0.012);
    ctx.closePath();
    if (out) {
      ctx.fillStyle = DARK;
    } else {
      const tg = ctx.createLinearGradient(0, shoulderY - h * 0.02, 0, hipY + h * 0.02);
      tg.addColorStop(0, parts.body);
      tg.addColorStop(0.55, parts.body);
      tg.addColorStop(1, mixDark(parts.body, 0.16));
      ctx.fillStyle = tg;
    }
    ctx.fill();
    if (out) { ctx.lineWidth = OUT; ctx.strokeStyle = DARK; ctx.stroke(); }

    // 肩线（更窄，避免方肩）
    limb([[shL[0], shL[1] + h * 0.014], [shR[0], shR[1] + h * 0.014]], h * 0.040, parts.body);

    // 衣领（V 字）
    if (!out) {
      ctx.save();
      ctx.strokeStyle = mixDark(parts.body, 0.24);
      ctx.lineWidth = Math.max(2, h * 0.0075);
      ctx.lineCap = 'round';
      const nb = [headC[0], shoulderY + h * 0.006];
      ctx.beginPath();
      ctx.moveTo(nb[0] - headR * 0.46, nb[1]);
      ctx.lineTo(nb[0], nb[1] + h * 0.034);
      ctx.lineTo(nb[0] + headR * 0.46, nb[1]);
      ctx.stroke();
      ctx.restore();
    }

    // ---- 围裙（不规则下摆） ----
    if (o.apron) {
      const topY = shoulderY + h * 0.10;
      const botY = hipY + h * 0.11;
      const topHalf = h * (kid ? 0.040 : 0.048);
      const botHalf = h * (kid ? 0.055 : 0.068);
      const cx = x + lean * (hipY - topY) * 0.85;
      ctx.beginPath();
      ctx.moveTo(cx - topHalf, topY);
      ctx.lineTo(cx + topHalf, topY);
      ctx.lineTo(cx + botHalf, botY);
      const n = 5;
      for (let i = 1; i <= n; i++) {
        const px = cx + botHalf - (i * 2 * botHalf) / n;
        const py = botY + (i % 2 ? -h * 0.016 : h * 0.008);
        ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = col(o.apron);
      ctx.fill();
      if (out) { ctx.lineWidth = OUT; ctx.strokeStyle = DARK; ctx.stroke(); }
    }

    // ---- 头 ----
    ctx.beginPath();
    ctx.arc(headC[0], headC[1], headR, 0, Math.PI * 2);
    ctx.fillStyle = col(parts.head);
    ctx.fill();
    if (out) { ctx.lineWidth = OUT; ctx.strokeStyle = DARK; ctx.stroke(); }

    // 脖子
    limb([[headC[0], headC[1] + headR * 0.92], [headC[0], shoulderY + h * 0.005]], h * 0.045, parts.head);

    // ---- 头发 ----
    if (!out && o.hair !== null) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(headC[0], headC[1], headR * 1.015, Math.PI * 0.98, Math.PI * 2.02);
      ctx.lineWidth = headR * 0.30;
      ctx.strokeStyle = o.hair || parts.hair;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.restore();
    }

    // ---- 围巾 ----
    if (o.scarf && !out) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(headC[0] - headR * 0.86, headC[1] + headR * 0.86);
      ctx.quadraticCurveTo(headC[0], headC[1] + headR * 1.18, headC[0] + headR * 0.86, headC[1] + headR * 0.82);
      ctx.lineWidth = h * 0.038;
      ctx.strokeStyle = o.scarf;
      ctx.lineCap = 'round';
      ctx.stroke();
      // 飘带
      ctx.beginPath();
      ctx.moveTo(headC[0] + headR * 0.55, headC[1] + headR * 0.95);
      ctx.quadraticCurveTo(headC[0] + headR * 0.9, headC[1] + headR * 1.5, headC[0] + headR * 0.45, headC[1] + headR * 1.9);
      ctx.lineWidth = h * 0.03;
      ctx.stroke();
      ctx.restore();
    }

    // ---- 帽子 ----
    if (o.cap && !out) {
      ctx.save();
      ctx.fillStyle = o.cap;
      ctx.beginPath();
      ctx.ellipse(headC[0], headC[1] - headR * 0.62, headR * 0.98, headR * 0.62, 0, Math.PI, 0);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(headC[0] + headR * 0.18, headC[1] - headR * 0.52, headR * 1.02, headR * 0.20, 0.06, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // ---- 脸 ----
    if (!out) {
      const ex = headR * 0.36, ey = -headR * 0.08;
      const f = o.face || 'open';
      ctx.save();
      ctx.strokeStyle = PAL.ink;
      ctx.fillStyle = PAL.ink;
      ctx.lineWidth = Math.max(2.5, headR * 0.075);
      ctx.lineCap = 'round';
      if (f === 'sleep') {
        for (const s of [-1, 1]) {
          ctx.beginPath();
          ctx.arc(headC[0] + s * ex, headC[1] + ey, headR * 0.15, 0.15 * Math.PI, 0.85 * Math.PI);
          ctx.stroke();
        }
      } else if (f === 'shock') {
        for (const s of [-1, 1]) {
          ctx.beginPath();
          ctx.arc(headC[0] + s * ex, headC[1] + ey, headR * 0.10, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        for (const s of [-1, 1]) {
          ctx.beginPath();
          ctx.arc(headC[0] + s * ex, headC[1] + ey, headR * 0.085, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // 嘴
      ctx.beginPath();
      if (f === 'sleep') ctx.arc(headC[0], headC[1] + headR * 0.36, headR * 0.10, 0, Math.PI * 2);
      else if (f === 'sad') ctx.arc(headC[0], headC[1] + headR * 0.50, headR * 0.17, 1.15 * Math.PI, 1.85 * Math.PI);
      else ctx.arc(headC[0], headC[1] + headR * 0.30, headR * 0.18, 0.18 * Math.PI, 0.82 * Math.PI);
      ctx.stroke();
      // 单片眼镜
      if (o.monocle) {
        ctx.beginPath();
        ctx.arc(headC[0] + ex, headC[1] + ey, headR * 0.26, 0, Math.PI * 2);
        ctx.lineWidth = Math.max(2, headR * 0.055);
        ctx.strokeStyle = PAL.amber;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(headC[0] + ex + headR * 0.24, headC[1] + ey + headR * 0.1);
        ctx.quadraticCurveTo(headC[0] + headR * 0.8, headC[1] + headR * 0.9, headC[0] + headR * 0.5, headC[1] + headR * 1.3);
        ctx.lineWidth = Math.max(1.6, headR * 0.035);
        ctx.stroke();
      }
      // 腮红
      ctx.globalAlpha = 0.18;
      ctx.fillStyle = '#e2725b';
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(headC[0] + s * headR * 0.60, headC[1] + headR * 0.22, headR * 0.20, headR * 0.12, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // ---- 前臂 ----
    if (dir > 0) arm(shR, 1, pR.a1, pR.a2, pR.m1, pR.m2);
    else arm(shL, -1, pL.a1, pL.a2, pL.m1, pL.m2);
  };

  ctx.save();
  ctx.globalAlpha = alpha;
  draw(true);
  draw(false);
  ctx.restore();
}

function mixDark(c, t) {
  const v = Array.isArray(c) ? c : C.hex(c);
  return `rgba(${Math.round(v[0] * (1 - t))},${Math.round(v[1] * (1 - t))},${Math.round(v[2] * (1 - t))},1)`;
}

function adult(ctx, o) {
  return body(ctx, Object.assign({ h: 760, parts: { body: PAL.ivory, arm: PAL.ivory, leg: PAL.ivory, head: PAL.ivory } }, o));
}

function child(ctx, o) {
  return body(ctx, Object.assign({
    h: 480, child: true,
    parts: { body: PAL.ivory, arm: PAL.ivory, leg: PAL.ivory, head: PAL.ivory }
  }, o));
}

function shopkeeper(ctx, x, feet, o = {}) {
  return body(ctx, Object.assign({
    x, y: feet, h: 840, scarf: null,
    parts: { head: PAL.ivory, body: PAL.ivory, arm: '#dbcbb0', leg: '#3a2f24', foot: PAL.ink, hair: '#3b2c1e' },
    apron: PAL.green, cap: PAL.wood, monocle: true, face: 'smile'
  }, o));
}

// ---------- 日历 ----------
// o: {x,y,w,h,missing,fill,glow,alpha,highlight}
function calendar(ctx, o) {
  const x = o.x, y = o.y, w = o.w, h = o.h;
  const missing = clamp(o.missing === undefined ? 0 : o.missing);
  const alpha = o.alpha === undefined ? 1 : o.alpha;
  const gapBase = x + w * (6 / 7);
  const gapX = lerp(x + w, gapBase, missing);
  const tear = o.tear === undefined ? missing : o.tear;

  ctx.save();
  ctx.globalAlpha = alpha;

  // 阴影（底色用暗色，撕掉的区域不会露出纸面）
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.60)';
  ctx.shadowBlur = 44;
  ctx.shadowOffsetY = 18;
  fillRR(ctx, x, y, w, h, 8, '#0a1018');
  ctx.restore();

  // 裁剪：只保留未撕掉的部分
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(gapX, y);
  const segs = 12;
  for (let i = 1; i <= segs; i++) {
    const py = y + (h * i) / segs;
    const jag = (i % 2 ? 1 : -1) * w * 0.014 * (0.4 + rnd(i * 2.7));
    ctx.lineTo(gapX + jag * (0.4 + tear), py);
  }
  ctx.lineTo(x, y + h);
  ctx.closePath();
  ctx.clip();

  // 纸张渐变
  ctx.fillStyle = vgrad(ctx, x, y, w, h, [[0, '#f7efdd'], [1, '#e6d8bd']]);
  ctx.fillRect(x, y, w, h);

  // 页眉
  const headH = h * 0.22;
  ctx.fillStyle = PAL.ink;
  ctx.fillRect(x, y, w, headH);
  text(ctx, '2026', x + w * 0.16, y + headH * 0.30, { size: h * 0.062, color: PAL.amber, font: SANS, align: 'center' });
  text(ctx, '10月', x + w * 0.17, y + headH * 0.68, { size: h * 0.115, color: PAL.ivory, font: SERIF, weight: 'bold' });
  // 红色挂环
  ctx.strokeStyle = PAL.red;
  ctx.lineWidth = Math.max(3, h * 0.012);
  ctx.beginPath();
  ctx.arc(x + w * 0.5, y + headH * 0.42, h * 0.030, 0, Math.PI * 2);
  ctx.stroke();

  // 列标题
  const cols = ['一', '二', '三', '四', '五', '六', '日'];
  const gx = x + w * 0.045, gw = w * 0.91;
  const colW = gw / 7;
  const gridTop = y + headH + h * 0.030;
  const rowH = (h - headH - h * 0.10) / 6;
  ctx.strokeStyle = 'rgba(30,40,50,0.10)';
  ctx.lineWidth = 1.5;
  for (let i = 1; i < 7; i++) {
    const px = gx + colW * i;
    ctx.beginPath(); ctx.moveTo(px, gridTop); ctx.lineTo(px, gridTop + rowH * 5.4); ctx.stroke();
  }
  for (let r = 0; r <= 5; r++) {
    const py = gridTop + rowH * r;
    ctx.beginPath(); ctx.moveTo(gx, py); ctx.lineTo(gx + gw, py); ctx.stroke();
  }

  for (let i = 0; i < 7; i++) {
    const isSun = i === 6;
    text(ctx, cols[i], gx + colW * (i + 0.5), gridTop - h * 0.008, {
      size: h * 0.040,
      color: isSun ? PAL.red : 'rgba(40,45,52,0.62)',
      font: SERIF
    });
  }

  // 补回的发光（先于数字绘制，避免把日期洗白）
  if (o.fill && o.fill > 0.02) {
    ctx.save();
    ctx.globalAlpha = alpha * clamp(o.fill) * 0.8;
    ctx.fillStyle = rgrad(ctx, gapBase, y + h * 0.5, 0, w * 0.42, [[0, PAL.amberHot, 0.5], [1, PAL.amber, 0]]);
    ctx.fillRect(gapBase - w * 0.42, y, w * 0.42, h);
    ctx.restore();
  }

  // 日期：2026-10-01 是周四（索引 3：一=0）
  const startIdx = 3;
  for (let d = 1; d <= 31; d++) {
    const idx = startIdx + d - 1;
    const r = Math.floor(idx / 7), cIdx = idx % 7;
    if (r > 5) break;
    const cx = gx + colW * (cIdx + 0.5);
    const cy = gridTop + rowH * (r + 0.52);
    const isSun = cIdx === 6;
    const isTarget = d === 4; // 10月4日（星期天）
    const colFade = isSun ? 1 - missing : 1;
    if (colFade <= 0.02) continue;
    ctx.save();
    ctx.globalAlpha = alpha * colFade;
    if (isTarget) {
      ctx.strokeStyle = rgb(PAL.red, 0.85);
      ctx.lineWidth = Math.max(2.5, h * 0.006);
      ctx.beginPath();
      ctx.arc(cx, cy, h * 0.030, 0, Math.PI * 2);
      ctx.stroke();
    }
    text(ctx, String(d), cx, cy, {
      size: h * 0.034,
      color: isSun ? PAL.red : 'rgba(35,40,48,0.82)',
      font: SERIF
    });
    ctx.restore();
  }

  // 补回的发光（先于数字绘制，避免把日期洗白）
  if (o.fill && o.fill > 0.02) {
    ctx.save();
    ctx.globalAlpha = alpha * clamp(o.fill) * 0.8;
    ctx.fillStyle = rgrad(ctx, gapBase, y + h * 0.5, 0, w * 0.42, [[0, PAL.amberHot, 0.5], [1, PAL.amber, 0]]);
    ctx.fillRect(gapBase - w * 0.42, y, w * 0.42, h);
    ctx.restore();
  }

  // 星期天列高亮（柔和光晕，不描框）
  if (o.highlight) {
    ctx.save();
    ctx.globalAlpha = alpha * clamp(o.highlight) * 0.55;
    ctx.fillStyle = rgrad(ctx, gapBase + w / 14, gridTop + rowH * 2.4, 10, w * 0.30, [[0, '#ffd9a0', 0.26], [1, '#ffd9a0', 0]]);
    ctx.fillRect(gapBase - w * 0.05, gridTop, w * 0.36, rowH * 5.4);
    ctx.restore();
  }

  ctx.restore(); // 取消 clip

  // 撕口毛边
  if (tear > 0.02) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.moveTo(gapX, y);
    for (let i = 1; i <= segs; i++) {
      const py = y + (h * i) / segs;
      const jag = (i % 2 ? 1 : -1) * w * 0.014 * (0.4 + rnd(i * 2.7));
      ctx.lineTo(gapX + jag * (0.4 + tear), py);
    }
    ctx.strokeStyle = 'rgba(120,96,62,0.55)';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,246,226,0.55)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

// ---------- 怀表 ----------
// o: {x,y,r,open,alpha,lidA,chainTo}
function watch(ctx, o) {
  const x = o.x, y = o.y, r = o.r;
  const open = clamp(o.open || 0);
  const alpha = o.alpha === undefined ? 1 : o.alpha;
  const lidA = o.lidA === undefined ? 1 : o.lidA;

  ctx.save();
  ctx.globalAlpha = alpha;

  // 表链
  if (o.chainTo) {
    ctx.strokeStyle = '#c9963f';
    ctx.lineWidth = Math.max(2, r * 0.055);
    ctx.setLineDash([r * 0.10, r * 0.07]);
    ctx.beginPath();
    ctx.moveTo(x, y - r * 0.72);
    ctx.quadraticCurveTo(lerp(x, o.chainTo[0], 0.4), lerp(y, o.chainTo[1], 0.6), o.chainTo[0], o.chainTo[1]);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // 表冠 + 挂环
  ctx.strokeStyle = '#c9963f';
  ctx.lineWidth = r * 0.10;
  ctx.beginPath();
  ctx.moveTo(x, y - r * 0.98);
  ctx.lineTo(x, y - r * 1.16);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y - r * 1.30, r * 0.13, 0, Math.PI * 2);
  ctx.stroke();

  // 表壳
  const shell = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r * 1.05);
  shell.addColorStop(0, '#f7d98d');
  shell.addColorStop(0.55, '#d6a44e');
  shell.addColorStop(1, '#8a6222');
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = shell;
  ctx.fill();

  // 表盘
  const dial = ctx.createRadialGradient(x - r * 0.2, y - r * 0.25, r * 0.05, x, y, r * 0.88);
  dial.addColorStop(0, '#fffdf4');
  dial.addColorStop(1, '#e8dcc2');
  ctx.beginPath();
  ctx.arc(x, y, r * 0.85, 0, Math.PI * 2);
  ctx.fillStyle = dial;
  ctx.fill();

  // 刻度
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = 'rgba(40,34,24,0.75)';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const big = i % 3 === 0;
    ctx.lineWidth = big ? r * 0.045 : r * 0.022;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * (big ? 0.66 : 0.72), Math.sin(a) * r * (big ? 0.66 : 0.72));
    ctx.lineTo(Math.cos(a) * r * 0.79, Math.sin(a) * r * 0.79);
    ctx.stroke();
  }
  // 指针：指向 7 点（星期天）
  const hA = (7 / 12) * Math.PI * 2 - Math.PI / 2;
  const mA = (0 / 60) * Math.PI * 2 - Math.PI / 2;
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#2b2418';
  ctx.lineWidth = r * 0.055;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(Math.cos(hA) * r * 0.42, Math.sin(hA) * r * 0.42);
  ctx.stroke();
  ctx.lineWidth = r * 0.035;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(Math.cos(mA) * r * 0.62, Math.sin(mA) * r * 0.62);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.045, 0, Math.PI * 2);
  ctx.fillStyle = '#2b2418';
  ctx.fill();
  ctx.restore();

  // 表盖（顶部铰链，向上翻开）
  if (lidA > 0.01) {
    ctx.save();
    ctx.globalAlpha = alpha * lidA;
    ctx.translate(x, y - r);
    ctx.rotate(-open * 2.92);
    ctx.beginPath();
    ctx.arc(0, r, r, 0, Math.PI * 2);
    const lidG = ctx.createLinearGradient(-r, 0, r, r * 2);
    lidG.addColorStop(0, '#e7bd6e');
    lidG.addColorStop(1, '#9a7028');
    ctx.fillStyle = lidG;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,232,180,0.65)';
    ctx.lineWidth = r * 0.05;
    ctx.beginPath();
    ctx.arc(0, r, r * 0.82, 0, Math.PI * 2);
    ctx.stroke();
    if (open > 0.30) {
      // 盖内侧刻字（随盖子移动但保持正立）
      ctx.save();
      ctx.translate(0, r);
      ctx.rotate(open * 2.92);
      ctx.globalAlpha = alpha * lidA * 0.85;
      text(ctx, '星期天', 0, 0, { size: r * 0.26, color: '#7a5820', font: SERIF, weight: 'bold' });
      ctx.restore();
    } else {
      // 盖外侧小太阳纹
      ctx.save();
      ctx.translate(0, r);
      ctx.strokeStyle = 'rgba(120,82,26,0.55)';
      ctx.lineWidth = r * 0.035;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.26, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r * 0.38, Math.sin(a) * r * 0.38);
        ctx.lineTo(Math.cos(a) * r * 0.56, Math.sin(a) * r * 0.56);
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  ctx.restore();
}

// ---------- 钱包 ----------
function wallet(ctx, o) {
  const { x, y } = o;
  const w = o.w || 260, h = o.h || 170;
  const open = clamp(o.open || 0);
  ctx.save();
  ctx.globalAlpha = o.alpha === undefined ? 1 : o.alpha;
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 8;
  fillRR(ctx, x - w / 2, y - h / 2, w, h, 18, '#6b4326');
  ctx.shadowColor = 'transparent';
  fillRR(ctx, x - w / 2 + 8, y - h / 2 + 8, w - 16, h - 30, 14, '#8a5c34');
  // 折线
  ctx.strokeStyle = 'rgba(60,36,18,0.7)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x - w / 2 + 14, y - h * 0.06);
  ctx.lineTo(x + w / 2 - 14, y - h * 0.06);
  ctx.stroke();
  // 钞票
  if (open > 0.02) {
    ctx.save();
    ctx.globalAlpha *= open;
    fillRR(ctx, x - w * 0.34, y - h * 0.72, w * 0.68, h * 0.5, 6, '#dfe6cf');
    ctx.restore();
  }
  // 搭扣
  fillRR(ctx, x - 26, y - 12, 52, 30, 8, PAL.amberDeep);
  ctx.restore();
}

// ---------- 印章 ----------
function stamp(ctx, o) {
  const { x, y } = o;
  const s = o.s || 1, rot = o.rot || -0.06;
  const alpha = o.alpha === undefined ? 1 : o.alpha;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(s, s);
  ctx.strokeStyle = rgb(PAL.red, 0.92);
  ctx.fillStyle = rgb(PAL.red, 0.92);
  ctx.lineWidth = 9;
  rr(ctx, -150, -54, 300, 108, 10);
  ctx.stroke();
  ctx.lineWidth = 3;
  rr(ctx, -138, -42, 276, 84, 6);
  ctx.stroke();
  text(ctx, o.text || '已归还', 0, 2, { size: 62, color: PAL.red, font: SERIF, weight: 'bold', letter: '6px' });
  ctx.restore();
}

// ---------- 账本 ----------
// o: {x,y,w,h,rows,stampS,stampA}
function ledger(ctx, o) {
  const x = o.x, y = o.y, w = o.w, h = o.h;
  const rows = o.rows === undefined ? 5 : o.rows;
  ctx.save();

  // 书脊阴影
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 50;
  ctx.shadowOffsetY = 22;
  fillRR(ctx, x - w / 2, y - h / 2, w, h, 12, '#5a3a1c');
  ctx.restore();

  // 书页
  const pad = 18;
  ctx.fillStyle = vgrad(ctx, x - w / 2, y - h / 2, w, h, [[0, '#f6ecda'], [1, '#e2d2b6']]);
  ctx.fillRect(x - w / 2 + pad, y - h / 2 + pad, w - pad * 2, h - pad * 2);

  // 中缝
  ctx.strokeStyle = 'rgba(90,58,28,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y - h / 2 + pad + 10);
  ctx.lineTo(x, y + h / 2 - pad - 10);
  ctx.stroke();

  const top = y - h / 2 + h * 0.10;

  // 标题
  text(ctx, '午夜失物招领处', x - w * 0.24, top, { size: h * 0.043, color: '#3a2a18', font: SERIF, weight: 'bold' });
  text(ctx, '登记簿  NO.001', x + w * 0.20, top, { size: h * 0.032, color: 'rgba(58,42,24,0.65)', font: SERIF });

  // 表头线
  const headY = top + h * 0.045;
  ctx.strokeStyle = 'rgba(58,42,24,0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x - w / 2 + pad + 14, headY);
  ctx.lineTo(x + w / 2 - pad - 14, headY);
  ctx.stroke();

  // 列（5 条边界 → 4 列）
  const left = x - w / 2 + pad + 16;
  const right = x + w / 2 - pad - 16;
  const cols = [0, 0.14, 0.40, 0.63, 1].map((f) => left + (right - left) * f);
  const heads = ['编号', '失物名称', '登记日期', '状态'];
  const headSize = h * 0.025;
  heads.forEach((t, i) => {
    text(ctx, t, (cols[i] + cols[i + 1]) / 2, headY + h * 0.030, {
      size: headSize, color: 'rgba(58,42,24,0.72)', font: SERIF
    });
  });

  // 行
  const rowTop = headY + h * 0.075;
  const rowH = h * 0.105;
  const cells = [
    ['001', '星期天', '10月4日'],
    ['002', '', ''],
    ['003', '', ''],
    ['004', '', ''],
    ['005', '', '']
  ];
  const shown = clamp(rows, 0, 5);
  for (let i = 0; i < 5; i++) {
    const ry = rowTop + rowH * i;
    // 行线
    ctx.strokeStyle = 'rgba(58,42,24,0.28)';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(left, ry);
    ctx.lineTo(right, ry);
    ctx.stroke();
    ctx.setLineDash([]);
    if (i + 1 > shown) continue;
    const a = clamp(shown - i, 0, 1);
    const size = h * (i === 0 ? 0.030 : 0.026);
    const col = i === 0 ? '#2a1c0c' : 'rgba(42,28,12,0.30)';
    const cy2 = ry + rowH * 0.55;
    ctx.save();
    ctx.globalAlpha = a;
    text(ctx, cells[i][0], (cols[0] + cols[1]) / 2, cy2, { size, color: col, font: SERIF, letter: '1px' });
    text(ctx, cells[i][1], (cols[1] + cols[2]) / 2, cy2, {
      size: size * 1.15, color: col, font: SERIF, weight: i === 0 ? 'bold' : 'normal'
    });
    text(ctx, cells[i][2], (cols[2] + cols[3]) / 2, cy2, { size: size * 0.98, color: col, font: SERIF });
    ctx.restore();
  }

  // 印章（第一行状态列）
  if (o.stampA > 0.02) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x - w / 2 + pad, y - h / 2 + pad, w - pad * 2, h - pad * 2);
    ctx.clip();
    stamp(ctx, {
      x: (cols[3] + cols[4]) / 2,
      y: rowTop + rowH * 0.52,
      s: (o.stampS === undefined ? 1 : o.stampS) * 0.76,
      alpha: o.stampA,
      rot: -0.07
    });
    ctx.restore();
  }

  ctx.restore();
}

// ---------- 招牌 ----------
function shopSign(ctx, o) {
  const { x, y } = o;
  const w = o.w || 620, h = o.h || 150;
  ctx.save();
  ctx.globalAlpha = o.alpha === undefined ? 1 : o.alpha;
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 30;
  fillRR(ctx, x - w / 2, y - h / 2, w, h, 14, '#2a1d12');
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = rgb(PAL.amber, 0.55);
  ctx.lineWidth = 3;
  rr(ctx, x - w / 2 + 10, y - h / 2 + 10, w - 20, h - 20, 8);
  ctx.stroke();
  text(ctx, '午夜失物招领处', x, y - h * 0.03, { size: h * 0.42, color: PAL.amberHot, font: SERIF, weight: 'bold', letter: '4px' });
  text(ctx, 'MIDNIGHT LOST & FOUND', x, y + h * 0.30, { size: h * 0.14, color: rgb(PAL.amber, 0.6), font: SANS, letter: '6px' });
  ctx.restore();
}

module.exports = { body, adult, child, shopkeeper, calendar, watch, wallet, stamp, ledger, shopSign, DARK };
