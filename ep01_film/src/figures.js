const {
  W, H, PAL, clamp, lerp, smoothstep, rng, rgba, circle, rounded, vgrad, rgrad,
} = require("./core");

const SERIF = '"Noto Sans CJK SC", sans-serif';

// ---------------------------------------------------------------- scarf
function drawScarf(ctx, x, y, dir, len, w, t, alpha = 1) {
  if (alpha <= 0.001) return;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.lineCap = "round";
  ctx.strokeStyle = PAL.red;
  const tails = [
    { l: len, ph: 0.0, sw: 10 },
    { l: len * 0.72, ph: 1.7, sw: 8 },
  ];
  for (let i = 0; i < tails.length; i++) {
    const tl = tails[i];
    const wave = Math.sin(t * 2.4 + tl.ph) * tl.sw;
    ctx.lineWidth = w * (i === 0 ? 1 : 0.86);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(
      x + dir * tl.l * 0.45,
      y + wave * 0.6 + (i === 0 ? 6 : 14),
      x + dir * tl.l * 0.95,
      y + wave + (i === 0 ? 0 : 16)
    );
    ctx.stroke();
  }
  // knit highlights
  ctx.globalAlpha *= 0.22;
  ctx.strokeStyle = "#F0B39B";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + dir * 8, y - w * 0.2);
  ctx.quadraticCurveTo(x + dir * len * 0.5, y + 2, x + dir * len * 0.9, y - 2);
  ctx.stroke();
  ctx.restore();
}

// ---------------------------------------------------------------- hand
function drawHand(ctx, x, y, rot = 0, scale = 1, alpha = 1) {
  if (alpha <= 0.001) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(scale, scale);
  ctx.globalAlpha *= alpha;
  ctx.fillStyle = PAL.ivory;
  ctx.strokeStyle = PAL.ivory;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  // palm
  rounded(ctx, -8, -26, 34, 52, 15);
  ctx.fill();
  // thumb
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(2, 2);
  ctx.quadraticCurveTo(-16, 10, -20, 24);
  ctx.stroke();
  // fingers
  ctx.lineWidth = 11;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(20, -14 + i * 13);
    ctx.lineTo(34, -18 + i * 13);
    ctx.stroke();
  }
  ctx.restore();
}

