const {
  W, H, smoothstep, drawVignette, drawGrain, drawHeader,
} = require("./core");
const {
  sceneClock, sceneCalendar, sceneStreet, sceneShop, sceneWatch,
  sceneChildhood, sceneLedger, sceneTitle,
} = require("./scenes");

function drawFrame(ctx, t, f = 0) {
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, W, H);

  if (t < 2.2) sceneClock(ctx, t);
  else if (t < 4.0) sceneCalendar(ctx, t);
  else if (t < 10.0) sceneStreet(ctx, t);
  else if (t < 16.0) sceneShop(ctx, t, "find");
  else if (t < 22.5) sceneWatch(ctx, t);
  else if (t < 33.0) sceneChildhood(ctx, t);
  else if (t < 41.0) sceneShop(ctx, t, "return");
  else if (t < 45.0) sceneLedger(ctx, t);
  else sceneTitle(ctx, t);

  // white flash across the cut into childhood
  if (t > 22.30 && t < 22.78) {
    const a = smoothstep(22.30, 22.48, t) * (1 - smoothstep(22.50, 22.78, t));
    ctx.fillStyle = `rgba(255,247,228,${0.92 * a})`;
    ctx.fillRect(0, 0, W, H);
  }

  // fade to black before the title card
  if (t > 44.55 && t < 45.0) {
    const a = smoothstep(44.55, 45.0, t);
    ctx.fillStyle = `rgba(0,0,0,${a})`;
    ctx.fillRect(0, 0, W, H);
  }

  drawVignette(ctx, 0.52);
  if (t < 45.0) {
    const hAlpha = t >= 22.5 && t < 33.0 ? 0.22 : 0.34;
    drawHeader(ctx, t, hAlpha);
  }
  drawGrain(ctx, f * 7 + 1, 0.03);
}

module.exports = { drawFrame };
