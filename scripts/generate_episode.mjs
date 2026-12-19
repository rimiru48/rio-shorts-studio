import fs from "node:fs";
import path from "node:path";

const STUDIO_ROOT = path.resolve(
  path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")),
  ".."
);

const CATEGORIES = [
  "緯度・経度パラドックス（例：同じ緯度なのに気候が激変、南米が北米よりずっと東にある等）",
  "気候・海流・地形の奇跡（例：メキシコ湾流と欧州の暖かさ、アタカマ砂漠、チベット高原の雨陰等）",
  "海峡・運河・世界のチョークポイント（例：パナマ運河のショートカット、スエズ運河、ジブラルタル海峡、マラッカ海峡等）",
  "国境・飛地・時差の不思議（例：フランスの最長国境はブラジル、中国全土1タイムゾーン、国際日付変更線の歪み等）",
  "地球スケール・海洋・火山（例：ポイント・ネモ、マリアナ海溝、リング・オブ・ファイア、アフリカ大地溝帯等）"
];

function nowJstStamp() {
  const jst = new Date(Date.now() + 9 * 60 * 60 * 1000);
  const y = jst.getUTCFullYear();
  const m = String(jst.getUTCMonth() + 1).padStart(2, "0");
  const d = String(jst.getUTCDate()).padStart(2, "0");
  const h = String(jst.getUTCHours()).padStart(2, "0");
  return `${y}${m}${d}_${h}`;
}

function clamp(n, min, max, fallback) {
  const num = Number(n);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, num));
}

function sanitizeCam(cam) {
  const lng = clamp(cam?.center?.[0], -180, 180, 139.7);
  const lat = clamp(cam?.center?.[1], -80, 80, 35.7);
  return {
    center: [lng, lat],
    zoom: clamp(cam?.zoom, 1.4, 8.5, 3.2),
    pitch: clamp(cam?.pitch, 0, 55, 28),
    bearing: clamp(cam?.bearing, -60, 60, 0)
  };
}