// ---------------------------------------------------------------- figure
function drawFigure(ctx, o) {
  const {
    x, y, h, t = 0,
    face = "adult",
    alpha = 1,
    eyeDir = 1,
    headTilt = 0,
    lean = 0,
    scarf = false, scarfLen = 90, scarfWidth = 15,
    apron = false,
    coat = false, coatBottom = 0, coatColor = "#2B1B12",
    armL = { a1: -0.28, a2: 0.16 },
    armR = { a1: 0.28, a2: 0.16 },
    legL = -0.07, legR = 0.07,
    bob = 0,
    glow = 0,
  } = o;
  if (alpha <= 0.001 || h <= 4) return;

  const child = face === "child";
  const shop = face === "shop";
  const hr = h * (child ? 0.165 : shop ? 0.098 : 0.088);
  const lw = Math.max(5, h * (child ? 0.042 : 0.030));
  const top = y - h + bob;
  const hx = x + lean * h * 0.5;
  const hy = top + hr;
  const ny = top + hr * 2;
  const bodyLen = h * (child ? 0.34 : 0.36);
  const hipY = ny + bodyLen;

  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = PAL.ivory;
  ctx.fillStyle = PAL.ivory;

  if (glow > 0) {
    ctx.save();
    ctx.globalAlpha *= 0.22;
    ctx.strokeStyle = "#FFE2AE";
    ctx.lineWidth = lw * 2.4;
    ctx.beginPath();
    ctx.moveTo(x, hipY);
    ctx.lineTo(x, ny);
    ctx.stroke();
    ctx.restore();
  }

  // ---- legs
  const legLen = y - hipY;
  const leg = (a) => {
    const kx = x + Math.sin(a) * legLen * 0.52;
    const ky = hipY + Math.cos(a) * legLen * 0.52;
    const fx = x + Math.sin(a) * legLen;
    const fy = hipY + Math.cos(a) * legLen;
    ctx.beginPath();
    ctx.moveTo(x, hipY);
    ctx.lineTo(kx, ky);
    ctx.lineTo(fx, fy);
    ctx.stroke();
  };
  ctx.lineWidth = lw;
  leg(legL);
  leg(legR);

  // ---- body
  ctx.beginPath();
  ctx.moveTo(x, ny);
  ctx.lineTo(x + lean * h * 0.03, hipY);
  ctx.stroke();

  // ---- coat
  if (coat) {
    const sw = hr * 1.25;
    const bw = hr * 1.7;
    const cb = coatBottom || hipY + 30;
    const cg = ctx.createLinearGradient(x, ny, x, cb);
    cg.addColorStop(0, coatColor);
    cg.addColorStop(1, "#1C120C");
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.moveTo(x - sw, ny + 4);
    ctx.lineTo(x + sw, ny + 4);
    ctx.lineTo(x + bw, cb);
    ctx.lineTo(x - bw, cb);
    ctx.closePath();
    ctx.fill();
  }

  // ---- apron
  if (apron) {
    const w0 = hr * 1.1;
    const w1 = hr * 1.62;
    const ay0 = ny + bodyLen * 0.12;
    const ay1 = hipY + bodyLen * 0.02;
    const ag = ctx.createLinearGradient(x, ay0, x, ay1);
    ag.addColorStop(0, "#3E6B66");
    ag.addColorStop(1, "#2A4C48");
    ctx.fillStyle = ag;
    ctx.beginPath();
    ctx.moveTo(x - w0, ay0);
    ctx.lineTo(x + w0, ay0);
    ctx.lineTo(x + w1, ay1);
    ctx.lineTo(x - w1, ay1);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(20,32,30,0.5)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x - w0 * 0.92, ay0 + bodyLen * 0.5);
    ctx.lineTo(x + w0 * 0.92, ay0 + bodyLen * 0.5);
    ctx.stroke();
    // neck strap
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x - w0 * 0.7, ay0);
    ctx.lineTo(x, ny + 2);
    ctx.lineTo(x + w0 * 0.7, ay0);
    ctx.stroke();
  }

  // ---- arms
  ctx.strokeStyle = PAL.ivory;
  const sy = ny + bodyLen * 0.1;
  const ua = h * 0.155;
  const fa = h * 0.155;
  const arm = (a1, a2) => {
    const ex = x + Math.sin(a1) * ua;
    const ey = sy + Math.cos(a1) * ua;
    const hx2 = ex + Math.sin(a1 + a2) * fa;
    const hy2 = ey + Math.cos(a1 + a2) * fa;
    ctx.beginPath();
    ctx.moveTo(x, sy);
    ctx.lineTo(ex, ey);
    ctx.lineTo(hx2, hy2);
    ctx.stroke();
    return { x: hx2, y: hy2 };
  };
  ctx.lineWidth = lw * 0.86;
  arm(armL.a1, armL.a2);
  arm(armR.a1, armR.a2);

  // ---- head
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(headTilt);
  circle(ctx, 0, 0, hr, PAL.ivory);

  if (shop) {
    // cap
    ctx.fillStyle = "#B7A183";
    ctx.beginPath();
    ctx.arc(0, -hr * 0.34, hr * 1.02, Math.PI, 0);
    ctx.lineTo(hr * 1.02, -hr * 0.28);
    ctx.lineTo(-hr * 1.02, -hr * 0.28);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#9C8567";
    rounded(ctx, -hr * 1.15, -hr * 0.42, hr * 1.55, hr * 0.26, hr * 0.12);
    ctx.fill();
    ctx.fillStyle = "rgba(40,30,20,0.5)";
    ctx.beginPath();
    ctx.arc(0, -hr * 0.34, hr * 0.25, 0, Math.PI * 2);
    ctx.fill();

    // beard
    ctx.fillStyle = "#F8F3E7";
    ctx.strokeStyle = "rgba(165,145,115,0.55)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, hr * 0.52, hr * 0.82, hr * 0.62, 0, 0, Math.PI);
    ctx.fill();
    ctx.stroke();
    // mustache
    ctx.fillStyle = "#F8F3E7";
    ctx.beginPath();
    ctx.ellipse(-hr * 0.2, hr * 0.16, hr * 0.26, hr * 0.13, -0.15, 0, Math.PI * 2);
    ctx.ellipse(hr * 0.2, hr * 0.16, hr * 0.26, hr * 0.13, 0.15, 0, Math.PI * 2);
    ctx.fill();

    // eyes
    ctx.fillStyle = PAL.ink;
    circle(ctx, -hr * 0.3, -hr * 0.02, hr * 0.075, PAL.ink);
    circle(ctx, hr * 0.3, -hr * 0.02, hr * 0.075, PAL.ink);
    // brows
    ctx.strokeStyle = "#E8DFCB";
    ctx.lineWidth = hr * 0.09;
    ctx.beginPath();
    ctx.moveTo(-hr * 0.46, -hr * 0.2);
    ctx.lineTo(-hr * 0.16, -hr * 0.24);
    ctx.moveTo(hr * 0.16, -hr * 0.24);
    ctx.lineTo(hr * 0.46, -hr * 0.2);
    ctx.stroke();
    // monocle
    ctx.strokeStyle = "#D9B36C";
    ctx.lineWidth = hr * 0.07;
    ctx.beginPath();
    ctx.arc(hr * 0.3, -hr * 0.02, hr * 0.27, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "rgba(200,225,235,0.12)";
    ctx.beginPath();
    ctx.arc(hr * 0.3, -hr * 0.02, hr * 0.27, 0, Math.PI * 2);
    ctx.fill();
    // chain
    ctx.strokeStyle = "#C9A05A";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(hr * 0.56, hr * 0.14);
    ctx.quadraticCurveTo(hr * 0.9, hr * 0.5, hr * 0.72, hr * 0.9);
    ctx.stroke();
  } else {
    // eyes
    const ex = eyeDir * hr * 0.1;
    ctx.fillStyle = PAL.ink;
    circle(ctx, -hr * 0.3 + ex, -hr * 0.04, hr * (child ? 0.1 : 0.08), PAL.ink);
    circle(ctx, hr * 0.3 + ex, -hr * 0.04, hr * (child ? 0.1 : 0.08), PAL.ink);
    // mouth
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = Math.max(2, hr * 0.07);
    ctx.beginPath();
    if (child) {
      ctx.arc(0, hr * 0.22, hr * 0.24, 0.15 * Math.PI, 0.85 * Math.PI);
    } else {
      ctx.moveTo(-hr * 0.16, hr * 0.34);
      ctx.quadraticCurveTo(0, hr * 0.4, hr * 0.16, hr * 0.34);
    }
    ctx.stroke();
    // hair hint for adult
    if (!child) {
      ctx.strokeStyle = "#2A2018";
      ctx.lineWidth = hr * 0.12;
      ctx.beginPath();
      ctx.arc(0, -hr * 0.18, hr * 0.92, Math.PI * 1.08, Math.PI * 1.92);
      ctx.stroke();
    }
  }
  ctx.restore();

  // ---- scarf on neck
  if (scarf) {
    ctx.save();
    ctx.strokeStyle = PAL.red;
    ctx.lineWidth = scarfWidth * 0.85;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x - scarfWidth * 0.9, ny);
    ctx.quadraticCurveTo(x, ny + scarfWidth * 0.6, x + scarfWidth * 0.9, ny);
    ctx.stroke();
    ctx.restore();
    drawScarf(ctx, x + scarfWidth * 0.4, ny + scarfWidth * 0.5, 1, scarfLen, scarfWidth, t);
  }

  ctx.restore();
}

