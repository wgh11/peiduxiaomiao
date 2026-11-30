const {
  W, H, smoothstep, drawHeader, drawVignette, drawGrain,
} = require("./core");
const S = require("./scenes");

function flash(ctx, a, color = "255,244,220") {
  if (a <= 0) return;
  ctx.save();
  ctx.fillStyle = `rgba(${color},${a})`;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

function drawFrame(ctx, t, frame = 0) {
  ctx.save();
  ctx.clearRect(0, 0, W, H);

  if (t < 2.2) {
    S.sceneClock(ctx, t);
  } else if (t < 4.0) {
    S.sceneCalendar(ctx, t);
  } else if (t < 10.0) {
    S.sceneStreet(ctx, t);
  } else if (t < 16.0) {
    S.sceneShop(ctx, t, "find");
  } else if (t < 22.5) {
    S.sceneWatch(ctx, t);
  } else if (t < 33.0) {
    S.sceneChildhood(ctx, t);
    if (t < 22.8) flash(ctx, 0.75 * (1 - smoothstep(22.5, 22.8, t)));
  } else if (t < 41.0) {
    S.sceneShop(ctx, t, "return");
  } else if (t < 45.0) {
    S.sceneLedger(ctx, t);
    if (t > 44.7) flash(ctx, smoothstep(44.7, 45.0, t), "0,0,0");
  } else {
    S.sceneTitle(ctx, t);
  }

  drawVignette(ctx, 0.52);
  if (t < 45.0) drawHeader(ctx, t, t >= 22.5 && t < 33 ? 0.22 : 0.34);
  drawGrain(ctx, frame, 0.03);
  ctx.restore();
}

module.exports = { drawFrame };
