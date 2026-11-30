const {
  W, H, PAL, clamp, lerp, smoothstep, rng, rgba, rounded,
} = require("./core");

function circle(ctx, x, y, r, fill) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
}

function limb(ctx, x, y, a1, l1, a2, l2) {
  const x1 = x + Math.sin(a1) * l1;
  const y1 = y + Math.cos(a1) * l1;
  const x2 = x1 + Math.sin(a1 + a2) * l2;
  const y2 = y1 + Math.cos(a1 + a2) * l2;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  return [x2, y2];
}

function drawScarf(ctx, x, y, dir, len, width, t, alpha = 1, color = PAL.red) {
  if (width <= 0) return;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.lineWidth = width;
  const ph = t * 3.1;
  for (let k = 0; k < 2; k++) {
    const L = len * (k === 0 ? 1 : 0.72);
    const droop = width * (k === 0 ? 0.7 : 1.5);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.bezierCurveTo(
      x + dir * L * 0.28, y + droop + Math.sin(ph + k * 1.7) * width * 0.35,
      x + dir * L * 0.72, y - droop * 0.4 + Math.sin(ph + 1.1 + k) * width * 0.8,
      x + dir * L, y + Math.sin(ph + 2.2 + k * 1.3) * width * 0.9
    );
    ctx.stroke();
  }
  circle(ctx, x, y, width * 0.55, color);
  ctx.restore();
}