// ---------------------------------------------------------------- lying child
function drawLyingChild(ctx, x, y, t, alpha = 1) {
  if (alpha <= 0.001) return;
  const br = Math.sin(t * 1.5) * 2;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.fillStyle = `rgba(0,0,0,${0.28 * alpha * alpha})`;
  ctx.beginPath();
  ctx.ellipse(x - 84, y - 10, 176, 24, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = "#FFE2AE";
  ctx.globalAlpha *= 0.22;
  ctx.lineWidth = 22;
  ctx.beginPath();
  ctx.moveTo(x - 24, y - 34);
  ctx.lineTo(x - 150, y - 16);
  ctx.stroke();
  ctx.globalAlpha = alpha;

  ctx.strokeStyle = PAL.ivory;
  ctx.lineWidth = 13;
  const hy = y - 50 + br;
  // body
  ctx.beginPath();
  ctx.moveTo(x - 20, hy + 12);
  ctx.quadraticCurveTo(x - 95, hy, x - 158, hy + 22);
  ctx.stroke();
  // legs
  ctx.beginPath();
  ctx.moveTo(x - 158, hy + 22);
  ctx.lineTo(x - 212, hy + 4);
  ctx.lineTo(x - 258, hy + 20);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 152, hy + 26);
  ctx.lineTo(x - 192, hy + 40);
  ctx.lineTo(x - 236, hy + 32);
  ctx.stroke();
  // resting arm
  ctx.beginPath();
  ctx.moveTo(x - 42, hy + 8);
  ctx.quadraticCurveTo(x - 76, hy - 14, x - 106, hy + 0);
  ctx.stroke();
  // head
  circle(ctx, x, hy, 54, PAL.ivory);
  // scarf
  drawScarf(ctx, x - 32, hy + 22, -1, 108, 17, t, 1);
  // closed eyes + smile
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x + 15, hy - 3, 9, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + 37, hy - 3, 9, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + 25, hy + 14, 9, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  ctx.restore();
}

