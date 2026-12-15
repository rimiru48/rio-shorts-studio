import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";

export function findBinary(name) {
  if (process.platform !== "win32") return name;
  try {
    const out = execFileSync("where.exe", [name], { encoding: "utf8" }).trim().split(/\r?\n/)[0];
    if (out && fs.existsSync(out)) return out;
  } catch {}
  const localAppData = process.env.LOCALAPPDATA || path.join(process.env.USERPROFILE || "", "AppData", "Local");
  const wingetLink = path.join(localAppData, "Microsoft", "WinGet", "Links", `${name}.exe`);
  if (fs.existsSync(wingetLink)) return wingetLink;
  // Also search WinGet Packages directory for Gyan.FFmpeg
  const pkgsDir = path.join(localAppData, "Microsoft", "WinGet", "Packages");
  if (fs.existsSync(pkgsDir)) {
    for (const entry of fs.readdirSync(pkgsDir)) {
      if (entry.toLowerCase().includes("ffmpeg")) {
        const pkgPath = path.join(pkgsDir, entry);
        for (const sub of fs.readdirSync(pkgPath)) {
          const cand = path.join(pkgPath, sub, "bin", `${name}.exe`);
          if (fs.existsSync(cand)) return cand;
        }
      }
    }
  }
  return name;
}

function getDurationSec(filePath, ffprobeBin) {
  const out = execFileSync(
    ffprobeBin,
    ["-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", filePath],
    { encoding: "utf8" }
  ).trim();
  return parseFloat(out);
}

async function isVoicevoxAvailable() {
  try {
    const res = await fetch("http://127.0.0.1:50021/version", { signal: AbortSignal.timeout(1000) });
    return res.ok;
  } catch {
    return false;
  }
}

