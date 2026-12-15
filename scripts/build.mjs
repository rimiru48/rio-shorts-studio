import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import { spawn } from "node:child_process";
import { chromium } from "playwright-core";
import { generateAudioTimeline, findBinary } from "./tts.mjs";

const STUDIO_ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")), "..");
const CHROME_CANDIDATES = process.platform === "win32"
  ? [
      "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
      "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
      "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe"
    ]
  : [
      "/usr/bin/google-chrome",
      "/usr/bin/google-chrome-stable",
      "/usr/bin/chromium",
      "/usr/bin/chromium-browser"
    ];

function findChrome() {
  for (const p of CHROME_CANDIDATES) {
    if (fs.existsSync(p)) return p;
  }
  throw new Error("Chrome or Edge executable not found.");
}

function startStaticServer(rootDir) {
  const mimeTypes = {
    ".html": "text/html; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".png": "image/png",
    ".jpg": "image/jpeg"
  };

  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const cleanUrl = (req.url || "/").split("?")[0];
      const filePath = path.join(rootDir, cleanUrl === "/" ? "index.html" : cleanUrl);
      if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
        const ext = path.extname(filePath).toLowerCase();
        res.writeHead(200, { "Content-Type": mimeTypes[ext] || "application/octet-stream" });
        fs.createReadStream(filePath).pipe(res);
      } else {
        res.writeHead(404);
        res.end("Not found");
      }
    });
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      resolve({ server, url: `http://127.0.0.1:${addr.port}` });
    });
  });
}