function drawFigure(ctx, o) {
  const h = o.h || 640;
  const face = o.face || "adult";
  const hr = o.headR != null ? o.headR : face === "child" ? h * 0.185 : h * 0.061;
  const legLen = o.legLen != null ? o.legLen : h * 0.50;
  const bodyLen = o.bodyLen != null ? o.bodyLen : h * 0.40;
  const armLen = o.armLen != null ? o.armLen : h * 0.34;
  const alpha = o.alpha == null ? 1 : o.alpha;
  if (alpha <= 0.001) return;
  const bob = o.bob || 0;
  const x = o.x;
  const y = o.y + bob;
  const lean = o.lean || 0;
  const hip = { x, y: y - legLen };
  const neck = { x: hip.x + lean, y: hip.y - bodyLen };
  const head = {
    x: neck.x + Math.sin(o.headTilt || 0) * hr * 1.2,
    y: neck.y - hr * 0.96,
    r: hr,
  };
  const shoulder = { x: neck.x, y: neck.y + hr * 0.22 };
  const color = o.color || PAL.ivory;

  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = o.lineWidth || Math.max(5, h * 0.0145);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  const legL = o.legL || { a1: 0.08, a2: -0.05 };
  const legR = o.legR || { a1: -0.08, a2: 0.05 };
  const armL = o.armL || { a1: -0.18, a2: 0.06 };
  const armR = o.armR || { a1: 0.18, a2: -0.06 };

  if (!o.hideLegs) {
    limb(ctx, hip.x, hip.y, legL.a1, legLen * 0.52, legL.a2, legLen * 0.48);
    limb(ctx, hip.x, hip.y, legR.a1, legLen * 0.52, legR.a2, legLen * 0.48);
  }

  if (o.coat) {
    const cw = hr * 1.7;
    const bottom = o.coatBottom != null ? o.coatBottom : hip.y + bodyLen * 0.2;
    ctx.save();
    ctx.fillStyle = o.coatColor || "#2B1B12";
    ctx.beginPath();
    ctx.moveTo(neck.x - cw, neck.y + hr * 0.55);
    ctx.lineTo(neck.x + cw, neck.y + hr * 0.55);
    ctx.lineTo(hip.x + cw * 1.1, bottom);
    ctx.lineTo(hip.x - cw * 1.1, bottom);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(255,220,170,0.08)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  if (o.apron) {
    const w0 = hr * 1.1;
    const w1 = hr * 1.62;
    ctx.save();
    ctx.fillStyle = o.apronColor || PAL.teal;
    ctx.beginPath();
    ctx.moveTo(neck.x - w0, neck.y + hr * 0.7);
    ctx.lineTo(neck.x + w0, neck.y + hr * 0.7);
    ctx.lineTo(hip.x + w1, hip.y + bodyLen * 0.02);
    ctx.lineTo(hip.x - w1, hip.y + bodyLen * 0.02);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,0.22)";
    ctx.lineWidth = 2;
    ctx.stroke();
    // waist tie
    ctx.strokeStyle = "rgba(20,30,28,0.55)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(hip.x - w1 * 0.9, hip.y + bodyLen * 0.02);
    ctx.lineTo(hip.x + w1 * 0.9, hip.y + bodyLen * 0.02);
    ctx.stroke();
    // neck strap
    ctx.strokeStyle = "rgba(20,30,28,0.55)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(neck.x - w0 * 0.65, neck.y + hr * 0.75);
    ctx.lineTo(neck.x - hr * 0.2, neck.y - hr * 0.05);
    ctx.moveTo(neck.x + w0 * 0.65, neck.y + hr * 0.75);
    ctx.lineTo(neck.x + hr * 0.2, neck.y - hr * 0.05);
    ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = color;
    ctx.lineWidth = o.lineWidth || Math.max(5, h * 0.0145);
  }

  ctx.beginPath();
  ctx.moveTo(neck.x, neck.y);
  ctx.lineTo(hip.x, hip.y);
  ctx.stroke();

  limb(ctx, shoulder.x, shoulder.y, armL.a1, armLen * 0.55, armL.a2, armLen * 0.45);
  limb(ctx, shoulder.x, shoulder.y, armR.a1, armLen * 0.55, armR.a2, armLen * 0.45);

  circle(ctx, head.x, head.y, hr, color);

  if (o.face === "shop") {
    // beard
    ctx.save();
    ctx.fillStyle = o.beardColor || "#F6F0E4";
    ctx.beginPath();
    const bx = head.x;
    const by = head.y + hr * 0.08;
    ctx.moveTo(bx - hr * 0.82, by);
    ctx.bezierCurveTo(bx - hr * 1.08, by + hr * 0.85, bx - hr * 0.45, by + hr * 1.36, bx, by + hr * 1.32);
    ctx.bezierCurveTo(bx + hr * 0.5, by + hr * 1.34, bx + hr * 1.02, by + hr * 0.8, bx + hr * 0.82, by);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(120,100,80,0.30)";
    ctx.lineWidth = 1.5;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(bx + i * hr * 0.22, by + hr * 0.4);
      ctx.lineTo(bx + i * hr * 0.3, by + hr * 1.08);
      ctx.stroke();
    }
    // moustache
    ctx.fillStyle = "#FBF6EC";
    ctx.beginPath();
    ctx.moveTo(bx - hr * 0.42, head.y + hr * 0.33);
    ctx.quadraticCurveTo(bx - hr * 0.1, head.y + hr * 0.55, bx, head.y + hr * 0.4);
    ctx.quadraticCurveTo(bx + hr * 0.18, head.y + hr * 0.55, bx + hr * 0.42, head.y + hr * 0.33);
    ctx.quadraticCurveTo(bx + hr * 0.1, head.y + hr * 0.62, bx - hr * 0.42, head.y + hr * 0.33);
    ctx.fill();
    ctx.restore();

    // cap
    ctx.save();
    ctx.fillStyle = o.capColor || "#B7A183";
    ctx.beginPath();
    ctx.arc(head.x, head.y - hr * 0.1, hr * 1.0, Math.PI * 1.02, Math.PI * 1.98);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(60,45,30,0.5)";
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = "rgba(60,45,30,0.55)";
    rounded(ctx, head.x - hr * 0.97, head.y - hr * 0.24, hr * 1.94, hr * 0.26, hr * 0.13);
    ctx.fill();
    ctx.fillStyle = o.capColor || "#B7A183";
    rounded(ctx, head.x + hr * 0.16, head.y - hr * 0.34, hr * 1.3, hr * 0.24, hr * 0.12);
    ctx.fill();
    ctx.strokeStyle = "rgba(60,45,30,0.45)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    // monocle
    ctx.save();
    ctx.strokeStyle = PAL.gold;
    ctx.lineWidth = Math.max(2.5, hr * 0.075);
    ctx.beginPath();
    ctx.arc(head.x + hr * 0.3, head.y - hr * 0.08, hr * 0.38, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = rgba(PAL.gold, 0.7);
    ctx.lineWidth = Math.max(1, hr * 0.03);
    ctx.beginPath();
    ctx.moveTo(head.x + hr * 0.62, head.y + hr * 0.15);
    ctx.bezierCurveTo(head.x + hr * 0.85, head.y + hr * 0.65,
      head.x + hr * 0.45, head.y + hr * 0.95,
      head.x + hr * 0.18, head.y + hr * 1.0);
    ctx.stroke();
    ctx.restore();
  }

  // eye
  const eyeDir = o.eyeDir == null ? 1 : o.eyeDir;
  const ex = head.x + hr * (face === "child" ? 0.18 : 0.3) * eyeDir;
  const ey = head.y - hr * 0.06;
  ctx.fillStyle = o.eyeColor || "#171310";
  circle(ctx, ex, ey, Math.max(2.6, hr * (face === "child" ? 0.11 : 0.095)),
    o.eyeColor || "#171310");

  if (face === "child") {
    // hair tuft
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(4, h * 0.02);
    ctx.beginPath();
    ctx.moveTo(head.x - hr * 0.3, head.y - hr * 0.95);
    ctx.quadraticCurveTo(head.x - hr * 0.2, head.y - hr * 1.3, head.x + hr * 0.05, head.y - hr * 1.18);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(head.x + hr * 0.15, head.y - hr * 1.0);
    ctx.quadraticCurveTo(head.x + hr * 0.3, head.y - hr * 1.25, head.x + hr * 0.4, head.y - hr * 1.0);
    ctx.stroke();
    // tiny smile
    ctx.strokeStyle = "rgba(40,30,24,0.75)";
    ctx.lineWidth = Math.max(2, h * 0.008);
    ctx.beginPath();
    ctx.arc(head.x + hr * 0.05 * eyeDir, head.y + hr * 0.35, hr * 0.18, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  } else if (face !== "shop") {
    // small mouth
    ctx.strokeStyle = "rgba(40,30,24,0.45)";
    ctx.lineWidth = Math.max(2, h * 0.005);
    ctx.beginPath();
    ctx.moveTo(head.x + hr * 0.05, head.y + hr * 0.42);
    ctx.lineTo(head.x + hr * 0.32, head.y + hr * 0.4);
    ctx.stroke();
  }

  if (o.scarf) {
    drawScarf(
      ctx, neck.x, neck.y + hr * 0.25, o.scarfDir || -1,
      o.scarfLen || h * 0.19, o.scarfWidth || h * 0.03,
      o.t || 0, 1, o.scarfColor || PAL.red
    );
  }

  if (o.handL) drawHand(ctx, o.handL.x, o.handL.y, o.handL.a || 0, h / 640, color, 1);
  if (o.handR) drawHand(ctx, o.handR.x, o.handR.y, o.handR.a || 0, h / 640, color, 1);

  ctx.restore();
}

function drawHand(ctx, x, y, angle, s = 1, color = PAL.ivory, alpha = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.globalAlpha *= alpha;
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineCap = "round";
  ctx.lineWidth = 7 * s;
  circle(ctx, 0, 0, 8 * s, color);
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(14 * s + i * 2 * s, i * 11 * s + 10 * s);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(-2 * s, 2 * s);
  ctx.lineTo(-13 * s, 9 * s);
  ctx.stroke();
  ctx.restore();
}

function drawLyingChild(ctx, x, y, t, alpha = 1) {
  if (alpha <= 0.001) return;
  const br = Math.sin(t * 1.5) * 2;
  ctx.save();
  ctx.globalAlpha *= alpha;
  // soft ground shadow
  ctx.fillStyle = `rgba(0,0,0,${0.28 * alpha * alpha})`;
  ctx.beginPath();
  ctx.ellipse(x - 84, y - 12, 170, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PAL.ivory;
  ctx.fillStyle = PAL.ivory;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.lineWidth = 13;
  // warm rim glow
  ctx.save();
  ctx.globalAlpha *= 0.25;
  ctx.strokeStyle = "#FFE2AE";
  ctx.lineWidth = 21;
  ctx.beginPath();
  ctx.moveTo(x - 30, y - 34);
  ctx.lineTo(x - 150, y - 18);
  ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = PAL.ivory;
  ctx.lineWidth = 13;
  const hy = y - 50 + br;
  // body
  ctx.beginPath();
  ctx.moveTo(x - 22, hy + 14);
  ctx.quadraticCurveTo(x - 95, hy + 2, x - 158, hy + 24);
  ctx.stroke();
  // legs
  ctx.beginPath();
  ctx.moveTo(x - 158, hy + 24);
  ctx.lineTo(x - 210, hy + 6);
  ctx.lineTo(x - 258, hy + 22);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 152, hy + 28);
  ctx.lineTo(x - 192, hy + 42);
  ctx.lineTo(x - 238, hy + 34);
  ctx.stroke();
  // arm resting
  ctx.beginPath();
  ctx.moveTo(x - 40, hy + 10);
  ctx.quadraticCurveTo(x - 74, hy - 14, x - 104, hy + 2);
  ctx.stroke();
  // head
  circle(ctx, x, hy, 54, PAL.ivory);
  // scarf
  drawScarf(ctx, x - 34, hy + 24, -1, 112, 18, t, 1);
  // closed eyes
  ctx.strokeStyle = "#171310";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x + 16, hy - 4, 9, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + 38, hy - 4, 9, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  // smile
  ctx.beginPath();
  ctx.arc(x + 27, hy + 16, 9, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  ctx.restore();
}

function paperPlane(ctx, x, y, angle, s = 1, alpha = 1) {
  if (alpha <= 0.001) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.globalAlpha *= alpha;
  ctx.fillStyle = "#F7F1E4";
  ctx.beginPath();
  ctx.moveTo(0, -26 * s);
  ctx.lineTo(48 * s, 0);
  ctx.lineTo(0, 26 * s);
  ctx.lineTo(7 * s, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(80,65,50,0.45)";
  ctx.lineWidth = 1.6 * s;
  ctx.beginPath();
  ctx.moveTo(0, -26 * s);
  ctx.lineTo(7 * s, 0);
  ctx.lineTo(0, 26 * s);
  ctx.stroke();
  ctx.restore();
}

function pocketWatch(ctx, x, y, r, t, o = {}) {
  const alpha = o.alpha == null ? 1 : o.alpha;
  if (alpha <= 0.001) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(o.rot || 0);
  ctx.globalAlpha *= alpha;

  if (o.glow !== false) {
    ctx.fillStyle = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 2.3);
    ctx.fillStyle = "rgba(232,179,106,0.0)";
    const g = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 2.3);
    g.addColorStop(0, "rgba(232,179,106,0.30)");
    g.addColorStop(0.55, "rgba(232,179,106,0.10)");
    g.addColorStop(1, "rgba(232,179,106,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r * 2.3, 0, Math.PI * 2);
    ctx.fill();
  }

  if (o.chain !== false) {
    ctx.strokeStyle = rgba(PAL.brass, 0.75);
    ctx.lineWidth = Math.max(3, r * 0.045);
    ctx.beginPath();
    ctx.moveTo(r * 0.86, -r * 0.35);
    ctx.bezierCurveTo(r * 1.5, -r * 0.9, r * 2.1, -r * 0.2, r * 2.6, -r * 0.65);
    ctx.stroke();
    for (let i = 0; i < 7; i++) {
      const k = i / 6;
      const px = lerp(r * 0.86, r * 2.6, k);
      const py = lerp(-r * 0.35, -r * 0.62, k) - Math.sin(k * Math.PI) * r * 0.35;
      circle(ctx, px, py, r * 0.045, rgba(PAL.brass, 0.55));
    }
  }

  // crown + ring
  ctx.fillStyle = PAL.brass;
  rounded(ctx, -r * 0.12, -r * 1.13, r * 0.24, r * 0.2, r * 0.05);
  ctx.fill();
  ctx.strokeStyle = PAL.brass;
  ctx.lineWidth = r * 0.06;
  ctx.beginPath();
  ctx.arc(0, -r * 1.24, r * 0.12, 0, Math.PI * 2);
  ctx.stroke();

  // body
  ctx.fillStyle = "#7E5F32";
  circle(ctx, 0, 0, r, "#7E5F32");
  ctx.fillStyle = "#C9A35B";
  circle(ctx, 0, 0, r * 0.96, "#C9A35B");
  ctx.fillStyle = "#2A1C12";
  circle(ctx, 0, 0, r * 0.86, "#2A1C12");
  ctx.fillStyle = "#F3EAD6";
  circle(ctx, 0, 0, r * 0.79, "#F3EAD6");

  // ticks
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2;
    const major = i % 5 === 0;
    const r0 = r * (major ? 0.64 : 0.69);
    const r1 = r * 0.75;
    ctx.strokeStyle = major ? "#3B2E22" : "rgba(59,46,34,0.55)";
    ctx.lineWidth = major ? Math.max(2, r * 0.022) : Math.max(1, r * 0.009);
    ctx.beginPath();
    ctx.moveTo(Math.sin(a) * r0, -Math.cos(a) * r0);
    ctx.lineTo(Math.sin(a) * r1, -Math.cos(a) * r1);
    ctx.stroke();
  }
  ctx.fillStyle = "#3B2E22";
  ctx.font = `600 ${r * 0.16}px ${'"Noto Sans CJK SC", sans-serif'}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const [n, a] of [[12, 0], [3, Math.PI / 2], [6, Math.PI], [9, -Math.PI / 2]]) {
    ctx.fillText(String(n), Math.sin(a) * r * 0.52, -Math.cos(a) * r * 0.52);
  }

  // hands
  const hourA = o.hourA != null ? o.hourA : -0.35;
  const minA = o.minA != null ? o.minA : 1.1;
  const secA = o.secA != null ? o.secA : 2.4;
  ctx.strokeStyle = "#2B2118";
  ctx.lineCap = "round";
  ctx.lineWidth = Math.max(3, r * 0.045);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(Math.sin(hourA) * r * 0.42, -Math.cos(hourA) * r * 0.42);
  ctx.stroke();
  ctx.lineWidth = Math.max(2, r * 0.032);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(Math.sin(minA) * r * 0.62, -Math.cos(minA) * r * 0.62);
  ctx.stroke();
  if (o.second !== false) {
    ctx.strokeStyle = PAL.red;
    ctx.lineWidth = Math.max(1, r * 0.018);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.sin(secA) * r * 0.7, -Math.cos(secA) * r * 0.7);
    ctx.stroke();
  }
  circle(ctx, 0, 0, r * 0.035, "#2B2118");

  // glass
  ctx.strokeStyle = "rgba(255,255,255,0.22)";
  ctx.lineWidth = Math.max(2, r * 0.02);
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.8, Math.PI * 1.12, Math.PI * 1.55);
  ctx.stroke();

  ctx.restore();
}

function drawCalendar(ctx, cx, cy, w, h, t, o = {}) {
  const rot = o.rot || 0;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  const x0 = -w / 2;
  const y0 = -h / 2;
  const tornX = x0 + w * 6 / 7;
  const rr = rng(77);
  const jag = [];
  const steps = 14;
  for (let i = 0; i <= steps; i++) {
    jag.push({
      y: y0 + (h * i) / steps,
      x: tornX + (rr() - 0.5) * 16 + (i === 0 || i === steps ? 0 : (rr() - 0.5) * 18),
    });
  }

  // shadow
  ctx.save();
  ctx.fillStyle = "rgba(0,0,0,0.45)";
  ctx.beginPath();
  ctx.moveTo(x0 + 18, y0 + 24);
  ctx.lineTo(tornX + 20, y0 + 24);
  for (const p of jag) ctx.lineTo(p.x + 20, p.y + 26);
  ctx.lineTo(x0 + 18, y0 + h + 24);
  ctx.closePath();
  ctx.filter = "blur(12px)";
  ctx.fill();
  ctx.restore();

  // card
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(tornX, y0);
  for (const p of jag) ctx.lineTo(p.x, p.y);
  ctx.lineTo(x0, y0 + h);
  ctx.closePath();
  ctx.fillStyle = PAL.paper;
  ctx.fill();
  ctx.strokeStyle = "rgba(120,100,80,0.25)";
  ctx.lineWidth = 2;
  ctx.stroke();

  // header
  const hh = h * 0.165;
  ctx.fillStyle = "#B23A32";
  ctx.fillRect(x0, y0, tornX - x0, hh);
  ctx.fillStyle = PAL.paper;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.font = `700 ${w * 0.105}px ${'"Noto Sans CJK SC", sans-serif'}`;
  ctx.fillText("十月", x0 + 36, y0 + hh * 0.52);
  ctx.font = `500 ${w * 0.038}px ${'"Noto Sans CJK SC", sans-serif'}`;
  ctx.textAlign = "right";
  ctx.globalAlpha = 0.9;
  ctx.fillText("2026", tornX - 30, y0 + hh * 0.52);
  ctx.globalAlpha = 1;

  // grid
  const left = x0 + 28;
  const top = y0 + hh + 34;
  const gridW = tornX - left - 22;
  const cw = gridW / 6;
  const rows = 6;
  const rh = (h - (top - y0) - 34) / rows;
  const heads = ["一", "二", "三", "四", "五", "六"];
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `500 ${w * 0.036}px ${'"Noto Sans CJK SC", sans-serif'}`;
  ctx.fillStyle = "#A54A42";
  for (let c = 0; c < 6; c++) {
    ctx.fillText(heads[c], left + cw * (c + 0.5), top + rh * 0.32);
  }

  const nums = [
    ["", "", "", "1", "2", "3"],
    ["5", "6", "7", "8", "9", "10"],
    ["12", "13", "14", "15", "16", "17"],
    ["19", "20", "21", "22", "23", "24"],
    ["26", "27", "28", "29", "30", "31"],
  ];
  ctx.font = `500 ${w * 0.042}px ${'"Noto Sans CJK SC", sans-serif'}`;
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 6; c++) {
      const v = nums[r][c];
      if (!v) continue;
      ctx.fillStyle = "#3C332A";
      ctx.fillText(v, left + cw * (c + 0.5), top + rh * (1.7 + r));
    }
  }

  // faint ruled lines
  ctx.strokeStyle = "rgba(120,100,80,0.16)";
  ctx.lineWidth = 1;
  for (let r = 0; r <= 5; r++) {
    ctx.beginPath();
    ctx.moveTo(left, top + rh * (0.65 + r));
    ctx.lineTo(tornX - 20, top + rh * (0.65 + r));
    ctx.stroke();
  }

  // torn edge fibers
  ctx.strokeStyle = "rgba(255,255,255,0.85)";
  ctx.lineWidth = 2;
  for (let i = 0; i < 12; i++) {
    const y = y0 + h * (0.05 + i * 0.08);
    ctx.beginPath();
    ctx.moveTo(tornX - 3, y);
    ctx.lineTo(tornX + 12 + rr() * 12, y + (rr() - 0.5) * 10);
    ctx.stroke();
  }

  // torn scrap on desk
  if (o.scrap !== false) {
    ctx.save();
    ctx.translate(tornX + 92, y0 + h * 0.66);
    ctx.rotate(0.16);
    ctx.fillStyle = "rgba(0,0,0,0.38)";
    ctx.beginPath();
    ctx.moveTo(-42, -80);
    ctx.lineTo(48, -70);
    ctx.lineTo(54, 80);
    ctx.lineTo(10, 98);
    ctx.lineTo(-34, 72);
    ctx.closePath();
    ctx.fill();
    ctx.translate(-6, -9);
    ctx.fillStyle = "#EFE7D8";
    ctx.beginPath();
    ctx.moveTo(-46, -86);
    ctx.lineTo(40, -78);
    ctx.lineTo(46, 70);
    ctx.lineTo(4, 88);
    ctx.lineTo(-40, 62);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(120,100,80,0.3)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = "#A54A42";
    ctx.font = `500 ${w * 0.034}px ${'"Noto Sans CJK SC", sans-serif'}`;
    ctx.textAlign = "center";
    ctx.fillText("日", 0, -40);
    ctx.fillStyle = "rgba(60,50,40,0.55)";
    ctx.font = `400 ${w * 0.024}px ${'"Noto Sans CJK SC", sans-serif'}`;
    ctx.fillText("4", 0, -2);
    ctx.fillText("11", 0, 30);
    ctx.fillText("18", 0, 62);
    ctx.restore();
  }

  ctx.restore();
}

function wallet(ctx, x, y, s = 1, alpha = 1) {
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  ctx.rotate(-0.08);
  ctx.fillStyle = "#5A3A22";
  rounded(ctx, -48 * s, -32 * s, 96 * s, 64 * s, 8 * s);
  ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,0.4)";
  ctx.lineWidth = 2 * s;
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,220,170,0.25)";
  ctx.lineWidth = 1.5 * s;
  ctx.beginPath();
  ctx.moveTo(-44 * s, 0);
  ctx.lineTo(44 * s, 0);
  ctx.stroke();
  circle(ctx, 30 * s, 0, 6 * s, PAL.red);
  ctx.restore();
}

function key(ctx, x, y, s = 1, alpha = 0.8) {
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.strokeStyle = PAL.brass;
  ctx.lineWidth = 3 * s;
  ctx.beginPath();
  ctx.moveTo(x, y - 30 * s);
  ctx.lineTo(x, y);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y + 10 * s, 9 * s, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x, y + 19 * s);
  ctx.lineTo(x, y + 32 * s);
  ctx.moveTo(x, y + 32 * s);
  ctx.lineTo(x + 8 * s, y + 32 * s);
  ctx.moveTo(x, y + 25 * s);
  ctx.lineTo(x + 6 * s, y + 25 * s);
  ctx.stroke();
  ctx.restore();
}

module.exports = {
  circle, limb, drawScarf, drawFigure, drawHand, drawLyingChild,
  paperPlane, pocketWatch, drawCalendar, wallet, key,
};
