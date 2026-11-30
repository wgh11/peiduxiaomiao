const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");
const { once } = require("events");
const { Canvas } = require("skia-canvas");
const { W, H, FPS, DUR, PAL, makeCanvas, drawVignette, drawGrain } = require("./src/core");
const { drawFrame } = require("./src/frame");
const { sceneChildhood } = require("./src/scenes");

const ROOT = __dirname;
const OUT = path.join(ROOT, "out");
const STILLS = path.join(OUT, "stills");
const AUDIO = path.join(ROOT, "score.wav");

function ensure(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

async function writeStill(t, name) {
  const c = makeCanvas();
  drawFrame(c.getContext("2d"), t, Math.round(t * FPS));
  const png = await c.toBuffer("image/png");
  fs.writeFileSync(path.join(STILLS, `${name || "t_" + t.toFixed(2)}.png`), png);
  console.log("still", t);
}

async function stills() {
  ensure(STILLS);
  const times = [
    1.0, 2.2, 3.0, 5.6, 7.05, 7.6, 9.6,
    12.9, 13.7, 15.35, 16.0, 18.0, 21.5, 22.55,
    24.4, 26.0, 27.5, 29.7, 30.0, 30.6, 32.5,
    35.8, 39.2, 41.6, 43.0, 43.95, 44.85, 46.2,
  ];
  for (const t of times) await writeStill(t);
}

async function video() {
  ensure(OUT);
  if (!fs.existsSync(AUDIO)) throw new Error(`missing audio: ${AUDIO}`);
  const outFile = path.join(OUT, "ep01_missing_sunday.mp4");
  const ff = spawn("ffmpeg", [
    "-y", "-hide_banner", "-loglevel", "error",
    "-f", "rawvideo", "-pix_fmt", "rgba", "-s", `${W}x${H}`, "-r", String(FPS), "-i", "-",
    "-i", AUDIO,
    "-map", "0:v:0", "-map", "1:a:0",
    "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p",
    "-c:a", "aac", "-b:a", "192k",
    "-shortest", "-movflags", "+faststart",
    outFile,
  ], { stdio: ["pipe", "inherit", "inherit"] });

  const c = makeCanvas();
  const ctx = c.getContext("2d");
  const total = Math.round(DUR * FPS);
  const t0 = Date.now();
  for (let f = 0; f < total; f++) {
    drawFrame(ctx, f / FPS, f);
    const raw = await c.toBuffer("raw");
    if (!ff.stdin.write(raw)) await once(ff.stdin, "drain");
    if (f % 90 === 0) {
      const el = ((Date.now() - t0) / 1000).toFixed(1);
      process.stdout.write(`frame ${f}/${total}  ${el}s\n`);
    }
  }
  ff.stdin.end();
  const [code] = await once(ff, "close");
  if (code !== 0) throw new Error(`ffmpeg exited ${code}`);
  console.log("video", outFile);
}

async function cover() {
  ensure(OUT);
  const c = makeCanvas();
  const ctx = c.getContext("2d");
  sceneChildhood(ctx, 30.85, { noCaption: true });
  const g = ctx.createLinearGradient(0, 0, 0, 760);
  g.addColorStop(0, "rgba(7,11,18,0.94)");
  g.addColorStop(0.55, "rgba(7,11,18,0.55)");
  g.addColorStop(1, "rgba(7,11,18,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, 760);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = PAL.ivory;
  ctx.font = '700 88px "Noto Sans CJK SC", sans-serif';
  ctx.fillText("午夜失物招领处", W / 2, 168);
  ctx.fillStyle = "rgba(232,179,106,0.95)";
  ctx.font = '400 31px "Noto Sans CJK SC", sans-serif';
  ctx.fillText("EP.01 · 找不到的星期天", W / 2, 256);
  ctx.strokeStyle = "rgba(217,179,108,0.5)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(360, 312);
  ctx.lineTo(720, 312);
  ctx.stroke();

  ctx.fillStyle = "rgba(242,234,217,0.78)";
  ctx.font = '400 27px "Noto Sans CJK SC", sans-serif';
  ctx.fillText("找回那些长大以后，不小心弄丢的东西。", W / 2, 1780);
  ctx.fillStyle = "rgba(207,197,180,0.45)";
  ctx.font = '400 21px "Noto Sans CJK SC", sans-serif';
  ctx.fillText("SILENT SHORT · 2026", W / 2, 1830);

  drawVignette(ctx, 0.5);
  drawGrain(ctx, 902, 0.025);
  const png = await c.toBuffer("image/png");
  fs.writeFileSync(path.join(OUT, "cover.png"), png);
  console.log("cover");
}

(async () => {
  const cmd = process.argv[2] || "stills";
  if (cmd === "stills") await stills();
  else if (cmd === "video") await video();
  else if (cmd === "cover") await cover();
  else if (cmd === "all") { await stills(); await video(); await cover(); }
  else console.log("usage: node render.js [stills|video|cover|all]");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
