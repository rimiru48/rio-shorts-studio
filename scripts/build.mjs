import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import { spawn, execFileSync } from "node:child_process";
import { chromium } from "playwright-core";
import { generateAudioTimeline, findBinary } from "./tts.mjs";

const STUDIO_ROOT = path.resolve(
  path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")),
  ".."
);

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

async function renderChunk({
  workerIdx,
  startFrame,
  endFrame,
  totalFrames,
  fps,
  vpW,
  vpH,
  renderScale,
  episode,
  timeline,
  url,
  chromePath,
  ffmpegBin,
  chunkMp4Path,
  previewFrames,
  previewDir,
  beatStartFrames
}) {
  const browser = await chromium.launch({
    executablePath: chromePath,
    headless: true,
    args: [
      "--no-sandbox",
      "--disable-dev-shm-usage",
      "--enable-webgl",
      "--ignore-gpu-blocklist",
      "--use-gl=angle",
      ...(process.platform !== "win32" ? ["--use-angle=swiftshader"] : []),
      "--enable-unsafe-swiftshader",
      `--window-size=${vpW},${vpH}`
    ]
  });

  const page = await browser.newPage({
    viewport: { width: vpW, height: vpH },
    deviceScaleFactor: 1
  });

  page.on("pageerror", (err) => console.error(`[W${workerIdx} PageError]`, err.message));

  const entryUrl = episode.renderer === "moshimo" ? `${url}/moshimo.html` : `${url}/index.html`;
  await page.goto(entryUrl, { waitUntil: "networkidle", timeout: 60000 });
  const isCI = process.env.CI === "true" || process.platform !== "win32";
  await page.evaluate(
    ([ep, tl, scale, fast]) => window.initScene(ep, tl, scale, fast),
    [episode, timeline, renderScale, isCI]
  );

  if (episode.renderer !== "moshimo") {
    const sliceStartSec = startFrame / fps;
    const sliceEndSec = endFrame / fps;
    await page.evaluate(
      async ([sSec, eSec]) => {
        await window.prewarmTiles();
      },
      [sliceStartSec, sliceEndSec]
    );
  }

  const cdp = await page.context().newCDPSession(page);
  const vfArgs = renderScale !== 1
    ? ["-vf", `scale=${episode.video.width}:${episode.video.height}:flags=lanczos`]
    : [];

  const ff = spawn(ffmpegBin, [
    "-y",
    "-f", "image2pipe",
    "-vcodec", "mjpeg",
    "-framerate", String(fps),
    "-i", "pipe:0",
    ...vfArgs,
    "-c:v", "libx264",
    "-preset", "fast",
    "-crf", "23",
    "-maxrate", "4200k",
    "-bufsize", "8400k",
    "-pix_fmt", "yuv420p",
    chunkMp4Path
  ], { stdio: ["pipe", "pipe", "pipe"] });

  let ffErr = "";
  ff.stderr.on("data", (d) => { ffErr += d.toString(); });

  const startMs = Date.now();
  const count = endFrame - startFrame;
  for (let frame = startFrame; frame < endFrame; frame++) {
    const timeSec = frame / fps;
    const waitTiles = frame === startFrame || beatStartFrames.has(frame);
    await page.evaluate(([t, wt]) => window.renderAt(t, wt), [timeSec, waitTiles]);
    const { data } = await cdp.send("Page.captureScreenshot", { format: "jpeg", quality: 88 });
    const buf = Buffer.from(data, "base64");

    if (previewFrames.has(frame)) {
      fs.writeFileSync(path.join(previewDir, `preview_${previewFrames.get(frame)}.jpg`), buf);
    }

    if (!ff.stdin.write(buf)) {
      await new Promise((r) => ff.stdin.once("drain", r));
    }

    const doneInChunk = frame - startFrame + 1;
    if (doneInChunk % 90 === 0 || frame === endFrame - 1) {
      const pct = ((doneInChunk / count) * 100).toFixed(0);
      const elapsed = ((Date.now() - startMs) / 1000).toFixed(1);
      console.log(`  [W${workerIdx}] ${doneInChunk}/${count} (${pct}%) [${elapsed}s]`);
    }
  }

  ff.stdin.end();
  const exitCode = await new Promise((resolve) => ff.on("close", resolve));
  await browser.close();

  if (exitCode !== 0) {
    throw new Error(`[W${workerIdx}] FFmpeg exited with code ${exitCode}:\n${ffErr.slice(-1200)}`);
  }
}

