# Rio Shorts Studio（地図×タイムコード完全同期 雑学ショート生成エンジン）

「文章（ナレーション）と映像が噛み合わない」問題を構造から解決するために作った、ローカル＆クラウド両対応の YouTube Shorts 生成パイプラインです。

## 仕組み
1. **音声先作り（`scripts/tts.mjs`）**
   - ローカルの VOICEVOX（`127.0.0.1:50021`）が起動していれば VOICEVOX、未起動なら Microsoft Edge Neural TTS（日本語2話者）でビートごとに音声を生成し、`ffprobe` でミリ秒単位の尺を計測。
   - `-14 LUFS` にラウドネス正規化した `narration.wav` と `audio_timeline.json` を出力。
2. **本物の衛星3D地球儀＋完全同期レンダリング（`renderer/index.html` + `scripts/build.mjs`）**
   - MapLibre GL JS v5（3D Globe）＋ **EOX Sentinel-2 Cloudless（CC BY 4.0）** 実衛星画像を使用。
   - 各ビートの開始〜終了秒に 1対1 でカメラ移動・緯度線アニメーション・シベリア寒気フロー矢印・実座標ピン・棒グラフ・字幕を同期してフレーム単位で描画し、FFmpeg で `1080×1920 / 30fps / H.264 / AAC 192k` の MP4 に書き出し。
3. **収益化＆著作権証跡（`output/*.json` + `output/license_log.jsonl`）**
   - 既存 GAS (`uploadNextVideo`) 用の投稿メタデータ JSON と、Content ID 反証用ライセンスログを自動出力。

## ローカル実行方法
```powershell
cd C:\Users\omiku\.gemini\antigravity\scratch\rio-hub\shorts-studio
node scripts/build.mjs episodes/sapporo-latitude.json
```

## PC電源OFFでの24時間自動化（GitHub Actions）
`.github/workflows/daily-shorts.yml` をそのまま GitHub リポジトリへプッシュすれば、毎日指定時刻にクラウド上で自動生成されます（Google Drive `投稿待ち` への自動アップロード連携も追加可能）。