async function main() {
  const episodeArg = process.argv[2] || "episodes/sapporo-latitude.json";
  const episodePath = path.isAbsolute(episodeArg) ? episodeArg : path.join(STUDIO_ROOT, episodeArg);
  const episode = JSON.parse(fs.readFileSync(episodePath, "utf8"));

  const buildDir = path.join(STUDIO_ROOT, "build", episode.id);
  const outDir = path.join(STUDIO_ROOT, "output");
  const previewDir = path.join(buildDir, "previews");
  fs.mkdirSync(buildDir, { recursive: true });
  fs.mkdirSync(outDir, { recursive: true });
  fs.mkdirSync(previewDir, { recursive: true });

  // 1. Generate exact beat-synced narration audio
  const { timeline, finalWav } = await generateAudioTimeline(episode, buildDir);

  // 2. Launch local renderer + Chrome with WebGL
  const rendererDir = path.join(STUDIO_ROOT, "renderer");
  const { server, url } = await startStaticServer(rendererDir);
  const chromePath = findChrome();
  const ffmpegBin = findBinary("ffmpeg");

  console.log(`[Render] Launching browser: ${chromePath}`);
  const browser = await chromium.launch({
    executablePath: chromePath,
    headless: true,
    args: [
      "--no-sandbox",
      "--disable-dev-shm-usage",
      "--enable-webgl",
      "--ignore-gpu-blocklist",
      "--use-gl=angle",
      "--enable-unsafe-swiftshader",
      `--window-size=${episode.video.width},${episode.video.height}`
    ]
  });

  const page = await browser.newPage({
    viewport: { width: episode.video.width, height: episode.video.height },
    deviceScaleFactor: 1
  });

  page.on("pageerror", (err) => console.error("[PageError]", err.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") console.error("[ConsoleError]", msg.text());
  });

  await page.goto(url, { waitUntil: "networkidle", timeout: 60000 });
  await page.evaluate(
    ([ep, tl]) => window.initScene(ep, tl),
    [episode, timeline]
  );

  const fps = episode.video.fps || 30;
  const totalFrames = Math.ceil(timeline.totalDurationSec * fps);
  const outMp4 = path.join(outDir, `${episode.id}.mp4`);

  console.log(`[Render] Rendering ${totalFrames} frames (${timeline.totalDurationSec.toFixed(2)}s @ ${fps}fps) -> ${outMp4}`);

  // Pick one preview frame per beat (around 55% through each beat)
  const previewFrames = new Map();
  timeline.beats.forEach((b) => {
    const midFrame = Math.min(totalFrames - 1, Math.floor((b.startSec + b.durationSec * 0.55) * fps));
    previewFrames.set(midFrame, b.id);
  });

  // Spawn FFmpeg accepting JPEG frames on stdin + WAV narration audio
  // Keep file size comfortably under GAS 50MB single-blob limit (~15-28MB for 45-55s 1080x1920)
  const ff = spawn(ffmpegBin, [
    "-y",
    "-f", "image2pipe",
    "-vcodec", "mjpeg",
    "-framerate", String(fps),
    "-i", "pipe:0",
    "-i", finalWav,
    "-c:v", "libx264",
    "-preset", "medium",
    "-crf", "23",
    "-maxrate", "4200k",
    "-bufsize", "8400k",
    "-pix_fmt", "yuv420p",
    "-c:a", "aac",
    "-b:a", "160k",
    "-movflags", "+faststart",
    "-shortest",
    outMp4
  ], { stdio: ["pipe", "pipe", "pipe"] });

  let ffErr = "";
  ff.stderr.on("data", (d) => { ffErr += d.toString(); });

  const startMs = Date.now();
  for (let frame = 0; frame < totalFrames; frame++) {
    const timeSec = frame / fps;
    await page.evaluate((t) => window.renderAt(t), timeSec);
    const buf = await page.screenshot({ type: "jpeg", quality: 92 });

    if (previewFrames.has(frame)) {
      const beatId = previewFrames.get(frame);
      fs.writeFileSync(path.join(previewDir, `preview_${beatId}.jpg`), buf);
    }

    if (!ff.stdin.write(buf)) {
      await new Promise((r) => ff.stdin.once("drain", r));
    }

    if (frame % 60 === 0 || frame === totalFrames - 1) {
      const pct = (((frame + 1) / totalFrames) * 100).toFixed(1);
      const elapsed = ((Date.now() - startMs) / 1000).toFixed(1);
      console.log(`  Frame ${frame + 1}/${totalFrames} (${pct}%) [${elapsed}s]`);
    }
  }

  ff.stdin.end();
  const exitCode = await new Promise((resolve) => ff.on("close", resolve));
  await browser.close();
  server.close();

  if (exitCode !== 0) {
    throw new Error(`FFmpeg exited with code ${exitCode}:\n${ffErr.slice(-1500)}`);
  }

  let stat = fs.statSync(outMp4);
  const GAS_SAFE_MAX_BYTES = 45 * 1024 * 1024;
  if (stat.size > GAS_SAFE_MAX_BYTES) {
    console.log(`[Render] MP4 is ${(stat.size / (1024 * 1024)).toFixed(2)} MB (>45MB GAS limit). Compressing to GAS-safe bitrate...`);
    const tmpSmall = outMp4 + ".small.mp4";
    const { execFileSync } = await import("node:child_process");
    execFileSync(ffmpegBin, [
      "-y", "-i", outMp4,
      "-c:v", "libx264", "-preset", "medium", "-b:v", "3500k", "-maxrate", "4000k", "-bufsize", "8000k",
      "-pix_fmt", "yuv420p", "-c:a", "copy", "-movflags", "+faststart",
      tmpSmall
    ], { stdio: "pipe" });
    fs.renameSync(tmpSmall, outMp4);
    stat = fs.statSync(outMp4);
  }
  console.log(`[Render] MP4 created: ${outMp4} (${(stat.size / (1024 * 1024)).toFixed(2)} MB)`);

  // 3. Create YouTube upload metadata JSON matching exact GAS uploadNextVideo() schema
  const creditLines = [
    ...timeline.voicevoxCredits,
    ...episode.licenses.map((l) => l.attribution)
  ];

  const description = [
    "地図とデータで検証する地理・科学の雑学ショート！",
    "「へぇ〜！」と思ったら高評価＆チャンネル登録お願いします。",
    "",
    "【クレジット・出典】",
    ...creditLines.map((c) => `・${c}`),
    "",
    episode.tags.map((t) => `#${t}`).join(" ")
  ].join("\n");

  // Exact schema read by GAS uploadNextVideo(): title, description, tags, categoryId (omit `parts` for single-MP4 mode)
  const uploadMeta = {
    title: episode.title,
    description,
    tags: episode.tags,
    categoryId: "27"
  };

  const metaPath = path.join(outDir, `${episode.id}.json`);
  fs.writeFileSync(metaPath, JSON.stringify(uploadMeta, null, 2), "utf8");

  const logPath = path.join(outDir, "license_log.jsonl");
  const logEntry = {
    episodeId: episode.id,
    generatedAt: new Date().toISOString(),
    ttsEngine: timeline.engine,
    licenses: episode.licenses
  };
  fs.appendFileSync(logPath, JSON.stringify(logEntry) + "\n", "utf8");

  console.log(`[Done] Metadata: ${metaPath}`);
  console.log(`[Done] License log: ${logPath}`);
  console.log(`[Done] Beat previews saved in: ${previewDir}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
