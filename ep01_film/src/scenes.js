'use strict';
const C = require('./core');
const F = require('./figures');
const { W, H, clamp, lerp, inv, smooth, easeOut, easeIn, easeInOut, backOut, rgb, mixc, text, rr, fillRR, vgrad, rgrad, glow, SERIF, SANS } = C;

const SKY_TOP = '#7db7de', SKY_BOT = '#dceff7';
const SUN_X = 760, SUN_Y = 560, SUN_R = 232;

function cam(ctx, scale, cx, cy, fn) {
  ctx.save(); ctx.translate(cx, cy); ctx.scale(scale, scale); ctx.translate(-cx, -cy);
  fn(); ctx.restore();
}

function sun(ctx, x, y, r, t, a = 1) {
  ctx.save(); ctx.globalAlpha = a;
  glow(ctx, x, y, r * 2.6, '#ffdca0', 0.5);
  ctx.save(); ctx.translate(x, y); ctx.rotate(t * 0.04);
  for (let i = 0; i < 16; i++) {
    ctx.rotate(Math.PI / 8);
    const g = ctx.createLinearGradient(r * 0.9, 0, r * 1.55, 0);
    g.addColorStop(0, 'rgba(255,224,150,0.5)'); g.addColorStop(1, 'rgba(255,224,150,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(r * 0.92, -r * 0.07); ctx.lineTo(r * 1.5, 0); ctx.lineTo(r * 0.92, r * 0.07); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  const g = rgrad(ctx, x, y, r * 0.05, r, [[0, '#fffaea'], [0.45, '#ffe3a6'], [1, '#ffd07a']]);
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function clockFace(ctx, x, y, r, a, ang, col = '#cfe0ee') {
  ctx.save(); ctx.globalAlpha = a;
  ctx.strokeStyle = rgb(col, 0.35); ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = rgb(col, 0.28);
  for (let i = 0; i < 12; i++) {
    const an = i / 12 * Math.PI * 2;
    ctx.beginPath(); ctx.moveTo(x + Math.cos(an) * r * 0.86, y + Math.sin(an) * r * 0.86);
    ctx.lineTo(x + Math.cos(an) * r * 0.95, y + Math.sin(an) * r * 0.95); ctx.stroke();
  }
  ctx.strokeStyle = rgb(col, 0.6); ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(ang) * r * 0.55, y + Math.sin(ang) * r * 0.55); ctx.stroke();
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(ang * 12 + 1) * r * 0.78, y + Math.sin(ang * 12 + 1) * r * 0.78); ctx.stroke();
  ctx.restore();
}

// ================= Scene 1 : Sunday erased =================
function scene1(ctx, t) {
  vgrad(ctx, 0, 0, W, H, [[0, '#0a0d17'], [0.55, '#0d1220'], [1, '#080a11']]);
  glow(ctx, 540, 620, 800, '#3a3550', 0.22);

  const pw = 948, ph = 980, px = 66, py = 150;
  F.calendar(ctx, { x: px, y: py, w: pw, h: ph, missing: inv(1.22, 1.72, t) });

  const mark = 1 - inv(1.1, 1.35, t);
  if (mark > 0) {
    const cw = pw / 7, gx = px + cw * 6;
    ctx.save(); ctx.globalAlpha = mark * 0.9;
    ctx.strokeStyle = 'rgba(210,60,50,0.75)'; ctx.lineWidth = 5;
    const pulse = 1 + Math.sin(t * 9) * 0.012;
    ctx.translate(gx + cw / 2, py + ph * 0.52); ctx.scale(pulse, pulse);
    C.rr(ctx, -cw / 2 - 6, -ph * 0.45, cw + 12, ph * 0.90, 14); ctx.stroke();
    ctx.restore();
    ctx.save(); ctx.globalAlpha = mark;
    text(ctx, '星期天', gx + cw / 2, py + ph + 46, 40, 'rgba(240,120,105,0.95)', { font: SERIF });
    ctx.restore();
  }

  const cr = inv(1.2, 1.9, t);
  if (cr > 0) {
    ctx.save();
    for (let i = 0; i < 26; i++) {
      const a = i * 2.4, sp = 90 + (i % 7) * 55;
      const x = px + pw * 6.5 / 7 + Math.cos(a) * sp * cr * 2.2;
      const y = py + 260 + (i * 53) % 620 + Math.sin(a) * sp * cr;
      ctx.globalAlpha = (1 - cr) * 0.85;
      ctx.fillStyle = i % 3 ? '#efe2c8' : '#b03a2e';
      ctx.save(); ctx.translate(x, y); ctx.rotate(a + cr * 4);
      ctx.fillRect(-8, -5, 16 + (i % 4) * 4, 9); ctx.restore();
    }
    ctx.restore();
  }

  const sp = inv(0.55, 1.5, t);
  if (sp > 0 && sp < 1) {
    const ang = lerp(-1.15, 1.05, easeInOut(sp));
    ctx.save();
    ctx.globalAlpha = 1 - inv(0.86, 1, sp);
    ctx.translate(540, 110); ctx.rotate(ang);
    const g = ctx.createLinearGradient(0, 0, 0, 2300);
    g.addColorStop(0, 'rgba(12,14,24,0.0)');
    g.addColorStop(0.12, 'rgba(14,16,28,0.94)');
    g.addColorStop(0.86, 'rgba(14,16,28,0.96)');
    g.addColorStop(1, 'rgba(232,180,90,0.95)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(-34, 0); ctx.lineTo(30, 0); ctx.lineTo(58, 2300); ctx.lineTo(-70, 2300); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,214,140,0.9)'; ctx.fillRect(-72, 2180, 132, 46);
    ctx.restore();
    ctx.save();
    ctx.fillStyle = 'rgba(14,16,26,0.95)';
    ctx.beginPath(); ctx.arc(540, 110, 74, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(232,180,90,0.55)'; ctx.lineWidth = 6; ctx.stroke();
    ctx.restore();
  }

  const mo = inv(2.55, 2.95, t);
  if (mo > 0) {
    const cw = pw / 7, gx = px + cw * 6;
    ctx.save(); ctx.globalAlpha = mo;
    ctx.translate(gx + cw / 2, py + ph * 0.5);
    ctx.rotate((1 - easeOut(mo)) * -0.25);
    fillRR(ctx, -cw / 2 + 6, -ph * 0.44, cw - 12, ph * 0.88, 12, '#f0e3c9');
    text(ctx, '星期一', 0, -ph * 0.32, 40, '#8a7156', { font: SERIF });
    [5, 12, 19, 26].forEach((d, i) => text(ctx, String(d), 0, -ph * 0.16 + i * ph * 0.17, 42, '#9b8a72', { font: SERIF }));
    text(ctx, '又来了', 0, ph * 0.35, 30, 'rgba(150,120,90,0.85)', { font: SERIF });
    ctx.restore();
  }

  vgrad(ctx, 0, 1150, W, 770, [[0, 'rgba(6,7,12,0)'], [0.35, 'rgba(6,7,12,0.45)'], [1, 'rgba(6,7,12,0.88)']]);

  const s = 1.18;
  const reach = smooth(inv(1.05, 1.45, t)) * (1 - smooth(inv(2.5, 3.1, t)));
  const arm = lerp(12, 166, reach);
  F.adult(ctx, {
    x: 212, y: 1855, s, lean: 0.10 + reach * 0.10, arms: [14, arm], stride: 0, face: 'tired',
    armLen: [1, lerp(1, 1.75, reach)]
  });
  if (reach > 0) {
    ctx.save(); ctx.globalAlpha = 0.18 * reach; glow(ctx, 330, 1520, 220, '#ffcf8a', 0.5); ctx.restore();
  }
}

// ================= Scene 2 : work loop =================
function scene2(ctx, t) {
  const lt = t - 3.2;
  const exitP = smooth(inv(7.10, 8.15, t));
  const press = smooth(lt / 5);
  vgrad(ctx, 0, 0, W, H, [[0, '#0a1220'], [0.5, '#101d2f'], [1, '#0a1422']]);
  glow(ctx, 540, 760, 760, '#22405c', 0.30);

  const r = 430, ccx = 540, ccy = 760;
  ctx.save(); ctx.globalAlpha = 0.75;
  ctx.strokeStyle = 'rgba(150,180,205,0.22)'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(ccx, ccy, r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(150,180,205,0.35)';
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * Math.PI * 2;
    ctx.lineWidth = i % 3 === 0 ? 8 : 4;
    ctx.beginPath();
    ctx.moveTo(ccx + Math.cos(a) * r * 0.90, ccy + Math.sin(a) * r * 0.90);
    ctx.lineTo(ccx + Math.cos(a) * r * 0.965, ccy + Math.sin(a) * r * 0.965); ctx.stroke();
  }
  const ha = lt * 2.4, ma = lt * 0.2;
  ctx.strokeStyle = 'rgba(190,215,235,0.42)'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(ccx, ccy); ctx.lineTo(ccx + Math.cos(ha) * r * 0.62, ccy + Math.sin(ha) * r * 0.62); ctx.stroke();
  ctx.lineWidth = 13;
  ctx.beginPath(); ctx.moveTo(ccx, ccy); ctx.lineTo(ccx + Math.cos(ma) * r * 0.42, ccy + Math.sin(ma) * r * 0.42); ctx.stroke();
  ctx.fillStyle = 'rgba(190,215,235,0.5)'; ctx.beginPath(); ctx.arc(ccx, ccy, 12, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  [3.62, 5.72].forEach(t0 => {
    const a = inv(t0, t0 + 0.3, t) * (1 - inv(t0 + 0.6, t0 + 1.0, t));
    if (a <= 0) return;
    const cut = t > t0 + 0.6;
    ctx.save(); ctx.globalAlpha = a;
    ctx.translate(ccx, ccy - r - 66);
    const pop = backOut(inv(t0, t0 + 0.3, t));
    ctx.scale(pop, pop);
    fillRR(ctx, -96, -42, 192, 84, 14, cut ? '#c9bfae' : '#f6ecd6');
    text(ctx, '星期天', 0, 0, 46, cut ? '#8d8375' : '#b03a2e', { font: SERIF, weight: 700 });
    if (cut) {
      ctx.strokeStyle = '#8d8375'; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(-74, -30); ctx.lineTo(74, 30); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(74, -30); ctx.lineTo(-74, 30); ctx.stroke();
    }
    ctx.restore();
  });

  const beltY = 1500, beltH = 108;
  ctx.save();
  ctx.fillStyle = '#0e1927'; ctx.fillRect(-80, beltY, W + 160, beltH);
  ctx.fillStyle = 'rgba(90,130,165,0.20)';
  const scroll = (t * 320) % 80;
  for (let x = -120 - scroll; x < W + 120; x += 80) {
    ctx.fillRect(x, beltY + 14, 46, 8);
    ctx.fillRect(x + 10, beltY + beltH - 22, 30, 6);
  }
  ctx.strokeStyle = 'rgba(150,185,215,0.35)'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(-80, beltY); ctx.lineTo(W + 80, beltY); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-80, beltY + beltH); ctx.lineTo(W + 80, beltY + beltH); ctx.stroke();
  ctx.restore();

  for (let i = 0; i < 13; i++) {
    const t0 = 3.3 + i * 0.34;
    if (t < t0) continue;
    const sp2 = 300 + (i % 3) * 70;
    const x = 1180 - (t - t0) * sp2;
    if (x < -320) continue;
    const y = 900 + (i * 137) % 420 + Math.sin(t * 1.4 + i) * 8;
    const sc = 0.56 - (y - 900) / 900 * 0.12;
    const al = clamp((x + 320) / 300) * clamp((1180 - x) / 200);
    F.messageCard(ctx, x, y, sc, 0.85 * al, Math.sin(i) * 0.10);
  }

  const speed = lerp(1, 0.42, press);
  const stride = Math.sin(t * 14 * speed) * lerp(0.9, 0.42, press);
  const lean = lerp(0.24, 0.95, press);
  const bob = Math.abs(Math.sin(t * 14 * speed)) * 8 * (1 - press * 0.5);
  const fx = lerp(500, 990, easeIn(exitP));
  ctx.save();
  ctx.globalAlpha = 1 - exitP * 0.15;
  F.adult(ctx, { x: fx, y: beltY + 2 - bob, s: 1.05, lean, arms: [lerp(34, 10, press), lerp(-30, -4, press)], stride, face: 'tired' });
  ctx.restore();
  if (press > 0.2) {
    ctx.save(); ctx.globalAlpha = press * 0.25;
    for (let i = 0; i < 5; i++) {
      const q = ((t * 1.2 + i * 0.2) % 1);
      C.cloud(ctx, fx - 40 - q * 160, beltY - 6 - q * 30, 22 + q * 26, '#9db6c9', (1 - q) * 0.5);
    }
    ctx.restore();
  }
}

// ================= Scene 3 : midnight street =================
function scene3(ctx, t) {
  vgrad(ctx, 0, 0, W, H, [[0, '#07101d'], [0.4, '#0c1b2e'], [1, '#060c16']]);
  glow(ctx, 540, 700, 700, '#1b3550', 0.25);

  const bld = [[0, 700, 260, 1], [230, 620, 300, 0.82], [480, 760, 280, 1.1], [710, 560, 250, 0.7], [900, 720, 200, 1.0]];
  bld.forEach((b, i) => {
    const [x, top, w, a] = b;
    ctx.fillStyle = rgb('#0a1524', 0.95 * a);
    ctx.fillRect(x, top, w, 1200 - top + 400);
    ctx.fillStyle = 'rgba(120,170,200,0.16)';
    for (let r = 0; r < 6; r++) for (let c = 0; c < 3; c++) {
      if ((i * 7 + r * 3 + c) % 5 === 0) ctx.fillRect(x + 30 + c * 62, top + 46 + r * 96, 26, 38);
    }
  });
  vgrad(ctx, 0, 1300, W, 620, [[0, 'rgba(10,20,32,0)'], [0.35, '#0a1624'], [1, '#050a12']]);
  ctx.strokeStyle = 'rgba(140,180,210,0.10)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, 1520); ctx.lineTo(W, 1520); ctx.stroke();
  C.rain(ctx, t, 150, '#9fc3dc', 0.22);

  const dx = 690, dy = 1010, dw = 260, dh = 510;
  const open = easeOut(inv(12.15, 12.75, t));
  glow(ctx, dx + dw / 2, dy + dh * 0.5, 460, '#ffb95c', 0.55 + open * 0.35);
  ctx.save();
  const pool = rgrad(ctx, dx + dw / 2, 1620, 30, 420, [[0, '#ffc074', 0.55 + open * 0.3], [0.5, '#ffc074', 0.22], [1, '#ffc074', 0]]);
  ctx.save(); ctx.translate(0, 0); ctx.scale(1, 0.34); ctx.translate(0, 0);
  ctx.fillStyle = pool; ctx.beginPath(); ctx.arc(dx + dw / 2, 4760, 420, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  fillRR(ctx, dx - 18, dy - 18, dw + 36, dh + 30, 10, '#2a1a10');
  // warm interior revealed as the door opens
  const inside = ctx.createLinearGradient(0, dy, 0, dy + dh);
  inside.addColorStop(0, 'rgba(90,52,24,0.95)');
  inside.addColorStop(0.55, 'rgba(150,92,40,0.95)');
  inside.addColorStop(1, 'rgba(255,200,124,0.95)');
  ctx.save(); ctx.globalAlpha = 0.35 + open * 0.65; ctx.fillStyle = inside; ctx.fillRect(dx, dy, dw, dh); ctx.restore();
  ctx.fillStyle = '#3a2415'; ctx.fillRect(dx, dy + dh - 80, dw, 80);
  glow(ctx, dx + dw / 2, dy + dh - 30, 200, '#ffcf82', 0.85);
  ctx.save();
  ctx.translate(dx + 6, dy + 6);
  ctx.transform(1 * (1 - open * 0.72), 0, -open * 0.22, 1, 0, 0);
  ctx.fillStyle = '#7a4a22'; ctx.fillRect(0, 0, dw - 12, dh - 8);
  ctx.strokeStyle = 'rgba(255,214,150,0.30)'; ctx.lineWidth = 4; ctx.strokeRect(16, 16, dw - 44, dh - 60);
  ctx.fillStyle = 'rgba(30,20,12,0.55)'; ctx.fillRect(16, 16, dw - 44, 120);
  ctx.fillStyle = '#d9ab63'; ctx.beginPath(); ctx.arc(dw - 40, dh * 0.55, 9, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.restore();

  const pa = inv(9.0, 9.7, t);
  ctx.save(); ctx.globalAlpha = pa;
  glow(ctx, 820, 930, 300, '#f2b968', 0.30);
  fillRR(ctx, 560, 872, 500, 96, 10, '#1f150d');
  ctx.strokeStyle = 'rgba(230,180,100,0.75)'; ctx.lineWidth = 3; C.rr(ctx, 560, 872, 500, 96, 10); ctx.stroke();
  text(ctx, '午夜失物招领处', 810, 921, 52, '#f0c078', { font: SERIF, weight: 700, shadow: 'rgba(255,180,90,0.55)', shadowBlur: 22 });
  ctx.restore();

  ctx.save(); ctx.globalAlpha = 0.30;
  const rg = ctx.createLinearGradient(0, 1560, 0, 1800);
  rg.addColorStop(0, 'rgba(255,186,96,0.55)'); rg.addColorStop(1, 'rgba(255,186,96,0)');
  ctx.fillStyle = rg; ctx.fillRect(dx + 10, 1560, dw - 20, 240);
  ctx.restore();

  const wx = lerp(120, 700, easeInOut(inv(8.5, 12.1, t)));
  const fa = 1 - inv(12.35, 12.95, t);
  ctx.save(); ctx.globalAlpha = fa;
  F.adult(ctx, { x: wx, y: 1780, s: 1.05, lean: 0.30, arms: [30, -26], stride: Math.sin(t * 9) * 0.9, face: 'tired' });
  ctx.restore();
}

// ================= shop set =================
const COUNTER_Y = 1500;

function shopBack(ctx) {
  vgrad(ctx, 0, 0, W, H, [[0, '#20160d'], [0.55, '#251a11'], [1, '#120c08']]);
  glow(ctx, 900, 300, 600, '#ffb85c', 0.28);
  ctx.fillStyle = '#241810'; ctx.fillRect(0, 0, W, COUNTER_Y);
  const cols = 7, rows = 5, gx = 54, gy = 130, gw = (W - 108) / cols, gh = 232;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const x = gx + c * gw + 9, y = gy + r * gh + 9, w = gw - 18, h = gh - 18;
    const lit = 0.5 + 0.5 * Math.max(0, 1 - Math.hypot((x + w / 2) - 900, (y + h / 2) - 300) / 760);
    ctx.fillStyle = rgb(mixc('#3a2618', '#523722', lit));
    rr(ctx, x, y, w, h, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(18,11,7,0.75)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = 'rgba(18,11,7,0.45)'; ctx.fillRect(x + 16, y + 26, w - 32, 10);
    ctx.fillStyle = rgb(mixc('#8a6a3c', '#e8bd76', lit));
    C.rr(ctx, x + w / 2 - 26, y + h / 2 - 7, 52, 14, 7); ctx.fill();
  }
  ctx.save(); ctx.globalAlpha = 0.32;
  for (let r = 0; r < rows; r++) text(ctx, `0${r + 1}`, 30, gy + r * gh + gh / 2, 26, '#c9a06a', { font: SERIF });
  ctx.restore();

  const lx = 940, ly = 250;
  glow(ctx, lx, ly, 240, '#ffd08a', 0.85);
  ctx.fillStyle = '#2b1c11'; ctx.beginPath(); ctx.moveTo(lx - 74, ly + 68); ctx.lineTo(lx + 74, ly + 68); ctx.lineTo(lx + 44, ly); ctx.lineTo(lx - 44, ly); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e9b567'; ctx.beginPath(); ctx.ellipse(lx, ly + 70, 76, 18, 0, 0, Math.PI * 2); ctx.fill();
  // counter surface
  vgrad(ctx, 0, COUNTER_Y, W, 78, [[0, '#6b4526'], [0.35, '#5b3a1f'], [1, '#42280f']]);
  ctx.fillStyle = 'rgba(255,201,128,0.35)'; ctx.fillRect(0, COUNTER_Y, W, 6);
}

function counterFront(ctx) {
  vgrad(ctx, 0, COUNTER_Y + 78, W, 226, [[0, '#4a2f1a'], [1, '#2e1c0d']]);
  ctx.fillStyle = 'rgba(255,201,128,0.18)'; ctx.fillRect(0, COUNTER_Y + 78, W, 4);
  for (let i = 0; i < 3; i++) {
    const x = 70 + i * 330, y = COUNTER_Y + 106, w = 290, h = 150;
    ctx.fillStyle = '#38220f'; rr(ctx, x, y, w, h, 8); ctx.fill();
    ctx.strokeStyle = 'rgba(18,11,7,0.65)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#9a7038'; C.rr(ctx, x + w / 2 - 38, y + h / 2 - 8, 76, 16, 8); ctx.fill();
  }
  vgrad(ctx, 0, COUNTER_Y + 304, W, 210, [[0, '#160e08'], [1, '#070403']]);
}

function shopkeeper(ctx, x, feet, o = {}) {
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 0, W, COUNTER_Y); ctx.clip();
  F.shopkeeper(ctx, Object.assign({ x, y: feet, s: 1.30, face: 'smile' }, o));
  ctx.restore();
}

function calendarOn(ctx, fill = 0) {
  F.calendar(ctx, { x: 400, y: 1200, w: 250, h: 300, rot: -0.04, missing: 1, fill });
}

function scene4(ctx, t) {
  const lt = t - 13.0;
  shopBack(ctx);

  let shopX = 840, shopLean = 0.06, shopArms = [42, -42], shopStride = 0;
  let shopArmLen = [1, 1];
  const turn = smooth(inv(1.6, 2.1, lt));
  if (turn > 0) { shopX = lerp(840, 950, turn); shopLean = 0.30; }
  const openD = smooth(inv(2.2, 2.8, lt)) * (1 - smooth(inv(3.5, 3.9, lt)));
  if (turn > 0) {
    shopLean = lerp(0.30, 0.46, openD);
    shopArms = [lerp(42, 30, openD), lerp(-42, 162, openD)];
    shopArmLen = [1, lerp(1, 1.38, openD)];
  }

  // open drawer in the cabinet wall
  if (openD > 0.005) {
    const dxx = 900, dyy = 1010, dw = 206, dh = 150;
    ctx.save();
    ctx.globalAlpha = openD;
    fillRR(ctx, dxx - dw / 2, dyy, dw, dh, 10, '#2b1a0c');
    const off = openD * 56;
    // cavity
    ctx.fillStyle = '#0d0803'; C.rr(ctx, dxx - dw / 2 + 10, dyy + 12, dw - 20, dh - 22, 6); ctx.fill();
    glow(ctx, dxx, dyy + dh * 0.55, 190, '#ffcb80', 0.9 * openD);
    // sliding drawer box
    ctx.save(); ctx.translate(0, off * 0.35);
    ctx.fillStyle = '#3a2412'; C.rr(ctx, dxx - dw / 2 + 16, dyy + 26 + off, dw - 32, dh - 44, 6); ctx.fill();
    ctx.fillStyle = '#5a3a1e'; C.rr(ctx, dxx - dw / 2 + 16, dyy + 26 + off, dw - 32, 44, 6); ctx.fill();
    ctx.fillStyle = '#d9ab63'; C.rr(ctx, dxx - 30, dyy + 44 + off, 60, 12, 6); ctx.fill();
    ctx.restore();
    ctx.restore();
  }

  // shopkeeper
  const back = smooth(inv(3.6, 4.2, lt));
  if (back > 0) {
    shopX = lerp(950, 840, back); shopLean = lerp(0.44, 0.10, back);
    shopArms = [lerp(30, 42, back), lerp(162, -42, back)];
    shopArmLen = [1, lerp(1.38, 1, back)];
  }
  shopkeeper(ctx, shopX, 1700, { lean: shopLean, arms: shopArms, armLen: shopArmLen, stride: shopStride });
  counterFront(ctx);

  // calendar on counter
  const settle = smooth(inv(0.2, 0.6, lt));
  F.calendar(ctx, { x: 400, y: lerp(1160, 1200, settle), w: 250, h: 300, rot: lerp(-0.12, -0.04, settle), missing: 1 });

  // watch reveal + placement
  const reveal = smooth(inv(3.0, 3.5, lt));
  const put = smooth(inv(4.3, 4.9, lt));
  if (reveal > 0) {
    const wx = lerp(960, 720, put), wy = lerp(1200, 1452, put), wr = lerp(62, 52, put);
    F.watch(ctx, { x: wx, y: wy, r: wr, open: 0, t: 0, glowA: 0.4 + 0.3 * (1 - put) });
  }

  // customer
  F.adult(ctx, { x: 200, y: 1800, s: 1.4, lean: 0.34, arms: [26, 62], armLen: [1, 1.1], face: 'tired' });
  vgrad(ctx, 0, 1560, W, 360, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0.45)']]);
}

function baseShopPose(ctx) {
  shopBack(ctx);
  shopkeeper(ctx, 840, 1700, { lean: 0.10, arms: [42, -42] });
  counterFront(ctx);
  calendarOn(ctx, 0);
  F.watch(ctx, { x: 720, y: 1452, r: 52, open: 0, t: 0, glowA: 0.35 });
  F.adult(ctx, { x: 200, y: 1800, s: 1.4, lean: 0.34, arms: [26, 62], armLen: [1, 1.1], face: 'tired' });
}

// ================= Scene 5 : watch opens -> sun =================
function scene5(ctx, t) {
  const lt = t - 18.6;
  const baseA = 1 - smooth(inv(0.0, 0.85, lt));
  if (baseA > 0.01) { ctx.save(); ctx.globalAlpha = baseA; baseShopPose(ctx); ctx.restore(); }
  const closeA = smooth(inv(0.2, 0.95, lt));
  if (closeA <= 0) return;

  const open = smooth(inv(0.55, 1.5, lt));
  const morph = smooth(inv(3.9, 6.0, lt));
  const warm = 1 - morph;

  ctx.save(); ctx.globalAlpha = closeA;
  vgrad(ctx, 0, 0, W, H, [
    [0, rgb(mixc('#241609', SKY_TOP, morph))],
    [0.55, rgb(mixc('#2a1a0e', '#a9d2ea', morph))],
    [1, rgb(mixc('#150d07', SKY_BOT, morph))]
  ]);
  if (warm > 0.01) glow(ctx, 560, 1050, 720, '#ffb761', 0.42 * warm);

  if (morph < 0.95) {
    const spin = 1 - smooth(inv(1.6, 3.0, lt));
    ctx.save(); ctx.globalAlpha = (1 - morph) * 0.55;
    clockFace(ctx, 200, 470, 150, 1, lt * 6 * spin, '#d8b48a');
    clockFace(ctx, 900, 540, 118, 1, lt * 6 * spin + 2, '#d8b48a');
    clockFace(ctx, 560, 260, 92, 1, lt * 6 * spin + 4, '#d8b48a');
    ctx.restore();
  }

  const dis = smooth(inv(2.4, 4.2, lt));
  for (let i = 0; i < 7; i++) {
    const a = (1 - dis) * inv(i * 0.10, i * 0.10 + 0.3, lt);
    if (a <= 0) continue;
    const bx = 150 + ((i * 173) % 800);
    const by = 380 + ((i * 211) % 560) + Math.sin(lt + i) * 10;
    F.messageCard(ctx, bx, by, 0.40, a * 0.85, Math.sin(i * 1.7) * 0.1);
  }
  for (let i = 0; i < 5; i++) {
    const a = smooth(inv(2.6 + i * 0.18, 4.6 + i * 0.18, lt));
    if (a <= 0) continue;
    C.cloud(ctx, [80, 900, 180, 1010, 200][i], [300, 330, 820, 700, 470][i] - a * 40, [86, 72, 64, 82, 58][i], '#ffffff', a * (0.5 + morph * 0.35));
  }

  const grow = easeInOut(morph);
  const wx = 560, wy = lerp(1010, SUN_Y, grow), wr = lerp(120, SUN_R, grow);

  const rings = inv(1.0, 2.6, lt) * (1 - morph);
  if (rings > 0) {
    for (let i = 0; i < 4; i++) {
      const q = clamp(rings * 1.5 - i * 0.18);
      if (q <= 0 || q >= 1) continue;
      ctx.save(); ctx.globalAlpha = (1 - q) * 0.4;
      ctx.strokeStyle = 'rgba(255,214,150,0.9)'; ctx.lineWidth = 5 * (1 - q) + 1;
      ctx.beginPath(); ctx.arc(wx, wy, wr * (0.9 + q * 3.4), 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
  }

  const sunA = smooth(inv(0.18, 0.62, morph));
  if (sunA > 0 && morph > 0.15) sun(ctx, wx, wy, wr * (1 + 0.06 * morph), t, sunA);
  const watchA = 1 - smooth(inv(0.30, 0.62, morph));
  if (watchA > 0) {
    ctx.save(); ctx.globalAlpha = watchA;
    F.watch(ctx, { x: wx, y: wy, r: wr * 0.97, open, t: lt, glowA: 0.45 * (1 - grow), lidA: clamp(1 - morph * 1.6) });
    ctx.restore();
  }

  const burst = inv(1.1, 2.4, lt) * (1 - inv(3.8, 5.0, lt));
  if (burst > 0) {
    glow(ctx, 560, 1040, 620, '#ffd89a', 0.4 * burst);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = burst * 0.22;
    ctx.fillStyle = rgrad(ctx, 560, 1040, 40, 520, [[0, '#fff3d0'], [1, '#ffd89a', 0]]);
    ctx.fillRect(0, 480, W, 1120); ctx.restore();
  }
  if (morph < 0.35) {
    ctx.save(); ctx.globalAlpha = (1 - morph / 0.35) * 0.9;
    vgrad(ctx, 0, 1330, W, 590, [[0, 'rgba(62,39,21,0.92)'], [1, 'rgba(16,9,5,0.98)']]);
    ctx.fillStyle = 'rgba(255,201,128,0.34)'; ctx.fillRect(0, 1330, W, 6);
    ctx.strokeStyle = 'rgba(255,205,140,0.07)'; ctx.lineWidth = 3;
    for (let i = 0; i < 6; i++) {
      const yy = 1400 + i * 92;
      ctx.beginPath(); ctx.moveTo(0, yy);
      ctx.bezierCurveTo(300, yy - 6, 760, yy + 8, W, yy - 2); ctx.stroke();
    }
    ctx.save(); ctx.globalAlpha *= 0.55; ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.beginPath(); ctx.ellipse(560, 1168, 150, 28, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    // calendar edge on the left, linking the two props
    F.calendar(ctx, { x: -36, y: 1046, w: 330, h: 366, rot: 0.06, missing: 1 });
    ctx.restore();
  }
  ctx.restore();
}

// ================= Scene 6 : childhood =================
function scene6(ctx, t) {
  const lt = t - 24.6;
  const push = 1.05 - smooth(inv(0, 9, lt)) * 0.08;
  cam(ctx, push, 540, 900, () => {
    vgrad(ctx, -100, -100, W + 200, H + 200, [[0, SKY_TOP], [0.55, '#a9d2ea'], [1, SKY_BOT]]);
    sun(ctx, SUN_X, SUN_Y, SUN_R, t, 1);
    const cl = [[210, 420, 112, 0.9], [940, 330, 96, 0.82], [420, 300, 70, 0.65], [1020, 880, 80, 0.5], [150, 860, 66, 0.55]];
    cl.forEach((c, i) => {
      const x = (c[0] + lt * (5 + i * 1.4)) % 1240 - 80;
      C.cloud(ctx, x, c[1] + Math.sin(lt * 0.4 + i) * 6, c[2], '#ffffff', c[3]);
    });

    const hill = easeOut(inv(0, 1.3, lt));
    const baseY = lerp(1560, 1300, hill);
    ctx.fillStyle = '#8cbb68';
    ctx.beginPath(); ctx.moveTo(-40, H + 40); ctx.lineTo(-40, baseY + 30);
    ctx.quadraticCurveTo(300, baseY - 60, 640, baseY - 6);
    ctx.quadraticCurveTo(900, baseY + 26, W + 40, baseY - 34);
    ctx.lineTo(W + 40, H + 40); ctx.closePath(); ctx.fill();
    vgrad(ctx, 0, baseY + 120, W, 800, [[0, 'rgba(112,158,80,0)'], [1, 'rgba(88,132,62,0.55)']]);
    ctx.fillStyle = '#79ab58';
    ctx.beginPath(); ctx.moveTo(-40, H + 40); ctx.lineTo(-40, baseY + 180);
    ctx.quadraticCurveTo(360, baseY + 100, 700, baseY + 170);
    ctx.quadraticCurveTo(930, baseY + 200, W + 40, baseY + 146);
    ctx.lineTo(W + 40, H + 40); ctx.closePath(); ctx.fill();

    ctx.save();
    for (let i = 0; i < 64; i++) {
      const bx = (i * 173) % 1120 - 20;
      const by = baseY + 190 + ((i * 97) % 300);
      const sway = Math.sin(t * 1.4 + i * 0.7) * 14;
      const depth = clamp((by - baseY) / 520);
      const hgt = 54 + (i % 4) * 26 + depth * 70;
      const wid = 9 + depth * 7;
      ctx.fillStyle = `rgba(${lerp(74, 52, depth) | 0},${lerp(112, 88, depth) | 0},${lerp(58, 44, depth) | 0},0.62)`;
      for (let k = -1; k <= 1; k++) {
        const xx = bx + k * wid * 0.9;
        ctx.beginPath();
        ctx.moveTo(xx - wid * 0.5, by);
        ctx.quadraticCurveTo(xx + sway * 0.45, by - hgt * 0.6, xx + sway + k * 16, by - hgt);
        ctx.quadraticCurveTo(xx + sway * 0.35 + wid * 0.4, by - hgt * 0.5, xx + wid * 0.5, by);
        ctx.closePath(); ctx.fill();
      }
    }
    ctx.restore();

    // figure morph adult -> child (single figure)
    const p = smooth(inv(0.3, 1.9, lt));
    const figX = 420, figY = baseY + 210;
    const lie = smooth(inv(3.0, 3.8, lt));
    const standA = 1 - smooth(inv(2.45, 3.0, lt));
    if (standA > 0) {
      ctx.save(); ctx.globalAlpha = standA;
      const h = lerp(560, 300, p);
      F.body(ctx, {
        x: figX + 30, y: figY, h,
        lean: lerp(0.32, 0.03, p), arms: [lerp(22, 40, p), lerp(-18, -34, p)],
        face: p > 0.55 ? 'smile' : 'tired', parts: { coat: '#f7f0e2', leg: '#efe4cf' }, scarfCol: F.RED
      });
      ctx.restore();
    }
    if (lie > 0) {
      ctx.save(); ctx.globalAlpha = lie;
      ctx.translate(590, baseY + 148);
      ctx.rotate(1.42);
      F.child(ctx, { x: 0, y: 0, s: 1.2, lean: 0, arms: [30, -26], face: 'sleep' });
      ctx.restore();
    }

    const fl = inv(4.9, 8.4, lt);
    if (fl > 0 && fl < 1) {
      const q = easeInOut(fl);
      const px = lerp(760, 430, q) + Math.sin(q * 6) * 50;
      const py = lerp(1180, 960, q) - Math.sin(q * 3.14) * 130;
      F.paperPlane(ctx, px, py, 1.35, -0.3 + Math.sin(q * 6) * 0.25, 1);
    }
    ctx.save(); ctx.globalAlpha = 0.10;
    ctx.fillStyle = rgrad(ctx, 540, 700, 300, 1200, [[0, '#fff2c8'], [1, '#fff2c8', 0]]);
    ctx.fillRect(0, 0, W, H); ctx.restore();
  });
}

// ================= Scene 7 : no money =================
function scene7(ctx, t) {
  const lt = t - 34.0;
  const back = smooth(inv(0, 1.5, lt));
  if (back < 1) {
    ctx.save(); ctx.globalAlpha = 1 - back;
    vgrad(ctx, 0, 0, W, H, [[0, SKY_TOP], [0.55, '#a9d2ea'], [1, SKY_BOT]]);
    const by = back;
    sun(ctx, lerp(SUN_X, 720, by), lerp(SUN_Y, 1452, easeIn(by)), lerp(SUN_R, 52, easeIn(by)), t, 1);
    const baseY = 1300 + back * 560;
    ctx.fillStyle = '#8cbb68';
    ctx.beginPath(); ctx.moveTo(-40, H); ctx.lineTo(-40, baseY + 30);
    ctx.quadraticCurveTo(300, baseY - 60, 640, baseY - 6);
    ctx.quadraticCurveTo(900, baseY + 26, W + 40, baseY - 34);
    ctx.lineTo(W + 40, H); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  if (back <= 0) return;
  ctx.save(); ctx.globalAlpha = back;
  shopBack(ctx);
  const up = smooth(inv(1.5, 2.2, lt));
  const push = smooth(inv(3.2, 3.9, lt));
  const hand = smooth(inv(4.3, 5.0, lt));

  // shopkeeper: push wallet back, then hand over the watch
  const reach = Math.max(push * (1 - hand), hand * 0.9);
  const near = smooth(inv(1.2, 2.1, lt)) * (1 - smooth(inv(5.2, 6.0, lt)));
  shopkeeper(ctx, lerp(840, 690, near), 1700, {
    lean: 0.10 + push * 0.18 + near * 0.10,
    arms: [42 - reach * 8, -42 - reach * 48],
    armLen: [1, 1 + reach * 0.55],
    face: 'smile'
  });
  counterFront(ctx);
  calendarOn(ctx, 0);

  // wallet on counter: lifted, offered, then pushed back
  if (up > 0) {
    const wx = lerp(300, 540, up) - push * 120;
    const wy = lerp(1500, 1486, up);
    F.wallet(ctx, wx, wy, 0.9, up, -0.1 - push * 0.12);
    if (push > 0.1 && push < 0.95) {
      ctx.save(); ctx.globalAlpha = (1 - Math.abs(push - 0.5) * 2) * 0.35;
      ctx.strokeStyle = '#ffd79a'; ctx.lineWidth = 5;
      for (let i = 0; i < 2; i++) { ctx.beginPath(); ctx.moveTo(wx + 30 + i * 26, wy - 40); ctx.lineTo(wx + 6 + i * 26, wy - 8); ctx.stroke(); }
      ctx.restore();
    }
  }
  // watch handover
  F.watch(ctx, { x: lerp(720, 470, hand), y: lerp(1452, 1490, hand), r: 52, open: 0, t: lt, glowA: 0.45 });
  // customer
  F.adult(ctx, {
    x: 200, y: 1800, s: 1.4, lean: lerp(0.36, 0.12, hand),
    arms: [lerp(8, 26, up), lerp(46, 58, up)], armLen: [0.9, 1.1], face: 'tired'
  });
  vgrad(ctx, 0, 1500, W, 420, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0.38)']]);
  ctx.restore();
}

// ================= Scene 8 : Sunday restored =================
function scene8(ctx, t) {
  const lt = t - 40.0;
  shopBack(ctx);
  const cw = 420, ch = 500, cx = 540, cy = 1250; // resting on the counter
  const fill = smooth(inv(1.6, 2.6, lt));

  shopkeeper(ctx, 890, 1700, { lean: 0.10, arms: [42, -58], armLen: [1, 1.15], face: 'smile' });
  counterFront(ctx);
  glow(ctx, cx, cy, 460, '#ffcf8a', 0.18 + fill * 0.35);
  F.calendar(ctx, { x: cx - cw / 2, y: cy - ch / 2, w: cw, h: ch, rot: -0.012, missing: 1 - fill * 0.92, fill });
  const lean = lerp(0.55, 0.10, smooth(inv(2.6, 4.2, lt)));
  F.adult(ctx, { x: 190, y: 1800, s: 1.4, lean, arms: [14, 66], armLen: [0.85, 1.15], face: 'tired' });

  // glowing Sunday strip flies in
  const fly = smooth(inv(0.6, 1.6, lt));
  if (fly > 0 && fly < 1) {
    const sx = lerp(410, cx + cw * (6.5 / 7 - 0.5), easeInOut(fly));
    const sy = lerp(1430, cy - ch * 0.18, easeInOut(fly));
    ctx.save(); ctx.globalAlpha = 1 - fly * 0.45;
    glow(ctx, sx, sy, 130, '#ffd79a', 0.9);
    const g = ctx.createLinearGradient(sx - 40, sy - 210, sx + 40, sy + 210);
    g.addColorStop(0, 'rgba(255,240,198,0.95)'); g.addColorStop(0.5, 'rgba(255,208,132,0.92)'); g.addColorStop(1, 'rgba(255,240,198,0.6)');
    ctx.fillStyle = g; C.rr(ctx, sx - 38, sy - 205, 76, 410, 16); ctx.fill();
    ctx.restore();
  }
  if (fill > 0.85) {
    ctx.save(); ctx.globalAlpha = (fill - 0.85) * 5 * (0.55 + Math.sin(t * 4) * 0.15);
    glow(ctx, cx + cw * (6.5 / 7 - 0.5), cy - ch * 0.12, 320, '#ffd79a', 0.6); ctx.restore();
  }
  vgrad(ctx, 0, 1560, W, 360, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0.40)']]);
}

// ================= Scene 9 : ledger =================
function scene9(ctx, t) {
  const lt = t - 45.0;
  vgrad(ctx, 0, 0, W, H, [[0, '#150e08'], [0.5, '#1e140c'], [1, '#0b0705']]);
  glow(ctx, 860, 240, 520, '#ffb85c', 0.30);
  glow(ctx, 540, 1080, 620, '#6b4a26', 0.28);
  const push = 1.0 + smooth(inv(0, 3, lt)) * 0.045;
  cam(ctx, push, 540, 1000, () => {
    const rows = lt > 0.4 ? (lt > 0.95 ? (lt > 1.5 ? (lt > 2.05 ? 5 : 4) : 3) : 2) : 1;
    const st = smooth(inv(1.85, 2.45, lt));
    F.ledger(ctx, { x: 540, y: 930, w: 890, h: 1380, rot: -0.008, rows, stampS: lerp(1.9, 1, st), stampA: st });
  });
  vgrad(ctx, 0, 0, W, 240, [[0, 'rgba(0,0,0,0.55)'], [1, 'rgba(0,0,0,0)']]);
  vgrad(ctx, 0, 1720, W, 200, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0.65)']]);
}

module.exports = { scene1, scene2, scene3, scene4, scene5, scene6, scene7, scene8, scene9, sun, cam };
