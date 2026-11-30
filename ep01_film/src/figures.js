'use strict';
const C = require('./core');
const { clamp, lerp, rgb, text, rr, fillRR, SANS, SERIF } = C;

const CREAM = '#f4ecdc', SKIN = '#f6efdf', RED = '#c0392f', RED_D = '#8e2a22';
const INK = '#2b2118', GOLD = '#e8b45a', GOLD_D = '#a8792c';

function head(ctx, x, y, r, o = {}) {
  ctx.save();
  ctx.fillStyle = rgb(SKIN); ctx.strokeStyle = rgb(o.stroke || '#d8c9b0', o.strokeA === undefined ? 1 : o.strokeA); ctx.lineWidth = Math.max(2, r * 0.06);
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  const ex = r * 0.34, ey = -r * 0.06;
  ctx.strokeStyle = rgb('#2b2118', 0.85); ctx.fillStyle = rgb('#2b2118', 0.85); ctx.lineWidth = Math.max(2, r * 0.07); ctx.lineCap = 'round';
  if (o.face === 'sleep') {
    [-1, 1].forEach(s => { ctx.beginPath(); ctx.arc(x + s * ex, y + ey, r * 0.15, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke(); });
  } else if (o.face === 'tired') {
    [-1, 1].forEach(s => { ctx.beginPath(); ctx.moveTo(x + s * ex - r * 0.1, y + ey); ctx.lineTo(x + s * ex + r * 0.1, y + ey); ctx.stroke(); });
  } else if (o.face === 'smile') {
    [-1, 1].forEach(s => { ctx.beginPath(); ctx.arc(x + s * ex, y + ey, r * 0.09, 0, Math.PI * 2); ctx.fill(); });
    ctx.beginPath(); ctx.arc(x, y + r * 0.22, r * 0.2, Math.PI * 0.12, Math.PI * 0.88); ctx.stroke();
  } else {
    [-1, 1].forEach(s => { ctx.beginPath(); ctx.arc(x + s * ex, y + ey, r * 0.09, 0, Math.PI * 2); ctx.fill(); });
  }
  if (o.monocle) {
    ctx.strokeStyle = rgb(GOLD); ctx.lineWidth = r * 0.07;
    ctx.beginPath(); ctx.arc(x + ex, y + ey, r * 0.3, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + ex + r * 0.28, y + ey + r * 0.12); ctx.lineTo(x + ex + r * 0.55, y + r * 0.75); ctx.stroke();
  }
  ctx.restore();
}

function scarf(ctx, x, y, r, s, color = RED) {
  ctx.save();
  ctx.fillStyle = rgb(color);
  rr(ctx, x - r * 0.95, y + r * 0.62, r * 1.9, r * 0.5, r * 0.2); ctx.fill();
  rr(ctx, x + r * 0.45, y + r * 0.95, r * 0.42, r * 0.95, r * 0.15); ctx.fill();
  ctx.restore();
}

// generic stick body; feet at (x,y), height h
function body(ctx, o) {
  const { x, y, h, lean = 0, alpha = 1, arms = [10, -10], stride = 0, face = 'dot', parts = {}, scarfCol = RED, hair = null } = o;
  const hr = h * 0.125;
  const hipY = y - h * 0.46, shY = y - h * 0.77, neckY = y - h * 0.865;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y); ctx.rotate(lean * 0.22); ctx.translate(-x, -y);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';

  // legs
  ctx.strokeStyle = rgb(parts.leg || '#e9dfcb'); ctx.lineWidth = h * 0.052;
  [-1, 1].forEach((s, i) => {
    const sw = stride * (i === 0 ? 1 : -1) * h * 0.13;
    ctx.beginPath(); ctx.moveTo(x, hipY);
    ctx.quadraticCurveTo(x + sw * 0.2 + s * h * 0.02, (hipY + y) / 2, x + sw, y);
    ctx.stroke();
    ctx.fillStyle = rgb(parts.shoe || '#3c2a1c');
    ctx.beginPath(); ctx.ellipse(x + sw + s * h * 0.02, y, h * 0.055, h * 0.026, 0, 0, Math.PI * 2); ctx.fill();
  });
  // torso
  ctx.strokeStyle = rgb(parts.coat || CREAM); ctx.lineWidth = h * 0.105;
  ctx.beginPath(); ctx.moveTo(x, hipY + h * 0.012); ctx.lineTo(x, shY); ctx.stroke();
  // apron (under arms)
  if (parts.apron) {
    ctx.fillStyle = rgb(parts.apron);
    ctx.beginPath();
    ctx.moveTo(x - h * 0.09, neckY); ctx.lineTo(x + h * 0.09, neckY);
    ctx.lineTo(x + h * 0.13, hipY + h * 0.09); ctx.lineTo(x - h * 0.13, hipY + h * 0.09); ctx.closePath(); ctx.fill();
  }
  // arms
  const sh = { x, y: shY + h * 0.02 };
  const armLen = o.armLen || [1, 1];
  const arm = (a, col, side = 1, len = 1) => {
    const ox = sh.x + side * h * 0.062;
    const rad = a * Math.PI / 180, L = h * 0.20 * len;
    const ex = ox + Math.sin(rad) * L, ey = sh.y + Math.cos(rad) * L;
    const rad2 = (a + (a > 90 ? -8 : 6)) * Math.PI / 180;
    const hx = ex + Math.sin(rad2) * L, hy = ey + Math.cos(rad2) * L;
    ctx.strokeStyle = rgb(col || parts.arm || parts.coat || CREAM); ctx.lineWidth = h * 0.05;
    ctx.beginPath(); ctx.moveTo(ox, sh.y); ctx.lineTo(ex, ey); ctx.lineTo(hx, hy); ctx.stroke();
    ctx.fillStyle = rgb(parts.hand || SKIN);
    ctx.beginPath(); ctx.arc(hx, hy, h * 0.031, 0, Math.PI * 2); ctx.fill();
    return { x: hx, y: hy };
  };
  const hl = arm(-arms[0], null, -1, armLen[0]);
  const hr2 = arm(arms[1], null, 1, armLen[1]);
  // neck + head
  ctx.strokeStyle = rgb(parts.coat || CREAM); ctx.lineWidth = h * 0.04;
  ctx.beginPath(); ctx.moveTo(x, shY); ctx.lineTo(x, neckY + hr * 0.6); ctx.stroke();
  head(ctx, x, neckY - hr * 0.55, hr, { face, monocle: parts.monocle, stroke: parts.headStroke });
  if (scarfCol) scarf(ctx, x, neckY - hr * 0.55, hr, h, scarfCol);
  if (parts.cap) {
    ctx.fillStyle = rgb(parts.cap);
    ctx.beginPath(); ctx.arc(x, neckY - hr * 1.05, hr * 1.02, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillRect(x - hr * 1.05, neckY - hr * 1.1, hr * 2.1, hr * 0.22);
  }
  if (hair) {
    ctx.fillStyle = rgb(hair || '#4a3524');
    ctx.beginPath(); ctx.arc(x, neckY - hr * 0.65, hr * 0.98, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
  }
  ctx.restore();
  return { head: { x: x, y: neckY - hr * 0.55, r: hr }, handL: hl, handR: hr2, shY, hipY };
}

function adult(ctx, o) {
  return body(ctx, Object.assign({ h: 400 * (o.s || 1), parts: { coat: '#efe6d4', leg: '#e2d6bf', scarf: RED } }, o, { h: 400 * (o.s || 1) }));
}
function child(ctx, o) {
  const h = 250 * (o.s || 1);
  return body(ctx, Object.assign({}, o, { h, parts: Object.assign({ coat: '#f7f0e0', leg: '#f2e8d4' }, o.parts || {}), face: o.face || 'smile' }));
}
function shopkeeper(ctx, o) {
  return body(ctx, Object.assign({
    h: 410 * (o.s || 1), face: 'smile', scarfCol: null,
    parts: { coat: '#efe6d4', arm: '#dbcbb0', leg: '#ded1b9', apron: '#5f8663', cap: '#8d5f36', monocle: true }
  }, o, { h: 410 * (o.s || 1) }));
}

// ---- props ----
function calendar(ctx, o) {
  const { x, y, w, h, rot = 0, missing = 0, fill = 0, glowCol = null } = o;
  ctx.save();
  ctx.translate(x, y); ctx.rotate(rot);
  ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 12;
  ctx.fillStyle = rgb('#f6ecd6'); rr(ctx, 0, 0, w, h, w * 0.02); ctx.fill();
  ctx.shadowColor = 'transparent';
  // header
  const hh = h * 0.13;
  ctx.fillStyle = rgb('#a8322c'); ctx.fillRect(0, 0, w, hh);
  text(ctx, '十月', w * 0.22, hh * 0.5, hh * 0.55, '#f6ecd6', { font: SERIF, weight: 700 });
  text(ctx, '2026', w * 0.82, hh * 0.53, hh * 0.3, '#f0cfc0', { font: SERIF });
  // weekday
  const names = ['一', '二', '三', '四', '五', '六', '日'];
  const cw = w / 7, top = hh * 1.28, rows = 5, ch = (h - top - h * 0.045) / rows;
  ctx.fillStyle = rgb('#8a755a');
  names.forEach((n, i) => text(ctx, n, cw * (i + 0.5), top + ch * 0.28, Math.min(cw * 0.30, h * 0.032), i === 6 ? '#b03a2e' : '#8a755a', { font: SERIF }));
  // numbers: Oct 2026 starts Thursday
  const startCol = 3; // 0=Mon ... 3=Thu
  const days = 31;
  ctx.textAlign = 'center';
  for (let d = 1; d <= days; d++) {
    const idx = startCol + d - 1, row = Math.floor(idx / 7), col = idx % 7;
    if (row >= rows) break;
    const cx = cw * (col + 0.5), cy = top + ch * (row + 0.78);
    const isSun = col === 6;
    text(ctx, String(d), cx, cy, Math.min(cw * 0.40, h * 0.045), isSun ? '#b03a2e' : '#4a3b2c', { font: SERIF, weight: isSun ? 700 : 400 });
    if (isSun) {
      ctx.fillStyle = 'rgba(176,58,46,0.07)';
      ctx.fillRect(cw * col, top, cw, ch * rows);
    }
  }
  // missing Sunday strip
  if (missing > 0) {
    const a = clamp(missing);
    ctx.save();
    ctx.globalAlpha = a;
    // rough paper tear edge, then dark void
    const gx = cw * 6;
    ctx.fillStyle = '#efe2c8'; ctx.fillRect(gx, top, cw, ch * rows);
    const g = ctx.createLinearGradient(gx, top, gx + cw, top + ch * rows);
    g.addColorStop(0, 'rgba(40,30,22,0.10)'); g.addColorStop(0.5, 'rgba(20,14,10,0.55)'); g.addColorStop(1, 'rgba(40,30,22,0.12)');
    ctx.fillStyle = g; ctx.fillRect(gx, top, cw, ch * rows);
    // tear zigzag edges
    ctx.strokeStyle = 'rgba(120,95,70,0.55)'; ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i <= 22; i++) { const yy = top + (ch * rows) * i / 22; ctx.lineTo(gx + (i % 2 ? 7 : -3), yy); }
    ctx.stroke();
    ctx.setLineDash([10, 9]); ctx.strokeStyle = 'rgba(230,200,170,0.45)'; ctx.lineWidth = 2;
    ctx.strokeRect(gx + 8, top + 8, cw - 16, ch * rows - 16); ctx.setLineDash([]);
    text(ctx, '?', gx + cw / 2, top + ch * rows * 0.5, ch * 0.55, 'rgba(245,225,195,0.35)', { font: SERIF });
    ctx.restore();
  }
  // restored Sunday column
  if (fill > 0) {
    const a = clamp(fill), gx = cw * 6;
    ctx.save(); ctx.globalAlpha = a;
    const g = ctx.createLinearGradient(gx, top, gx + cw, top + ch * rows);
    g.addColorStop(0, 'rgba(255,196,120,0.15)'); g.addColorStop(0.5, 'rgba(255,176,92,0.38)'); g.addColorStop(1, 'rgba(255,196,120,0.15)');
    ctx.fillStyle = g; ctx.fillRect(gx, top, cw, ch * rows);
    const suns = [4, 11, 18, 25];
    suns.forEach((d, i) => {
      const local = clamp((a - i * 0.16) / 0.35);
      if (local <= 0) return;
      const row = Math.floor((startCol + d - 1) / 7);
      const cy = top + ch * (row + 0.78);
      ctx.globalAlpha = local;
      text(ctx, String(d), gx + cw / 2, cy, Math.min(cw * 0.40, h * 0.045), '#b03a2e', { font: SERIF, weight: 700 });
      C.glow(ctx, gx + cw / 2, cy, cw * 0.75, '#ffcf8a', 0.25 * local);
    });
    ctx.restore();
  }
  ctx.restore();
}

function watch(ctx, o) {
  const { x, y, r, open = 0, t = 0, glowA = 0.4, lidAngle = null, lidA = 1 } = o;
  ctx.save();
  ctx.translate(x, y);
  if (glowA > 0) C.glow(ctx, 0, 0, r * 3.4, '#ffcc80', glowA);
  // lid: top-hinged clamshell
  ctx.save(); ctx.globalAlpha = lidA;
  ctx.translate(0, -r * 0.98);
  ctx.rotate(-open * 2.92);
  ctx.translate(0, r * 0.98);
  const lg = ctx.createLinearGradient(-r, -r, r, r);
  lg.addColorStop(0, '#f0cd8e'); lg.addColorStop(0.5, '#c0924c'); lg.addColorStop(1, '#8f6531');
  ctx.fillStyle = lg;
  ctx.beginPath(); ctx.arc(0, 0, r * 0.98, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#f6e0b6'; ctx.lineWidth = r * 0.06; ctx.stroke();
  const ig = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 0.8);
  ig.addColorStop(0, '#e6d3ad'); ig.addColorStop(1, '#b99a6c');
  ctx.fillStyle = ig;
  ctx.beginPath(); ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2); ctx.fill();
  text(ctx, '日', 0, 0, r * 0.5, 'rgba(120,90,50,0.45)', { font: SERIF });
  ctx.restore();
  // case
  const cg = ctx.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.1, 0, 0, r * 1.05);
  cg.addColorStop(0, '#f6dcae'); cg.addColorStop(0.55, '#d9ab62'); cg.addColorStop(1, '#9c6f33');
  ctx.fillStyle = cg;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#f0d3a0'; ctx.lineWidth = r * 0.075; ctx.stroke();
  // face
  const fg = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r * 0.86);
  fg.addColorStop(0, '#fff8e8'); fg.addColorStop(0.55, '#f6e8cb'); fg.addColorStop(1, '#e2cba1');
  ctx.fillStyle = fg; ctx.beginPath(); ctx.arc(0, 0, r * 0.84, 0, Math.PI * 2); ctx.fill();
  // ticks
  ctx.save(); ctx.strokeStyle = 'rgba(80,58,30,0.75)';
  for (let i = 0; i < 60; i++) {
    const a = i / 60 * Math.PI * 2, big = i % 5 === 0;
    ctx.lineWidth = big ? r * 0.035 : r * 0.016;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * (big ? 0.66 : 0.72), Math.sin(a) * r * (big ? 0.66 : 0.72));
    ctx.lineTo(Math.cos(a) * r * 0.78, Math.sin(a) * r * 0.78); ctx.stroke();
  }
  ctx.restore();
  // hands (reverse spin)
  const ang = -t * Math.PI * 2 * 0.55;
  const hd = (a, len, wd, col) => {
    ctx.strokeStyle = col; ctx.lineWidth = wd; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a - Math.PI / 2) * len, Math.sin(a - Math.PI / 2) * len); ctx.stroke();
  };
  hd(ang * 0.25, r * 0.45, r * 0.05, '#3a2a18');
  hd(ang, r * 0.66, r * 0.032, '#2b1d10');
  ctx.fillStyle = '#8f6531'; ctx.beginPath(); ctx.arc(0, 0, r * 0.055, 0, Math.PI * 2); ctx.fill();
  // crown
  ctx.fillStyle = '#c79a55';
  rr(ctx, -r * 0.09, -r * 1.16, r * 0.18, r * 0.2, r * 0.04); ctx.fill();
  ctx.restore();
}

