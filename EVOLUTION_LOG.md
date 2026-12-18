# EVOLUTION_LOG — 地図雑学ショート自動化パイプライン進化ログ

## 2026-12-19
### 参照トレンド・分析
- **Google Drive トレンドログ（`YouTubeKids_自動投稿/トレンドログ/20261216_trend.md`）** および **Web検索（2025〜2026 YouTube Shorts / Instagram Reels 地理・雑学バズ型）** を統合分析：
  - **冒頭2秒フック：** 挨拶・前置きゼロで「常識否定・基準逆転」「極端なギャップ数値（例：14.3km / 24時間差 / 95%集中）」「1〜2秒内のズームイン」でスクロールを止める。
  - **テンポ＆構成：** 35〜52秒・7ビート構成で3〜4秒ごとにカメラ・視覚要素を切り替え、中盤（b04〜b05）にオープンループ（「でも本当にヤバいのは…」）、最終ビートで冒頭の問いを回収＋コメント誘導を行う。
  - **視認性＆UIセーフゾーン：** 下部・右端の Shorts/Reels UI 回避、高コントラスト強調語（Amber / Cyan / Emerald）、1ビート1比較の明快なカード／グラフ表示。

### 実装した改善（`renderer/index.html`）
1. **ピン＆ラインラベル完全非重なりエンジン（`placeNonOverlappingBox` / `drawLeaderStem`）＋ 動的光点トラッキング：**
   - 複数ピン（ジブラルタル海峡・米露ダイオミードなど至近距離を含む）や `routeArc` / `latitudeLine` / `windFlow` ラベル、さらに `#data-panel` / `#caption-wrap` / `#top-bar` との衝突を論理座標（1080×1920）で自動回避し、リーダー線で正確に位置を指し示すように改善（**ピン重なりゼロ**）。
   - `routeArc` 上を移動する発光パルスドットと、主ピンのフォーカスハローを追加し、動画ビットレート（GAS 45MB制限）を増やさずに視線誘導を強化。
2. **字幕キネティック・ポップ＆比較カード（`metricCard` / `chart`）視認性向上：**
   - 字幕ポップイン時に微細なスケール演出（`0.93 -> 1.0`）と強調色（Amber / Cyan / Emerald）のグローを追加。
   - `.glass-card` に上部アクセントライン・`DATA`/`COMPARE` タグ・棒グラフ最大値ハイライト＆先端グローを追加。あわせて `chart.bars` で `value` 使用時の非雪テーマ表示フォールバックを修正（`body.ci-fast` 下での `backdrop-filter` 無効化・GAS 45MB制限を厳守）。

### キュー補充（`episodes/queue/`：6本追加、計9本）
`episodes/history.json`・既存キュー・Drive `台本済み` と重複しない、事実・実座標検証済みの7ビート地図雑学JSONを6本補充：
- `017_alaska_west_and_east_usa.json` — アメリカの最北・最西・さらに「最東端」もアラスカ州（東経179°46′セミソポクノイ島）
- `018_spain_morocco_14km_africa.json` — ヨーロッパとアフリカは最短約14.3km（ジブラルタル海峡・水深とプレート境界）
- `019_africa_true_size_comparison.json` — アフリカ大陸（3,037万km²）は中国＋アメリカ＋インド＋日本を入れても豪州1個分余る
- `020_double_landlocked_countries.json` — 世界に2つだけの二重内陸国（リヒテンシュタイン・ウズベキスタン）とカスピ海の罠
- `021_egypt_nile_95_percent.json` — エジプト人口の約95%が国土の約5%（ナイル川沿い）に集中する理由
- `022_kiribati_earliest_day_hawaii.json` — ハワイとほぼ同経度なのに丸1日（24時間）進んでいるキリバス・クリスマス島（UTC+14）

### 検証
- `node --check` による `scripts/*.mjs` および `renderer/index.html` インラインスクリプトの構文検証、`episodes/queue/*.json` のJSON整合性・重複チェックを実施。
