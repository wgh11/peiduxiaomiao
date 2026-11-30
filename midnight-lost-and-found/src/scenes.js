const {
  W, H, PAL, clamp, lerp, smooth, smoothstep, easeOut, easeInOut, pulse,
  rng, rgba, rounded, vgrad, rgrad, drawCaption, makeCanvas, starField,
} = require("./core");
const {
  circle, drawFigure, drawHand, drawLyingChild, paperPlane,
  pocketWatch, drawCalendar, wallet, key, drawScarf,
} = require("./figures");

const SERIF = '"Noto Sans CJK SC", sans-serif';

// ---------------------------------------------------------------- rain
const RAIN = (() => {
  const r = rng(11);
  return Array.from({ length: 300 }, () => ({
    x: r() * (W + 240) - 120,
    y: r() * H,
    s: 950 + r() * 900,
    l: 26 + r() * 58,
    a: 0.06 + r() * 0.18,
    w: 1 + r() * 2,
  }));
})();
const SPLASH = (() => {
  const r = rng(12);
  return Array.from({ length: 34 }, () => ({
    x: r() * W,
    y: 1500 + r() * 380,
    p: r() * Math.PI * 2,
    s: 0.6 + r() * 1.2,
  }));
})();

function drawRain(ctx, t, alpha = 1, ground = 1500) {
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.lineCap = "round";
  for (const d of RAIN) {
    const y = ((d.y + t * d.s) % (H + 120)) - 60;
    ctx.strokeStyle = `rgba(170,195,225,${d.a})`;
    ctx.lineWidth = d.w;
    ctx.beginPath();
    ctx.moveTo(d.x, y);
    ctx.lineTo(d.x - d.l * 0.22, y + d.l);
    ctx.stroke();
  }
  for (const s of SPLASH) {
    const k = ((t * 1.7 + s.p) % 1);
    const r = (4 + k * 22) * s.s;
    ctx.strokeStyle = `rgba(170,195,225,${0.18 * (1 - k)})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(s.x, s.y, r, r * 0.32, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

// ---------------------------------------------------------------- clock bg
const STARS1 = starField(21, 150, 0, 0, W, 1300);
const bgClock = (() => {
  const c = makeCanvas();
  const x = c.getContext("2d");
  x.fillStyle = vgrad(x, 0, H, [[0, "#0A1220"], [0.55, "#132139"], [1, "#0C1524"]]);
  x.fillRect(0, 0, W, H);

  x.fillStyle = rgrad(x, 470, 600, 40, 720, [
    [0, "rgba(232,179,106,0.16)"], [1, "rgba(232,179,106,0)"],
  ]);
  x.fillRect(0, 0, W, H);

  for (const s of STARS1) {
    x.globalAlpha = s.a;
    circle(x, s.x, s.y, s.r, PAL.ivory);
  }
  x.globalAlpha = 1;

  // tower
  x.fillStyle = "#0B121C";
  x.fillRect(230, 560, 350, 1360);
  x.fillStyle = "rgba(255,255,255,0.035)";
  for (let i = 0; i < 16; i++) x.fillRect(230, 640 + i * 80, 350, 2);
  x.fillRect(230, 560, 7, 1360);
  x.fillRect(573, 560, 7, 1360);
  x.fillStyle = "#080D15";
  x.beginPath();
  x.moveTo(205, 585);
  x.lineTo(405, 435);
  x.lineTo(605, 585);
  x.closePath();
  x.fill();

  // clock
  const cx = 405;
  const cy = 620;
  const r = 318;
  x.fillStyle = rgrad(x, cx, cy, r * 0.2, r * 1.5, [
    [0, "rgba(232,179,106,0.20)"], [1, "rgba(232,179,106,0)"],
  ]);
  x.beginPath();
  x.arc(cx, cy, r * 1.5, 0, Math.PI * 2);
  x.fill();
  circle(x, cx, cy, r + 14, "#0B111A");
  circle(x, cx, cy, r + 5, "#8F6E39");
  circle(x, cx, cy, r, "#1B2433");
  circle(x, cx, cy, r * 0.94, "#151C28");
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2;
    const maj = i % 5 === 0;
    x.strokeStyle = maj ? "rgba(232,220,200,0.75)" : "rgba(232,220,200,0.28)";
    x.lineWidth = maj ? 5 : 2;
    x.beginPath();
    x.moveTo(cx + Math.sin(a) * r * 0.78, cy - Math.cos(a) * r * 0.78);
    x.lineTo(cx + Math.sin(a) * r * 0.88, cy - Math.cos(a) * r * 0.88);
    x.stroke();
  }
  x.fillStyle = "rgba(232,220,200,0.8)";
  x.font = `500 ${r * 0.155}px ${SERIF}`;
  x.textAlign = "center";
  x.textBaseline = "middle";
  for (const [n, a] of [["XII", 0], ["III", Math.PI / 2], ["VI", Math.PI], ["IX", -Math.PI / 2]]) {
    x.fillText(n, cx + Math.sin(a) * r * 0.64, cy - Math.cos(a) * r * 0.64);
  }
  x.fillStyle = "rgba(232,220,200,0.8)";
  x.font = `400 ${r * 0.07}px ${SERIF}`;
  x.fillText("MIDNIGHT", cx, cy + r * 0.38);

  // tower base
  x.fillStyle = "#0C131E";
  x.fillRect(140, 960, 530, 620);
  x.fillStyle = "rgba(255,255,255,0.04)";
  x.fillRect(140, 960, 530, 6);
  x.strokeStyle = "rgba(255,255,255,0.035)";
  x.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    x.beginPath();
    x.moveTo(150, 1000 + i * 64);
    x.lineTo(660, 1000 + i * 64);
    x.stroke();
  }
  for (let i = 0; i < 8; i++) {
    x.beginPath();
    x.moveTo(180 + i * 64, 970);
    x.lineTo(180 + i * 64, 1560);
    x.stroke();
  }
  // lit windows
  for (const wx of [212, 532]) {
    const wg = x.createLinearGradient(0, 1100, 0, 1210);
    wg.addColorStop(0, "rgba(232,179,106,0.30)");
    wg.addColorStop(1, "rgba(232,179,106,0.08)");
    x.fillStyle = wg;
    x.fillRect(wx, 1100, 62, 108);
    x.strokeStyle = "rgba(10,14,20,0.8)";
    x.lineWidth = 4;
    x.strokeRect(wx, 1100, 62, 108);
    x.beginPath();
    x.moveTo(wx + 31, 1100); x.lineTo(wx + 31, 1208);
    x.stroke();
  }
  // arched door
  x.fillStyle = "#070B12";
  x.beginPath();
  x.moveTo(360, 1560);
  x.lineTo(360, 1430);
  x.quadraticCurveTo(405, 1360, 450, 1430);
  x.lineTo(450, 1560);
  x.closePath();
  x.fill();
  x.fillStyle = "rgba(232,179,106,0.18)";
  x.fillRect(401, 1440, 8, 120);

  // lower street
  x.fillStyle = vgrad(x, 1500, H, [[0, "#0A111B"], [1, "#070B12"]]);
  x.fillRect(0, 1500, W, H - 1500);
  x.strokeStyle = "rgba(150,175,205,0.12)";
  x.lineWidth = 2;
  for (let i = 0; i < 8; i++) {
    x.beginPath();
    x.moveTo(0, 1620 + i * 40);
    x.lineTo(W, 1600 + i * 40);
    x.stroke();
  }
  return c;
})();

// ---------------------------------------------------------------- calendar scene
function sceneCalendar(ctx, t) {
  ctx.fillStyle = vgrad(ctx, 0, H, [[0, "#2A1B12"], [0.55, "#1E130C"], [1, "#120B07"]]);
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = rgrad(ctx, 330, 240, 40, 900, [
    [0, "rgba(232,179,106,0.20)"], [0.5, "rgba(232,179,106,0.06)"], [1, "rgba(232,179,106,0)"],
  ]);
  ctx.fillRect(0, 0, W, H);
  // wood grain
  ctx.save();
  const rg = rng(33);
  ctx.strokeStyle = "rgba(255,220,170,0.035)";
  for (let i = 0; i < 26; i++) {
    const y = 80 + i * 72 + rg() * 30;
    ctx.lineWidth = 1 + rg() * 3;
    ctx.beginPath();
    ctx.moveTo(-40, y);
    ctx.bezierCurveTo(W * 0.3, y - 40 * rg(), W * 0.7, y + 50 * rg(), W + 40, y);
    ctx.stroke();
  }
  ctx.restore();

  const push = 1 + 0.045 * smoothstep(2.2, 4.0, t);
  ctx.save();
  ctx.translate(W / 2, H * 0.46);
  ctx.scale(push, push);
  ctx.translate(-W / 2, -H * 0.46);
  const shake = t > 2.3 ? Math.sin((t - 2.3) * 38) * 0.004 * (1 - smoothstep(2.6, 3.0, t)) : 0;
  drawCalendar(ctx, 540, 900, 760, 980, t, { rot: -0.028 + shake, scrap: true });

  // holding hand + scarf from the left
  ctx.strokeStyle = PAL.ivory;
  ctx.lineWidth = 15;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-50, 1330);
  ctx.quadraticCurveTo(70, 1210, 176, 1124);
  ctx.stroke();
  ctx.save();
  ctx.globalAlpha = 0.35;
  ctx.strokeStyle = "#000";
  ctx.lineWidth = 22;
  ctx.beginPath();
  ctx.moveTo(150, 1130);
  ctx.lineTo(196, 1120);
  ctx.stroke();
  ctx.restore();
  drawHand(ctx, 188, 1118, -0.38, 1.45);
  // scarf tail entering from the left
  ctx.strokeStyle = PAL.red;
  ctx.lineWidth = 24;
  ctx.beginPath();
  ctx.moveTo(168, 1206);
  ctx.quadraticCurveTo(172, 1228, 160, 1248);
  ctx.stroke();
  drawScarf(ctx, 156, 1248, -1, 250, 27, t);

  // paper fibers drifting
  const fr = rng(44);
  for (let i = 0; i < 14; i++) {
    const t0 = 2.35 + i * 0.09;
    const k = smoothstep(t0, t0 + 1.5, t);
    if (k <= 0 || k >= 1) continue;
    const sx = 700 + fr() * 120;
    const sy = 500 + fr() * 700;
    const px = sx + 40 * Math.sin(k * 6 + i) + 20 * k;
    const py = sy + 130 * k;
    ctx.save();
    ctx.globalAlpha = 0.65 * (1 - k);
    ctx.strokeStyle = PAL.paper;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px + 8, py + 4);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();

  drawCaption(ctx, "我弄丢了星期天。", t, 2.45, 3.72, { y: 1680, size: 46 });
}

// ---------------------------------------------------------------- street bg
const bgStreet = (() => {
  const c = makeCanvas();
  const x = c.getContext("2d");
  x.fillStyle = vgrad(x, 0, H, [[0, "#0A1220"], [0.55, "#15253C"], [1, "#0B121D"]]);
  x.fillRect(0, 0, W, H);
  x.fillStyle = rgrad(x, 780, 820, 40, 660, [
    [0, "rgba(232,179,106,0.14)"], [1, "rgba(232,179,106,0)"],
  ]);
  x.fillRect(0, 0, W, H);

  const r = rng(55);
  // distant buildings
  x.fillStyle = "#0C141F";
  x.fillRect(0, 540, 300, 1100);
  x.fillRect(30, 470, 160, 1170);
  x.fillRect(240, 620, 220, 1020);
  x.fillStyle = "#101A28";
  x.fillRect(960, 600, 160, 1040);
  for (let i = 0; i < 26; i++) {
    const wx = 20 + r() * 240;
    const wy = 560 + r() * 800;
    x.fillStyle = r() > 0.55 ? "rgba(232,179,106,0.22)" : "rgba(180,200,225,0.06)";
    x.fillRect(wx, wy, 10, 14);
  }

  // shop facade
  x.fillStyle = "#2A1B14";
  x.fillRect(520, 430, 520, 1130);
  x.fillStyle = "#1B110C";
  x.fillRect(520, 430, 520, 26);
  x.fillStyle = "rgba(255,255,255,0.035)";
  for (let i = 0; i < 12; i++) x.fillRect(536, 500 + i * 82, 488, 2);

  // warm window
  x.fillStyle = vgrad(x, 760, 1120, [[0, "#E2AE67"], [1, "#8A5528"]]);
  x.fillRect(650, 760, 188, 360);
  x.fillStyle = "rgba(45,25,12,0.35)";
  x.fillRect(650, 760, 188, 40);
  x.fillRect(650, 1000, 188, 120);
  x.fillStyle = "rgba(60,35,18,0.65)";
  x.fillRect(650, 930, 188, 12);
  x.fillRect(738, 760, 10, 360);
  x.fillStyle = "rgba(255,240,210,0.18)";
  x.fillRect(660, 772, 68, 130);
  // silhouettes of drawers + lamp in window
  x.fillStyle = "rgba(55,30,14,0.45)";
  for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) x.fillRect(666 + i * 86, 956 + j * 48, 72, 36);
  x.fillStyle = "rgba(255,238,200,0.85)";
  circle(x, 744, 824, 5, "rgba(255,238,200,0.85)");

  // vertical sign
  x.fillStyle = "#1E3A34";
  x.fillRect(532, 640, 86, 430);
  x.strokeStyle = PAL.gold;
  x.lineWidth = 3;
  x.strokeRect(540, 648, 70, 414);
  x.fillStyle = PAL.ivory;
  x.font = `600 46px ${SERIF}`;
  x.textAlign = "center";
  x.textBaseline = "middle";
  const sign = "失物招领";
  for (let i = 0; i < sign.length; i++) x.fillText(sign[i], 575, 720 + i * 88);

  // hanging lamp
  x.strokeStyle = "rgba(200,180,140,0.45)";
  x.lineWidth = 3;
  x.beginPath();
  x.moveTo(790, 430);
  x.lineTo(790, 620);
  x.stroke();
  x.fillStyle = "#2B2118";
  x.beginPath();
  x.moveTo(750, 620);
  x.lineTo(830, 620);
  x.lineTo(812, 670);
  x.lineTo(768, 670);
  x.closePath();
  x.fill();
  x.fillStyle = rgrad(x, 790, 680, 2, 170, [
    [0, "rgba(255,230,170,0.85)"], [1, "rgba(255,230,170,0)"],
  ]);
  x.beginPath();
  x.arc(790, 672, 170, 0, Math.PI * 2);
  x.fill();

  // door frame
  x.fillStyle = "#1A100B";
  x.fillRect(846, 1020, 168, 500);
  x.fillStyle = "#120B07";
  x.fillRect(858, 1034, 144, 472);

  // wet street
  x.fillStyle = vgrad(x, 1500, H, [[0, "#0B121B"], [1, "#070B11"]]);
  x.fillRect(0, 1500, W, H - 1500);
  // reflections
  const refl = [
    [700, 1500, 120, "rgba(232,179,106,0.16)"],
    [780, 1500, 70, "rgba(232,179,106,0.13)"],
    [920, 1500, 80, "rgba(232,179,106,0.10)"],
  ];
  for (const [rx, ry, rw, col] of refl) {
    const g = x.createLinearGradient(0, ry, 0, H);
    g.addColorStop(0, col);
    g.addColorStop(1, "rgba(232,179,106,0)");
    x.fillStyle = g;
    x.beginPath();
    x.moveTo(rx - rw / 2, ry);
    x.lineTo(rx + rw / 2, ry);
    x.lineTo(rx + rw * 1.4, H);
    x.lineTo(rx - rw * 1.4, H);
    x.closePath();
    x.fill();
  }
  x.strokeStyle = "rgba(160,185,215,0.10)";
  x.lineWidth = 2;
  for (let i = 0; i < 10; i++) {
    x.beginPath();
    x.moveTo(0, 1580 + i * 36);
    x.lineTo(W, 1560 + i * 36);
    x.stroke();
  }
  return c;
})();

function sceneStreet(ctx, t) {
  const cam = 1 + 0.09 * smoothstep(4.0, 9.8, t);
  ctx.save();
  ctx.translate(760, 1080);
  ctx.scale(cam, cam);
  ctx.translate(-760, -1080);
  ctx.drawImage(bgStreet, 0, 0);

  // door open + light
  const open = smoothstep(6.9, 7.55, t);
  const doorX = 860;
  const doorY = 1036;
  const doorW = 140;
  const doorH = 468;
  const ang = open * 1.28;
  const vis = Math.cos(ang);
  if (open > 0.001) {
    const g = ctx.createLinearGradient(860, 1036, 860, 1500);
    g.addColorStop(0, `rgba(82,54,32,${open})`);
    g.addColorStop(0.45, `rgba(58,36,21,${open})`);
    g.addColorStop(1, `rgba(24,14,8,${open})`);
    ctx.fillStyle = g;
    ctx.fillRect(858, 1034, 144, 472);
    // interior lamp + shelf silhouettes
    const lg = ctx.createRadialGradient(930, 1110, 4, 930, 1110, 110);
    lg.addColorStop(0, `rgba(255,226,170,${0.75 * open})`);
    lg.addColorStop(1, `rgba(255,226,170,0)`);
    ctx.fillStyle = lg;
    ctx.fillRect(858, 1034, 144, 472);
    ctx.fillStyle = `rgba(18,10,6,${0.8 * open})`;
    ctx.fillRect(872, 1200, 118, 5);
    ctx.fillRect(872, 1290, 118, 5);
    ctx.fillRect(872, 1380, 118, 5);
    ctx.fillRect(882, 1034, 5, 466);
    ctx.fillStyle = `rgba(255,246,222,${0.9 * open})`;
    circle(ctx, 930, 1110, 5, `rgba(255,246,222,${0.9 * open})`);
    // floor
    ctx.fillStyle = `rgba(30,18,10,${0.7 * open})`;
    ctx.fillRect(858, 1420, 144, 86);
    // door frame shadow
    ctx.strokeStyle = `rgba(0,0,0,${0.55 * open})`;
    ctx.lineWidth = 14;
    ctx.strokeRect(858, 1034, 144, 472);
    // light spill
    ctx.fillStyle = `rgba(232,179,106,${0.20 * open})`;
    ctx.beginPath();
    ctx.moveTo(858, 1036);
    ctx.lineTo(1002, 1036);
    ctx.lineTo(1080, 1920);
    ctx.lineTo(700, 1920);
    ctx.closePath();
    ctx.fill();
    // threshold
    ctx.fillStyle = `rgba(255,220,160,${0.3 * open})`;
    ctx.fillRect(836, 1496, 190, 8);
  }
  // door panel
  ctx.save();
  ctx.translate(doorX, doorY);
  ctx.fillStyle = "#3A2518";
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(doorW * vis, 0);
  ctx.lineTo(doorW * vis, doorH);
  ctx.lineTo(0, doorH);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,0.5)";
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fillStyle = `rgba(232,179,106,${0.7 * (1 - open * 0.6)})`;
  ctx.fillRect(doorW * vis * 0.2, doorH * 0.08, doorW * vis * 0.6, doorH * 0.3);
  ctx.restore();

  // walking figure
  let mx = lerp(150, 828, smoothstep(4.1, 7.05, t));
  let mAlpha = 1;
  if (t > 7.05) {
    mx = lerp(828, 915, smoothstep(7.05, 9.2, t));
    mAlpha = 1 - smoothstep(8.7, 9.5, t);
  }
  const ph = (t - 4) * 5.2;
  const bob = -Math.abs(Math.sin(ph)) * 8;
  drawFigure(ctx, {
    x: mx, y: 1600 + bob, h: 430, t,
    lean: 0.05,
    legL: { a1: 0.36 * Math.sin(ph), a2: 0.12 + 0.18 * Math.max(0, Math.sin(ph)) },
    legR: { a1: -0.36 * Math.sin(ph), a2: 0.12 + 0.18 * Math.max(0, -Math.sin(ph)) },
    armL: { a1: -0.26 * Math.sin(ph), a2: 0.1 },
    armR: { a1: 0.26 * Math.sin(ph), a2: -0.1 },
    scarf: true, scarfLen: 95, scarfWidth: 13,
    alpha: mAlpha,
  });

  drawRain(ctx, t, 1, 1500);
  ctx.restore();

  drawCaption(ctx, "午夜 · 失物招领处", t, 4.25, 6.35, {
    y: 1660, size: 31, alpha: 0.62, weight: 400,
  });
}

// ---------------------------------------------------------------- shop bg
function drawLedgerSmall(ctx, cx = 888, cy = 1404) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.03);
  ctx.fillStyle = "rgba(0,0,0,0.45)";
  rounded(ctx, -128, -52, 262, 102, 6);
  ctx.fill();
  ctx.fillStyle = "#E9DFC9";
  rounded(ctx, -124, -56, 124, 100, 4);
  ctx.fill();
  rounded(ctx, 2, -56, 124, 100, 4);
  ctx.fill();
  ctx.strokeStyle = "rgba(110,90,65,0.5)";
  ctx.lineWidth = 1.8;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(-112, -36 + i * 20);
    ctx.lineTo(-14, -36 + i * 20);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(14, -36 + i * 20);
    ctx.lineTo(112, -36 + i * 20);
    ctx.stroke();
  }
  ctx.fillStyle = "rgba(70,55,40,0.55)";
  ctx.fillRect(-104, -46, 80, 3);
  ctx.fillRect(22, -46, 34, 3);
  ctx.fillRect(60, -46, 34, 3);
  ctx.fillStyle = "rgba(178,58,50,0.55)";
  rounded(ctx, 52, 8, 38, 14, 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(60,45,30,0.4)";
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, -52); ctx.lineTo(0, 40); ctx.stroke();
  ctx.restore();
}

function buildShopBg() {
  const c = makeCanvas();
  const x = c.getContext("2d");
  x.fillStyle = vgrad(x, 0, H, [[0, "#1A120C"], [0.6, "#120C08"], [1, "#0A0705"]]);
  x.fillRect(0, 0, W, H);

  // drawers
  const cols = 8;
  const rows = 8;
  const x0 = 44;
  const y0 = 82;
  const cw = 124;
  const rh = 115;
  const gap = 6;
  const r = rng(66);
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const dx = x0 + col * cw;
      const dy = y0 + row * rh;
      const w = cw - gap;
      const h = rh - gap;
      const tone = 0.82 + r() * 0.28;
      const g = x.createLinearGradient(0, dy, 0, dy + h);
      g.addColorStop(0, `rgba(${Math.round(74 * tone)},${Math.round(50 * tone)},${Math.round(32 * tone)},1)`);
      g.addColorStop(1, `rgba(${Math.round(44 * tone)},${Math.round(29 * tone)},${Math.round(18 * tone)},1)`);
      x.fillStyle = g;
      rounded(x, dx, dy, w, h, 4);
      x.fill();
      x.strokeStyle = "rgba(18,11,6,0.85)";
      x.lineWidth = 2;
      x.stroke();
      x.strokeStyle = "rgba(255,220,170,0.10)";
      x.lineWidth = 1;
      x.beginPath();
      x.moveTo(dx + 4, dy + 2);
      x.lineTo(dx + w - 4, dy + 2);
      x.stroke();

      // label + pull
      const lx = dx + w * 0.5;
      const ly = dy + h * 0.34;
      x.fillStyle = "#8C6C3D";
      rounded(x, lx - 27, ly - 12, 54, 24, 3);
      x.fill();
      x.fillStyle = "rgba(28,18,10,0.7)";
      x.fillRect(lx - 21, ly - 7, 42, 14);
      x.fillStyle = "#D4AE68";
      rounded(x, lx - 22, dy + h * 0.68, 44, 9, 4);
      x.fill();
      x.fillStyle = "rgba(255,230,180,0.55)";
      x.fillRect(lx - 19, dy + h * 0.68 + 1, 38, 2);
      x.fillStyle = "#3A2A18";
      circle(x, lx - 16, dy + h * 0.68 + 4.5, 1.8, "#3A2A18");
      circle(x, lx + 16, dy + h * 0.68 + 4.5, 1.8, "#3A2A18");
    }
  }

  // shelf trim
  x.fillStyle = "#3A2516";
  x.fillRect(30, 1008, W - 60, 24);
  x.fillStyle = "rgba(255,220,170,0.10)";
  x.fillRect(30, 1008, W - 60, 3);

  // keys
  for (let i = 0; i < 5; i++) key(x, 180 + i * 120, 1052, 0.9, 0.55);

  // lamp
  x.strokeStyle = "#1E140D";
  x.lineWidth = 6;
  x.beginPath(); x.moveTo(540, 0); x.lineTo(540, 292); x.stroke();
  x.fillStyle = "#241A12";
  x.beginPath();
  x.moveTo(470, 292);
  x.lineTo(610, 292);
  x.lineTo(580, 356);
  x.lineTo(500, 356);
  x.closePath();
  x.fill();
  x.fillStyle = "#E8C88A";
  rounded(x, 500, 348, 80, 12, 6);
  x.fill();
  x.fillStyle = rgrad(x, 540, 360, 6, 190, [
    [0, "rgba(255,236,190,0.95)"], [0.25, "rgba(232,179,106,0.35)"], [1, "rgba(232,179,106,0)"],
  ]);
  x.beginPath(); x.arc(540, 360, 190, 0, Math.PI * 2); x.fill();

  const cone = x.createLinearGradient(0, 356, 0, 1450);
  cone.addColorStop(0, "rgba(255,226,170,0.20)");
  cone.addColorStop(0.55, "rgba(232,179,106,0.07)");
  cone.addColorStop(1, "rgba(232,179,106,0.01)");
  x.fillStyle = cone;
  x.beginPath();
  x.moveTo(492, 352);
  x.lineTo(588, 352);
  x.lineTo(930, 1452);
  x.lineTo(150, 1452);
  x.closePath();
  x.fill();

  // wall clock
  const clx = 952;
  const cly = 268;
  const cr = 58;
  circle(x, clx, cly, cr + 6, "#0D0906");
  circle(x, clx, cly, cr + 2, "#A57E42");
  circle(x, clx, cly, cr, "#EFE6D2");
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    x.strokeStyle = "rgba(60,45,30,0.65)";
    x.lineWidth = i % 3 === 0 ? 4 : 2;
    x.beginPath();
    x.moveTo(clx + Math.sin(a) * cr * 0.72, cly - Math.cos(a) * cr * 0.72);
    x.lineTo(clx + Math.sin(a) * cr * 0.86, cly - Math.cos(a) * cr * 0.86);
    x.stroke();
  }
  x.strokeStyle = "#2B2118";
  x.lineCap = "round";
  x.lineWidth = 5;
  x.beginPath();
  x.moveTo(clx, cly);
  x.lineTo(clx - 24, cly - 10);
  x.stroke();
  x.lineWidth = 3;
  x.beginPath();
  x.moveTo(clx, cly);
  x.lineTo(clx + 18, cly - 34);
  x.stroke();
  circle(x, clx, cly, 5, "#2B2118");

  // counter
  x.fillStyle = vgrad(x, 1450, 1496, [[0, "#6B4A2E"], [1, "#4A3120"]]);
  x.fillRect(28, 1450, W - 56, 46);
  x.fillStyle = "rgba(255,220,170,0.16)";
  x.fillRect(28, 1450, W - 56, 3);
  x.fillStyle = vgrad(x, 1496, 1668, [[0, "#3A2618"], [1, "#22150C"]]);
  x.fillRect(28, 1496, W - 56, 172);
  x.strokeStyle = "rgba(0,0,0,0.55)";
  x.lineWidth = 6;
  x.beginPath(); x.moveTo(28, 1496); x.lineTo(W - 28, 1496); x.stroke();
  for (let i = 0; i < 3; i++) {
    const dx = 110 + i * 300;
    x.fillStyle = "#3F2A1A";
    rounded(x, dx, 1532, 264, 100, 5);
    x.fill();
    x.strokeStyle = "rgba(20,12,7,0.8)";
    x.lineWidth = 3;
    x.stroke();
    x.fillStyle = "#D4AE68";
    rounded(x, dx + 96, 1572, 72, 10, 5);
    x.fill();
  }

  drawLedgerSmall(x);

  // vignette-ish edges
  x.fillStyle = rgrad(x, 540, 900, 300, 1050, [
    [0, "rgba(0,0,0,0)"], [0.7, "rgba(0,0,0,0.12)"], [1, "rgba(0,0,0,0.5)"],
  ]);
  x.fillRect(0, 0, W, H);
  return c;
}
const bgShop = buildShopBg();

function drawShopkeeper(ctx, t, mode) {
  const shake = mode === "return" && t > 37.2 && t < 38.6
    ? Math.sin((t - 37.2) * 12) * 0.13 * (1 - smoothstep(38.2, 38.6, t))
    : 0;
  const raise = mode === "return" ? smoothstep(37.15, 37.6, t) * (1 - smoothstep(38.45, 39.0, t)) : 0;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, W, 1456);
  ctx.clip();
  drawFigure(ctx, {
    x: 826, y: 1620, h: 630, t,
    face: "shop", scarf: false, capColor: "#B7A183",
    apron: true, apronColor: "#355C58",
    coat: true, coatBottom: 1458, coatColor: "#2B1B12",
    headTilt: shake,
    lean: -0.02,
    armL: { a1: 0.55, a2: -0.55 },
    armR: raise > 0.01
      ? { a1: lerp(0.1, -1.25, raise), a2: 0.15 }
      : { a1: -0.1, a2: 0.12 },
    bob: Math.sin(t * 1.1) * 2,
  });
  ctx.restore();
  // ledger in front of the shopkeeper, then his hand
  drawLedgerSmall(ctx);
  ctx.save();
  ctx.globalAlpha = 0.95;
  drawHand(ctx, 902, 1394, -0.5, 1.0, PAL.ivory);
  ctx.strokeStyle = "#2B2118";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(904, 1392);
  ctx.lineTo(938, 1354);
  ctx.stroke();
  ctx.fillStyle = "#2B2118";
  ctx.beginPath();
  ctx.moveTo(938, 1354);
  ctx.lineTo(944, 1342);
  ctx.lineTo(930, 1350);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function sceneShop(ctx, t, mode) {
  ctx.drawImage(bgShop, 0, 0);

  // lamp flicker
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.globalAlpha = 0.05 + 0.02 * Math.sin(t * 17.3) * Math.sin(t * 3.1);
  ctx.fillStyle = rgrad(ctx, 540, 360, 10, 320, [
    [0, "rgba(255,230,180,0.5)"], [1, "rgba(255,230,180,0)"],
  ]);
  ctx.beginPath(); ctx.arc(540, 360, 320, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  drawShopkeeper(ctx, t, mode);

  const watchX = 630;
  const watchY = 1380;

  if (mode === "find") {
    // open drawer + glow
    const open = smoothstep(12.28, 13.05, t);
    const dx = 792;
    const dy = 316;
    const dw = 118;
    const dh = 108;
    if (open > 0.001) {
      ctx.save();
      ctx.fillStyle = "#050403";
      rounded(ctx, dx, dy, dw, dh, 4);
      ctx.fill();
      const ig = rgrad(ctx, dx + dw / 2, dy + 16, 3, 80, [
        [0, `rgba(255,230,170,${0.85 * open})`],
        [0.5, `rgba(232,179,106,${0.35 * open})`],
        [1, "rgba(232,179,106,0)"],
      ]);
      ctx.fillStyle = ig;
      ctx.fillRect(dx, dy, dw, dh);
      // drawer front pulled out
      ctx.fillStyle = "#4A3320";
      rounded(ctx, dx, dy + 40 * open, dw, dh, 4);
      ctx.fill();
      ctx.strokeStyle = "rgba(18,11,6,0.9)";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = "#D4AE68";
      rounded(ctx, dx + 36, dy + 40 * open + 72, 46, 9, 4);
      ctx.fill();
      // glow around
      ctx.globalCompositeOperation = "lighter";
      const g = rgrad(ctx, dx + dw / 2, dy + 20, 4, 200, [
        [0, `rgba(255,220,150,${0.48 * open})`],
        [1, "rgba(255,220,150,0)"],
      ]);
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(dx + dw / 2, dy + 20, 200, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // light shaft from the drawer to the counter
    const shaft = smoothstep(13.35, 13.95, t) * (1 - smoothstep(15.1, 15.45, t));
    if (shaft > 0.001) {
      ctx.save();
      const sg = ctx.createLinearGradient(0, 360, 0, 1380);
      sg.addColorStop(0, `rgba(255,224,160,${0.20 * shaft})`);
      sg.addColorStop(1, "rgba(255,224,160,0)");
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.moveTo(812, 372);
      ctx.lineTo(882, 372);
      ctx.lineTo(720, 1380);
      ctx.lineTo(540, 1380);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // floating watch
    if (t > 15.18) {
      pocketWatch(ctx, watchX, watchY, 56, t, {
        rot: -0.08, chain: true, glow: false, hourA: -0.6, minA: 0.4, second: false,
      });
    } else if (t > 13.55) {
      const u = smoothstep(13.55, 15.2, t);
      const p0 = [850, 370];
      const p1 = [780, 860];
      const p2 = [watchX, watchY];
      const bx = (1 - u) * (1 - u) * p0[0] + 2 * (1 - u) * u * p1[0] + u * u * p2[0];
      const by = (1 - u) * (1 - u) * p0[1] + 2 * (1 - u) * u * p1[1] + u * u * p2[1];
      // trail
      ctx.save();
      ctx.strokeStyle = "rgba(232,179,106,0.28)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(p0[0], p0[1]);
      ctx.quadraticCurveTo(p1[0], p1[1], bx, by);
      ctx.stroke();
      for (let i = 1; i <= 8; i++) {
        const uu = Math.max(0, u - i * 0.035);
        const gx = (1 - uu) * (1 - uu) * p0[0] + 2 * (1 - uu) * uu * p1[0] + uu * uu * p2[0];
        const gy = (1 - uu) * (1 - uu) * p0[1] + 2 * (1 - uu) * uu * p1[1] + uu * uu * p2[1];
        ctx.globalAlpha = (1 - i / 9) * 0.35;
        circle(ctx, gx, gy, 10 + i * 2, PAL.amber);
      }
      ctx.restore();
      pocketWatch(ctx, bx, by, lerp(26, 56, u), t, {
        rot: -0.2 + u * 0.15, chain: false, glow: true,
        hourA: -0.4, minA: 0.2 + u * 3.2, second: false,
      });
    }

    // protagonist
    const px = 268;
    const py = 1732;
    drawFigure(ctx, {
      x: px, y: py, h: 665, t,
      lean: 0.04,
      armL: { a1: 0.45, a2: -0.55 },
      armR: { a1: 0.12, a2: 0.08 },
      scarf: true, scarfLen: 158, scarfWidth: 19,
      bob: Math.sin(t * 1.3) * 1.5,
    });
    // calendar held out
    ctx.save();
    ctx.translate(402, 1282);
    ctx.rotate(-0.09);
    drawCalendar(ctx, 0, 0, 268, 344, t, { rot: 0, scrap: false });
    ctx.restore();
    drawHand(ctx, 304, 1206, -0.9, 1.15);

    drawCaption(ctx, "店长找出了一只旧怀表。", t, 14.55, 15.95, { y: 1680, size: 44 });
  } else {
    // return: watch on counter
    pocketWatch(ctx, watchX, watchY, 58, t, {
      rot: -0.05, chain: true, glow: false, hourA: -0.9, minA: 0.2, second: false,
    });
    const px = 268;
    const py = 1732;
    const extend = smoothstep(35.6, 37.0, t);
    const ret = smoothstep(38.8, 39.6, t);
    const walletX = lerp(lerp(392, 510, extend), 420, ret);
    const walletY = lerp(lerp(1240, 1272, extend), 1246, ret);
    drawFigure(ctx, {
      x: px, y: py, h: 665, t,
      lean: 0.04,
      armL: { a1: 0.1, a2: 0.05 },
      armR: { a1: lerp(0.55, 1.1, extend) - 0.45 * ret, a2: -0.1 },
      scarf: true, scarfLen: 158, scarfWidth: 19,
      bob: Math.sin(t * 1.3) * 1.5,
    });
    wallet(ctx, walletX, walletY, 1.0, 1);
    drawHand(ctx, walletX + 26, walletY + 6, -0.4, 1.1);

    drawCaption(ctx, "不要钱。下一个星期天，留给自己。", t, 37.35, 40.55, {
      y: 1680, size: 42,
    });
  }
}

// ---------------------------------------------------------------- watch scene
function sceneWatch(ctx, t) {
  ctx.fillStyle = vgrad(ctx, 0, H, [[0, "#120C08"], [0.5, "#0C0806"], [1, "#080504"]]);
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = rgrad(ctx, 540, 1020, 50, 700, [
    [0, "rgba(232,179,106,0.18)"], [1, "rgba(232,179,106,0)"],
  ]);
  ctx.fillRect(0, 0, W, H);
  // blurred drawer hints
  ctx.save();
  ctx.globalAlpha = 0.18;
  ctx.strokeStyle = "#6A4A2D";
  ctx.lineWidth = 3;
  for (let i = 0; i < 7; i++) {
    ctx.beginPath();
    ctx.moveTo(0, 420 + i * 130);
    ctx.lineTo(W, 408 + i * 130);
    ctx.stroke();
  }
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.moveTo(120 + i * 170, 380);
    ctx.lineTo(110 + i * 170, 1380);
    ctx.stroke();
  }
  ctx.restore();
  // counter edge
  ctx.fillStyle = vgrad(ctx, 1500, H, [[0, "#2A1A10"], [1, "#0B0705"]]);
  ctx.fillRect(0, 1500, W, H - 1500);
  ctx.fillStyle = "rgba(255,220,170,0.12)";
  ctx.fillRect(0, 1500, W, 3);

  const spin = smoothstep(16.0, 22.2, t);
  const hourA = -0.45 - spin * Math.PI * 7.5;
  const minA = 0.35 - spin * Math.PI * 25;
  const secA = 2.2 - spin * Math.PI * 70;
  pocketWatch(ctx, 540, 1010, 250, t, {
    hourA, minA, secA, rot: -0.03, chain: true, glow: true,
  });

  // reversing arc
  ctx.save();
  ctx.strokeStyle = "rgba(232,179,106,0.55)";
  ctx.lineWidth = 7;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(540, 1010, 292, -0.4, -0.4 - spin * Math.PI * 3.4, true);
  ctx.stroke();
  const endA = -0.4 - spin * Math.PI * 3.4;
  circle(ctx, 540 + Math.sin(endA) * 292, 1010 - Math.cos(endA) * 292, 9, PAL.amber);
  ctx.restore();

  // time motes spiraling in
  const r = rng(88);
  for (let i = 0; i < 54; i++) {
    const a0 = r() * Math.PI * 2;
    const rad0 = 380 + r() * 260;
    const k = clamp(spin * 1.15 - r() * 0.25);
    const a = a0 + k * 2.2;
    const rad = rad0 * (1 - k * 0.72);
    const x = 540 + Math.cos(a) * rad;
    const y = 1010 + Math.sin(a) * rad;
    const al = (0.18 + 0.5 * r()) * (1 - k);
    ctx.save();
    ctx.globalAlpha = al;
    circle(ctx, x, y, 2 + r() * 4, PAL.amber);
    ctx.restore();
  }

  // flash build
  const flash = smoothstep(22.05, 22.38, t);
  if (flash > 0) {
    ctx.fillStyle = rgrad(ctx, 540, 1010, 10, 700, [
      [0, `rgba(255,245,220,${0.85 * flash})`],
      [0.4, `rgba(255,220,160,${0.35 * flash})`],
      [1, "rgba(255,220,160,0)"],
    ]);
    ctx.fillRect(0, 0, W, H);
  }

  drawCaption(ctx, "怀表倒转，时间开始倒流。", t, 16.85, 19.35, { y: 1690, size: 44 });
}

// ---------------------------------------------------------------- childhood
const STARS2 = starField(31, 190, 0, 0, W, 1350);
const GRASS = (() => {
  const r = rng(41);
  return Array.from({ length: 320 }, () => ({
    x: r() * W,
    y: 1460 + r() * 460,
    h: 8 + r() * 36,
    a: 0.05 + r() * 0.13,
    w: 1 + r() * 1.4,
    lean: (r() - 0.5) * 18,
  }));
})();
const bgChild = (() => {
  const c = makeCanvas();
  const x = c.getContext("2d");
  x.fillStyle = vgrad(x, 0, H, [[0, "#0B1730"], [0.55, "#152A4B"], [1, "#0A1220"]]);
  x.fillRect(0, 0, W, H);
  for (const s of STARS2) {
    x.globalAlpha = s.a;
    circle(x, s.x, s.y, s.r, PAL.ivory);
  }
  x.globalAlpha = 1;
  // moon
  const mx = 540;
  const my = 520;
  const mr = 300;
  x.fillStyle = rgrad(x, mx, my, mr * 0.2, mr * 1.8, [
    [0, "rgba(255,240,200,0.35)"], [1, "rgba(255,240,200,0)"],
  ]);
  x.beginPath(); x.arc(mx, my, mr * 1.8, 0, Math.PI * 2); x.fill();
  x.fillStyle = rgrad(x, mx - mr * 0.2, my - mr * 0.2, mr * 0.1, mr, [
    [0, "#FFF8E4"], [0.7, "#F2E3BC"], [1, "#E4D2A5"],
  ]);
  x.beginPath(); x.arc(mx, my, mr, 0, Math.PI * 2); x.fill();
  const cr = rng(99);
  for (let i = 0; i < 12; i++) {
    const a = cr() * Math.PI * 2;
    const d = cr() * mr * 0.72;
    x.fillStyle = `rgba(190,170,130,${0.07 + cr() * 0.09})`;
    x.beginPath();
    x.arc(mx + Math.cos(a) * d, my + Math.sin(a) * d, 8 + cr() * 34, 0, Math.PI * 2);
    x.fill();
  }
  // clouds
  x.fillStyle = "rgba(10,18,32,0.4)";
  for (let i = 0; i < 3; i++) {
    x.beginPath();
    x.ellipse(200 + i * 330, 860 + i * 40, 260, 34, 0.02, 0, Math.PI * 2);
    x.fill();
  }
  // hills
  x.fillStyle = "#0C1725";
  x.beginPath();
  x.moveTo(0, 1380);
  x.bezierCurveTo(220, 1230, 420, 1280, 620, 1380);
  x.bezierCurveTo(800, 1450, 960, 1320, W, 1390);
  x.lineTo(W, H); x.lineTo(0, H); x.closePath(); x.fill();
  x.fillStyle = "#0A1320";
  x.beginPath();
  x.moveTo(0, 1480);
  x.bezierCurveTo(300, 1400, 640, 1520, 1080, 1440);
  x.lineTo(W, H); x.lineTo(0, H); x.closePath(); x.fill();
  // grass
  for (const g of GRASS) {
    x.strokeStyle = `rgba(120,165,185,${g.a})`;
    x.lineWidth = g.w;
    x.beginPath();
    x.moveTo(g.x, g.y);
    x.quadraticCurveTo(g.x + g.lean * 0.5, g.y - g.h * 0.6, g.x + g.lean, g.y - g.h);
    x.stroke();
  }
  return c;
})();

function sceneChildhood(ctx, t, opts = {}) {
  const cam = 1 - 0.035 * smoothstep(23, 33, t);
  ctx.save();
  ctx.translate(W / 2, H * 0.52);
  ctx.scale(cam, cam);
  ctx.translate(-W / 2, -H * 0.52);
  ctx.drawImage(bgChild, 0, 0);

  // fireflies
  const fr = rng(123);
  for (let i = 0; i < 30; i++) {
    const bx = fr() * W;
    const by = 1000 + fr() * 600;
    const x = bx + Math.sin(t * 0.7 + i) * 26;
    const y = by + Math.cos(t * 0.55 + i * 1.7) * 18;
    const a = 0.22 + 0.45 * (0.5 + 0.5 * Math.sin(t * 2.1 + i * 2.3));
    ctx.save();
    ctx.globalAlpha = a;
    circle(ctx, x, y, 3.5, PAL.amber);
    ctx.globalAlpha = a * 0.2;
    circle(ctx, x, y, 10, PAL.amber);
    ctx.restore();
  }

  // adult dissolving
  const dissolve = smoothstep(24.0, 26.3, t);
  const adultAlpha = 1 - dissolve;
  if (adultAlpha > 0.01) {
    drawFigure(ctx, {
      x: 286, y: 1530, h: 560, t,
      alpha: adultAlpha * 0.9,
      lean: 0.03,
      armL: { a1: -0.12, a2: 0.1 },
      armR: { a1: 0.12, a2: 0.05 },
      scarf: true, scarfLen: 105, scarfWidth: 15,
      bob: Math.sin(t * 1.0) * 1.5,
    });
  }
  // motes
  if (t > 24.0 && t < 27.0) {
    const mr = rng(321);
    for (let i = 0; i < 70; i++) {
      const sx = 210 + mr() * 300;
      const sy = 1050 + mr() * 420;
      const k = clamp((t - 24.0) / 2.6 - mr() * 0.3);
      const x = sx + Math.sin(k * 5 + i) * 24;
      const y = sy - k * (160 + mr() * 160);
      const a = Math.sin(clamp(k) * Math.PI) * (0.35 + mr() * 0.5);
      ctx.save();
      ctx.globalAlpha = a;
      circle(ctx, x, y, 2 + mr() * 3.5, "#E8C97A");
      ctx.restore();
    }
  }

  // child
  const throwK = smoothstep(26.8, 27.15, t) * (1 - smoothstep(27.35, 27.8, t));
  const lying = smoothstep(29.85, 30.15, t);
  if (lying < 0.999) {
    drawFigure(ctx, {
      x: 762, y: 1570, h: 252, t,
      alpha: 1 - smoothstep(29.55, 29.9, t),
      face: "child",
      eyeDir: -1,
      headTilt: (1 - lying) * -0.04,
      armL: { a1: -0.2, a2: 0.12 },
      armR: { a1: lerp(0.25, -1.45, throwK), a2: 0.1 },
      scarf: true, scarfLen: 68, scarfWidth: 11,
      bob: Math.sin(t * 1.7) * 1.2,
    });
  }
  if (lying > 0.001) {
    drawLyingChild(ctx, 700, 1575, t, lying);
    ctx.save();
    ctx.globalAlpha = lying * 0.75;
    const gr = rng(808);
    for (let i = 0; i < 12; i++) {
      const gx = 500 + gr() * 300;
      const gy = 1560 + gr() * 60;
      ctx.strokeStyle = "rgba(120,165,185,0.35)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.quadraticCurveTo(gx + 6, gy - 20, gx + 4, gy - 38);
      ctx.stroke();
    }
    ctx.restore();
  }

  // plane
  if (t > 27.2 && t < 29.6) {
    const u = smoothstep(27.2, 29.2, t);
    const x = (1 - u) * (1 - u) * 700 + 2 * (1 - u) * u * 540 + u * u * 238;
    const y = (1 - u) * (1 - u) * 1460 + 2 * (1 - u) * u * 1120 + u * u * 710;
    paperPlane(ctx, x, y, -0.25 - u * 0.55 + Math.sin(u * 6) * 0.05, 1.2, 1 - smoothstep(28.8, 29.2, t));
  }

  ctx.restore();

  if (!opts.noCaption) {
    drawCaption(ctx, "他回到了小时候的星期天。", t, 23.75, 27.1, { y: 1680, size: 44 });
    drawCaption(ctx, "那时候，星期天很长。", t, 29.55, 32.75, { y: 1680, size: 44 });
  }
}

// ---------------------------------------------------------------- ledger
const bgLedger = (() => {
  const c = makeCanvas();
  const x = c.getContext("2d");
  x.fillStyle = vgrad(x, 0, H, [[0, "#1D120B"], [0.5, "#120C08"], [1, "#0A0605"]]);
  x.fillRect(0, 0, W, H);
  x.fillStyle = rgrad(x, 520, 300, 40, 800, [
    [0, "rgba(232,179,106,0.25)"], [1, "rgba(232,179,106,0)"],
  ]);
  x.fillRect(0, 0, W, H);
  // page shadow
  x.fillStyle = "rgba(0,0,0,0.55)";
  rounded(x, 130, 438, 820, 1030, 10);
  x.fill();
  // pages
  x.fillStyle = "#EFE6D2";
  x.beginPath();
  x.moveTo(150, 448);
  x.quadraticCurveTo(140, 940, 158, 1452);
  x.lineTo(532, 1462);
  x.quadraticCurveTo(540, 940, 532, 444);
  x.closePath();
  x.fill();
  x.beginPath();
  x.moveTo(548, 444);
  x.quadraticCurveTo(540, 940, 548, 1462);
  x.lineTo(922, 1452);
  x.quadraticCurveTo(940, 940, 930, 448);
  x.closePath();
  x.fill();
  // spine
  const sp = x.createLinearGradient(500, 0, 580, 0);
  sp.addColorStop(0, "rgba(120,100,75,0.05)");
  sp.addColorStop(0.5, "rgba(80,60,40,0.38)");
  sp.addColorStop(1, "rgba(120,100,75,0.05)");
  x.fillStyle = sp;
  x.fillRect(500, 440, 80, 1022);
  // page edge lines
  x.strokeStyle = "rgba(120,100,75,0.25)";
  x.lineWidth = 1.5;
  for (let i = 0; i < 3; i++) {
    x.beginPath(); x.moveTo(150 - i * 2, 460 + i * 8); x.lineTo(150 - i * 2, 1440); x.stroke();
    x.beginPath(); x.moveTo(930 + i * 2, 460 + i * 8); x.lineTo(930 + i * 2, 1440); x.stroke();
  }

  x.fillStyle = "#3A2E22";
  x.textAlign = "left";
  x.textBaseline = "middle";
  x.font = `600 40px ${SERIF}`;
  x.fillText("失物招领登记", 196, 540);
  x.font = `400 20px ${SERIF}`;
  x.fillStyle = "rgba(58,46,34,0.55)";
  x.fillText("LOST & FOUND LEDGER", 198, 584);

  // left page ruled lines + faint entries
  x.strokeStyle = "rgba(90,72,52,0.28)";
  x.lineWidth = 1.4;
  const lost = ["雨伞", "钥匙", "车票", "手套", "旧照片", "怀表", "信件", "雨伞", "钥匙", "车票", "手套", "怀表"];
  for (let i = 0; i < 12; i++) {
    const y = 660 + i * 62;
    x.beginPath(); x.moveTo(196, y); x.lineTo(480, y); x.stroke();
    x.fillStyle = "rgba(70,55,40,0.5)";
    x.font = `400 19px ${SERIF}`;
    x.fillText(lost[i], 202, y - 16);
  }

  // right page header
  x.fillStyle = "rgba(58,46,34,0.75)";
  x.font = `500 24px ${SERIF}`;
  x.fillText("日期", 590, 660);
  x.fillText("失物", 730, 660);
  x.fillText("归还", 862, 660);
  x.strokeStyle = "rgba(90,72,52,0.45)";
  x.beginPath(); x.moveTo(570, 686); x.lineTo(908, 686); x.stroke();
  const dates = ["10月2日", "10月3日", "10月5日", "10月8日", "10月12日", "10月15日", "10月18日", "10月21日", "10月24日"];
  for (let i = 0; i < 9; i++) {
    const y = 740 + i * 74;
    x.strokeStyle = "rgba(90,72,52,0.22)";
    x.beginPath(); x.moveTo(570, y); x.lineTo(908, y); x.stroke();
    x.fillStyle = "rgba(70,55,40,0.45)";
    x.font = `400 20px ${SERIF}`;
    x.fillText(dates[i], 586, y - 22);
    x.fillText(["伞", "钥匙", "票", "手套", "照片", "表", "信", "伞", "表"][i], 736, y - 22);
  }

  return c;
})();

function sceneLedger(ctx, t) {
  ctx.save();
  ctx.translate(W / 2, H * 0.52);
  ctx.scale(1.16, 1.16);
  ctx.translate(-W / 2, -H * 0.52);
  ctx.drawImage(bgLedger, 0, 0);

  // writing hand
  const writing = t > 41.15 && t < 43.15;
  if (writing) {
    const w = smoothstep(41.15, 41.45, t) * (1 - smoothstep(42.9, 43.15, t));
    const hx = 760 + Math.sin((t - 41.1) * 9) * 34;
    const hy = 930 + Math.cos((t - 41.1) * 6.2) * 26;
    ctx.save();
    ctx.globalAlpha = w;
    ctx.strokeStyle = "#2B2118";
    ctx.lineWidth = 7;
    ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(hx + 36, hy - 26); ctx.lineTo(hx + 10, hy + 34); ctx.stroke();
    ctx.fillStyle = "#2B2118";
    ctx.beginPath(); ctx.moveTo(hx + 10, hy + 34); ctx.lineTo(hx + 2, hy + 54); ctx.lineTo(hx + 16, hy + 42); ctx.closePath(); ctx.fill();
    drawHand(ctx, hx + 42, hy - 30, -0.6, 1.0, PAL.ivory);
    // script trail
    ctx.strokeStyle = "rgba(50,40,30,0.55)";
    ctx.lineWidth = 2.4;
    for (let i = 0; i < 9; i++) {
      const yy = 900 + i * 24;
      if (t > 41.3 + i * 0.13) {
        ctx.beginPath();
        ctx.moveTo(600, yy);
        ctx.bezierCurveTo(640, yy - 8, 690, yy + 8, 760, yy - 2);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // page turn
  if (t > 43.18 && t < 43.78) {
    const k = smoothstep(43.18, 43.72, t);
    ctx.save();
    ctx.translate(540, 940);
    ctx.scale(1 - k * 1.05, 1);
    ctx.rotate(-0.03 * k);
    ctx.fillStyle = "#F4EBD8";
    rounded(ctx, -20, -500, 400, 1000, 6);
    ctx.fill();
    ctx.strokeStyle = "rgba(90,72,52,0.35)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = "rgba(0,0,0,0.10)";
    ctx.fillRect(-20, -500, 400, 60);
    ctx.restore();
  }

  // fresh entry
  if (t > 43.6) {
    ctx.save();
    ctx.globalAlpha = smoothstep(43.6, 43.9, t);
    ctx.fillStyle = "#EFE6D2";
    ctx.fillRect(572, 840, 336, 48);
    ctx.strokeStyle = "rgba(90,72,52,0.28)";
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(570, 888); ctx.lineTo(908, 888); ctx.stroke();
    ctx.fillStyle = "#3A2E22";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.font = `500 22px ${SERIF}`;
    ctx.fillText("10月", 586, 866);
    ctx.font = `500 24px ${SERIF}`;
    ctx.fillText("星期天", 730, 866);
    ctx.restore();
  }

  // red stamp mark first, wooden stamp over it while pressing
  if (t > 43.6) {
    const pop = smoothstep(43.6, 43.7, t);
    ctx.save();
    ctx.translate(872, 866);
    ctx.rotate(-0.1);
    ctx.scale(1 + (1 - pop) * 0.3, 1 + (1 - pop) * 0.3);
    ctx.globalAlpha = pop;
    ctx.strokeStyle = "rgba(178,58,50,0.92)";
    ctx.lineWidth = 4;
    ctx.strokeRect(-60, -26, 120, 52);
    ctx.fillStyle = "rgba(178,58,50,0.92)";
    ctx.font = `600 30px ${SERIF}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("已归还", 0, 1);
    ctx.restore();
    // sparkle at 44
    const sp = pulse(t, 43.9, 44.5);
    if (sp > 0) {
      ctx.save();
      ctx.globalAlpha = sp * 0.6;
      circle(ctx, 800, 846, 4, PAL.amber);
      circle(ctx, 820, 866, 2.5, PAL.amber);
      ctx.restore();
    }
  }
  if (t > 43.28 && t < 44.4) {
    const down = smoothstep(43.28, 43.62, t);
    const up = smoothstep(43.78, 44.25, t);
    const y = lerp(200, 880, down) - up * 240;
    ctx.save();
    ctx.globalAlpha = 0.96;
    ctx.fillStyle = "#4A2A16";
    rounded(ctx, 844, y - 128, 56, 120, 5);
    ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,0.35)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = "#2E1A0E";
    rounded(ctx, 810, y - 22, 124, 38, 5);
    ctx.fill();
    ctx.fillStyle = "rgba(178,58,50,0.55)";
    rounded(ctx, 818, y + 4, 108, 6, 3);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

// ---------------------------------------------------------------- title
const STARS3 = starField(61, 110, 0, 0, W, H);
const bgTitle = (() => {
  const c = makeCanvas();
  const x = c.getContext("2d");
  x.fillStyle = vgrad(x, 0, H, [[0, "#0B1220"], [0.55, "#101B2D"], [1, "#080D15"]]);
  x.fillRect(0, 0, W, H);
  x.fillStyle = rgrad(x, 540, 1220, 40, 720, [
    [0, "rgba(232,179,106,0.16)"], [1, "rgba(232,179,106,0)"],
  ]);
  x.fillRect(0, 0, W, H);
  for (const s of STARS3) {
    x.globalAlpha = s.a * 0.8;
    circle(x, s.x, s.y, s.r, PAL.ivory);
  }
  x.globalAlpha = 1;
  return c;
})();

function sceneTitle(ctx, t) {
  const a = smoothstep(45.0, 45.65, t) * (1 - smoothstep(47.25, 48.0, t));
  ctx.save();
  ctx.globalAlpha = a;
  ctx.drawImage(bgTitle, 0, 0);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = PAL.ivory;
  ctx.font = `700 92px ${SERIF}`;
  ctx.fillText("午夜失物招领处", W / 2, 820);
  ctx.fillStyle = "rgba(232,179,106,0.9)";
  ctx.font = `400 34px ${SERIF}`;
  ctx.fillText("EP.01 · 找不到的星期天", W / 2, 932);
  // gold line + scarf mark
  ctx.strokeStyle = "rgba(217,179,108,0.55)";
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(330, 1006); ctx.lineTo(750, 1006); ctx.stroke();
  ctx.strokeStyle = PAL.red;
  ctx.lineWidth = 8;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(465, 1042);
  ctx.bezierCurveTo(500, 1018, 540, 1060, 570, 1036);
  ctx.bezierCurveTo(596, 1016, 610, 1050, 636, 1032);
  ctx.stroke();
  ctx.fillStyle = "rgba(207,197,180,0.45)";
  ctx.font = `400 22px ${SERIF}`;
  ctx.fillText("SILENT SHORT · 2026", W / 2, 1760);
  ctx.restore();
}

module.exports = {
  sceneCalendar, sceneStreet, sceneShop, sceneWatch, sceneChildhood, sceneLedger, sceneTitle,
  sceneClock(ctx, t) {
    ctx.drawImage(bgClock, 0, 0);
    // clock hands
    const cx = 405;
    const cy = 620;
    const r = 318;
    const minute = -0.03 + smoothstep(0, 2.2, t) * 0.03;
    const hour = -0.055;
    ctx.save();
    ctx.strokeStyle = "rgba(232,220,200,0.9)";
    ctx.lineCap = "round";
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.sin(hour) * r * 0.42, cy - Math.cos(hour) * r * 0.42);
    ctx.stroke();
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.sin(minute) * r * 0.66, cy - Math.cos(minute) * r * 0.66);
    ctx.stroke();
    ctx.strokeStyle = PAL.red;
    ctx.lineWidth = 3;
    const sec = (t / 2.2) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.sin(sec) * r * 0.74, cy - Math.cos(sec) * r * 0.74);
    ctx.stroke();
    circle(ctx, cx, cy, 12, "#8F6E39");
    ctx.restore();

    drawRain(ctx, t, 1, 1500);
    // running figure
    const u = smoothstep(0, 2.2, t);
    const mx = lerp(-140, 780, u);
    const ph = t * 14;
    const bob = -Math.abs(Math.sin(ph)) * 10;
    drawFigure(ctx, {
      x: mx, y: 1665 + bob, h: 300, t,
      lean: 0.22,
      legL: { a1: 0.85 * Math.sin(ph), a2: 0.25 + 0.4 * Math.max(0, Math.sin(ph)) },
      legR: { a1: -0.85 * Math.sin(ph), a2: 0.25 + 0.4 * Math.max(0, -Math.sin(ph)) },
      armL: { a1: -0.6 * Math.sin(ph), a2: 0.95 },
      armR: { a1: 0.6 * Math.sin(ph), a2: 0.95 },
      scarf: true, scarfLen: 96, scarfWidth: 12,
    });
  },
};