async function main() {
  const episodeArg = process.argv[2] || "episodes/sapporo-latitude.json";
  const episodePath = path.isAbsolute(episodeArg) ? episodeArg : path.join(STUDIO_ROOT, episodeArg);
  const episode = JSON.parse(fs.readFileSync(episodePath, "utf8"));
  if (!episode.id) {
    episode.id = episode.slug || path.basename(episodePath, ".json");
  }

  const buildDir = path.join(STUDIO_ROOT, "build", episode.id);
  const outDir = path.join(STUDIO_ROOT, "output");
  const previewDir = path.join(buildDir, "previews");
  fs.mkdirSync(buildDir, { recursive: true });
  fs.mkdirSync(outDir, { recursive: true });
  fs.mkdirSync(previewDir, { recursive: true });

  // 1. Generate exact beat-synced narration audio
  const { timeline, finalWav } = await generateAudioTimeline(episode, buildDir);

  // 2. Parallel chunk rendering at FULL 30fps (keep smooth framerate!)
  const rendererDir = path.join(STUDIO_ROOT, "renderer");
  const { server, url } = await startStaticServer(rendererDir);
  const chromePath = findChrome();
  const ffmpegBin = findBinary("ffmpeg");

  const isCI = process.env.CI === "true" || process.platform !== "win32";
  const renderScale = Number(process.env.RENDER_SCALE || (isCI ? 0.5 : 1));
  const vpW = Math.round(episode.video.width * renderScale);
  const vpH = Math.round(episode.video.height * renderScale);
  // Keep FULL 30fps by default! On 4-vCPU CI runners, 2 workers avoids 3-way SwiftShader thread thrashing.
  const fps = Number(process.env.RENDER_FPS || episode.video.fps || 30);
  const workers = Math.max(1, Math.min(4, Number(process.env.RENDER_WORKERS || 2)));

  const totalFrames = Math.ceil(timeline.totalDurationSec * fps);
  const outMp4 = path.join(outDir, `${episode.id}.mp4`);

  console.log(
    `[Render] ${totalFrames} frames (${timeline.totalDurationSec.toFixed(2)}s @ ${fps}fps) | ${vpW}x${vpH} -> ${episode.video.width}x${episode.video.height} | ${workers} parallel workers`
  );

  const previewFrames = new Map();
  const beatStartFrames = new Set();
  timeline.beats.forEach((b) => {
    beatStartFrames.add(Math.floor(b.startSec * fps));
    const midFrame = Math.min(totalFrames - 1, Math.floor((b.startSec + b.durationSec * 0.55) * fps));
    previewFrames.set(midFrame, b.id);
  });

  const chunkSize = Math.ceil(totalFrames / workers);
  const chunkPaths = [];
  const tasks = [];

  for (let w = 0; w < workers; w++) {
    const startFrame = w * chunkSize;
    const endFrame = Math.min(totalFrames, startFrame + chunkSize);
    if (startFrame >= endFrame) break;
    const chunkMp4Path = path.join(buildDir, `chunk_${w}.mp4`);
    chunkPaths.push(chunkMp4Path);
    tasks.push(
      renderChunk({
        workerIdx: w + 1,
        startFrame,
        endFrame,
        totalFrames,
        fps,
        vpW,
        vpH,
        renderScale,
        episode,
        timeline,
        url,
        chromePath,
        ffmpegBin,
        chunkMp4Path,
        previewFrames,
        previewDir,
        beatStartFrames
      })
    );
  }

  const allStart = Date.now();
  await Promise.all(tasks);
  server.close();
  console.log(`[Render] All ${tasks.length} chunks finished in ${((Date.now() - allStart) / 1000).toFixed(1)}s. Muxing final MP4...`);

  const concatListPath = path.join(buildDir, "chunks.txt");
  fs.writeFileSync(
    concatListPath,
    chunkPaths.map((p) => `file '${p.replace(/\\/g, "/")}'`).join("\n"),
    "utf8"
  );

  execFileSync(ffmpegBin, [
    "-y",
    "-f", "concat",
    "-safe", "0",
    "-i", concatListPath,
    "-i", finalWav,
    "-c:v", "copy",
    "-c:a", "aac",
    "-b:a", "160k",
    "-movflags", "+faststart",
    "-shortest",
    outMp4
  ], { stdio: "pipe" });

  let stat = fs.statSync(outMp4);
  const GAS_SAFE_MAX_BYTES = 45 * 1024 * 1024;
  if (stat.size > GAS_SAFE_MAX_BYTES) {
    console.log(`[Render] MP4 is ${(stat.size / (1024 * 1024)).toFixed(2)} MB (>45MB GAS limit). Compressing to GAS-safe bitrate...`);
    const tmpSmall = outMp4 + ".small.mp4";
    execFileSync(ffmpegBin, [
      "-y", "-i", outMp4,
      "-c:v", "libx264", "-preset", "fast", "-b:v", "3500k", "-maxrate", "4000k", "-bufsize", "8000k",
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
