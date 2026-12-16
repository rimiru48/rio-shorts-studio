# 24時間完全自動化（PC電源OFF運用）セットアップ手順（初回5分）

既存の Google ドライブ `YouTubeKids_自動投稿 / 投稿待ち`（ID: `<YOUR_QUEUE_FOLDER_ID>`）と GAS `uploadNextVideo()` を**そのまま無改造で**使い続けます。

---

## 自動化の流れ（毎日 09:00 / 15:00 / 20:00 JST・1日3本を自動実行）
1. **GitHub Actions（無料クラウド）** が自動起動（PC電源OFFでOK）
2. **Gemini API**（`scripts/generate_episode.mjs`）が `episodes/history.json` と被らない地理・データ雑学の7ビート台本＆実座標JSONを生成
3. **MapLibre 3D地球儀 ＋ FFmpeg**（`scripts/build.mjs`）が `1080×1920` MP4（既存GASの50MB制限に収まるよう自動で45MB未満に最適化）とGAS用JSONを生成
4. **Google Drive アップローダー**（`scripts/upload_gdrive.mjs`）が `投稿待ち` フォルダへ `.mp4` → `.json` の順で直接保存
5. **既存の GAS `uploadNextVideo()`** が自動で YouTube 公開 → `投稿済み` へ移動

---

## 初回だけやる4ステップ（約5分）

### Step 1: GitHub リポジトリを作ってプッシュ
1. GitHub で新しいプライベートリポジトリを作成（例：`rio-shorts-studio`）
2. このフォルダ（`C:\Users\omiku\.gemini\antigravity\scratch\rio-hub\shorts-studio`）からプッシュ：
```powershell
cd C:\Users\omiku\.gemini\antigravity\scratch\rio-hub\shorts-studio
git remote add origin https://github.com/rimiru48/rio-shorts-studio.git
git push -u origin main
```

### Step 2: Gemini API キーを用意
- Google AI Studio（`https://aistudio.google.com/apikey`）で `your-email@gmail.com` の API キーを取得（無料枠 / 既存GCP `your-gcp-project` でOK）。

### Step 3: Google Drive OAuth2 のリフレッシュトークンを取得（1回だけ）
1. Google Cloud Console（既存プロジェクト `your-gcp-project`）で **Google Drive API** を有効化
2. **認証情報 ＞ 認証情報を作成 ＞ OAuth クライアント ID** → 種類「**デスクトップ アプリ**」を作成し、`クライアント ID` と `クライアント シークレット` を控える
   - ※OAuth同意画面の「テストユーザー」に `your-email@gmail.com` を追加しておく
   - ※注意：OAuth同意画面が「テスト」状態のままだとリフレッシュトークンが7日で切れるため、同意画面のステータスを「**本番環境に公開**」にしておくと無期限で止まらなくなります（個人利用なのでGoogle審査は不要・ログイン時に「詳細→移動」を押すだけ）。
3. PowerShell で付属の認証ヘルパーを1回実行：
```powershell
cd C:\Users\omiku\.gemini\antigravity\scratch\rio-hub\shorts-studio
$env:GDRIVE_CLIENT_ID = "取得したクライアントID"
$env:GDRIVE_CLIENT_SECRET = "取得したクライアントシークレット"
& "C:\Program Files\nodejs\node.exe" scripts/setup_gdrive_oauth.mjs
```
4. 表示されたURLをブラウザで開いて `your-email@gmail.com` で許可 → ターミナルに表示された `GDRIVE_REFRESH_TOKEN` をコピー。

### Step 4: GitHub Secrets に4つ登録してテスト実行
GitHub リポジトリの **Settings ＞ Secrets and variables ＞ Actions ＞ New repository secret** に以下4つを登録：
1. `GEMINI_API_KEY`
2. `GDRIVE_CLIENT_ID`
3. `GDRIVE_CLIENT_SECRET`
4. `GDRIVE_REFRESH_TOKEN`

登録後、GitHub の **Actions タブ ＞ Daily Synced Map Shorts -> Google Drive Queue ＞ Run workflow** を1回押せば即テストできます！（最初は `episode_file` を空欄・`skip_upload` をオフで押せば、新ネタ生成→レンダリング→`投稿待ち`保存まで一気に確認できます）