async function synthVoicevox(text, speakerId, outWavPath) {
  const qRes = await fetch(
    `http://127.0.0.1:50021/audio_query?text=${encodeURIComponent(text)}&speaker=${speakerId}`,
    { method: "POST" }
  );
  if (!qRes.ok) throw new Error(`VOICEVOX audio_query failed: ${qRes.status}`);
  const query = await qRes.json();
  query.speedScale = 1.08;
  const sRes = await fetch(`http://127.0.0.1:50021/synthesis?speaker=${speakerId}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(query)
  });
  if (!sRes.ok) throw new Error(`VOICEVOX synthesis failed: ${sRes.status}`);
  const buf = Buffer.from(await sRes.arrayBuffer());
  fs.writeFileSync(outWavPath, buf);
}

async function synthEdgeTts(text, speakerCfg, outMp3Path) {
  const tts = new MsEdgeTTS();
  await tts.setMetadata(speakerCfg.edgeVoice, OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3);
  const { audioStream } = tts.toStream(text, {
    rate: speakerCfg.edgeRate || "+12%",
    pitch: speakerCfg.edgePitch || "+0Hz"
  });
  const chunks = [];
  for await (const chunk of audioStream) {
    chunks.push(chunk);
  }
  fs.writeFileSync(outMp3Path, Buffer.concat(chunks));
}

export async function generateAudioTimeline(episode, buildDir) {
  const ffmpegBin = findBinary("ffmpeg");
  const ffprobeBin = findBinary("ffprobe");
  const audioDir = path.join(buildDir, "audio");
  fs.mkdirSync(audioDir, { recursive: true });

  const useVoicevox =
    episode.tts.provider === "voicevox" ||
    (episode.tts.provider === "auto" && (await isVoicevoxAvailable()));

  console.log(`[TTS] Engine: ${useVoicevox ? "VOICEVOX (local 127.0.0.1:50021)" : "Microsoft Edge Neural TTS (ja-JP)"}`);

  const pauseSec = episode.tts.pauseBetweenBeatsSec ?? 0.16;
  const silenceWav = path.join(audioDir, "silence.wav");
  execFileSync(ffmpegBin, [
    "-y",
    "-f", "lavfi",
    "-i", "anullsrc=r=44100:cl=mono",
    "-t", String(pauseSec),
    "-c:a", "pcm_s16le",
    silenceWav
  ], { stdio: "pipe" });

  const beatRecords = [];
  const concatInputs = [];
  let cursorSec = 0;

  for (let i = 0; i < episode.beats.length; i++) {
    const beat = episode.beats[i];
    const spCfg = episode.tts.speakers[beat.speaker];
    const wavPath = path.join(audioDir, `${beat.id}.wav`);

    if (useVoicevox) {
      const rawWav = path.join(audioDir, `${beat.id}_raw.wav`);
      await synthVoicevox(beat.text, spCfg.voicevoxSpeakerId, rawWav);
      execFileSync(ffmpegBin, [
        "-y", "-i", rawWav,
        "-ar", "44100", "-ac", "1", "-c:a", "pcm_s16le",
        "-af", "silenceremove=start_periods=1:start_threshold=-45dB:stop_periods=-1:stop_duration=0.18:stop_threshold=-45dB",
        wavPath
      ], { stdio: "pipe" });
    } else {
      const rawMp3 = path.join(audioDir, `${beat.id}_raw.mp3`);
      await synthEdgeTts(beat.text, spCfg, rawMp3);
      execFileSync(ffmpegBin, [
        "-y", "-i", rawMp3,
        "-ar", "44100", "-ac", "1", "-c:a", "pcm_s16le",
        "-af", "silenceremove=start_periods=1:start_threshold=-45dB:stop_periods=-1:stop_duration=0.18:stop_threshold=-45dB",
        wavPath
      ], { stdio: "pipe" });
    }

    const speechDur = getDurationSec(wavPath, ffprobeBin);
    const hasTrailingPause = i < episode.beats.length - 1;
    const endPad = i === episode.beats.length - 1 ? 0.65 : pauseSec;
    const totalBeatDur = speechDur + endPad;

    beatRecords.push({
      id: beat.id,
      speaker: beat.speaker,
      text: beat.text,
      startSec: Number(cursorSec.toFixed(3)),
      speechEndSec: Number((cursorSec + speechDur).toFixed(3)),
      endSec: Number((cursorSec + totalBeatDur).toFixed(3)),
      durationSec: Number(totalBeatDur.toFixed(3))
    });

    concatInputs.push(wavPath);
    if (hasTrailingPause) {
      concatInputs.push(silenceWav);
    } else {
      const tailWav = path.join(audioDir, "tail_silence.wav");
      execFileSync(ffmpegBin, [
        "-y", "-f", "lavfi", "-i", "anullsrc=r=44100:cl=mono",
        "-t", String(endPad), "-c:a", "pcm_s16le", tailWav
      ], { stdio: "pipe" });
      concatInputs.push(tailWav);
    }

    cursorSec += totalBeatDur;
    console.log(`  [${beat.id}] ${speechDur.toFixed(2)}s -> ${beat.text.slice(0, 32)}...`);
  }

  const listFile = path.join(audioDir, "concat.txt");
  fs.writeFileSync(
    listFile,
    concatInputs.map((p) => `file '${p.replace(/\\/g, "/")}'`).join("\n"),
    "utf8"
  );

  const rawJoined = path.join(buildDir, "narration_raw.wav");
  const finalWav = path.join(buildDir, "narration.wav");
  execFileSync(ffmpegBin, [
    "-y", "-f", "concat", "-safe", "0", "-i", listFile,
    "-c:a", "pcm_s16le", rawJoined
  ], { stdio: "pipe" });

  // Broadcast loudness normalization (-14 LUFS) + clean speech EQ
  execFileSync(ffmpegBin, [
    "-y", "-i", rawJoined,
    "-af", "highpass=f=85,loudnorm=I=-14:TP=-1.5:LRA=9",
    "-ar", "44100", "-ac", "2", "-c:a", "pcm_s16le",
    finalWav
  ], { stdio: "pipe" });

  const actualTotal = getDurationSec(finalWav, ffprobeBin);
  const timeline = {
    engine: useVoicevox ? "voicevox" : "edge-tts",
    voicevoxCredits: useVoicevox
      ? [...new Set(episode.beats.map((b) => episode.tts.speakers[b.speaker]?.voicevoxName).filter(Boolean))]
      : [],
    totalDurationSec: Number(actualTotal.toFixed(3)),
    beats: beatRecords
  };

  fs.writeFileSync(path.join(buildDir, "audio_timeline.json"), JSON.stringify(timeline, null, 2), "utf8");
  console.log(`[TTS] Done! Total audio duration: ${actualTotal.toFixed(2)}s`);
  return { timeline, finalWav };
}