function messageCard(ctx, x, y, s, a = 1, rot = 0) {
  ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.rotate(rot);
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; rr(ctx, 4, 6, 250 * s, 92 * s, 18 * s); ctx.fill();
  ctx.fillStyle = '#f2f4f7'; rr(ctx, 0, 0, 250 * s, 92 * s, 18 * s); ctx.fill();
  ctx.fillStyle = '#2f6df6'; rr(ctx, 0, 0, 250 * s, 26 * s, 18 * s); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fillRect(18 * s, 34 * s, 150 * s, 9 * s); ctx.fillRect(18 * s, 54 * s, 110 * s, 9 * s);
  ctx.fillStyle = '#e04a3f'; ctx.beginPath(); ctx.arc(224 * s, 14 * s, 16 * s, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff'; text(ctx, '9+', 224 * s, 14 * s, 12 * s, '#ffffff');
  ctx.restore();
}

function wallet(ctx, x, y, s, a = 1, rot = 0) {
  ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.rotate(rot);
  ctx.fillStyle = '#6b4326'; rr(ctx, -70 * s, -48 * s, 140 * s, 96 * s, 14 * s); ctx.fill();
  ctx.strokeStyle = '#8a5a34'; ctx.lineWidth = 3 * s; rr(ctx, -70 * s, -48 * s, 140 * s, 96 * s, 14 * s); ctx.stroke();
  ctx.fillStyle = '#d9b06a'; rr(ctx, -12 * s, -10 * s, 46 * s, 30 * s, 6 * s); ctx.fill();
  ctx.fillStyle = '#3f7d4f'; rr(ctx, 30 * s, -44 * s, 60 * s, 26 * s, 4 * s); ctx.fill();
  ctx.restore();
}

function stamp(ctx, x, y, s, rot, a = 1) {
  ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  ctx.strokeStyle = 'rgba(190,48,40,0.92)'; ctx.lineWidth = 7; C.rr(ctx, -150, -54, 300, 108, 12); ctx.stroke();
  C.rr(ctx, -138, -44, 276, 88, 8); ctx.stroke();
  text(ctx, '已归还', 0, 2, 66, '#be3028', { font: SERIF, weight: 700 });
  ctx.globalAlpha *= 0.10; ctx.fillStyle = '#be3028'; C.rr(ctx, -150, -54, 300, 108, 12); ctx.fill();
  ctx.restore();
}

function paperPlane(ctx, x, y, s, rot, a = 1) {
  ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  ctx.fillStyle = '#f7f2e6';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-46, -14); ctx.lineTo(-30, 4); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ddd3bd';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-30, 4); ctx.lineTo(-40, 16); ctx.closePath(); ctx.fill();
  ctx.restore();
}

