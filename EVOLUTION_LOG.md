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

## 2026-12-23
### 参照トレンド・分析
- **Google Drive トレンドログ（`YouTubeKids_自動投稿/トレンドログ/20261216_trend.md`）** および **Web検索（2026年 YouTube Shorts / Instagram Reels 地理・雑学バズ型）** を再確認：
  - **冒頭1〜3秒「認知のズレ」フック：** 常識逆転・身近な尺度換算（山手線・東京ディズニーランド・東京〜品川等）＋即ズームインがスクロール停止に有効。
  - **無音視聴・テンポ維持：** 3〜5秒ごとの視角・情報変化、進行度が見えるセグメントバー、VS対比カード、文節ごとの強調ハイライトが離脱防止・再視聴に効く。

### 実装した改善（`renderer/index.html`）
1. **ビート分割プログレスバー（`#progress-segments`）＋ VS対比カード（`metricCard`）：**
   - 単一バーをビート数に応じた分割セグメントバーへ刷新し、現在の節と残りのテンポを直感的に視認できるように改善。
   - 2項目比較の `metricCard` に中央 `VS` バッジと左右スタッガード入場（高さを増やさずセーフゾーンを維持）を追加。
2. **プログレッシブ字幕ハイライト（レイアウトシフトなし）：**
   - 各ビートの `caption` セグメント文字数比率に応じて `beatProgress`（`0..0.78`）を割り当て、未読部分を `opacity: 0.62`、発話到達部分を `1.0`＋強調色ブライトネス強調へ滑らかに遷移（`inline-block` を使わず日本語改行位置を維持）。
   - ピン＆ラインラベルの完全非重なりエンジン（`placeNonOverlappingBox` / `drawLeaderStem`）および `body.ci-fast` / GAS 45MB 制限を厳守。

### キュー補充（`episodes/queue/`：6本補充、計6本）
`git pull --rebase origin main` 時点でキュー残数が 0本（10本未満）だったため、`episodes/history.json` と重複しない事実・実座標検証済みの7ビート地図雑学JSONを6本補充：
- `027_netherlands_france_border_caribbean.json` — フランスとオランダはカリブ海のセント・マーチン島（16km国境）で陸続きのお隣さん
- `028_chile_extreme_length_width.json` — チリは南北約4,270kmなのに平均幅177km（最狭約90km）の縦横比24:1国家
- `029_kinshasa_brazzaville_closest_capitals.json` — 川を挟んで約2〜4kmの首都キンシャサとブラザビル（水深200m超のコンゴ川に橋がない理由）
- `030_eurasia_pole_of_inaccessibility.json` — 海から地球で一番遠い陸地「ユーラシア到達不能極」（新疆・約2,645km）
- `031_pheasant_island_changes_country.json` — 半年ごとにスペイン領とフランス領が交代するフェザント島（1659年ピレネー条約）
- `032_vatican_smaller_than_disneyland.json` — 東京ディズニーランド（約0.51km²）より小さい独立国家バチカン市国（約0.44km²・国境3.2km）

### 検証
- `node --check` による `scripts/*.mjs` および `renderer/index.html` インラインスクリプトの構文検証、`episodes/queue/*.json` 全6本のJSON整合性・7ビート・チャート上限・`history.json` 重複チェックを実施。