// ---------------------------------------------------------------- calendar
function drawCalendar(ctx, cx, cy, w, h, t, opts = {}) {
  const rot = opts.rot || 0;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  const L = -w / 2;
  const T = -h / 2;
  const gx = L + w * 0.075;
  const gw = w * 0.79;
  const cw = gw / 7;
  const tearX = gx + cw * 6 - 6;
  const teeth = 9;

  const tornPath = () => {
    ctx.beginPath();
    ctx.moveTo(L, T);
    ctx.lineTo(tearX, T);
    for (let i = 0; i <= teeth; i++) {
      const yy = T + (h / teeth) * i;
      const dx = i % 2 === 0 ? 9 : -5;
      ctx.lineTo(tearX + dx, yy - h / (teeth * 2));
    }
    ctx.lineTo(tearX, T + h);
    ctx.lineTo(L, T + h);
    ctx.closePath();
  };

  // drop shadow
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.55)";
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 22;
  ctx.fillStyle = "#E7DCC4";
  tornPath();
  ctx.fill();
  ctx.restore();

  // card paper
  const pg = ctx.createLinearGradient(L, T, tearX, T + h);
  pg.addColorStop(0, "#F5EEDC");
  pg.addColorStop(1, "#E3D6BC");
  ctx.fillStyle = pg;
  tornPath();
  ctx.fill();

  ctx.save();
  tornPath();
  ctx.clip();

  // header
  const hb = h * 0.155;
  const hg = ctx.createLinearGradient(L, T, tearX, T + hb);
  hg.addColorStop(0, "#8E3524");
  hg.addColorStop(1, "#6E2A1D");
  ctx.fillStyle = hg;
  ctx.fillRect(L, T, w, hb);

  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#F5EEDC";
  ctx.font = `700 ${h * 0.092}px ${SERIF}`;
  ctx.fillText("十月", L + w * 0.07, T + hb * 0.5);
  ctx.textAlign = "right";
  ctx.font = `400 ${h * 0.036}px ${SERIF}`;
  ctx.fillStyle = "rgba(245,238,220,0.82)";
  ctx.fillText("2026", tearX - w * 0.035, T + hb * 0.5);

  // grid
  const gy = T + hb + h * 0.055;
  const heads = ["一", "二", "三", "四", "五", "六", "日"];
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `500 ${h * 0.033}px ${SERIF}`;
  for (let i = 0; i < 7; i++) {
    ctx.fillStyle = i === 6 ? "rgba(142,53,36,0.85)" : "rgba(60,45,30,0.72)";
    ctx.fillText(heads[i], gx + cw * (i + 0.5), gy);
  }
  ctx.strokeStyle = "rgba(90,70,45,0.22)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(gx, gy + h * 0.026);
  ctx.lineTo(gx + gw, gy + h * 0.026);
  ctx.stroke();

  // dates — Oct 2026 starts Thursday (Mon=0)
  const startCol = 3;
  const rowH = (h * 0.86 - (gy - T)) / 6;
  ctx.font = `500 ${h * 0.036}px ${SERIF}`;
  for (let d = 1; d <= 31; d++) {
    const idx = startCol + d - 1;
    const col = idx % 7;
    const row = Math.floor(idx / 7);
    const dx = gx + cw * (col + 0.5);
    const dy = gy + h * 0.026 + rowH * (row + 0.62);
    if (col === 6) continue;
    ctx.fillStyle = "rgba(55,42,28,0.86)";
    ctx.fillText(String(d), dx, dy);
  }

  // paper fibers
  const fr = rng(77);
  ctx.strokeStyle = "rgba(120,95,60,0.10)";
  ctx.lineWidth = 1;
  for (let i = 0; i < 40; i++) {
    const yy = T + hb + fr() * (h - hb);
    ctx.beginPath();
    ctx.moveTo(L + fr() * w * 0.8, yy);
    ctx.lineTo(L + fr() * w * 0.8, yy + 2);
    ctx.stroke();
  }
  ctx.restore();

  // torn edge highlight
  ctx.strokeStyle = "rgba(255,250,238,0.5)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(tearX, T);
  ctx.lineTo(tearX + 3, T + h);
  ctx.stroke();

  // scrap (torn-off Sunday column)
  if (opts.scrap !== false) {
    ctx.save();
    const sx = tearX + w * 0.115;
    const sy = h * 0.02;
    ctx.translate(sx, sy);
    ctx.rotate(0.16 + Math.sin(t * 0.8) * 0.006);
    ctx.shadowColor = "rgba(0,0,0,0.4)";
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 10;
    ctx.fillStyle = "#EADFC6";
    ctx.beginPath();
    ctx.moveTo(-w * 0.055, -h * 0.2);
    ctx.lineTo(w * 0.055, -h * 0.19);
    ctx.lineTo(w * 0.06, h * 0.2);
    ctx.lineTo(-w * 0.05, h * 0.21);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = "rgba(142,53,36,0.9)";
    ctx.font = `700 ${h * 0.036}px ${SERIF}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("日", 0, -h * 0.14);
    ctx.fillStyle = "rgba(55,42,28,0.82)";
    ctx.font = `500 ${h * 0.034}px ${SERIF}`;
    let k = 0;
    for (const d of [4, 11, 18, 25]) {
      ctx.fillText(String(d), 0, -h * 0.075 + k * h * 0.088);
      k++;
    }
    ctx.restore();
  }
  ctx.restore();
}

// ---------------------------------------------------------------- pocket watch
function pocketWatch(ctx, cx, cy, r, opts = {}) {
  const hour = opts.hour || 0;
  const min = opts.min || 0;
  const sec = opts.sec || 0;
  const glow = opts.glow == null ? 1 : opts.glow;
  ctx.save();
  if (glow > 0) {
    ctx.fillStyle = rgrad(ctx, cx, cy, r * 0.2, r * 1.9, [
      [0, `rgba(232,179,106,${0.30 * glow})`],
      [0.5, `rgba(232,179,106,${0.10 * glow})`],
      [1, "rgba(232,179,106,0)"],
    ]);
    ctx.beginPath();
    ctx.arc(cx, cy, r * 1.9, 0, Math.PI * 2);
    ctx.fill();
  }
  // crown + ring
  ctx.fillStyle = "#B08A47";
  rounded(ctx, cx - r * 0.09, cy - r * 1.16, r * 0.18, r * 0.17, r * 0.05);
  ctx.fill();
  ctx.strokeStyle = "#C9A05A";
  ctx.lineWidth = r * 0.055;
  ctx.beginPath();
  ctx.arc(cx, cy - r * 1.24, r * 0.11, 0, Math.PI * 2);
  ctx.stroke();

  // case
  const cg = rgrad(ctx, cx - r * 0.25, cy - r * 0.3, r * 0.1, r * 1.15, [
    [0, "#E8C98A"], [0.6, "#C19850"], [1, "#8A6A32"],
  ]);
  circle(ctx, cx, cy, r, cg);
  circle(ctx, cx, cy, r * 0.9, "#7C5C2C");
  circle(ctx, cx, cy, r * 0.84, "#1E2A2A");

  // dial
  const dg = rgrad(ctx, cx, cy, r * 0.05, r * 0.84, [
    [0, "#F6EEDC"], [0.85, "#E9DDC2"], [1, "#CDBB98"],
  ]);
  circle(ctx, cx, cy, r * 0.8, dg);

  // minute ticks
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2;
    const maj = i % 5 === 0;
    ctx.strokeStyle = maj ? "rgba(40,30,20,0.78)" : "rgba(40,30,20,0.32)";
    ctx.lineWidth = maj ? r * 0.018 : r * 0.008;
    ctx.beginPath();
    ctx.moveTo(cx + Math.sin(a) * r * 0.62, cy - Math.cos(a) * r * 0.62);
    ctx.lineTo(cx + Math.sin(a) * r * 0.72, cy - Math.cos(a) * r * 0.72);
    ctx.stroke();
  }
  // numerals
  ctx.fillStyle = "rgba(35,28,20,0.86)";
  ctx.font = `600 ${r * 0.11}px ${SERIF}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const [n, a] of [["12", 0], ["3", Math.PI / 2], ["6", Math.PI], ["9", -Math.PI / 2]]) {
    ctx.fillText(n, cx + Math.sin(a) * r * 0.5, cy - Math.cos(a) * r * 0.5);
  }
  // hands
  const hand = (a, len, wdt, color) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = wdt;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(cx - Math.sin(a) * r * 0.05, cy + Math.cos(a) * r * 0.05);
    ctx.lineTo(cx + Math.sin(a) * len, cy - Math.cos(a) * len);
    ctx.stroke();
  };
  hand(hour, r * 0.4, r * 0.045, "#2A2118");
  hand(min, r * 0.58, r * 0.032, "#2A2118");
  hand(sec, r * 0.62, r * 0.012, "#B4472F");
  circle(ctx, cx, cy, r * 0.045, "#2A2118");
  circle(ctx, cx, cy, r * 0.02, "#C9A05A");

  // glass highlight
  ctx.save();
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = "rgba(255,255,255,0.9)";
  ctx.beginPath();
  ctx.ellipse(cx - r * 0.3, cy - r * 0.34, r * 0.34, r * 0.16, -0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.restore();
}

