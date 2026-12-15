import fs from "node:fs";
import path from "node:path";

const DEFAULT_PENDING_FOLDER_ID = "1eZTzWHzJX8wAxNVJmv151A7NpfLllEaV"; // YouTubeKids_自動投稿 / 投稿待ち

async function getAccessToken() {
  const clientId = process.env.GDRIVE_CLIENT_ID;
  const clientSecret = process.env.GDRIVE_CLIENT_SECRET;
  const refreshToken = process.env.GDRIVE_REFRESH_TOKEN;

  if (!clientId || !clientSecret || !refreshToken) {
    throw new Error(
      "Missing Google Drive OAuth2 credentials. Set GDRIVE_CLIENT_ID, GDRIVE_CLIENT_SECRET, and GDRIVE_REFRESH_TOKEN."
    );
  }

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
    const text = await res.text();
    throw new Error(`OAuth2 token refresh failed (${res.status}): ${text}`);
  }
  const data = await res.json();
  if (!data.access_token) throw new Error("No access_token returned from Google OAuth2");
  return data.access_token;
}

async function uploadResumable(accessToken, localFilePath, folderId, mimeType) {
  const fileName = path.basename(localFilePath);
  const fileBuf = fs.readFileSync(localFilePath);

  // Step 1: Initiate resumable upload session
  const initRes = await fetch(
    "https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id,name,size",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json; charset=UTF-8",
        "X-Upload-Content-Type": mimeType,
        "X-Upload-Content-Length": String(fileBuf.length)
      },
      body: JSON.stringify({
        name: fileName,
        parents: [folderId]
      })
    }
  );

  if (!initRes.ok) {
    const errText = await initRes.text();
    throw new Error(`Drive upload init failed for ${fileName} (${initRes.status}): ${errText}`);
  }

  const uploadUrl = initRes.headers.get("location");
  if (!uploadUrl) throw new Error(`Missing resumable Location header for ${fileName}`);

  // Step 2: Upload bytes in 8MB chunks for reliability
  const CHUNK_SIZE = 8 * 1024 * 1024;
  let offset = 0;
  let finalResult = null;

  while (offset < fileBuf.length) {
    const end = Math.min(offset + CHUNK_SIZE, fileBuf.length);
    const chunk = fileBuf.subarray(offset, end);
    const putRes = await fetch(uploadUrl, {
      method: "PUT",
      headers: {
        "Content-Type": mimeType,
        "Content-Length": String(chunk.length),
        "Content-Range": `bytes ${offset}-${end - 1}/${fileBuf.length}`
      },
      body: chunk
    });

    if (putRes.status === 308) {
      offset = end;
      continue;
    }
    if (putRes.ok) {
      finalResult = await putRes.json();
      break;
    }
    const errText = await putRes.text();
    throw new Error(`Chunk upload failed (${putRes.status}) for ${fileName}: ${errText}`);
  }

  return finalResult;
}

async function main() {
  const basePathArg = process.argv[2];
  if (!basePathArg) {
    throw new Error("Usage: node scripts/upload_gdrive.mjs <path/to/output/baseName_without_ext>");
  }

  const stem = basePathArg.replace(/\.(mp4|json)$/i, "");
  const mp4Path = `${stem}.mp4`;
  const jsonPath = `${stem}.json`;

  if (!fs.existsSync(mp4Path)) throw new Error(`MP4 not found: ${mp4Path}`);
  if (!fs.existsSync(jsonPath)) throw new Error(`JSON not found: ${jsonPath}`);

  const folderId = process.env.GDRIVE_QUEUE_FOLDER_ID || DEFAULT_PENDING_FOLDER_ID;
  const accessToken = await getAccessToken();

  // IMPORTANT: Upload MP4 FIRST, then JSON SECOND so GAS uploadNextVideo() never sees an orphaned JSON!
  console.log(`[Drive] Uploading MP4 to 投稿待ち (${folderId}): ${path.basename(mp4Path)} (${(fs.statSync(mp4Path).size / 1048576).toFixed(2)} MB)`);
  const mp4Info = await uploadResumable(accessToken, mp4Path, folderId, "video/mp4");
  console.log(`[Drive] MP4 uploaded: id=${mp4Info.id} name=${mp4Info.name}`);

  console.log(`[Drive] Uploading JSON to 投稿待ち (${folderId}): ${path.basename(jsonPath)}`);
  const jsonInfo = await uploadResumable(accessToken, jsonPath, folderId, "application/json");
  console.log(`[Drive] JSON uploaded: id=${jsonInfo.id} name=${jsonInfo.name}`);

  console.log("[Drive] Queue handoff complete! Existing GAS uploadNextVideo() will publish automatically.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
