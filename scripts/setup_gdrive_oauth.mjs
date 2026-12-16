import http from "node:http";

const PORT = 43821;
const REDIRECT_URI = `http://127.0.0.1:${PORT}/callback`;
const SCOPE = "https://www.googleapis.com/auth/drive.file https://www.googleapis.com/auth/drive";

let pendingClientId = process.env.GDRIVE_CLIENT_ID || "";
let pendingClientSecret = process.env.GDRIVE_CLIENT_SECRET || "";

function renderPage(title, bodyHtml) {
  return `<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title}</title>
  <style>
    body { font-family: "Yu Gothic UI", "Meiryo", sans-serif; background: #0f172a; color: #f8fafc; margin: 0; padding: 40px 20px; display: flex; justify-content: center; }
    .card { width: 100%; max-width: 640px; background: #1e293b; border: 1px solid #334155; border-radius: 16px; padding: 28px 32px; box-shadow: 0 20px 50px rgba(0,0,0,0.4); }
    h1 { font-size: 22px; margin: 0 0 10px; }
    p { color: #cbd5e1; font-size: 14px; line-height: 1.6; }
    label { display: block; font-size: 13px; font-weight: 700; margin: 16px 0 6px; color: #e2e8f0; }
    input { width: 100%; box-sizing: border-box; padding: 12px 14px; border-radius: 10px; border: 1px solid #475569; background: #0f172a; color: #fff; font-size: 14px; }
    button { margin-top: 20px; width: 100%; padding: 14px; border: none; border-radius: 10px; background: #2563eb; color: #fff; font-size: 15px; font-weight: 700; cursor: pointer; }
    button:hover { background: #1d4ed8; }
    .token-box { background: #020617; border: 1px solid #22c55e; border-radius: 10px; padding: 14px; word-break: break-all; font-family: Consolas, monospace; font-size: 14px; color: #86efac; margin: 14px 0; }
    .copy-btn { background: #16a34a; margin-top: 8px; }
    .copy-btn:hover { background: #15803d; }
    .err { background: #450a0a; border: 1px solid #ef4444; padding: 14px; border-radius: 10px; color: #fecaca; white-space: pre-wrap; font-size: 13px; }
  </style>
</head>
<body>
  <div class="card">${bodyHtml}</div>
</body>
</html>`;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://127.0.0.1:${PORT}`);

  if (req.method === "GET" && url.pathname === "/") {
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(
      renderPage(
        "Google Drive 認証ヘルパー",
        `<h1>Google Drive リフレッシュトークン取得</h1>
         <p>Step 3-C で作成した <strong>クライアント ID</strong> と <strong>クライアント シークレット</strong> を貼り付けてボタンを押してください（このPC内だけで完結します）。</p>
         <form method="POST" action="/start">
           <label>クライアント ID（...apps.googleusercontent.com）</label>
           <input name="clientId" required placeholder="xxxx.apps.googleusercontent.com" value="${pendingClientId}" />
           <label>クライアント シークレット（GOCSPX-...）</label>
           <input name="clientSecret" required placeholder="GOCSPX-..." value="${pendingClientSecret}" />
           <button type="submit">Googleアカウントで認証する →</button>
         </form>`
      )
    );
    return;
  }

  if (req.method === "POST" && url.pathname === "/start") {
    let body = "";
    for await (const chunk of req) body += chunk;
    const params = new URLSearchParams(body);
    pendingClientId = (params.get("clientId") || "").trim();
    pendingClientSecret = (params.get("clientSecret") || "").trim();

    const authUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
    authUrl.searchParams.set("client_id", pendingClientId);
    authUrl.searchParams.set("redirect_uri", REDIRECT_URI);
    authUrl.searchParams.set("response_type", "code");
    authUrl.searchParams.set("scope", SCOPE);
    authUrl.searchParams.set("access_type", "offline");
    authUrl.searchParams.set("prompt", "consent");

    res.writeHead(302, { Location: authUrl.toString() });
    res.end();
    return;
  }

  if (req.method === "GET" && url.pathname === "/callback") {
    const code = url.searchParams.get("code");
    const err = url.searchParams.get("error");
    if (err || !code) {
      res.writeHead(400, { "Content-Type": "text/html; charset=utf-8" });
      res.end(renderPage("認証エラー", `<h1>認証エラー</h1><div class="err">${err || "code が見つかりません"}</div>`));
      return;
    }

    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: pendingClientId,
        client_secret: pendingClientSecret,
        redirect_uri: REDIRECT_URI,
        grant_type: "authorization_code"
      })
    });

    const data = await tokenRes.json();
    if (!data.refresh_token) {
      res.writeHead(500, { "Content-Type": "text/html; charset=utf-8" });
      res.end(
        renderPage(
          "トークン取得エラー",
          `<h1>refresh_token が取得できませんでした</h1><div class="err">${JSON.stringify(data, null, 2)}</div>`
        )
      );
      return;
    }

    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(
      renderPage(
        "取得完了！",
        `<h1>取得成功！</h1>
         <p>下の文字列をコピーして、GitHub Secrets に名前 <strong>GDRIVE_REFRESH_TOKEN</strong> で登録してください。</p>
         <div class="token-box" id="tok">${data.refresh_token}</div>
         <button class="copy-btn" onclick="navigator.clipboard.writeText(document.getElementById('tok').textContent); this.textContent='コピーしました！';">トークンをコピー</button>
         <p style="margin-top:16px;">登録ページ：<a href="https://github.com/rimiru48/rio-shorts-studio/settings/secrets/actions" target="_blank" style="color:#60a5fa;">GitHub Secrets を開く</a></p>`
      )
    );
    console.log("[OAuth] refresh_token issued successfully! Closing server in 60s...");
    setTimeout(() => process.exit(0), 60000);
    return;
  }

  res.writeHead(404);
  res.end("Not found");
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`OAuth helper running at http://127.0.0.1:${PORT}/`);
});
