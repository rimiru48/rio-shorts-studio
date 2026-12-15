import http from "node:http";

/**
 * 1回だけ実行して GDRIVE_REFRESH_TOKEN を取得するローカルヘルパー。
 * 使い方:
 *   $env:GDRIVE_CLIENT_ID="xxx.apps.googleusercontent.com"
 *   $env:GDRIVE_CLIENT_SECRET="GOCSPX-xxx"
 *   node scripts/setup_gdrive_oauth.mjs
 */

const PORT = 43821;
const REDIRECT_URI = `http://127.0.0.1:${PORT}/callback`;
const SCOPE = "https://www.googleapis.com/auth/drive.file https://www.googleapis.com/auth/drive";

async function main() {
  const clientId = process.env.GDRIVE_CLIENT_ID;
  const clientSecret = process.env.GDRIVE_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    console.error("エラー: 環境変数 GDRIVE_CLIENT_ID と GDRIVE_CLIENT_SECRET を先に設定してください。");
    process.exit(1);
  }

  const authUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  authUrl.searchParams.set("client_id", clientId);
  authUrl.searchParams.set("redirect_uri", REDIRECT_URI);
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("scope", SCOPE);
  authUrl.searchParams.set("access_type", "offline");
  authUrl.searchParams.set("prompt", "consent");

  console.log("\n=== Google Drive OAuth2 初回認証 ===");
  console.log("1. 下のURLをブラウザで開き、rioota48@gmail.com でログイン・許可してください：\n");
  console.log(authUrl.toString());
  console.log("\n2. 許可すると自動でこの画面に GDRIVE_REFRESH_TOKEN が表示されます...\n");

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, `http://127.0.0.1:${PORT}`);
    if (url.pathname !== "/callback") {
      res.writeHead(404);
      res.end("Not found");
      return;
    }

    const code = url.searchParams.get("code");
    if (!code) {
      res.writeHead(400);
      res.end("Missing code parameter");
      return;
    }

    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: REDIRECT_URI,
        grant_type: "authorization_code"
      })
    });

    const data = await tokenRes.json();
    if (!data.refresh_token) {
      res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("refresh_token が取得できませんでした:\n" + JSON.stringify(data, null, 2));
      console.error("Token response:", data);
      server.close();
      return;
    }

    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end("<h2>認証成功！このタブを閉じて、ターミナルに表示された GDRIVE_REFRESH_TOKEN をコピーしてください。</h2>");
    console.log("========================================");
    console.log("GDRIVE_REFRESH_TOKEN=");
    console.log(data.refresh_token);
    console.log("========================================\n");
    console.log("この値を GitHub リポジトリの Settings > Secrets and variables > Actions に登録すれば完了です！");
    server.close();
  });

  server.listen(PORT, "127.0.0.1");
}

main();