// ---------------------------------------------------------------- props
function paperPlane(ctx, x, y, rot, scale = 1, alpha = 1) {
  if (alpha <= 0.001) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(scale, scale);
  ctx.globalAlpha *= alpha;
  ctx.fillStyle = "#F5EEDC";
  ctx.strokeStyle = "rgba(60,45,30,0.5)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(26, 0);
  ctx.lineTo(-22, -14);
  ctx.lineTo(-10, 0);
  ctx.lineTo(-22, 14);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = "rgba(60,45,30,0.35)";
  ctx.beginPath();
  ctx.moveTo(26, 0);
  ctx.lineTo(-10, 0);
  ctx.stroke();
  ctx.restore();
}

function wallet(ctx, x, y, rot = 0, scale = 1, alpha = 1) {
  if (alpha <= 0.001) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(scale, scale);
  ctx.globalAlpha *= alpha;
  ctx.fillStyle = "#5A3A26";
  rounded(ctx, -46, -30, 92, 60, 8);
  ctx.fill();
  ctx.fillStyle = "#6E4A31";
  ctx.beginPath();
  ctx.moveTo(-46, -30);
  ctx.lineTo(46, -30);
  ctx.lineTo(46, -6);
  ctx.lineTo(-46, -6);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(30,18,10,0.5)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-46, 2);
  ctx.lineTo(46, 2);
  ctx.stroke();
  ctx.fillStyle = "#C9A05A";
  circle(ctx, 26, 16, 6, "#C9A05A");
  // banknote peeking
  ctx.fillStyle = "#D9C89A";
  rounded(ctx, -34, -34, 68, 16, 3);
  ctx.fill();
  ctx.restore();
}

function drawKey(ctx, x, y, rot = 0, scale = 1, alpha = 1) {
  if (alpha <= 0.001) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(scale, scale);
  ctx.globalAlpha *= alpha;
  ctx.strokeStyle = "#C9A05A";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(-22, 0, 12, 0, Math.PI * 2);
  ctx.moveTo(-10, 0);
  ctx.lineTo(28, 0);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(20, 10);
  ctx.moveTo(28, 0);
  ctx.lineTo(28, 12);
  ctx.stroke();
  ctx.restore();
}

module.exports = {
  drawScarf, drawHand, drawFigure, drawLyingChild, drawCalendar,
  pocketWatch, paperPlane, wallet, drawKey,
};