function ledger(ctx, o) {
  const { x, y, w, h, rot = 0, rows = 0, stampS = 0, stampA = 0 } = o;
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 46; ctx.shadowOffsetY = 18;
  ctx.fillStyle = '#efe2c8'; C.rr(ctx, -w / 2, -h / 2, w, h, 10); ctx.fill();
  ctx.shadowColor = 'transparent';
  // spine
  const g = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
  g.addColorStop(0, 'rgba(90,65,40,0.30)'); g.addColorStop(0.10, 'rgba(90,65,40,0.05)'); g.addColorStop(1, 'rgba(90,65,40,0.10)');
  ctx.fillStyle = g; ctx.fillRect(-w / 2, -h / 2, w, h);
  const left = -w / 2 + w * 0.10, right = w / 2 - w * 0.08;
  text(ctx, '失物登记册', 0, -h / 2 + h * 0.115, w * 0.115, '#3a2a1c', { font: SERIF, weight: 700 });
  text(ctx, 'MIDNIGHT LOST & FOUND', 0, -h / 2 + h * 0.185, w * 0.031, 'rgba(90,65,40,0.65)', { font: SERIF });
  ctx.strokeStyle = 'rgba(120,90,60,0.45)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(left, -h / 2 + h * 0.225); ctx.lineTo(right, -h / 2 + h * 0.225); ctx.stroke();
  // column header
  const cols = [left, left + w * 0.19, left + w * 0.40, left + w * 0.60, right];
  const labels = ['编号', '失物名称', '登记日期', '状态'];
  labels.forEach((l, i) => text(ctx, l, (cols[i] + cols[i + 1]) / 2, -h / 2 + h * 0.275, w * 0.044, 'rgba(62,44,28,0.92)', { font: SERIF }));
  ctx.strokeStyle = 'rgba(120,90,60,0.45)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(left, -h / 2 + h * 0.318); ctx.lineTo(right, -h / 2 + h * 0.318); ctx.stroke();
  // row 001 (cells appear progressively: rows = 0..4)
  const rowY = 0.40;
  const yy = -h / 2 + h * rowY;
  const cells = [
    { s: '001', c: (cols[0] + cols[1]) / 2, sz: 0.056, col: '#8e2a22', w: 700 },
    { s: '星期天', c: (cols[1] + cols[2]) / 2, sz: 0.062, col: '#3a2a1c', w: 400 },
    { s: '10月4日', c: (cols[2] + cols[3]) / 2, sz: 0.046, col: '#43301e', w: 400 }
  ];
  cells.forEach((cel, i) => {
    const a = clamp(rows - i);
    if (a <= 0) return;
    ctx.save(); ctx.globalAlpha = a;
    text(ctx, cel.s, cel.c, yy, w * cel.sz, cel.col, { font: SERIF, weight: cel.w });
    ctx.restore();
  });
  ctx.strokeStyle = 'rgba(120,90,60,0.30)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(left, yy + h * 0.062); ctx.lineTo(right, yy + h * 0.062); ctx.stroke();
  // blank ruling lines
  ctx.strokeStyle = 'rgba(120,90,60,0.18)';
  for (let i = 1; i < 5; i++) {
    const ly = -h / 2 + h * (rowY + i * 0.135);
    ctx.beginPath(); ctx.moveTo(left, ly + h * 0.062); ctx.lineTo(right, ly + h * 0.062); ctx.stroke();
  }
  if (stampA > 0) {
    ctx.save();
    C.rr(ctx, -w / 2, -h / 2, w, h, 10); ctx.clip();
    stamp(ctx, w * 0.265, -h * 0.055, stampS * 0.92, -0.13, Math.min(1, stampA * 1.3));
    ctx.restore();
  }
  ctx.restore();
}

module.exports = { head, body, adult, child, shopkeeper, calendar, watch, messageCard, wallet, stamp, paperPlane, ledger, CREAM, RED, GOLD, INK };