function validateAndNormalize(raw, slugFallback) {
  if (!raw || !Array.isArray(raw.beats) || raw.beats.length < 5 || raw.beats.length > 9) {
    throw new Error(`Invalid beat count: ${raw?.beats?.length}`);
  }

  const slug = String(raw.slug || slugFallback)
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 40) || "geo_trivia";

  const id = `${nowJstStamp()}_${slug}`;
  const validAccents = new Set(["amber", "cyan", "emerald", false]);

  const beats = raw.beats.map((b, idx) => {
    const speaker = idx % 2 === 0 ? "host" : "partner";
    const text = String(b.text || "").trim();
    if (text.length < 12) throw new Error(`Beat ${idx + 1} text too short`);

    const caption = Array.isArray(b.caption) && b.caption.length > 0
      ? b.caption.map((c) => ({
          text: String(c.text || ""),
          accent: validAccents.has(c.accent) ? c.accent : false
        }))
      : [{ text: text.slice(0, 26), accent: false }];

    const pins = Array.isArray(b.pins)
      ? b.pins.slice(0, 3).map((p, pIdx) => ({
          id: String(p.id || `p${pIdx}`),
          name: String(p.name || "").slice(0, 16),
          sub: String(p.sub || "").slice(0, 22),
          lng: clamp(p.lng, -180, 180, 139.7),
          lat: clamp(p.lat, -80, 80, 35.7),
          color: /^#[0-9a-fA-F]{6}$/.test(p.color || "") ? p.color : ["#FF4D4F", "#38BDF8", "#34D399"][pIdx % 3]
        }))
      : [];

    const latitudeLine = b.latitudeLine && Number.isFinite(Number(b.latitudeLine.lat))
      ? {
          lat: clamp(b.latitudeLine.lat, -75, 75, 35),
          startLng: clamp(b.latitudeLine.startLng, -180, 180, 0),
          endLng: clamp(b.latitudeLine.endLng, -180, 180, 140),
          label: String(b.latitudeLine.label || "").slice(0, 24)
        }
      : null;

    const windFlow = b.windFlow && Array.isArray(b.windFlow.from) && Array.isArray(b.windFlow.via) && Array.isArray(b.windFlow.to)
      ? {
          from: [clamp(b.windFlow.from[0], -180, 180, 120), clamp(b.windFlow.from[1], -75, 75, 50)],
          via: [clamp(b.windFlow.via[0], -180, 180, 135), clamp(b.windFlow.via[1], -75, 75, 42)],
          to: [clamp(b.windFlow.to[0], -180, 180, 141), clamp(b.windFlow.to[1], -75, 75, 43)],
          label: String(b.windFlow.label || "").slice(0, 28)
        }
      : null;

    const routeArc = b.routeArc && Array.isArray(b.routeArc.from) && Array.isArray(b.routeArc.to)
      ? {
          from: [clamp(b.routeArc.from[0], -180, 180, 139), clamp(b.routeArc.from[1], -75, 75, 35)],
          to: [clamp(b.routeArc.to[0], -180, 180, -74), clamp(b.routeArc.to[1], -75, 75, 40)],
          color: /^#[0-9a-fA-F]{6}$/.test(b.routeArc.color || "") ? b.routeArc.color : "#38BDF8",
          arcLiftDeg: clamp(b.routeArc.arcLiftDeg, 0, 18, 6),
          label: String(b.routeArc.label || "").slice(0, 26)
        }
      : null;

    const metricCard = b.metricCard && Array.isArray(b.metricCard.items) && b.metricCard.items.length > 0
      ? {
          title: String(b.metricCard.title || "").slice(0, 26),
          items: b.metricCard.items.slice(0, 3).map((it, i) => ({
            label: String(it.label || "").slice(0, 14),
            value: String(it.value || "").slice(0, 18),
            color: /^#[0-9a-fA-F]{6}$/.test(it.color || "") ? it.color : ["#FF4D4F", "#38BDF8", "#34D399"][i % 3]
          }))
        }
      : null;

    const chart = b.chart && Array.isArray(b.chart.bars) && b.chart.bars.length >= 2
      ? {
          title: String(b.chart.title || "").slice(0, 28),
          subtitle: String(b.chart.subtitle || "").slice(0, 34),
          bars: b.chart.bars.slice(0, 3).map((bar, i) => ({
            city: String(bar.city || "").slice(0, 16),
            snowCm: Math.max(1, Number(bar.value ?? bar.snowCm ?? 10)),
            temp: String(bar.unitLabel || bar.temp || "").slice(0, 14),
            color: /^#[0-9a-fA-F]{6}$/.test(bar.color || "") ? bar.color : ["#FF4D4F", "#34D399", "#38BDF8"][i % 3]
          }))
        }
      : null;

    return {
      id: `b${String(idx + 1).padStart(2, "0")}`,
      speaker,
      text,
      caption,
      sectionLabel: String(b.sectionLabel || "").slice(0, 16),
      cameraStart: sanitizeCam(b.cameraStart),
      cameraEnd: sanitizeCam(b.cameraEnd),
      projection: "globe",
      latitudeLine,
      windFlow,
      routeArc,
      pins,
      metricCard: chart ? null : metricCard,
      chart
    };
  });

  const tags = Array.isArray(raw.tags) && raw.tags.length > 0
    ? [...new Set([...raw.tags.map((t) => String(t).replace(/^#/, "")), "雑学", "地理", "Shorts"])].slice(0, 10)
    : ["雑学", "地理", "世界地図", "豆知識", "Shorts"];

  const extraSources = Array.isArray(raw.dataSources)
    ? raw.dataSources.slice(0, 3).map((s) => ({
        asset: String(s.name || "公的統計・地理データ"),
        url: String(s.url || "https://www.openstreetmap.org"),
        license: String(s.license || "公的オープンデータ / 事実データ"),
        attribution: String(s.attribution || s.name || "公的地理データ")
      }))
    : [];

  return {
    id,
    title: String(raw.title || "地図で見る世界の雑学 #雑学 #地理 #Shorts").slice(0, 95),
    topicBadge: String(raw.topicBadge || "世界地図トリビア検証").slice(0, 14),
    tags,
    tts: {
      provider: "auto",
      speakers: {
        host: {
          voicevoxSpeakerId: 3,
          voicevoxName: "VOICEVOX:ずんだもん",
          edgeVoice: "ja-JP-NanamiNeural",
          edgeRate: "+14%",
          edgePitch: "+2Hz",
          label: "ナレーター"
        },
        partner: {
          voicevoxSpeakerId: 10,
          voicevoxName: "VOICEVOX:雨晴はう",
          edgeVoice: "ja-JP-KeitaNeural",
          edgeRate: "+12%",
          edgePitch: "+0Hz",
          label: "解説"
        }
      },
      pauseBetweenBeatsSec: 0.16
    },
    video: { width: 1080, height: 1920, fps: 30 },
    licenses: [
      {
        asset: "EOX Sentinel-2 Cloudless 2021 Satellite Tiles",
        url: "https://s2maps.eu",
        license: "CC BY 4.0",
        attribution: "Sentinel-2 cloudless - https://s2maps.eu by EOX IT Services GmbH (Contains modified Copernicus Sentinel data)"
      },
      {
        asset: "MapLibre GL JS",
        url: "https://maplibre.org",
        license: "BSD-3-Clause",
        attribution: "MapLibre GL JS"
      },
      ...extraSources
    ],
    beats
  };
}

function validateAndNormalizeMoshimo(raw, slugFallback) {
  if (!raw || !Array.isArray(raw.beats) || raw.beats.length < 5 || raw.beats.length > 9) {
    throw new Error(`Invalid Moshimo beat count: ${raw?.beats?.length}`);
  }

  const validModes = new Set(["heat", "gravity_drop", "gravity_heavy", "wind", "flood", "speed"]);
  const simMode = validModes.has(raw.simMode) ? raw.simMode : "heat";
  const slug = String(raw.slug || slugFallback)
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 40) || `moshimo_${simMode}`;

  const id = `${nowJstStamp()}_${slug}`;
  const validAccents = new Set(["amber", "red", "cyan", "emerald", false]);

  const validScales = new Set(["street", "city", "sky", "space"]);
  const validActions = new Set([
    "walk", "look_up", "jump_try", "brace", "cling_pole",
    "run_flee", "swim_roof", "panic_flail", "punchline"
  ]);

  const sanitizeMoshimoCam = (cam, fallbackPos = [-2.5, 5.5, 17]) => ({
    pos: Array.isArray(cam?.pos) && cam.pos.length === 3
      ? [clamp(cam.pos[0], -180, 180, fallbackPos[0]), clamp(cam.pos[1], 1.8, 240, fallbackPos[1]), clamp(cam.pos[2], -180, 180, fallbackPos[2])]
      : fallbackPos,
    lookAt: Array.isArray(cam?.lookAt) && cam.lookAt.length === 3
      ? [clamp(cam.lookAt[0], -40, 40, 0), clamp(cam.lookAt[1], -40, 80, 2.5), clamp(cam.lookAt[2], -40, 40, 0)]
      : [0, 2.5, 0]
  });

  const beats = raw.beats.map((b, idx) => {
    const speaker = idx % 2 === 0 ? "host" : "partner";
    const text = String(b.text || "").trim();
    if (text.length < 12) throw new Error(`Moshimo beat ${idx + 1} text too short`);

    const caption = Array.isArray(b.caption) && b.caption.length > 0
      ? b.caption.map((c) => ({
          text: String(c.text || ""),
          accent: validAccents.has(c.accent) ? c.accent : false
        }))
      : [{ text: text.slice(0, 22), accent: false }];

    const metric = {
      label: String(b.metric?.label || "レベル").slice(0, 10),
      num: Number.isFinite(Number(b.metric?.num)) ? Number(b.metric.num) : idx * 10,
      unit: String(b.metric?.unit || "").slice(0, 8),
      decimals: clamp(b.metric?.decimals ?? 0, 0, 2, 0),
      color: /^#[0-9a-fA-F]{6}$/.test(b.metric?.color || "") ? b.metric.color : "#fbbf24",
      sub: String(b.metric?.sub || "").slice(0, 18)
    };

    const validVfx = new Set(["none", "crater", "debris", "trail"]);
    const validNpc = new Set(["normal", "look_up", "hands_up", "cover_ears", "crouch_cover", "flee"]);
    const leftMetric = b.leftMetric && b.leftMetric.text
      ? { label: String(b.leftMetric.label || "記録").slice(0, 12), text: String(b.leftMetric.text).slice(0, 16) }
      : null;

    const endingCard = b.endingCard && b.endingCard.score
      ? {
          badge: String(b.endingCard.badge || "シミュレーション結果").slice(0, 18),
          score: String(b.endingCard.score || "").slice(0, 22),
          scoreColor: /^#[0-9a-fA-F]{6}$/.test(b.endingCard.scoreColor || "") ? b.endingCard.scoreColor : "#ff4d4f",
          comment: String(b.endingCard.comment || "").slice(0, 36)
        }
      : null;

    return {
      id: `b${String(idx + 1).padStart(2, "0")}`,
      speaker,
      text,
      caption,
      subCaption: String(b.subCaption || "").slice(0, 44),
      sectionLabel: String(b.sectionLabel || "").slice(0, 16),
      speedBadge: String(b.speedBadge || "▶▶ ×5").slice(0, 14),
      scale: validScales.has(b.scale) ? b.scale : "street",
      heroAction: validActions.has(b.heroAction) ? b.heroAction : null,
      heroBubble: String(b.heroBubble || "").slice(0, 22),
      isTeaser: Boolean(b.isTeaser),
      fastForward: Boolean(b.fastForward),
      leftMetric,
      spaceBadge: String(b.spaceBadge || "").slice(0, 18),
      vfx: validVfx.has(b.vfx) ? b.vfx : "none",
      npcReaction: validNpc.has(b.npcReaction) ? b.npcReaction : "normal",
      shake: clamp(b.shake ?? 0, 0, 1, 0),
      intensity: clamp(b.intensity ?? idx / Math.max(1, raw.beats.length - 1), 0, 1, 0.5),
      metric,
      endingCard,
      cameraStart: sanitizeMoshimoCam(b.cameraStart, [-2.5, 5.5, 17]),
      cameraEnd: sanitizeMoshimoCam(b.cameraEnd, [8, 9, 18])
    };
  });

  const topTitle = Array.isArray(raw.topTitle) && raw.topTitle.length > 0
    ? raw.topTitle.map((t) => ({
        text: String(t.text || ""),
        accent: validAccents.has(t.accent) ? t.accent : false
      }))
    : String(raw.topTitle || raw.topicBadge || "もしもシミュレーション");

  const tags = Array.isArray(raw.tags) && raw.tags.length > 0
    ? [...new Set([...raw.tags.map((t) => String(t).replace(/^#/, "")), "もしも", "3D", "雑学", "Shorts"])].slice(0, 10)
    : ["もしも", "3D", "雑学", "シミュレーション", "Shorts"];

  return {
    id,
    renderer: "moshimo",
    simMode,
    slug,
    title: String(raw.title || "もしも〇〇になったら？3Dシミュレーション #もしも #3D #雑学").slice(0, 95),
    topicBadge: String(raw.topicBadge || "3Dもしもシミュレーション").slice(0, 14),
    topTitle,
    timerLabel: String(raw.timerLabel || "シミュレーション経過").slice(0, 16),
    tags,
    tts: {
      provider: "auto",
      speakers: {
        host: {
          voicevoxSpeakerId: 8,
          voicevoxName: "VOICEVOX:春日部つむぎ",
          edgeVoice: "ja-JP-NanamiNeural",
          edgeRate: "+16%",
          edgePitch: "+2Hz",
          label: "シミュレーション"
        },
        partner: {
          voicevoxSpeakerId: 3,
          voicevoxName: "VOICEVOX:ずんだもん",
          edgeVoice: "ja-JP-KeitaNeural",
          edgeRate: "+14%",
          edgePitch: "+0Hz",
          label: "解説"
        }
      },
      pauseBetweenBeatsSec: 0.14
    },
    video: { width: 1080, height: 1920, fps: 30 },
    licenses: [
      {
        asset: "Three.js Procedural Low-Poly 3D City (Original Code)",
        url: "https://threejs.org",
        license: "MIT",
        attribution: "3D Engine: Three.js (MIT)"
      }
    ],
    beats
  };
}

const DEFAULT_ROOT_FOLDER_ID = "1nIpGZYSewUnoGtOUpuvJZlu85GJRdmQq"; // YouTubeKids_自動投稿

async function getDriveAccessToken() {
  const clientId = process.env.GDRIVE_CLIENT_ID;
  const clientSecret = process.env.GDRIVE_CLIENT_SECRET;
  const refreshToken = process.env.GDRIVE_REFRESH_TOKEN;
  if (!clientId || !clientSecret || !refreshToken) return null;

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
      grant_type: "refresh_token"
    })
  });
  if (!res.ok) {
    throw new Error(`Drive OAuth2 refresh failed (${res.status}): ${await res.text()}`);
  }
  const data = await res.json();
  return data.access_token || null;
}

async function findSubfolder(accessToken, parentId, name) {
  const q = `'${parentId}' in parents and name = '${name.replace(/'/g, "\\'")}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`;
  const url = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(q)}&fields=files(id,name)&pageSize=5`;
  const res = await fetch(url, { headers: { Authorization: `Bearer ${accessToken}` } });
  if (!res.ok) throw new Error(`Drive findSubfolder(${name}) failed (${res.status})`);
  const data = await res.json();
  return data.files?.[0]?.id || null;
}

async function findOrCreateSubfolder(accessToken, parentId, name) {
  const existing = await findSubfolder(accessToken, parentId, name);
  if (existing) return existing;
  const res = await fetch("https://www.googleapis.com/drive/v3/files?fields=id,name", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      name,
      mimeType: "application/vnd.google-apps.folder",
      parents: [parentId]
    })
  });
  if (!res.ok) throw new Error(`Drive createSubfolder(${name}) failed (${res.status})`);
  const data = await res.json();
  return data.id;
}

async function moveDriveFile(accessToken, fileId, fromFolderId, toFolderId) {
  const url = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?addParents=${encodeURIComponent(toFolderId)}&removeParents=${encodeURIComponent(fromFolderId)}&fields=id,parents`;
  const res = await fetch(url, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${accessToken}` }
  });
  if (!res.ok) {
    console.warn(`[DriveQueue] Failed to move processed file ${fileId} (${res.status}): ${await res.text()}`);
  }
}

async function popEpisodeFromDriveQueue(targetKind = "auto") {
  const accessToken = await getDriveAccessToken();
  if (!accessToken) return null;

  const rootFolderId = process.env.GDRIVE_ROOT_FOLDER_ID || DEFAULT_ROOT_FOLDER_ID;
  const queueFolderId = await findSubfolder(accessToken, rootFolderId, "台本キュー");
  if (!queueFolderId) return null;

  const q = `'${queueFolderId}' in parents and trashed = false and mimeType != 'application/vnd.google-apps.folder'`;
  const listUrl = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(q)}&orderBy=createdTime%20asc&fields=files(id,name,createdTime)&pageSize=20`;
  const listRes = await fetch(listUrl, { headers: { Authorization: `Bearer ${accessToken}` } });
  if (!listRes.ok) throw new Error(`Drive list 台本キュー failed (${listRes.status})`);
  const listData = await listRes.json();
  const jsonFiles = (listData.files || []).filter((f) => f.name.toLowerCase().endsWith(".json"));
  if (jsonFiles.length === 0) return null;

  const doneFolderId = await findOrCreateSubfolder(accessToken, rootFolderId, "台本済み");

  for (const f of jsonFiles) {
    try {
      const dlUrl = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(f.id)}?alt=media`;
      const dlRes = await fetch(dlUrl, { headers: { Authorization: `Bearer ${accessToken}` } });
      if (!dlRes.ok) {
        console.warn(`[DriveQueue] Download failed for ${f.name} (${dlRes.status})`);
        continue;
      }
      let rawText = await dlRes.text();
      // Strip optional markdown code fences if Web Gemini wrapped JSON in ```json ... ```
      rawText = rawText.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
      const raw = JSON.parse(rawText);
      const isMoshimo = raw.renderer === "moshimo";
      if (targetKind === "moshimo" && !isMoshimo) continue;
      if (targetKind === "map" && isMoshimo) continue;

      const slugFallback = f.name.replace(/\.json$/i, "").replace(/^\d+_/, "");
      const episode = isMoshimo
        ? validateAndNormalizeMoshimo(raw, slugFallback)
        : validateAndNormalize(raw, slugFallback);
      await moveDriveFile(accessToken, f.id, queueFolderId, doneFolderId);
      console.log(`[DriveQueue] Loaded & archived ${f.name} -> 台本済み`);
      return { episode, sourceName: f.name };
    } catch (err) {
      console.warn(`[DriveQueue] Skipping malformed file ${f.name}: ${err.message}`);
    }
  }
  return null;
}

async function callGitHubModels(prompt, token, model) {
  const res = await fetch("https://models.github.ai/inference/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model,
      temperature: 0.7,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content: "You are a precise Japanese YouTube Shorts geography & world-data director. Output ONLY valid JSON matching the requested schema."
        },
        { role: "user", content: prompt }
      ]
    })
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`GitHub Models (${model}) HTTP ${res.status}: ${body.slice(0, 400)}`);
  }
  const data = await res.json();
  const text = data?.choices?.[0]?.message?.content;
  if (!text) throw new Error(`Empty GitHub Models (${model}) response`);
  return JSON.parse(text);
}

async function callGemini(prompt, apiKey, model) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.7,
        responseMimeType: "application/json"
      }
    })
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Gemini API HTTP ${res.status}: ${body.slice(0, 400)}`);
  }
  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error("Empty Gemini response");
  return JSON.parse(text);
}

async function main() {
  const customTopic = (process.env.TOPIC || process.argv[2] || "").trim();
  const targetKind = (process.env.TARGET_KIND || "auto").toLowerCase();
  const historyPath = path.join(STUDIO_ROOT, "episodes", "history.json");
  const history = fs.existsSync(historyPath)
    ? JSON.parse(fs.readFileSync(historyPath, "utf8"))
    : { episodes: [] };

  // Priority 0: Pop pre-researched JSON script dropped by daily Web Gemini into Google Drive「台本キュー」
  if (!customTopic) {
    try {
      const driveResult = await popEpisodeFromDriveQueue(targetKind);
      if (driveResult?.episode) {
        const episode = driveResult.episode;
        const genDir = path.join(STUDIO_ROOT, "episodes", "generated");
        fs.mkdirSync(genDir, { recursive: true });
        const outEpisodePath = path.join(genDir, `${episode.id}.json`);
        fs.writeFileSync(outEpisodePath, JSON.stringify(episode, null, 2), "utf8");

        history.episodes.push({
          id: episode.id,
          slug: episode.id.replace(/^\d{8}_\d{2}_/, ""),
          title: episode.title,
          topicBadge: episode.topicBadge,
          kind: episode.renderer === "moshimo" ? "moshimo" : "map",
          source: "gdrive-gemini",
          driveFileName: driveResult.sourceName,
          generatedAt: new Date().toISOString()
        });
        fs.writeFileSync(historyPath, JSON.stringify(history, null, 2), "utf8");

        const latestPath = path.join(STUDIO_ROOT, "build", "latest_episode.txt");
        fs.mkdirSync(path.dirname(latestPath), { recursive: true });
        fs.writeFileSync(latestPath, outEpisodePath, "utf8");

        console.log(`[Generate] Popped from Google Drive 台本キュー: ${outEpisodePath}`);
        console.log(`[Generate] Title: ${episode.title}`);
        return;
      }
    } catch (err) {
      console.warn(`[DriveQueue] Unavailable, falling back to local queue/AI: ${err.message}`);
    }
  }

  // Priority 1: Use pre-built verified episodes from episodes/queue/ matching targetKind
  const queueDir = path.join(STUDIO_ROOT, "episodes", "queue");
  if (!customTopic && fs.existsSync(queueDir)) {
    const queuedFiles = fs
      .readdirSync(queueDir)
      .filter((f) => f.endsWith(".json"))
      .sort((a, b) => a.localeCompare(b))
      .filter((f) => {
        if (targetKind === "auto") return true;
        try {
          const preview = JSON.parse(fs.readFileSync(path.join(queueDir, f), "utf8"));
          const isMoshimo = preview.renderer === "moshimo";
          return targetKind === "moshimo" ? isMoshimo : !isMoshimo;
        } catch {
          return false;
        }
      });

    if (queuedFiles.length > 0) {
      const nextFile = queuedFiles[0];
      const srcPath = path.join(queueDir, nextFile);
      const raw = JSON.parse(fs.readFileSync(srcPath, "utf8"));
      const slug = (raw.slug || nextFile.replace(/^\d+_/, "").replace(/\.json$/, ""))
        .toLowerCase()
        .replace(/[^a-z0-9_]+/g, "_");
      const freshId = `${nowJstStamp()}_${slug}`;
      raw.id = freshId;

      const genDir = path.join(STUDIO_ROOT, "episodes", "generated");
      fs.mkdirSync(genDir, { recursive: true });
      const outEpisodePath = path.join(genDir, `${freshId}.json`);
      fs.writeFileSync(outEpisodePath, JSON.stringify(raw, null, 2), "utf8");
      fs.unlinkSync(srcPath);

      history.episodes.push({
        id: freshId,
        slug,
        title: raw.title,
        topicBadge: raw.topicBadge,
        kind: raw.renderer === "moshimo" ? "moshimo" : "map",
        source: "queue",
        generatedAt: new Date().toISOString()
      });
      fs.writeFileSync(historyPath, JSON.stringify(history, null, 2), "utf8");

      const latestPath = path.join(STUDIO_ROOT, "build", "latest_episode.txt");
      fs.mkdirSync(path.dirname(latestPath), { recursive: true });
      fs.writeFileSync(latestPath, outEpisodePath, "utf8");

      console.log(`[Generate] Popped from queue (${queuedFiles.length - 1} ${targetKind} remaining): ${outEpisodePath}`);
      console.log(`[Generate] Title: ${raw.title}`);
      return;
    }
  }

  // Priority 2: Generate dynamically with FREE GitHub Models (built-in GITHUB_TOKEN) or Gemini API fallback
  const ghToken = process.env.GITHUB_TOKEN;
  const apiKey = process.env.GEMINI_API_KEY;
  if (!ghToken && !apiKey) {
    throw new Error("Queue is empty and neither GITHUB_TOKEN nor GEMINI_API_KEY is set.");
  }
  const ghModel = process.env.GITHUB_MODEL || "openai/gpt-4o";
  const geminiModel = process.env.GEMINI_MODEL || "gemini-2.5-flash";

  const pastTitles = history.episodes.map((e) => `- ${e.title} (${e.slug})`).join("\n") || "なし";
  const category = CATEGORIES[history.episodes.length % CATEGORIES.length];

  const isMoshimoTarget = targetKind === "moshimo";
  const prompt = isMoshimoTarget
    ? `あなたはYouTube Shortsで1,000万再生を狙う「中毒性MAX・3Dもしもシミュレーション（v3）」のディレクターです。
主人公 YOU（左前歩道 -8.8, 0.16, 9.2 に立つオレンジ服キャラ、吹き出し付き）と40人の住民・信号待ちの車が動く3D街〜宇宙・月空間（Three.js）上で、**冒頭クライマックス先出し → 巻き戻し → 段階インフレ（▶▶ 早送り＋VFX破壊/上昇トレイル）→ 地球・月スケール → シュールな1カットオチ＆判定カード** の40〜48秒ショート用JSONを1本生成してください。

【今回のテーマ指定】
${customTopic ? `指定テーマ: ${customTopic}` : "お題：もしも極端な物理変化が「◯秒ごと/◯回ごとに2倍」で起きたら（重力・暴風・気温・浸水・歩行速度のいずれかを使い、新しい切り口を1つ選定）"}

【すでに制作済みのネタ（絶対にかぶらせないこと）】
${pastTitles}

【厳守ルール（バズる「もしも系3D」の法則）】
1. simMode は次の6つから1つ選ぶ: "heat" | "gravity_drop" | "gravity_heavy" | "wind" | "flood" | "speed"
2. beats は必ず 7個：
   - b01: 結果の先出し（isTeaser: true）。終盤の異常事態や宇宙/破壊カットを動的に見せて、明朝体フック（topTitle）で引きつける。
   - b02: 巻き戻し＆日常の動機（leftMetric で「00:00」系をリセットし、heroBubble で共感できる出発点）。
   - b03〜b04: 3〜5秒ごとにカメラカット＆npcReaction（"look_up"|"hands_up"|"cover_ears"|"crouch_cover"|"flee"）を発火させる。
   - b05: 指数インフレ区間。fastForward: true で「▶▶ 早送り」を出し、metric.sub に「東京タワー超え」「新幹線なみ」など身近な例えを添える。
   - b06: 地球・月スケール（scale: "space", カメラy:140〜185, lookAt:[0,-25,0], spaceBadge: "月 38万km" など, vfx: "trail"）。
   - b07: 1カットのシュールな物理回収オチ＋endingCard（badge, score, scoreColor, comment）必須。「元に戻ってひと安心」禁止！
3. heroAction は毎ビート指定: "walk" | "look_up" | "jump_try" | "brace" | "cling_pole" | "run_flee" | "swim_roof" | "panic_flail" | "punchline"。
4. vfx は "none" | "crater" | "debris" | "trail" のいずれか。
5. カメラ pos は建物（±17〜50）に隠れないよう広場・道路上空（|x|,|z|<=14 または y>=18）に置く。
6. caption は2行以内・18文字以内、accent は "amber" | "red" | "cyan" | "emerald" | false のみ。

【出力JSONフォーマット】
{
  "renderer": "moshimo",
  "simMode": "gravity_drop",
  "slug": "english_snake_case_slug",
  "title": "もしも〇〇が△秒ごとに2倍になったら？ #もしも #3D #雑学",
  "topicBadge": "3Dもしも検証",
  "topTitle": [
    { "text": "もし ", "accent": false },
    { "text": "強調語", "accent": "amber" },
    { "text": " が\\n△秒ごとに2倍になったら？", "accent": false }
  ],
  "timerLabel": "経過時間",
  "tags": ["もしも", "3D", "雑学", "シミュレーション", "Shorts"],
  "beats": [
    {
      "text": "ナレーション文（25〜48文字・中学生でも一発でわかる言葉）",
      "caption": [{ "text": "大見出し", "accent": "amber" }],
      "subCaption": "短い補足（16文字以内）",
      "sectionLabel": "段階ラベル",
      "speedBadge": "▶▶ ×5",
      "isTeaser": false,
      "fastForward": false,
      "leftMetric": { "label": "バウンド", "text": "4回" },
      "spaceBadge": "",
      "vfx": "none",
      "npcReaction": "look_up",
      "scale": "street",
      "heroAction": "look_up",
      "heroBubble": "えっ…空が近い!?",
      "shake": 0.2,
      "intensity": 0.2,
      "metric": { "label": "最高到達点", "num": 16, "unit": "m", "decimals": 0, "color": "#fbbf24", "sub": "ビル5階相当" },
      "endingCard": null,
      "cameraStart": { "pos": [-2.5, 4.5, 16.5], "lookAt": [-8.5, 2.0, 9.0] },
      "cameraEnd": { "pos": [-1.5, 5.0, 17.5], "lookAt": [-8.5, 2.2, 9.0] }
    }
  ]
}`
    : `あなたはYouTube Shortsで高維持率を出す「地図×データ検証型」雑学ディレクターです。
本物の3D衛星地球儀（MapLibre GL JS）上でカメラ・実座標ピン・緯度線・ルートアーク・数値カードがナレーションの1文ごとに完全同期する45〜52秒の日本語ショート動画用JSONを1本生成してください。

【今回のテーマ指定】
${customTopic ? `指定テーマ: ${customTopic}` : `カテゴリ枠: ${category}\n※日本人の視聴者が「マジで！？地図で見るとわかりやすい！」と思わず最後まで見る、事実確認が確実な地理・世界データの雑学を1つ選んでください。`}

【すでに制作済みのネタ（絶対にかぶらせないこと）】
${pastTitles}

【厳守ルール（中学生でも1回でわかる中毒性フォーマット）】
1. 座標 [lng, lat] は必ず実在の正確な経度・緯度を使うこと（例: 東京 [139.69, 35.69], 札幌 [141.35, 43.06], ローマ [12.50, 41.90], NY [-74.01, 40.71]）。不確かな数値・都市伝説・誇張は禁止。
2. b01（最初の2秒）は挨拶や前置き禁止。直感を裏切る断言か二択クイズ（20〜35文字）でいきなり本題に入る。
3. 中学生でも1回でわかる簡単な言葉だけ使い、専門用語（大圏航路・偏西風・海洋性気候など）は使わないか直後に10文字以内で言い換える。
4. ビート数は必ず 7ビート。1ビート＝1つの事実のみ、セリフは25〜48文字の短い文にする。数字は「東京〜大阪の◯倍」「新幹線で◯時間」など身近な例えを添える。
5. 中盤（b04またはb05）に「でも本当にヤバいのはここから」「さらに意味がわからないのが…」のような引き（オープンループ）を入れる。
6. 最終ビート b07 は「世界って奥が深いですね」等の教科書的なまとめ禁止。冒頭の問いへのオチ・回収＋「あなたは知ってた？」などコメント誘導を一言入れる。
7. 1ビートごとに「話している場所・仕組み」とカメラ・ピン・線（latitudeLine / routeArc / windFlow）を完全一致させること。
8. caption は2行以内・合計20文字以内、強調語1〜2個だけ accent（"amber" / "cyan" / "emerald"）にし、ナレーションの要点と一致させる。改行 \\n を適切に入れる。
9. title は数字や意外性を入れた30文字以内＋ハッシュタグ（#雑学 #地理 等）。
10. metricCard は最大2〜3ビートで使用し、各項目 value は短く（12文字以内）。chart を使う場合は全7ビート中1ビートまで（bars の value は正の数値、statText は数値＋単位の短い表示）。

【出力JSONフォーマット（この構造に厳密準拠）】
{
  "slug": "english_snake_case_slug",
  "title": "YouTubeショート用タイトル #雑学 #地理",
  "topicBadge": "左上の短いバッジ(10文字以内)",
  "tags": ["雑学", "地理", "世界地図", "..."],
  "dataSources": [
    { "name": "出典名", "url": "https://...", "license": "公的オープンデータ", "attribution": "出典：〇〇" }
  ],
  "beats": [
    {
      "text": "ナレーション読み上げ文（自然な話し言葉・句読点付き）",
      "caption": [
        { "text": "短いフレーズ", "accent": false },
        { "text": "強調語", "accent": "amber" },
        { "text": "\\n2行目", "accent": "cyan" }
      ],
      "sectionLabel": "右上の小見出し(12文字以内)",
      "cameraStart": { "center": [139.69, 35.69], "zoom": 4.2, "pitch": 30, "bearing": 0 },
      "cameraEnd": { "center": [139.69, 35.69], "zoom": 5.4, "pitch": 38, "bearing": 8 },
      "latitudeLine": null,
      "windFlow": null,
      "routeArc": { "from": [139.69, 35.69], "to": [-74.01, 40.71], "color": "#38BDF8", "arcLiftDeg": 8, "label": "距離 約10,850km" },
      "pins": [
        { "id": "p1", "name": "都市名", "sub": "短い補足", "lng": 139.69, "lat": 35.69, "color": "#FF4D4F" }
      ],
      "metricCard": {
        "title": "カードのタイトル",
        "items": [
          { "label": "項目1", "value": "短い値", "color": "#FF4D4F" },
          { "label": "項目2", "value": "短い値", "color": "#38BDF8" }
        ]
      },
      "chart": null
    }
  ]
}`;

  const providers = [];
  if (ghToken) {
    providers.push({ name: `GitHub Models (${ghModel})`, fn: () => callGitHubModels(prompt, ghToken, ghModel) });
    if (ghModel !== "openai/gpt-4o-mini") {
      providers.push({ name: "GitHub Models (openai/gpt-4o-mini)", fn: () => callGitHubModels(prompt, ghToken, "openai/gpt-4o-mini") });
    }
  }
  if (apiKey) {
    providers.push({ name: `Gemini (${geminiModel})`, fn: () => callGemini(prompt, apiKey, geminiModel) });
  }

  let episode = null;
  let lastErr = null;
  for (const prov of providers) {
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        console.log(`[Generate] Calling ${prov.name} (${targetKind}), attempt ${attempt}/2...`);
        const raw = await prov.fn();
        episode = isMoshimoTarget
          ? validateAndNormalizeMoshimo(raw, `moshimo_${Date.now()}`)
          : validateAndNormalize(raw, `geo_${Date.now()}`);
        break;
      } catch (err) {
        lastErr = err;
        console.warn(`[Generate] ${prov.name} attempt ${attempt} failed: ${err.message}`);
      }
    }
    if (episode) break;
  }
  if (!episode) {
    throw new Error(`Failed to generate valid episode across all providers: ${lastErr?.message}`);
  }

  const genDir = path.join(STUDIO_ROOT, "episodes", "generated");
  fs.mkdirSync(genDir, { recursive: true });
  const outEpisodePath = path.join(genDir, `${episode.id}.json`);
  fs.writeFileSync(outEpisodePath, JSON.stringify(episode, null, 2), "utf8");

  history.episodes.push({
    id: episode.id,
    slug: episode.id.replace(/^\d{8}_\d{2}_/, ""),
    title: episode.title,
    topicBadge: episode.topicBadge,
    kind: episode.renderer === "moshimo" ? "moshimo" : "map",
    generatedAt: new Date().toISOString()
  });
  fs.writeFileSync(historyPath, JSON.stringify(history, null, 2), "utf8");

  // Write latest pointer for CI workflow
  const latestPath = path.join(STUDIO_ROOT, "build", "latest_episode.txt");
  fs.mkdirSync(path.dirname(latestPath), { recursive: true });
  fs.writeFileSync(latestPath, outEpisodePath, "utf8");

  console.log(`[Generate] Saved episode: ${outEpisodePath}`);
  console.log(`[Generate] Title: ${episode.title}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
