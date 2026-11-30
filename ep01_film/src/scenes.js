const {
  W, H, PAL, clamp, lerp, smoothstep, easeOut, easeInOut, rng, rgba,
  circle, rounded, vgrad, rgrad, drawCaption, makeCanvas, starField, drawStars,
} = require("./core");
const {
  drawFigure, drawHand, drawLyingChild, paperPlane, pocketWatch,
  drawCalendar, wallet, drawKey, drawScarf,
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
  return Array.from({ length: 32 }, () => ({
    x: r() * W,
    y: 1500 + r() * 360,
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
    const k = (t * 1.7 + s.p) % 1;
    const r = (4 + k * 22) * s.s;
    ctx.strokeStyle = `rgba(170,195,225,${0.18 * (1 - k)})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(s.x, s.y, r, r * 0.32, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

// ================================================================ 1. clock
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
  x.fillRect(230, 560, 350, 1000);
  x.fillStyle = "rgba(255,255,255,0.035)";
  for (let i = 0; i < 16; i++) x.fillRect(230, 640 + i * 80, 350, 2);
  x.fillRect(230, 560, 7, 1000);
  x.fillRect(573, 560, 7, 1000);
  x.fillStyle = "#080D15";
  x.beginPath();
  x.moveTo(205, 585);
  x.lineTo(405, 435);
  x.lineTo(605, 585);
  x.closePath();
  x.fill();

  // clock face
  const cx = 405, cy = 620, r = 318;
  x.fillStyle = rgrad(x, cx, cy, r * 0.2, r * 1.5, [
    [0, "rgba(232,179,106,0.20)"], [1, "rgba(232,179,106,0)"],
  ]);
  x.beginPath(); x.arc(cx, cy, r * 1.5, 0, Math.PI * 2); x.fill();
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
    x.moveTo(wx + 31, 1100);
    x.lineTo(wx + 31, 1208);
    x.stroke();
  }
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

function sceneClock(ctx, t) {
  ctx.drawImage(bgClock, 0, 0);
  drawStars(ctx, STARS1, t, 0.35);

  // clock hands (near midnight)
  const cx = 405, cy = 620, r = 318;
  const ha = -0.10 + 0.004 * Math.sin(t * 2.2);
  const ma = 0.02 + 0.01 * Math.sin(t * 1.1);
  const hand = (a, len, wdt, col) => {
    ctx.strokeStyle = col;
    ctx.lineWidth = wdt;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(cx - Math.sin(a) * r * 0.08, cy + Math.cos(a) * r * 0.08);
    ctx.lineTo(cx + Math.sin(a) * len, cy - Math.cos(a) * len);
    ctx.stroke();
  };
  hand(ha, r * 0.48, 14, "rgba(232,220,200,0.92)");
  hand(ma, r * 0.7, 9, "rgba(232,220,200,0.92)");
  circle(ctx, cx, cy, 12, "#C9A05A");
  circle(ctx, cx, cy, 5, "#1B2433");

  // running figure
  const k = smoothstep(0, 2.15, t);
  const fx = lerp(-160, 800, k);
  const ph = t * 7.2;
  drawFigure(ctx, {
    x: fx, y: 1566, h: 300, t,
    face: "adult",
    scarf: true, scarfLen: 120, scarfWidth: 16,
    armL: { a1: -0.6 * Math.sin(ph), a2: 0.95 },
    armR: { a1: 0.6 * Math.sin(ph), a2: 0.95 },
    legL: 0.5 * Math.sin(ph),
    legR: -0.5 * Math.sin(ph),
    bob: -Math.abs(Math.cos(ph)) * 10,
    glow: 0.4,
  });

  drawRain(ctx, t, 0.55);
}

// ================================================================ 2. calendar
function sceneCalendar(ctx, t) {
  ctx.fillStyle = vgrad(ctx, 0, H, [[0, "#2A1B12"], [0.55, "#1E130C"], [1, "#120B07"]]);
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = rgrad(ctx, 330, 240, 40, 900, [
    [0, "rgba(232,179,106,0.20)"], [0.5, "rgba(232,179,106,0.06)"], [1, "rgba(232,179,106,0)"],
  ]);
  ctx.fillRect(0, 0, W, H);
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

  const push = 1 + 0.045 * smoothstep(2.2, 4.0, t);
  ctx.save();
  ctx.translate(W / 2, H * 0.46);
  ctx.scale(push, push);
  ctx.translate(-W / 2, -H * 0.46);
  const shake = t > 2.3 ? Math.sin((t - 2.3) * 38) * 0.004 * (1 - smoothstep(2.6, 3.0, t)) : 0;
  drawCalendar(ctx, 540, 900, 760, 980, t, { rot: -0.028 + shake, scrap: true });

  // hand from the left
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
  ctx.strokeStyle = PAL.red;
  ctx.lineWidth = 24;
  ctx.beginPath();
  ctx.moveTo(168, 1206);
  ctx.quadraticCurveTo(172, 1228, 160, 1248);
  ctx.stroke();
  drawScarf(ctx, 156, 1248, -1, 250, 27, t);

  // paper fibers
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

// ================================================================ 3. street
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

  // facade
  x.fillStyle = "#2A1B14";
  x.fillRect(520, 430, 520, 1130);
  x.fillStyle = "#1B110C";
  x.fillRect(520, 430, 520, 26);
  x.fillStyle = "rgba(255,255,255,0.035)";
  for (let i = 0; i < 12; i++) x.fillRect(536, 500 + i * 82, 488, 2);

  // window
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
  x.fillStyle = "rgba(55,30,14,0.45)";
  for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) x.fillRect(666 + i * 86, 956 + j * 48, 72, 36);
  circle(x, 744, 824, 5, "rgba(255,238,200,0.85)");

  // sign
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
  for (let i = 0; i < sign.length; i++) x.fillText(sign[i], 575, 700 + i * 100);

  // door frame
  x.fillStyle = "#3A2417";
  x.fillRect(846, 1010, 168, 560);
  x.fillStyle = "#241408";
  x.fillRect(858, 1022, 144, 538);

  // wet street
  const sg = x.createLinearGradient(0, 1560, 0, H);
  sg.addColorStop(0, "#141C28");
  sg.addColorStop(1, "#080C13");
  x.fillStyle = sg;
  x.fillRect(0, 1560, W, H - 1560);
  x.strokeStyle = "rgba(150,175,205,0.10)";
  x.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    x.beginPath();
    x.moveTo(0, 1620 + i * 38);
    x.lineTo(W, 1600 + i * 38);
    x.stroke();
  }
  return c;
})();

function sceneStreet(ctx, t) {
  ctx.drawImage(bgStreet, 0, 0);
  const open = smoothstep(6.9, 7.55, t);

  // door interior
  if (open > 0.001) {
    ctx.save();
    ctx.globalAlpha = open;
    ctx.fillStyle = vgrad(ctx, 1022, 1560, [[0, "#B57C3F"], [0.5, "#7A4A24"], [1, "#3B2413"]]);
    ctx.fillRect(858, 1022, 144, 538);
    ctx.fillStyle = "rgba(45,24,10,0.55)";
    for (let i = 0; i < 4; i++) ctx.fillRect(866, 1080 + i * 110, 128, 10);
    ctx.fillStyle = "rgba(255,238,198,0.9)";
    circle(ctx, 930, 1052, 7, "rgba(255,238,198,0.9)");
    ctx.fillStyle = rgrad(ctx, 930, 1052, 6, 150, [
      [0, "rgba(255,225,165,0.55)"], [1, "rgba(255,225,165,0)"],
    ]);
    ctx.fillRect(780, 900, 300, 320);
    ctx.restore();
  }

  // door leaf
  ctx.save();
  const leafW = 144 * (1 - 0.82 * open);
  ctx.fillStyle = "#4A2E1B";
  ctx.fillRect(858, 1022, leafW, 538);
  ctx.strokeStyle = "rgba(20,10,4,0.6)";
  ctx.lineWidth = 4;
  ctx.strokeRect(866, 1030, Math.max(2, leafW - 20), 522);
  if (leafW > 20) circle(ctx, 858 + leafW - 18, 1290, 6, "#C9A05A");
  ctx.restore();

  // light spill
  if (open > 0.01) {
    ctx.save();
    ctx.globalAlpha = open * 0.5;
    const lg = ctx.createLinearGradient(930, 1500, 930, 1920);
    lg.addColorStop(0, "rgba(232,179,106,0.35)");
    lg.addColorStop(1, "rgba(232,179,106,0)");
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.moveTo(858, 1540);
    ctx.lineTo(1002, 1540);
    ctx.lineTo(1080, 1920);
    ctx.lineTo(700, 1920);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // walking figure
  const walk = smoothstep(4.15, 6.55, t);
  const enter = smoothstep(6.92, 7.75, t);
  const fx = lerp(lerp(-90, 800, walk), 902, enter);
  const ph = t * 7.4;
  const fade = 1 - smoothstep(7.62, 7.95, t);
  drawFigure(ctx, {
    x: fx, y: 1572, h: 300, t,
    alpha: fade,
    face: "adult",
    scarf: true, scarfLen: 92, scarfWidth: 15,
    armL: { a1: -0.22 + 0.28 * Math.sin(ph), a2: 0.18 },
    armR: { a1: 0.22 - 0.28 * Math.sin(ph), a2: 0.18 },
    legL: 0.26 * Math.sin(ph),
    legR: -0.26 * Math.sin(ph),
    bob: -Math.abs(Math.cos(ph)) * 5,
  });

  drawRain(ctx, t, 1);
  drawCaption(ctx, "凌晨 00:07 · 老城区", t, 4.35, 6.30, { y: 1732, size: 34, alpha: 0.8, color: "rgba(242,234,217,0.85)" });
}

// ================================================================ 4/7. shop
const bgShop = (() => {
  const c = makeCanvas();
  const x = c.getContext("2d");
  x.fillStyle = vgrad(x, 0, H, [[0, "#241509"], [0.5, "#1A0F07"], [1, "#100904"]]);
  x.fillRect(0, 0, W, H);

  // drawer wall
  const x0 = 44, y0 = 82, cw = 124, rh = 118, gap = 6;
  for (let row = 0; row < 7; row++) {
    for (let col = 0; col < 8; col++) {
      const dx = x0 + col * (cw + gap);
      const dy = y0 + row * (rh + gap);
      const dg = x.createLinearGradient(dx, dy, dx, dy + rh);
      dg.addColorStop(0, "#4A2F1B");
      dg.addColorStop(1, "#33200F");
      x.fillStyle = dg;
      rounded(x, dx, dy, cw, rh, 7);
      x.fill();
      x.strokeStyle = "rgba(15,8,3,0.55)";
      x.lineWidth = 3;
      rounded(x, dx + 1.5, dy + 1.5, cw - 3, rh - 3, 6);
      x.stroke();
      x.fillStyle = "rgba(255,220,170,0.10)";
      x.fillRect(dx + 10, dy + 8, cw - 20, 3);
      // brass plate + handle
      x.fillStyle = "#B08A47";
      rounded(x, dx + cw / 2 - 24, dy + rh * 0.46, 48, 22, 8);
      x.fill();
      x.fillStyle = "#D9B36C";
      rounded(x, dx + cw / 2 - 17, dy + rh * 0.49, 34, 12, 5);
      x.fill();
    }
  }

  // pendant lamp + cone
  x.fillStyle = "rgba(255,226,170,0.10)";
  x.beginPath();
  x.moveTo(470, 240);
  x.lineTo(610, 240);
  x.lineTo(800, 1456);
  x.lineTo(280, 1456);
  x.closePath();
  x.fill();
  x.strokeStyle = "rgba(30,18,8,0.9)";
  x.lineWidth = 4;
  x.beginPath();
  x.moveTo(540, 0);
  x.lineTo(540, 210);
  x.stroke();
  x.fillStyle = "#3A2A16";
  x.beginPath();
  x.moveTo(488, 240);
  x.lineTo(592, 240);
  x.lineTo(566, 200);
  x.lineTo(514, 200);
  x.closePath();
  x.fill();
  x.fillStyle = rgrad(x, 540, 250, 4, 60, [
    [0, "rgba(255,238,198,1)"], [1, "rgba(255,220,150,0.3)"],
  ]);
  x.beginPath();
  x.arc(540, 252, 22, 0, Math.PI * 2);
  x.fill();

  // hanging keys
  const kr = rng(909);
  x.strokeStyle = "rgba(201,160,90,0.7)";
  x.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    const kx = 180 + i * 62 + kr() * 10;
    const ky = 1000 + kr() * 40;
    x.beginPath();
    x.moveTo(kx, 950);
    x.lineTo(kx, ky);
    x.stroke();
    drawKey(x, kx, ky + 16, kr() * 0.5 - 0.25, 0.7, 0.8);
  }

  // floor on the customer side (left), counter only on the right
  x.fillStyle = vgrad(x, 1466, H, [[0, "#1A1109"], [1, "#0B0603"]]);
  x.fillRect(0, 1466, 540, H - 1466);
  x.strokeStyle = "rgba(255,220,170,0.05)";
  x.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    x.beginPath();
    x.moveTo(0, 1560 + i * 70);
    x.lineTo(540, 1548 + i * 70);
    x.stroke();
  }

  // counter top (right side only)
  x.fillStyle = "#4A2E1B";
  x.fillRect(540, 1440, 540, 26);
  x.fillStyle = "rgba(255,220,170,0.14)";
  x.fillRect(540, 1440, 540, 4);
  return c;
})();

function drawCounterFront(ctx) {
  const g = ctx.createLinearGradient(0, 1466, 0, H);
  g.addColorStop(0, "#3A2413");
  g.addColorStop(1, "#1C1108");
  ctx.fillStyle = g;
  ctx.fillRect(540, 1466, 540, H - 1466);
  ctx.fillStyle = "rgba(255,220,170,0.10)";
  ctx.fillRect(540, 1466, 540, 3);
  // panels
  for (let i = 0; i < 2; i++) {
    const px = 580 + i * 240;
    ctx.strokeStyle = "rgba(12,6,2,0.6)";
    ctx.lineWidth = 5;
    rounded(ctx, px, 1530, 210, 300, 10);
    ctx.stroke();
    ctx.fillStyle = "#B08A47";
    rounded(ctx, px + 105 - 22, 1580, 44, 18, 7);
    ctx.fill();
  }
}

function drawLedgerSmall(ctx, x, y, t, alpha = 1) {
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  ctx.rotate(-0.03);
  ctx.fillStyle = "#E7DCC4";
  rounded(ctx, -66, -44, 132, 84, 6);
  ctx.fill();
  ctx.strokeStyle = "rgba(70,50,30,0.5)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -40);
  ctx.lineTo(0, 40);
  ctx.stroke();
  ctx.strokeStyle = "rgba(90,70,45,0.35)";
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(-54, -22 + i * 16);
    ctx.lineTo(-8, -22 + i * 16);
    ctx.moveTo(8, -22 + i * 16);
    ctx.lineTo(54, -22 + i * 16);
    ctx.stroke();
  }
  ctx.restore();
}

function drawShopkeeper(ctx, t, opts = {}) {
  const { x = 800, y = 1770, h = 640, reach = 0, refuse = 0, alpha = 1 } = opts;
  const armL = refuse > 0.001
    ? { a1: lerp(lerp(-0.12, -1.32, reach), -2.05, refuse), a2: lerp(0.18, -0.28, refuse) }
    : { a1: lerp(-0.12, -1.32, reach), a2: lerp(0.18, 0.08, reach) };
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, W, 1452);
  ctx.clip();
  drawFigure(ctx, {
    x, y, h, t,
    alpha,
    face: "shop",
    apron: true,
    coat: true,
    coatBottom: 1470,
    coatColor: "#2B1B12",
    armL,
    armR: { a1: 0.18, a2: 0.12 },
    legL: -0.05,
    legR: 0.05,
  });
  ctx.restore();
}

function sceneShop(ctx, t, mode = "find") {
  ctx.drawImage(bgShop, 0, 0);

  const isFind = mode === "find";
  const open = isFind ? smoothstep(12.2, 12.9, t) : 0;

  // ---------------- open drawer + glow (find)
  if (isFind) {
    const dx = 824, dy = 206, dw = 118, dh = 108;
    // light beam
    if (open > 0.02) {
      ctx.save();
      ctx.globalAlpha = open * (1 - smoothstep(15.2, 15.7, t)) * 0.55;
      const bg = ctx.createLinearGradient(0, dy + dh, 0, 900);
      bg.addColorStop(0, "rgba(255,228,170,0.65)");
      bg.addColorStop(1, "rgba(255,228,170,0)");
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.moveTo(dx + 14, dy + dh);
      ctx.lineTo(dx + dw - 14, dy + dh);
      ctx.lineTo(dx + dw + 90, 980);
      ctx.lineTo(dx - 90, 980);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    // drawer cavity
    ctx.save();
    ctx.fillStyle = "#120A04";
    ctx.fillRect(dx, dy, dw, dh);
    const gg = ctx.createRadialGradient(dx + dw / 2, dy + dh / 2, 4, dx + dw / 2, dy + dh / 2, dw * 0.9);
    gg.addColorStop(0, `rgba(255,226,160,${0.95 * open})`);
    gg.addColorStop(0.5, `rgba(255,200,120,${0.35 * open})`);
    gg.addColorStop(1, "rgba(255,200,120,0)");
    ctx.fillStyle = gg;
    ctx.fillRect(dx - 60, dy - 60, dw + 120, dh + 120);
    ctx.restore();
    // pulled-out panel
    ctx.save();
    ctx.fillStyle = "#4A2F1B";
    rounded(ctx, dx, dy + dh + open * 40, dw, 42, 6);
    ctx.fill();
    ctx.strokeStyle = "rgba(15,8,3,0.6)";
    ctx.lineWidth = 3;
    rounded(ctx, dx + 2, dy + dh + open * 40 + 2, dw - 4, 38, 5);
    ctx.stroke();
    ctx.fillStyle = "#D9B36C";
    rounded(ctx, dx + dw / 2 - 17, dy + dh + open * 40 + 12, 34, 12, 5);
    ctx.fill();
    ctx.restore();
  }

  // ---------------- watch descending (find)
  let watchX = 640, watchY = 1400, watchVis = 0;
  if (isFind) {
    const drop = smoothstep(13.55, 15.18, t);
    if (t > 13.5) {
      const u = drop;
      // quadratic from drawer to counter
      const p0 = { x: 878, y: 300 }, p1 = { x: 740, y: 820 }, p2 = { x: 640, y: 1400 };
      watchX = (1 - u) * (1 - u) * p0.x + 2 * (1 - u) * u * p1.x + u * u * p2.x;
      watchY = (1 - u) * (1 - u) * p0.y + 2 * (1 - u) * u * p1.y + u * u * p2.y;
      watchVis = smoothstep(13.55, 13.75, t);
    }
  } else {
    watchVis = 1;
  }

  // ---------------- figures
  if (isFind) {
    // protagonist (left), holding calendar
    drawFigure(ctx, {
      x: 258, y: 1740, h: 665, t,
      face: "adult",
      scarf: true, scarfLen: 150, scarfWidth: 18,
      armL: { a1: -0.16, a2: 0.2 },
      armR: { a1: lerp(0.5, 1.15, smoothstep(12.0, 12.8, t)), a2: -0.55 },
      legL: -0.05,
      legR: 0.05,
      bob: Math.sin(t * 1.1) * 1.6,
    });
    // calendar in his hands
    drawCalendar(ctx, 408, 1268, 268, 344, t, { rot: -0.05, scrap: false });
    drawHand(ctx, 292, 1250, 0.12, 0.95);

    // shopkeeper holds the watch down
    const reach = smoothstep(13.7, 14.6, t) * (1 - smoothstep(15.1, 15.5, t));
    drawShopkeeper(ctx, t, { reach: reach * 0.6 });

    // watch
    if (watchVis > 0.01) {
      pocketWatch(ctx, watchX, watchY, 72, { hour: 0.1, min: -0.2, sec: 0, glow: 1 });
      // chain
      ctx.strokeStyle = "#C9A05A";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(watchX + 60, watchY - 40);
      ctx.quadraticCurveTo(watchX + 120, watchY - 120, watchX + 40, watchY - 180);
      ctx.stroke();
    }
  } else {
    // return scene: watch on counter
    pocketWatch(ctx, 640, 1400, 72, { hour: 0.1, min: -0.2, sec: 0, glow: 0.7 });

    // protagonist with wallet — steps up to the counter, then pushes it back
    const step = smoothstep(37.1, 37.9, t);
    const px = lerp(268, 372, step);
    const ext = smoothstep(37.8, 38.9, t) * (1 - smoothstep(39.7, 40.3, t));
    drawFigure(ctx, {
      x: px, y: 1740, h: 665, t,
      face: "adult",
      scarf: true, scarfLen: 150, scarfWidth: 18,
      armL: { a1: -0.16, a2: 0.2 },
      armR: { a1: lerp(0.4, 1.35, ext), a2: lerp(-0.4, 0.02, ext) },
      legL: -0.05,
      legR: 0.05,
      bob: Math.sin(t * 1.1) * 1.6,
    });
    // wallet in extended hand
    if (ext > 0.02) {
      wallet(ctx, lerp(470, 582, ext), lerp(1300, 1256, ext), -0.12, 1.05, ext);
    }
    // shopkeeper gently pushes it back
    const raise = smoothstep(38.7, 39.6, t) * (1 - smoothstep(40.1, 40.6, t));
    drawShopkeeper(ctx, t, { refuse: raise });

    drawLedgerSmall(ctx, 858, 1408, t);
  }

  // counter foreground always on top of lower bodies
  drawCounterFront(ctx);

  // captions
  if (isFind) {
    drawCaption(ctx, "店长找出了一只旧怀表。", t, 14.55, 15.95, { y: 1704, size: 42 });
  } else {
    drawCaption(ctx, "他说，丢了的东西，不收钱。", t, 37.35, 40.55, { y: 1704, size: 42 });
  }
}

// ================================================================ 5. watch
const STARS5 = starField(66, 60, 0, 0, W, H);
function sceneWatch(ctx, t) {
  ctx.fillStyle = vgrad(ctx, 0, H, [[0, "#1B1109"], [0.5, "#120B06"], [1, "#080503"]]);
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = rgrad(ctx, 540, 1010, 60, 900, [
    [0, "rgba(232,179,106,0.18)"], [1, "rgba(232,179,106,0)"],
  ]);
  ctx.fillRect(0, 0, W, H);
  // drawer hints
  ctx.strokeStyle = "rgba(255,220,170,0.05)";
  ctx.lineWidth = 3;
  for (let i = 0; i < 8; i++) {
    ctx.beginPath();
    ctx.moveTo(0, 260 + i * 190);
    ctx.lineTo(W, 260 + i * 190);
    ctx.stroke();
  }
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.moveTo(120 + i * 210, 0);
    ctx.lineTo(120 + i * 210, H);
    ctx.stroke();
  }
  drawStars(ctx, STARS5, t, 0.12);

  const spin = smoothstep(16, 22.2, t);
  const sec = -spin * Math.PI * 2 * 14 + t * 0.4;
  const min = -spin * Math.PI * 2 * 2.2 - 0.2;
  const hour = -spin * 0.9 + 0.1;

  // amber spin arc
  ctx.save();
  ctx.strokeStyle = `rgba(232,179,106,${0.5 * spin})`;
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(540, 1010, 300, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * spin);
  ctx.stroke();
  ctx.restore();

  pocketWatch(ctx, 540, 1010, 250, { hour, min, sec, glow: 1 });

  // time particles
  const pr = rng(818);
  ctx.save();
  for (let i = 0; i < 44; i++) {
    const a0 = pr() * Math.PI * 2;
    const rad = 280 + pr() * 170;
    const sp = 0.35 + pr() * 0.8;
    const a = a0 - spin * sp * 6;
    const x = 540 + Math.sin(a) * rad;
    const y = 1010 - Math.cos(a) * rad;
    ctx.globalAlpha = (0.25 + pr() * 0.5) * Math.min(1, spin * 3) * (1 - smoothstep(21.7, 22.3, t));
    circle(ctx, x, y, 2 + pr() * 3, "#E8C97A");
  }
  ctx.restore();

  // flash
  const fl = smoothstep(22.05, 22.2, t) * (1 - smoothstep(22.28, 22.45, t));
  if (fl > 0) {
    ctx.fillStyle = `rgba(255,242,214,${0.85 * fl})`;
    ctx.fillRect(0, 0, W, H);
  }

  drawCaption(ctx, "时间，有时候是可以倒着走的。", t, 16.85, 19.35, { y: 1700, size: 42 });
}

// ================================================================ 6. childhood
const STARS6 = starField(88, 190, 0, 0, W, 1250);
const FIREFLIES = (() => {
  const r = rng(91);
  return Array.from({ length: 34 }, () => ({
    x: 60 + r() * (W - 120),
    y: 1060 + r() * 700,
    p: r() * Math.PI * 2,
    s: 0.4 + r() * 0.9,
    r: 1.5 + r() * 3,
  }));
})();
const bgChild = (() => {
  const c = makeCanvas();
  const x = c.getContext("2d");
  x.fillStyle = vgrad(x, 0, H, [[0, "#0B1426"], [0.5, "#122641"], [0.82, "#173049"], [1, "#0C1826"]]);
  x.fillRect(0, 0, W, H);
  // moon glow
  x.fillStyle = rgrad(x, 540, 520, 200, 640, [
    [0, "rgba(240,225,180,0.30)"], [0.55, "rgba(220,200,150,0.10)"], [1, "rgba(220,200,150,0)"],
  ]);
  x.fillRect(0, 0, W, H);
  // moon
  const mg = x.createRadialGradient(480, 450, 40, 540, 520, 320);
  mg.addColorStop(0, "#FBF1CE");
  mg.addColorStop(0.7, "#F0E1B0");
  mg.addColorStop(1, "#D9C58A");
  x.fillStyle = mg;
  x.beginPath();
  x.arc(540, 520, 300, 0, Math.PI * 2);
  x.fill();
  // craters
  const cr = rng(99);
  x.fillStyle = "rgba(190,170,120,0.22)";
  for (let i = 0; i < 9; i++) {
    const a = cr() * Math.PI * 2;
    const rr = cr() * 200;
    x.beginPath();
    x.arc(540 + Math.cos(a) * rr, 520 + Math.sin(a) * rr, 12 + cr() * 40, 0, Math.PI * 2);
    x.fill();
  }
  // hills
  x.fillStyle = "#0C1B2A";
  x.beginPath();
  x.moveTo(0, 1280);
  x.bezierCurveTo(240, 1160, 420, 1230, 620, 1200);
  x.bezierCurveTo(820, 1170, 960, 1230, W, 1180);
  x.lineTo(W, H);
  x.lineTo(0, H);
  x.closePath();
  x.fill();
  x.fillStyle = "#0A1522";
  x.beginPath();
  x.moveTo(0, 1440);
  x.bezierCurveTo(300, 1370, 560, 1420, 820, 1390);
  x.bezierCurveTo(980, 1370, 1040, 1400, W, 1385);
  x.lineTo(W, H);
  x.lineTo(0, H);
  x.closePath();
  x.fill();

  // grass
  const gr = rng(101);
  x.strokeStyle = "rgba(90,135,120,0.5)";
  for (let i = 0; i < 320; i++) {
    const gx = gr() * W;
    const gy = 1400 + gr() * 500;
    const gh = 14 + gr() * 30;
    x.strokeStyle = `rgba(${70 + gr() * 40},${120 + gr() * 50},${110 + gr() * 40},${0.25 + gr() * 0.35})`;
    x.lineWidth = 1.5;
    x.beginPath();
    x.moveTo(gx, gy);
    x.quadraticCurveTo(gx + 4, gy - gh * 0.6, gx + 2, gy - gh);
    x.stroke();
  }
  return c;
})();

function sceneChildhood(ctx, t, opts = {}) {
  ctx.drawImage(bgChild, 0, 0);
  drawStars(ctx, STARS6, t, 0.9);

  // fireflies
  for (const f of FIREFLIES) {
    const x = f.x + Math.sin(t * 0.7 * f.s + f.p) * 34;
    const y = f.y + Math.cos(t * 0.5 * f.s + f.p * 1.3) * 24;
    const a = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(t * 1.6 * f.s + f.p));
    ctx.save();
    ctx.globalAlpha = a;
    ctx.fillStyle = "rgba(255,226,150,0.18)";
    ctx.beginPath();
    ctx.arc(x, y, f.r * 3.4, 0, Math.PI * 2);
    ctx.fill();
    circle(ctx, x, y, f.r, "#FFE2A0");
    ctx.restore();
  }

  // adult dissolves into motes
  const adultA = 1 - smoothstep(24.0, 26.3, t);
  if (adultA > 0.001) {
    drawFigure(ctx, {
      x: 296, y: 1536, h: 556, t,
      alpha: adultA * 0.92,
      face: "adult",
      lean: 0.03,
      armL: { a1: -0.12, a2: 0.1 },
      armR: { a1: 0.12, a2: 0.05 },
      scarf: true, scarfLen: 105, scarfWidth: 15,
      bob: Math.sin(t * 1.0) * 1.5,
    });
  }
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
  }

  // paper plane
  if (t > 27.2 && t < 29.6) {
    const u = smoothstep(27.2, 29.2, t);
    const x = (1 - u) * (1 - u) * 700 + 2 * (1 - u) * u * 540 + u * u * 238;
    const y = (1 - u) * (1 - u) * 1460 + 2 * (1 - u) * u * 1120 + u * u * 710;
    paperPlane(ctx, x, y, -0.25 - u * 0.55 + Math.sin(u * 6) * 0.05, 1.2, 1 - smoothstep(28.8, 29.2, t));
  }

  if (opts.noCaption) return;
  drawCaption(ctx, "如果时间能倒回去…", t, 23.75, 27.10, { y: 1700, size: 42 });
  drawCaption(ctx, "那时候，星期天很长。", t, 29.55, 32.75, { y: 1700, size: 44 });
}

// ================================================================ 8. ledger
const bgLedger = (() => {
  const c = makeCanvas();
  const x = c.getContext("2d");
  x.fillStyle = vgrad(x, 0, H, [[0, "#241608"], [1, "#0E0804"]]);
  x.fillRect(0, 0, W, H);
  x.fillStyle = rgrad(x, 540, 900, 80, 900, [
    [0, "rgba(232,179,106,0.16)"], [1, "rgba(232,179,106,0)"],
  ]);
  x.fillRect(0, 0, W, H);

  // book shadow
  x.save();
  x.shadowColor = "rgba(0,0,0,0.7)";
  x.shadowBlur = 50;
  x.shadowOffsetY = 24;
  x.fillStyle = "#E7DCC4";
  rounded(x, 70, 210, 940, 1360, 14);
  x.fill();
  x.restore();

  // pages
  const pg = x.createLinearGradient(90, 230, 990, 1550);
  pg.addColorStop(0, "#EFE4CB");
  pg.addColorStop(1, "#DCCDAE");
  x.fillStyle = pg;
  rounded(x, 74, 214, 932, 1352, 12);
  x.fill();
  // spine shadow
  x.fillStyle = "rgba(70,50,30,0.28)";
  x.fillRect(520, 214, 40, 1352);
  x.fillStyle = "rgba(255,250,235,0.25)";
  x.fillRect(512, 214, 6, 1352);

  // left page
  x.fillStyle = "#2A2018";
  x.textAlign = "left";
  x.textBaseline = "alphabetic";
  x.font = `700 52px ${SERIF}`;
  x.fillText("失物招领登记", 130, 320);
  x.fillStyle = "rgba(90,70,45,0.6)";
  x.font = `400 24px ${SERIF}`;
  x.fillText("LOST & FOUND LEDGER", 132, 360);
  x.strokeStyle = "rgba(90,70,45,0.35)";
  x.lineWidth = 2;
  x.beginPath();
  x.moveTo(132, 390);
  x.lineTo(480, 390);
  x.stroke();

  const items = ["雨伞", "钥匙", "车票", "手套", "旧照片", "怀表", "信件", "雨伞", "钥匙", "车票", "手套", "怀表"];
  x.font = `400 30px ${SERIF}`;
  for (let i = 0; i < items.length; i++) {
    const y = 450 + i * 88;
    x.fillStyle = "rgba(55,42,28,0.82)";
    x.fillText(items[i], 140, y);
    x.strokeStyle = "rgba(90,70,45,0.28)";
    x.lineWidth = 1.5;
    x.beginPath();
    x.moveTo(130, y + 20);
    x.lineTo(470, y + 20);
    x.stroke();
  }

  // right page
  x.fillStyle = "#2A2018";
  x.font = `600 34px ${SERIF}`;
  x.textAlign = "center";
  x.fillText("日期", 640, 340);
  x.fillText("失物", 790, 340);
  x.fillText("归还", 920, 340);
  x.strokeStyle = "rgba(90,70,45,0.4)";
  x.lineWidth = 2;
  x.beginPath();
  x.moveTo(560, 366);
  x.lineTo(980, 366);
  x.stroke();

  const rows = [
    ["10月2日", "伞"], ["10月3日", "钥匙"], ["10月5日", "—"],
    ["10月8日", "手套"], ["10月12日", "照片"], ["10月15日", "表"],
    ["10月18日", "信"], ["10月21日", "伞"], ["10月24日", "表"],
  ];
  x.font = `400 27px ${SERIF}`;
  for (let i = 0; i < rows.length; i++) {
    const y = 430 + i * 112;
    if (i === 2) continue;
    x.fillStyle = "rgba(55,42,28,0.8)";
    x.fillText(rows[i][0], 640, y);
    x.fillText(rows[i][1], 790, y);
    x.strokeStyle = "rgba(90,70,45,0.22)";
    x.lineWidth = 1.5;
    x.beginPath();
    x.moveTo(560, y + 26);
    x.lineTo(980, y + 26);
    x.stroke();
  }
  return c;
})();

function sceneLedger(ctx, t) {
  ctx.save();
  ctx.translate(540, 998);
  ctx.scale(1.16, 1.16);
  ctx.translate(-540, -998);

  ctx.drawImage(bgLedger, 0, 0);

  // third row being rewritten
  const writeIn = smoothstep(42.6, 43.25, t);
  if (writeIn > 0.01) {
    ctx.save();
    ctx.globalAlpha = writeIn;
    ctx.fillStyle = "rgba(239,228,203,1)";
    ctx.fillRect(560, 594, 420, 50);
    ctx.fillStyle = "rgba(45,35,24,0.9)";
    ctx.font = `500 30px ${SERIF}`;
    ctx.textAlign = "center";
    ctx.fillText("10月", 640, 634);
    ctx.fillText("星期天", 800, 634);
    ctx.restore();
    ctx.strokeStyle = "rgba(90,70,45,0.25)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(560, 654);
    ctx.lineTo(980, 654);
    ctx.stroke();
  }

  // writing hand
  if (t > 41.15 && t < 43.35) {
    const a = smoothstep(41.15, 41.5, t) * (1 - smoothstep(43.0, 43.35, t));
    const sway = Math.sin(t * 7.5) * 10;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.strokeStyle = PAL.ivory;
    ctx.lineWidth = 12;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(786, 410);
    ctx.quadraticCurveTo(742, 520, 712 + sway, 600);
    ctx.stroke();
    drawHand(ctx, 712 + sway, 628, 2.5, 0.9);
    ctx.strokeStyle = "#2A2118";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(726 + sway, 634);
    ctx.lineTo(758 + sway, 656);
    ctx.stroke();
    ctx.restore();
  }

  // page flip
  if (t > 43.18 && t < 43.78) {
    const u = smoothstep(43.18, 43.72, t);
    ctx.save();
    ctx.translate(540, 998);
    ctx.rotate(-u * 0.5);
    ctx.fillStyle = `rgba(238,228,205,${0.95 * (1 - u)})`;
    ctx.beginPath();
    ctx.moveTo(0, -784);
    ctx.quadraticCurveTo(260, -560, 300 + 120 * u, 0);
    ctx.quadraticCurveTo(240, 560, 0, 784);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // stamp
  const down = smoothstep(43.28, 43.62, t);
  const up = smoothstep(43.72, 44.15, t);
  const seal = smoothstep(43.55, 43.7, t);
  if (seal > 0.01) {
    ctx.save();
    ctx.globalAlpha = seal;
    ctx.translate(936, 624);
    ctx.rotate(-0.12);
    ctx.strokeStyle = "#B4472F";
    ctx.lineWidth = 5;
    rounded(ctx, -62, -26, 124, 52, 8);
    ctx.stroke();
    ctx.fillStyle = "#B4472F";
    ctx.font = `700 30px ${SERIF}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("已归还", 0, 2);
    ctx.restore();
  }
  // wooden stamp
  if (t > 43.28 && t < 44.15) {
    const press = Math.max(0, down - up);
    const by = 200 + press * 460;
    ctx.save();
    ctx.translate(936, by);
    ctx.fillStyle = "#5A3A22";
    rounded(ctx, -18, -250, 36, 240, 10);
    ctx.fill();
    rounded(ctx, -70, -14, 140, 44, 8);
    ctx.fill();
    ctx.fillStyle = "#7A4E2E";
    rounded(ctx, -80, 24, 160, 22, 6);
    ctx.fill();
    ctx.fillStyle = "#B4472F";
    ctx.fillRect(-62, 44, 124, 8);
    ctx.restore();
  }

  ctx.restore();
}

// ================================================================ 9. title
const STARS9 = starField(123, 220, 0, 0, W, H);
const bgTitle = (() => {
  const c = makeCanvas();
  const x = c.getContext("2d");
  x.fillStyle = vgrad(x, 0, H, [[0, "#060C16"], [0.55, "#0B1526"], [1, "#050A12"]]);
  x.fillRect(0, 0, W, H);
  x.fillStyle = rgrad(x, 540, 820, 100, 760, [
    [0, "rgba(232,179,106,0.10)"], [1, "rgba(232,179,106,0)"],
  ]);
  x.fillRect(0, 0, W, H);
  return c;
})();

function sceneTitle(ctx, t) {
  ctx.drawImage(bgTitle, 0, 0);
  drawStars(ctx, STARS9, t, 0.85);

  const a1 = smoothstep(45.0, 45.65, t);
  const out = smoothstep(47.25, 48.0, t);
  const a = a1 * (1 - out);
  ctx.save();
  ctx.globalAlpha = a;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  ctx.fillStyle = PAL.ivory;
  ctx.shadowColor = "rgba(0,0,0,0.6)";
  ctx.shadowBlur = 30;
  ctx.font = `700 92px ${SERIF}`;
  ctx.fillText("午夜失物招领处", W / 2, 820);

  ctx.shadowBlur = 16;
  ctx.fillStyle = "rgba(232,179,106,0.95)";
  ctx.font = `400 34px ${SERIF}`;
  ctx.fillText("EP.01 · 找不到的星期天", W / 2, 932);
  ctx.shadowBlur = 0;

  // gold line
  const lw = 360 * smoothstep(45.25, 45.9, t);
  ctx.strokeStyle = "rgba(217,179,108,0.5)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(W / 2 - lw, 1008);
  ctx.lineTo(W / 2 + lw, 1008);
  ctx.stroke();

  // red scarf wave
  ctx.save();
  ctx.strokeStyle = PAL.red;
  ctx.lineWidth = 12;
  ctx.lineCap = "round";
  ctx.beginPath();
  const sw = smoothstep(45.4, 46.1, t);
  const half = 110;
  ctx.moveTo(W / 2 - half, 1050);
  for (let i = 1; i <= 30; i++) {
    const p = i / 30;
    ctx.lineTo(W / 2 - half + p * half * 2, 1050 + Math.sin(p * Math.PI * 3 + t * 2) * 9 * sw);
  }
  ctx.globalAlpha = a * 0.9 * sw;
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = "rgba(242,234,217,0.72)";
  ctx.font = `400 30px ${SERIF}`;
  ctx.fillText("找回那些长大以后，不小心弄丢的东西。", W / 2, 1660);
  ctx.fillStyle = "rgba(207,197,180,0.42)";
  ctx.font = `400 22px ${SERIF}`;
  ctx.fillText("SILENT SHORT · 2026", W / 2, 1730);
  ctx.restore();
}

module.exports = {
  sceneClock, sceneCalendar, sceneStreet, sceneShop, sceneWatch,
  sceneChildhood, sceneLedger, sceneTitle,
};
