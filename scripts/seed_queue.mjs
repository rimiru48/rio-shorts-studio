import fs from "node:fs";
import path from "node:path";

const STUDIO_ROOT = path.resolve(
  path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")),
  ".."
);

const BASE_TTS = {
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
};

const BASE_LICENSES = [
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
  }
];

function makeEpisode(ep) {
  return {
    slug: ep.slug,
    title: ep.title,
    topicBadge: ep.topicBadge,
    tags: ep.tags,
    tts: BASE_TTS,
    video: { width: 1080, height: 1920, fps: 30 },
    licenses: [...BASE_LICENSES, ...(ep.extraLicenses || [])],
    beats: ep.beats.map((b, i) => ({
      id: `b${String(i + 1).padStart(2, "0")}`,
      speaker: i % 2 === 0 ? "host" : "partner",
      projection: "globe",
      latitudeLine: null,
      windFlow: null,
      routeArc: null,
      metricCard: null,
      chart: null,
      pins: [],
      ...b
    }))
  };
}

const EPISODES = [
  // 001: Sapporo latitude (polished)
  {
    file: "001_sapporo_latitude.json",
    data: makeEpisode({
      slug: "sapporo_latitude",
      title: "実は『札幌』、ローマやニューヨークとほぼ同じ緯度なのに雪が5m降る理由 #雑学 #地理 #札幌",
      topicBadge: "地理パラドックス検証",
      tags: ["雑学", "地理", "札幌", "世界地図", "科学", "Shorts"],
      extraLicenses: [
        { asset: "気象庁 平年値(1991-2020)", url: "https://www.data.jma.go.jp/", license: "政府標準利用規約", attribution: "出典：気象庁 平年値（1991-2020）" }
      ],
      beats: [
        {
          text: "実は日本の札幌って、イタリアのローマやニューヨークとほぼ同じ緯度だって知ってましたか？",
          caption: [{ text: "実は", accent: false }, { text: "札幌", accent: "amber" }, { text: "は", accent: false }, { text: "ローマ・NY", accent: "cyan" }, { text: "と\nほぼ同じ緯度！？", accent: false }],
          sectionLabel: "世界の緯度トリック",
          cameraStart: { center: [141.35, 43.06], zoom: 5.2, pitch: 35, bearing: -8 },
          cameraEnd: { center: [141.35, 43.06], zoom: 6.4, pitch: 42, bearing: 4 },
          latitudeLine: { lat: 43.06, startLng: 141.35, endLng: 125.0, label: "北緯 43.1°" },
          pins: [{ id: "sapporo", name: "札幌", sub: "北緯 43.1°", lng: 141.35, lat: 43.06, color: "#FF4D4F" }]
        },
        {
          text: "えっ、札幌は北緯43度。地球儀のまま真西へ線を伸ばしていくと、なんとイタリアのローマを通過します。",
          caption: [{ text: "北緯43°", accent: "amber" }, { text: "を真西へ伸ばすと\n", accent: false }, { text: "ローマ（北緯41.9°）", accent: "cyan" }, { text: "を通過！", accent: false }],
          sectionLabel: "地球儀で真西へ追跡",
          cameraStart: { center: [120.0, 43.0], zoom: 2.4, pitch: 18, bearing: 0 },
          cameraEnd: { center: [12.50, 41.90], zoom: 4.5, pitch: 30, bearing: 0 },
          latitudeLine: { lat: 42.5, startLng: 141.35, endLng: 12.50, label: "ほぼ同緯度ライン（42〜43°N）" },
          pins: [
            { id: "sapporo", name: "札幌", sub: "43.1°N", lng: 141.35, lat: 43.06, color: "#FF4D4F" },
            { id: "rome", name: "ローマ", sub: "北緯 41.9°", lng: 12.50, lat: 41.90, color: "#38BDF8" }
          ],
          metricCard: { title: "緯度の差はわずか 1.2°", items: [{ label: "札幌", value: "北緯 43.1°", color: "#FF4D4F" }, { label: "ローマ", value: "北緯 41.9°", color: "#38BDF8" }] }
        },
        {
          text: "さらに大西洋を越えて西へ進むと、アメリカのニューヨークともたった2度ちょっとしか変わりません。",
          caption: [{ text: "さらに西へ進むと\n", accent: false }, { text: "ニューヨーク（40.7°N）", accent: "emerald" }, { text: "とも\nほぼ同じ高さ！", accent: false }],
          sectionLabel: "大西洋を越えてNYへ",
          cameraStart: { center: [-20.0, 41.5], zoom: 2.3, pitch: 15, bearing: 0 },
          cameraEnd: { center: [-74.01, 40.71], zoom: 4.6, pitch: 32, bearing: -5 },
          latitudeLine: { lat: 41.9, startLng: 12.50, endLng: -74.01, label: "大西洋を横断 → NY 40.7°N" },
          pins: [
            { id: "rome", name: "ローマ", sub: "41.9°N", lng: 12.50, lat: 41.90, color: "#38BDF8" },
            { id: "ny", name: "ニューヨーク", sub: "北緯 40.7°", lng: -74.01, lat: 40.71, color: "#34D399" }
          ],
          metricCard: { title: "3都市はすべて「北緯40〜43°帯」", items: [{ label: "札幌", value: "43.1°N", color: "#FF4D4F" }, { label: "ローマ", value: "41.9°N", color: "#38BDF8" }, { label: "NY", value: "40.7°N", color: "#34D399" }] }
        },
        {
          text: "なのに冬の気候はまるで別世界。ローマの1月は平均プラス7.5度で雪はほぼゼロなのに、札幌はマイナス3.2度で年間およそ4.8メートルも降ります。",
          caption: [{ text: "同じ緯度なのに別世界！\nローマ", accent: false }, { text: "雪ほぼ0cm", accent: "cyan" }, { text: " vs 札幌", accent: false }, { text: "年間479cm", accent: "amber" }],
          sectionLabel: "1月平均気温 & 年間降雪量",
          cameraStart: { center: [60.0, 42.0], zoom: 1.65, pitch: 10, bearing: 0 },
          cameraEnd: { center: [135.0, 43.0], zoom: 2.4, pitch: 20, bearing: 0 },
          latitudeLine: { lat: 42.5, startLng: -74.01, endLng: 141.35, label: "北緯40〜43°" },
          pins: [
            { id: "sapporo", name: "札幌", sub: "-3.2℃ / 479cm", lng: 141.35, lat: 43.06, color: "#FF4D4F" },
            { id: "rome", name: "ローマ", sub: "+7.5℃ / ≈0cm", lng: 12.50, lat: 41.90, color: "#38BDF8" }
          ],
          chart: {
            title: "年間降雪量 & 1月平均気温の比較",
            subtitle: "ほぼ同じ緯度なのに札幌だけ桁違いの豪雪",
            bars: [
              { city: "札幌 (43.1°N)", value: 479, statText: "雪 479cm ／ 1月 -3.2℃", color: "#FF4D4F" },
              { city: "NY (40.7°N)", value: 76, statText: "雪 76cm ／ 1月 +0.6℃", color: "#34D399" },
              { city: "ローマ (41.9°N)", value: 2, statText: "雪 ほぼ0cm ／ 1月 +7.5℃", color: "#38BDF8" }
            ]
          }
        },
        {
          text: "なぜ札幌だけこんなに雪が降るのか？鍵はシベリアからの極寒の風と、暖かい日本海の組み合わせです。",
          caption: [{ text: "原因は", accent: false }, { text: "シベリアの極寒風", accent: "cyan" }, { text: " × ", accent: false }, { text: "暖かい日本海", accent: "amber" }, { text: "の直撃！", accent: false }],
          sectionLabel: "豪雪メカニズムを地図で見る",
          cameraStart: { center: [132.0, 46.5], zoom: 3.5, pitch: 36, bearing: 8 },
          cameraEnd: { center: [137.5, 43.5], zoom: 4.7, pitch: 46, bearing: 14 },
          pins: [
            { id: "siberia", name: "シベリア寒気", sub: "-20℃以下の乾燥寒気", lng: 124.0, lat: 51.0, color: "#60A5FA" },
            { id: "seaofjapan", name: "暖かい日本海", sub: "対馬暖流で大量蒸発", lng: 135.5, lat: 41.2, color: "#F59E0B" },
            { id: "sapporo", name: "札幌へ直撃", sub: "雪雲が次々発達", lng: 141.35, lat: 43.06, color: "#FF4D4F" }
          ],
          windFlow: { from: [123.5, 51.5], via: [135.5, 43.5], to: [141.35, 43.06], label: "極寒の北西季節風 → 水蒸気を吸収 → 豪雪" }
        },
        {
          text: "乾いた寒気が暖かい日本海の上で大量の水蒸気を吸い上げ、そのまま北海道の山にぶつかってドカ雪になるんです。",
          caption: [{ text: "日本海で", accent: false }, { text: "大量の水蒸気", accent: "amber" }, { text: "を吸い上げ\n北海道の山にぶつかり", accent: false }, { text: "ドカ雪に！", accent: "cyan" }],
          sectionLabel: "地形×海流の雪製造マシン",
          cameraStart: { center: [137.5, 43.5], zoom: 4.7, pitch: 46, bearing: 14 },
          cameraEnd: { center: [141.35, 43.06], zoom: 6.8, pitch: 52, bearing: 22 },
          pins: [
            { id: "seaofjapan", name: "水蒸気チャージ", sub: "筋状の雪雲が発生", lng: 138.2, lat: 43.1, color: "#F59E0B" },
            { id: "sapporo", name: "札幌（人口197万人）", sub: "世界屈指の豪雪大都市", lng: 141.35, lat: 43.06, color: "#FF4D4F" }
          ],
          metricCard: { title: "雪が生まれる3ステップ", items: [{ label: "① 寒気", value: "シベリア南下", color: "#60A5FA" }, { label: "② 蒸発", value: "日本海で補給", color: "#F59E0B" }, { label: "③ 降雪", value: "山脈で一気に雪", color: "#FF4D4F" }] },
          windFlow: { from: [130.0, 47.0], via: [138.0, 43.4], to: [141.35, 43.06], label: "雪雲の連続供給" }
        },
        {
          text: "人口200万人近い大都市でこれだけ雪が降る場所は世界でも超レア。日本の冬の地形が生んだ奇跡なんですね。",
          caption: [{ text: "人口約200万人×雪5mは\n", accent: false }, { text: "世界でも超レア！", accent: "amber" }, { text: "\nあなたは知ってた？", accent: "cyan" }],
          sectionLabel: "まとめ",
          cameraStart: { center: [141.35, 43.06], zoom: 6.8, pitch: 52, bearing: 22 },
          cameraEnd: { center: [139.0, 40.0], zoom: 3.8, pitch: 25, bearing: 0 },
          latitudeLine: { lat: 43.06, startLng: 120.0, endLng: 155.0, label: "北緯 43.1° 札幌" },
          pins: [{ id: "sapporo", name: "札幌", sub: "世界屈指の豪雪大都市", lng: 141.35, lat: 43.06, color: "#FF4D4F" }],
          metricCard: { title: "今日のまとめ", items: [{ label: "緯度", value: "ローマ・NYと同帯", color: "#38BDF8" }, { label: "秘密", value: "寒気×暖かい日本海", color: "#F59E0B" }] }
        }
      ]
    })
  },

  // 002: France's longest land border is with Brazil!
  {
    file: "002_france_longest_border_brazil.json",
    data: makeEpisode({
      slug: "france_longest_border_brazil",
      title: "実はフランスの最長国境は『ブラジル』！？地図で見ると衝撃の事実 #雑学 #地理 #世界地図",
      topicBadge: "国境ミステリー検証",
      tags: ["雑学", "地理", "世界地図", "フランス", "ブラジル", "Shorts"],
      beats: [
        {
          text: "クイズです。フランスが一番長く陸地で国境を接している国、どこだと思いますか？",
          caption: [{ text: "フランスの", accent: false }, { text: "最長国境", accent: "amber" }, { text: "は\nスペイン？ドイツ？\n", accent: false }, { text: "実はまさかのあの国！", accent: "cyan" }],
          sectionLabel: "世界地図クイズ",
          cameraStart: { center: [2.35, 46.6], zoom: 4.5, pitch: 30, bearing: 0 },
          cameraEnd: { center: [2.35, 46.6], zoom: 5.3, pitch: 38, bearing: 8 },
          pins: [
            { id: "paris", name: "フランス本土", sub: "ヨーロッパ西端", lng: 2.35, lat: 48.86, color: "#38BDF8" },
            { id: "spain", name: "スペイン国境", sub: "約623km", lng: -0.5, lat: 42.7, color: "#F59E0B" }
          ]
        },
        {
          text: "スペインでもドイツでもありません。正解はなんと、南アメリカのブラジルなんです！",
          caption: [{ text: "正解はなんと\n南米の", accent: false }, { text: "ブラジル！", accent: "emerald" }, { text: "\n大西洋の反対側！？", accent: "amber" }],
          sectionLabel: "大西洋を越えて南米へ",
          cameraStart: { center: [-15.0, 32.0], zoom: 2.2, pitch: 18, bearing: 0 },
          cameraEnd: { center: [-52.33, 4.94], zoom: 4.4, pitch: 32, bearing: -6 },
          routeArc: { from: [2.35, 48.86], to: [-52.33, 4.94], color: "#38BDF8", arcLiftDeg: 10, label: "パリから約7,100kmの海外県" },
          pins: [
            { id: "guiana", name: "フランス領ギアナ", sub: "正式なフランス領土", lng: -53.1, lat: 4.0, color: "#38BDF8" },
            { id: "brazil", name: "ブラジル", sub: "最長国境 730km", lng: -51.5, lat: 1.5, color: "#34D399" }
          ]
        },
        {
          text: "南米の北東にあるフランス領ギアナは、植民地ではなくパリとまったく同じ『フランスの正式な県』扱いなんです。",
          caption: [{ text: "フランス領ギアナは\n", accent: false }, { text: "正式なフランス本土扱い", accent: "cyan" }, { text: "\n通貨もユーロ！", accent: "amber" }],
          sectionLabel: "南米にあるEU＆ユーロ圏",
          cameraStart: { center: [-53.1, 4.0], zoom: 4.6, pitch: 35, bearing: -6 },
          cameraEnd: { center: [-52.8, 3.6], zoom: 6.2, pitch: 45, bearing: 6 },
          pins: [
            { id: "cayenne", name: "カイエンヌ", sub: "ギアナの県庁所在地", lng: -52.33, lat: 4.94, color: "#38BDF8" },
            { id: "oyapock", name: "ブラジル国境", sub: "オヤポック川 730km", lng: -51.8, lat: 3.8, color: "#34D399" }
          ],
          metricCard: { title: "フランス領ギアナの驚きの事実", items: [{ label: "通貨", value: "ユーロ (€)", color: "#38BDF8" }, { label: "所属", value: "EU加盟領域", color: "#34D399" }] }
        },
        {
          text: "国境の長さを比べると一目瞭然。スペインは623キロ、ベルギーは620キロなのに対し、ブラジルは730キロで堂々の1位です。",
          caption: [{ text: "ブラジル国境が", accent: false }, { text: "730kmで1位！", accent: "emerald" }, { text: "\nスペインより100km以上長い", accent: "amber" }],
          sectionLabel: "フランス国境ランキング",
          cameraStart: { center: [-30.0, 22.0], zoom: 1.9, pitch: 12, bearing: 0 },
          cameraEnd: { center: [-25.0, 26.0], zoom: 2.1, pitch: 16, bearing: 0 },
          routeArc: { from: [2.35, 48.86], to: [-52.33, 4.94], color: "#34D399", arcLiftDeg: 8, label: "" },
          chart: {
            title: "フランスの陸地国境ランキング",
            subtitle: "ヨーロッパの隣国を抑えて南米ブラジルが1位",
            bars: [
              { city: "1位 ブラジル（南米）", value: 730, statText: "730 km", color: "#34D399" },
              { city: "2位 スペイン", value: 623, statText: "623 km", color: "#F59E0B" },
              { city: "3位 ベルギー", value: 620, statText: "620 km", color: "#38BDF8" }
            ]
          }
        },
        {
          text: "しかもここにはヨーロッパ宇宙機関のロケット発射場、ギアナ宇宙センターがあります。",
          caption: [{ text: "実はここ、欧州の\n", accent: false }, { text: "ロケット発射基地！", accent: "amber" }, { text: "\n赤道近くで打ち上げ有利", accent: "cyan" }],
          sectionLabel: "赤道直下の宇宙港",
          cameraStart: { center: [-52.77, 5.23], zoom: 6.2, pitch: 44, bearing: 0 },
          cameraEnd: { center: [-52.77, 5.23], zoom: 7.4, pitch: 50, bearing: 15 },
          latitudeLine: { lat: 5.23, startLng: -62.0, endLng: -44.0, label: "北緯 5.2° 赤道すぐそば" },
          pins: [{ id: "kourou", name: "ギアナ宇宙センター", sub: "アリアンロケット発射場", lng: -52.77, lat: 5.23, color: "#FF4D4F" }]
        },
        {
          text: "赤道に近いほど地球の自転スピードを借りられるため、フランスにとって超重要な宇宙の拠点になっているんです。",
          caption: [{ text: "地球の", accent: false }, { text: "自転スピード", accent: "amber" }, { text: "を活かせる\nヨーロッパ最強の", accent: false }, { text: "宇宙拠点！", accent: "cyan" }],
          sectionLabel: "なぜ赤道が有利？",
          cameraStart: { center: [-52.77, 5.23], zoom: 4.8, pitch: 35, bearing: 10 },
          cameraEnd: { center: [-45.0, 12.0], zoom: 3.1, pitch: 22, bearing: 0 },
          latitudeLine: { lat: 0.0, startLng: -75.0, endLng: -30.0, label: "赤道（自転速度 約1,670km/h）" },
          pins: [{ id: "kourou", name: "クールー発射場", sub: "東が大西洋で安全", lng: -52.77, lat: 5.23, color: "#FF4D4F" }],
          metricCard: { title: "ギアナ宇宙センターの強み", items: [{ label: "緯度", value: "北緯5.2°で高効率", color: "#FF4D4F" }, { label: "東側", value: "広大な大西洋", color: "#38BDF8" }] }
        },
        {
          text: "ヨーロッパの国の最長国境がアマゾン川流域にあるなんて不思議ですよね。世界地図って奥が深いです！",
          caption: [{ text: "フランスの最長国境は\n", accent: false }, { text: "南米ブラジル 730km！", accent: "emerald" }, { text: "\nあなたは知ってた？", accent: "cyan" }],
          sectionLabel: "まとめ",
          cameraStart: { center: [-30.0, 24.0], zoom: 2.2, pitch: 18, bearing: 0 },
          cameraEnd: { center: [-22.0, 28.0], zoom: 1.9, pitch: 14, bearing: 0 },
          routeArc: { from: [2.35, 48.86], to: [-52.33, 4.94], color: "#38BDF8", arcLiftDeg: 10, label: "フランス本土 ↔ 南米フランス領" },
          pins: [
            { id: "paris", name: "フランス", sub: "パリ", lng: 2.35, lat: 48.86, color: "#38BDF8" },
            { id: "brazil", name: "ブラジル国境", sub: "最長 730km", lng: -52.33, lat: 4.94, color: "#34D399" }
          ]
        }
      ]
    })
  },

  // 003: Point Nemo
  {
    file: "003_point_nemo_isolated.json",
    data: makeEpisode({
      slug: "point_nemo_isolated",
      title: "地球で一番孤立した海『ポイント・ネモ』は陸より宇宙の方が近い！ #雑学 #地理 #宇宙",
      topicBadge: "地球の秘境マップ",
      tags: ["雑学", "地理", "宇宙", "ポイントネモ", "科学", "Shorts"],
      beats: [
        {
          text: "地球上で一番陸地から遠い場所『ポイント・ネモ』。そこではなんと、一番近い人間が宇宙にいるんです。",
          caption: [{ text: "地球最果ての海\n", accent: false }, { text: "ポイント・ネモ", accent: "cyan" }, { text: "\n一番近い人間は", accent: false }, { text: "宇宙！？", accent: "amber" }],
          sectionLabel: "到達不能極",
          cameraStart: { center: [-123.39, -48.88], zoom: 2.1, pitch: 16, bearing: 0 },
          cameraEnd: { center: [-123.39, -48.88], zoom: 3.1, pitch: 24, bearing: 5 },
          pins: [{ id: "nemo", name: "ポイント・ネモ", sub: "南緯48.9° 西経123.4°", lng: -123.39, lat: -48.88, color: "#38BDF8" }]
        },
        {
          text: "場所は南太平洋のど真ん中。ここから一番近い島を探しても、約2,688キロも離れています。",
          caption: [{ text: "最寄りの無人島まで\nなんと ", accent: false }, { text: "2,688km！", accent: "amber" }, { text: "\n東京〜グアム超えの海", accent: "cyan" }],
          sectionLabel: "360°見渡す限りの海",
          cameraStart: { center: [-123.39, -48.88], zoom: 3.1, pitch: 24, bearing: 5 },
          cameraEnd: { center: [-120.0, -40.0], zoom: 2.0, pitch: 15, bearing: 0 },
          routeArc: { from: [-123.39, -48.88], to: [-109.45, -27.19], color: "#F59E0B", arcLiftDeg: 6, label: "最寄り陸地まで 約2,688km" },
          pins: [
            { id: "nemo", name: "ポイント・ネモ", sub: "周囲2,688km陸地なし", lng: -123.39, lat: -48.88, color: "#38BDF8" },
            { id: "easter", name: "イースター島付近", sub: "モトゥ・ヌイ島", lng: -109.45, lat: -27.19, color: "#F59E0B" }
          ]
        },
        {
          text: "北はデュシー島、北東はイースター島近くの小島、南は南極のメイハー島。しかも全部無人島です。",
          caption: [{ text: "3つの最寄り島は\n", accent: false }, { text: "すべて無人島！", accent: "amber" }, { text: "\n誰も住んでいない", accent: false }],
          sectionLabel: "3方向の最寄り島",
          cameraStart: { center: [-123.39, -48.88], zoom: 2.0, pitch: 15, bearing: 0 },
          cameraEnd: { center: [-123.39, -54.0], zoom: 1.9, pitch: 18, bearing: -4 },
          routeArc: { from: [-123.39, -48.88], to: [-126.36, -72.96], color: "#38BDF8", arcLiftDeg: 5, label: "南極メイハー島 約2,688km" },
          pins: [
            { id: "nemo", name: "ポイント・ネモ", sub: "海洋到達不能極", lng: -123.39, lat: -48.88, color: "#FF4D4F" },
            { id: "maher", name: "メイハー島（南極）", sub: "氷に閉ざされた無人島", lng: -126.36, lat: -72.96, color: "#60A5FA" }
          ]
        },
        {
          text: "一方、国際宇宙ステーションは高度わずか約400キロ。真上を通るとき、陸地より6倍以上も宇宙飛行士の方が近いんです！",
          caption: [{ text: "陸地まで ", accent: false }, { text: "2,688km", accent: "cyan" }, { text: "\n宇宙ステーション ", accent: false }, { text: "400km！", accent: "amber" }],
          sectionLabel: "距離をグラフで比較",
          cameraStart: { center: [-123.39, -48.88], zoom: 2.2, pitch: 18, bearing: 0 },
          cameraEnd: { center: [-123.39, -48.88], zoom: 2.5, pitch: 22, bearing: 0 },
          pins: [{ id: "nemo", name: "ポイント・ネモ", sub: "宇宙の方が6.7倍近い", lng: -123.39, lat: -48.88, color: "#FF4D4F" }],
          chart: {
            title: "ポイント・ネモからの距離比較",
            subtitle: "真上を通るISSの方が圧倒的に近い",
            bars: [
              { city: "最寄りの陸地（無人島）", value: 2688, statText: "2,688 km", color: "#38BDF8" },
              { city: "国際宇宙ステーション", value: 400, statText: "約 400 km", color: "#FF4D4F" }
            ]
          }
        },
        {
          text: "そのため、役目を終えた人工衛星や宇宙ステーションを安全に落下させる『宇宙機の墓場』として使われています。",
          caption: [{ text: "誰にも当たらないため\n", accent: false }, { text: "『宇宙機の墓場』", accent: "amber" }, { text: "として\n数百機が沈んでいる", accent: false }],
          sectionLabel: "スペースクラフト・セメタリー",
          cameraStart: { center: [-123.39, -48.88], zoom: 2.8, pitch: 28, bearing: 0 },
          cameraEnd: { center: [-123.39, -48.88], zoom: 3.6, pitch: 38, bearing: 12 },
          pins: [{ id: "nemo", name: "宇宙機の墓場", sub: "水深 約4,000mの海底", lng: -123.39, lat: -48.88, color: "#FF4D4F" }],
          metricCard: { title: "ここに眠る主な宇宙機", items: [{ label: "ミール", value: "旧ロシア宇宙基地", color: "#FF4D4F" }, { label: "こうのとり", value: "日本の補給機も", color: "#38BDF8" }] }
        },
        {
          text: "2030年頃に引退予定の国際宇宙ステーションも、最後はここポイント・ネモへ制御落下する計画です。",
          caption: [{ text: "引退後の", accent: false }, { text: "ISS", accent: "cyan" }, { text: "も\nここへ落下予定！", accent: "amber" }],
          sectionLabel: "ISSの最終着水地点",
          cameraStart: { center: [-135.0, -44.0], zoom: 2.6, pitch: 26, bearing: 0 },
          cameraEnd: { center: [-123.39, -48.88], zoom: 3.3, pitch: 32, bearing: 6 },
          routeArc: { from: [-155.0, -30.0], to: [-123.39, -48.88], color: "#FF4D4F", arcLiftDeg: 10, label: "大気圏再突入 → 制御落下エリア" },
          pins: [{ id: "nemo", name: "着水予定海域", sub: "2030年頃・制御落下", lng: -123.39, lat: -48.88, color: "#FF4D4F" }]
        },
        {
          text: "地球で一番陸から遠い場所が、宇宙と一番近い海だったなんてロマンがありますよね！",
          caption: [{ text: "陸より宇宙が近い海\n", accent: false }, { text: "ポイント・ネモ！", accent: "cyan" }, { text: "\nあなたは知ってた？", accent: "amber" }],
          sectionLabel: "まとめ",
          cameraStart: { center: [-123.39, -48.88], zoom: 3.2, pitch: 25, bearing: 6 },
          cameraEnd: { center: [-123.39, -45.0], zoom: 1.9, pitch: 12, bearing: 0 },
          pins: [{ id: "nemo", name: "ポイント・ネモ", sub: "陸2,688km vs 宇宙400km", lng: -123.39, lat: -48.88, color: "#38BDF8" }]
        }
      ]
    })
  },

  // 004: China single timezone
  {
    file: "004_china_single_timezone.json",
    data: makeEpisode({
      slug: "china_single_timezone",
      title: "中国は東西5,000kmもあるのに時差ゼロ！？西の端は朝10時に日の出 #雑学 #地理 #世界地図",
      topicBadge: "時差ミステリー検証",
      tags: ["雑学", "地理", "時差", "中国", "世界地図", "Shorts"],
      beats: [
        {
          text: "広大な中国、実はアメリカ本土と同じくらい横幅があるのに、国内の時差が『ゼロ』って知ってましたか？",
          caption: [{ text: "中国は東西", accent: false }, { text: "約5,000km", accent: "amber" }, { text: "なのに\n国内の時差が", accent: false }, { text: "まさかのゼロ！？", accent: "cyan" }],
          sectionLabel: "巨大国家のタイムゾーン",
          cameraStart: { center: [104.0, 35.5], zoom: 2.5, pitch: 20, bearing: 0 },
          cameraEnd: { center: [104.0, 35.5], zoom: 3.1, pitch: 28, bearing: 0 },
          routeArc: { from: [134.30, 48.36], to: [75.99, 39.47], color: "#F59E0B", arcLiftDeg: 5, label: "東西 約5,000km（本来5つの時差帯）" },
          pins: [
            { id: "east", name: "東端・撫遠", sub: "東経 134.3°", lng: 134.30, lat: 48.36, color: "#38BDF8" },
            { id: "west", name: "西端・カシュガル", sub: "東経 76.0°", lng: 75.99, lat: 39.47, color: "#FF4D4F" }
          ]
        },
        {
          text: "地球は経度15度ごとに1時間の時差が生まれます。アメリカ本土には4つの時間帯がありますが、中国は全国すべて『北京時間』1本です。",
          caption: [{ text: "本来なら", accent: false }, { text: "約4時間の時差", accent: "amber" }, { text: "\nなのに全国統一の\n", accent: false }, { text: "北京時間（UTC+8）", accent: "cyan" }],
          sectionLabel: "経度60°のズレ",
          cameraStart: { center: [116.4, 39.9], zoom: 3.4, pitch: 28, bearing: 0 },
          cameraEnd: { center: [95.0, 38.0], zoom: 3.0, pitch: 25, bearing: 0 },
          pins: [
            { id: "beijing", name: "北京（基準）", sub: "東経 116.4° / UTC+8", lng: 116.4, lat: 39.9, color: "#38BDF8" },
            { id: "kashgar", name: "カシュガル", sub: "東経 76.0° / 同じUTC+8", lng: 75.99, lat: 39.47, color: "#FF4D4F" }
          ],
          metricCard: { title: "タイムゾーン数の比較", items: [{ label: "アメリカ本土", value: "4つの時差", color: "#34D399" }, { label: "ロシア", value: "11の時差", color: "#38BDF8" }, { label: "中国", value: "たった1つ！", color: "#FF4D4F" }] }
        },
        {
          text: "その結果、西の端カシュガルではとんでもない現象が起きます。真冬の日の出がなんと午前10時過ぎ！",
          caption: [{ text: "西の端カシュガルは\n真冬の日の出が\nなんと", accent: false }, { text: "午前10時過ぎ！", accent: "amber" }],
          sectionLabel: "時計と太陽が約3時間ズレ",
          cameraStart: { center: [82.0, 40.0], zoom: 3.6, pitch: 30, bearing: 0 },
          cameraEnd: { center: [75.99, 39.47], zoom: 5.5, pitch: 40, bearing: 6 },
          pins: [{ id: "kashgar", name: "カシュガル（新疆）", sub: "冬は朝10時すぎに日の出", lng: 75.99, lat: 39.47, color: "#FF4D4F" }],
          metricCard: { title: "カシュガルの太陽時間（北京時計）", items: [{ label: "冬の日の出", value: "10:15頃", color: "#FF4D4F" }, { label: "夏の日の入り", value: "22:15頃！", color: "#F59E0B" }] }
        },
        {
          text: "夏は夜10時を過ぎても外が明るく、地元の人は朝10時出勤・夜8時退勤という生活リズムで暮らしています。",
          caption: [{ text: "夏は", accent: false }, { text: "夜10時でも明るい！", accent: "amber" }, { text: "\n地元の生活も2時間後ろ倒し", accent: "cyan" }],
          sectionLabel: "時計に合わせた暮らし",
          cameraStart: { center: [75.99, 39.47], zoom: 5.5, pitch: 40, bearing: 6 },
          cameraEnd: { center: [87.6, 43.8], zoom: 4.3, pitch: 34, bearing: -4 },
          pins: [
            { id: "kashgar", name: "カシュガル", sub: "公式＝北京時間", lng: 75.99, lat: 39.47, color: "#FF4D4F" },
            { id: "urumqi", name: "ウルムチ", sub: "非公式に新疆時間(-2h)", lng: 87.6, lat: 43.8, color: "#F59E0B" }
          ]
        },
        {
          text: "さらに衝撃なのがアフガニスタンとの国境。わずか数メートル国境を越えるだけで、時計が一気に3時間半も変わります！",
          caption: [{ text: "国境を1歩越えるだけで\n時差がなんと", accent: false }, { text: "3時間30分", accent: "amber" }, { text: "も\n一気にワープ！", accent: "cyan" }],
          sectionLabel: "世界最大の陸地時差ジャンプ",
          cameraStart: { center: [75.0, 37.5], zoom: 4.8, pitch: 36, bearing: 0 },
          cameraEnd: { center: [74.5, 37.2], zoom: 6.2, pitch: 44, bearing: 8 },
          pins: [
            { id: "cn", name: "中国側", sub: "UTC +8:00", lng: 75.2, lat: 37.3, color: "#FF4D4F" },
            { id: "af", name: "アフガニスタン側", sub: "UTC +4:30", lng: 73.5, lat: 37.1, color: "#34D399" }
          ],
          chart: {
            title: "国境1歩での時差ジャンプ",
            subtitle: "中国×アフガニスタン国境は世界最大級",
            bars: [
              { city: "中国 ↔ アフガニスタン", value: 3.5, statText: "3時間30分差！", color: "#FF4D4F" },
              { city: "中国 ↔ インド", value: 2.5, statText: "2時間30分差", color: "#F59E0B" },
              { city: "通常の隣国時差", value: 1.0, statText: "1時間差", color: "#38BDF8" }
            ]
          }
        },
        {
          text: "もともと1949年までは中国にも5つの時差がありましたが、国家の統一感を高めるため1つにまとめられたんです。",
          caption: [{ text: "1949年までは", accent: false }, { text: "5つの時差", accent: "cyan" }, { text: "が\n存在していた！\n国家統一で1本化", accent: "amber" }],
          sectionLabel: "なぜ1つに統一した？",
          cameraStart: { center: [95.0, 36.0], zoom: 3.2, pitch: 26, bearing: 0 },
          cameraEnd: { center: [110.0, 36.0], zoom: 2.9, pitch: 22, bearing: 0 },
          pins: [
            { id: "beijing", name: "北京", sub: "1949年に全国統一", lng: 116.4, lat: 39.9, color: "#38BDF8" },
            { id: "kashgar", name: "カシュガル", sub: "北京と同じ時刻", lng: 75.99, lat: 39.47, color: "#FF4D4F" }
          ]
        },
        {
          text: "同じ国の西と東で日の出が4時間近く違うのに時計は一緒。世界地図で見ると納得ですよね！",
          caption: [{ text: "東西5,000kmで時差ゼロ\n", accent: false }, { text: "中国・北京時間！", accent: "amber" }, { text: "\nあなたは知ってた？", accent: "cyan" }],
          sectionLabel: "まとめ",
          cameraStart: { center: [104.0, 36.0], zoom: 2.8, pitch: 20, bearing: 0 },
          cameraEnd: { center: [104.0, 35.0], zoom: 2.2, pitch: 14, bearing: 0 },
          routeArc: { from: [134.30, 48.36], to: [75.99, 39.47], color: "#38BDF8", arcLiftDeg: 5, label: "全国統一 UTC+8" }
        }
      ]
    })
  },

  // 005: South America is way east of North America!
  {
    file: "005_south_america_east.json",
    data: makeEpisode({
      slug: "south_america_east",
      title: "地図の錯覚！南アメリカ大陸は実は北アメリカよりはるかに『東』にある #雑学 #地理 #世界地図",
      topicBadge: "世界地図の錯覚検証",
      tags: ["雑学", "地理", "世界地図", "錯覚", "アメリカ", "Shorts"],
      beats: [
        {
          text: "頭の中で世界地図を思い浮かべてみてください。南アメリカ大陸って、北アメリカの真下にあると思ってませんか？",
          caption: [{ text: "南アメリカは北アメリカの\n", accent: false }, { text: "真下にあると思ってない？", accent: "amber" }, { text: "\n実は", accent: false }, { text: "大錯覚！", accent: "cyan" }],
          sectionLabel: "脳内地図のワナ",
          cameraStart: { center: [-85.0, 18.0], zoom: 2.0, pitch: 14, bearing: 0 },
          cameraEnd: { center: [-78.0, 12.0], zoom: 2.2, pitch: 18, bearing: 0 },
          pins: [
            { id: "na", name: "北アメリカ", sub: "アメリカ・カナダ", lng: -98.0, lat: 39.0, color: "#38BDF8" },
            { id: "sa", name: "南アメリカ", sub: "位置をよく見ると…", lng: -60.0, lat: -15.0, color: "#34D399" }
          ]
        },
        {
          text: "実際に地球儀で縦の線を引いてみるとびっくり！アメリカの東海岸・ニューヨークの真南に、南米の西の端が来ます。",
          caption: [{ text: "NY（西経74°）の真南が\nなんと", accent: false }, { text: "南米の西海岸！", accent: "emerald" }],
          sectionLabel: "経度74°の垂直ライン",
          cameraStart: { center: [-74.0, 32.0], zoom: 2.6, pitch: 22, bearing: 0 },
          cameraEnd: { center: [-74.0, -5.0], zoom: 2.4, pitch: 20, bearing: 0 },
          routeArc: { from: [-74.01, 40.71], to: [-77.04, -12.05], color: "#FF4D4F", arcLiftDeg: 0, label: "ほぼ真南のライン（西経74〜77°）" },
          pins: [
            { id: "ny", name: "ニューヨーク", sub: "西経 74.0°", lng: -74.01, lat: 40.71, color: "#38BDF8" },
            { id: "lima", name: "リマ（ペルー）", sub: "西経 77.0°", lng: -77.04, lat: -12.05, color: "#FF4D4F" }
          ]
        },
        {
          text: "つまり、チリやペルーなど南米の西側ですら、アメリカの東海岸ニューヨークやマイアミと同じ経度にあるんです！",
          caption: [{ text: "南米大陸は", accent: false }, { text: "ほぼ丸ごと\nNYより東側", accent: "amber" }, { text: "にズレている！", accent: false }],
          sectionLabel: "こんなに東へズレていた",
          cameraStart: { center: [-74.0, 10.0], zoom: 2.3, pitch: 18, bearing: 0 },
          cameraEnd: { center: [-68.0, -18.0], zoom: 2.4, pitch: 22, bearing: 0 },
          routeArc: { from: [-74.01, 40.71], to: [-70.67, -33.45], color: "#F59E0B", arcLiftDeg: 0, label: "NYより東にあるサンティアゴ" },
          pins: [
            { id: "ny", name: "ニューヨーク", sub: "西経 74.0°", lng: -74.01, lat: 40.71, color: "#38BDF8" },
            { id: "santiago", name: "サンティアゴ（チリ）", sub: "西経 70.7°（NYより東！）", lng: -70.67, lat: -33.45, color: "#F59E0B" }
          ]
        },
        {
          text: "じゃあブラジルの東端はどこまで東かというと、西経34度。なんとヨーロッパのすぐ西、グリーンランドの真ん中と同じくらい東なんです。",
          caption: [{ text: "ブラジル東端は", accent: false }, { text: "西経34°！", accent: "emerald" }, { text: "\nグリーンランドと同じ東さ", accent: "cyan" }],
          sectionLabel: "大西洋へ突き出すブラジル",
          cameraStart: { center: [-50.0, -5.0], zoom: 2.3, pitch: 18, bearing: 0 },
          cameraEnd: { center: [-36.0, 12.0], zoom: 2.1, pitch: 16, bearing: 0 },
          routeArc: { from: [-34.80, -7.15], to: [-38.0, 66.0], color: "#34D399", arcLiftDeg: 0, label: "ブラジル東端 ↔ グリーンランド" },
          pins: [
            { id: "recife", name: "ブラジル東端", sub: "西経 34.8°", lng: -34.80, lat: -7.15, color: "#34D399" },
            { id: "greenland", name: "グリーンランド", sub: "ほぼ同じ経度！", lng: -40.0, lat: 66.0, color: "#38BDF8" }
          ]
        },
        {
          text: "そのためブラジル東端からアフリカ大陸まではたった約2,850キロ。アメリカのNYからロサンゼルスよりずっと近いんです。",
          caption: [{ text: "ブラジル〜アフリカ間は\nたった", accent: false }, { text: "約2,850km！", accent: "amber" }, { text: "\nアメリカ横断より短い", accent: "cyan" }],
          sectionLabel: "実は近い南米とアフリカ",
          cameraStart: { center: [-26.0, 0.0], zoom: 2.4, pitch: 18, bearing: 0 },
          cameraEnd: { center: [-26.0, 4.0], zoom: 2.7, pitch: 22, bearing: 0 },
          routeArc: { from: [-34.80, -7.15], to: [-17.44, 14.69], color: "#F59E0B", arcLiftDeg: 4, label: "約2,850km（東京〜台北の約1.3倍）" },
          pins: [
            { id: "natal", name: "ブラジル東端", sub: "ナタール付近", lng: -34.80, lat: -7.15, color: "#34D399" },
            { id: "dakar", name: "ダカール（アフリカ）", sub: "大西洋の最短区間", lng: -17.44, lat: 14.69, color: "#F59E0B" }
          ],
          chart: {
            title: "意外すぎる距離の比較",
            subtitle: "大西洋をまたぐ南米〜アフリカの方が短い",
            bars: [
              { city: "NY 〜 ロサンゼルス", value: 3940, statText: "約 3,940 km", color: "#38BDF8" },
              { city: "南米 〜 アフリカ最短", value: 2850, statText: "約 2,850 km", color: "#34D399" }
            ]
          }
        },
        {
          text: "僕らが錯覚する理由は『北米と南米』という名前。名前が上下ペアだから、脳が勝手に真下に並べて記憶してしまうんです。",
          caption: [{ text: "『北米・南米』という\n", accent: false }, { text: "名前のせいで脳が錯覚！", accent: "amber" }, { text: "\n実際は大きく斜め配置", accent: "cyan" }],
          sectionLabel: "脳の思い込みメカニズム",
          cameraStart: { center: [-70.0, 8.0], zoom: 2.0, pitch: 14, bearing: 0 },
          cameraEnd: { center: [-72.0, 12.0], zoom: 1.85, pitch: 12, bearing: 0 },
          metricCard: { title: "経度のリアル比較", items: [{ label: "ロサンゼルス", value: "西経 118°", color: "#38BDF8" }, { label: "ニューヨーク", value: "西経 74°", color: "#F59E0B" }, { label: "リオデジャネイロ", value: "西経 43°", color: "#34D399" }] }
        },
        {
          text: "地図をじっと見直すだけで思い込みが覆る瞬間って面白いですよね。あなたは気づいてましたか？",
          caption: [{ text: "南米はほぼ丸ごと\n", accent: false }, { text: "NYより東にあった！", accent: "emerald" }, { text: "\nあなたは知ってた？", accent: "cyan" }],
          sectionLabel: "まとめ",
          cameraStart: { center: [-72.0, 10.0], zoom: 1.9, pitch: 12, bearing: 0 },
          cameraEnd: { center: [-68.0, 6.0], zoom: 1.8, pitch: 10, bearing: 0 },
          routeArc: { from: [-74.01, 40.71], to: [-70.67, -33.45], color: "#FF4D4F", arcLiftDeg: 0, label: "NY 74°W → チリ 70.7°W" }
        }
      ]
    })
  },

  // 006: Panama Canal shortcut
  {
    file: "006_panama_canal_shortcut.json",
    data: makeEpisode({
      slug: "panama_canal_shortcut",
      title: "たった80km掘っただけで世界航路を1万4,000km縮めた『パナマ運河』が凄すぎる #雑学 #地理",
      topicBadge: "世界航路マップ検証",
      tags: ["雑学", "地理", "パナマ運河", "世界地図", "歴史", "Shorts"],
      beats: [
        {
          text: "わずか80キロ掘っただけで、世界中の船のルートを1万4,000キロも短縮した場所。それがパナマ運河です。",
          caption: [{ text: "たった", accent: false }, { text: "80km", accent: "amber" }, { text: "の運河で\n世界航路を", accent: false }, { text: "14,000km短縮！", accent: "cyan" }],
          sectionLabel: "地球最強の近道",
          cameraStart: { center: [-79.68, 9.08], zoom: 4.5, pitch: 35, bearing: 0 },
          cameraEnd: { center: [-79.68, 9.08], zoom: 6.4, pitch: 45, bearing: 10 },
          pins: [{ id: "panama", name: "パナマ運河", sub: "全長 約80km", lng: -79.68, lat: 9.08, color: "#FF4D4F" }]
        },
        {
          text: "運河がなかった1914年以前、ニューヨークからサンフランシスコへ船で行くには、南米の一番南『ホーン岬』を大回りしていました。",
          caption: [{ text: "昔は南米最南端の\n", accent: false }, { text: "ホーン岬を大回り！", accent: "amber" }, { text: "\n嵐の海を約24,000km", accent: false }],
          sectionLabel: "かつての命がけ航路",
          cameraStart: { center: [-70.0, 5.0], zoom: 1.8, pitch: 12, bearing: 0 },
          cameraEnd: { center: [-67.27, -45.0], zoom: 2.2, pitch: 22, bearing: 0 },
          routeArc: { from: [-74.01, 40.71], to: [-67.27, -55.98], color: "#FF4D4F", arcLiftDeg: 8, label: "南米最南端へ大迂回（約24,000km）" },
          pins: [
            { id: "ny", name: "ニューヨーク", sub: "出発", lng: -74.01, lat: 40.71, color: "#38BDF8" },
            { id: "horn", name: "ホーン岬", sub: "世界屈指の荒海", lng: -67.27, lat: -55.98, color: "#FF4D4F" }
          ]
        },
        {
          text: "それがパナマ運河の開通で一気に激変！同じNYからサンフランシスコが約9,500キロまで縮まったんです。",
          caption: [{ text: "パナマ運河なら\n", accent: false }, { text: "24,000km → 9,500km！", accent: "emerald" }, { text: "\n日数も約半分に", accent: "cyan" }],
          sectionLabel: "劇的な距離短縮",
          cameraStart: { center: [-90.0, 20.0], zoom: 2.1, pitch: 16, bearing: 0 },
          cameraEnd: { center: [-96.0, 22.0], zoom: 2.4, pitch: 22, bearing: 0 },
          routeArc: { from: [-79.68, 9.08], to: [-122.42, 37.77], color: "#34D399", arcLiftDeg: 4, label: "パナマ経由 約9,500km" },
          pins: [
            { id: "panama", name: "パナマ運河", sub: "約14,500km短縮", lng: -79.68, lat: 9.08, color: "#34D399" },
            { id: "sf", name: "サンフランシスコ", sub: "西海岸の玄関口", lng: -122.42, lat: 37.77, color: "#38BDF8" }
          ],
          chart: {
            title: "NY → サンフランシスコ航路距離",
            subtitle: "80kmの運河が14,500kmをカット",
            bars: [
              { city: "ホーン岬まわり（旧）", value: 24000, statText: "約 24,000 km", color: "#FF4D4F" },
              { city: "パナマ運河（新）", value: 9500, statText: "約 9,500 km", color: "#34D399" }
            ]
          }
        },
        {
          text: "しかも意外なことに、パナマ運河は大西洋から太平洋へ『西』ではなく、南東方向へ抜ける向きになっています。",
          caption: [{ text: "実はパナマ運河は\n大西洋から太平洋へ\n", accent: false }, { text: "『東』に進む！？", accent: "amber" }],
          sectionLabel: "地図で気づく逆転トリビア",
          cameraStart: { center: [-79.68, 9.08], zoom: 6.2, pitch: 38, bearing: 0 },
          cameraEnd: { center: [-79.68, 9.08], zoom: 7.5, pitch: 44, bearing: 0 },
          routeArc: { from: [-79.92, 9.35], to: [-79.55, 8.95], color: "#F59E0B", arcLiftDeg: 0, label: "太平洋側の出口の方が東にある！" },
          pins: [
            { id: "atl", name: "大西洋側（北西）", sub: "コロン", lng: -79.92, lat: 9.35, color: "#38BDF8" },
            { id: "pac", name: "太平洋側（南東）", sub: "パナマシティ", lng: -79.55, lat: 8.95, color: "#F59E0B" }
          ]
        },
        {
          text: "さらに途中に標高26メートルのガトゥン湖があるため、巨大な水のエレベーター『閘門』で船を持ち上げて通しています。",
          caption: [{ text: "船を標高26mまで\n", accent: false }, { text: "水のエレベーター", accent: "cyan" }, { text: "で\n持ち上げて通過！", accent: "amber" }],
          sectionLabel: "運河のハイテク構造",
          cameraStart: { center: [-79.85, 9.18], zoom: 7.2, pitch: 48, bearing: 10 },
          cameraEnd: { center: [-79.75, 9.10], zoom: 7.8, pitch: 52, bearing: 20 },
          pins: [{ id: "gatun", name: "ガトゥン湖", sub: "海抜26mの巨大人工湖", lng: -79.88, lat: 9.17, color: "#38BDF8" }],
          metricCard: { title: "パナマ運河のスケール", items: [{ label: "1隻の水量", value: "約2億リットル", color: "#38BDF8" }, { label: "通過時間", value: "約8〜10時間", color: "#F59E0B" }] }
        },
        {
          text: "現在でも世界貿易の重要な大動脈で、日本とアメリカ東海岸を結ぶ船の多くもここを通過しています。",
          caption: [{ text: "日本〜米国東海岸の\n", accent: false }, { text: "貿易の大動脈！", accent: "emerald" }, { text: "\n毎日約30〜40隻が通過", accent: false }],
          sectionLabel: "世界の物流インフラ",
          cameraStart: { center: [-110.0, 20.0], zoom: 2.2, pitch: 18, bearing: 0 },
          cameraEnd: { center: [-85.0, 14.0], zoom: 2.6, pitch: 22, bearing: 0 },
          routeArc: { from: [139.69, 35.69], to: [-79.68, 9.08], color: "#38BDF8", arcLiftDeg: 8, label: "アジア ↔ パナマ ↔ 米国東海岸" },
          pins: [{ id: "panama", name: "パナマ運河", sub: "世界物流の要所", lng: -79.68, lat: 9.08, color: "#FF4D4F" }]
        },
        {
          text: "たった80キロの水路が地球の物流地図を丸ごと塗り替えたんですね。あなたは知ってましたか？",
          caption: [{ text: "80kmで14,500km短縮\n", accent: false }, { text: "パナマ運河の威力！", accent: "amber" }, { text: "\nあなたは知ってた？", accent: "cyan" }],
          sectionLabel: "まとめ",
          cameraStart: { center: [-79.68, 9.08], zoom: 4.0, pitch: 28, bearing: 0 },
          cameraEnd: { center: [-80.0, 12.0], zoom: 2.3, pitch: 16, bearing: 0 },
          pins: [{ id: "panama", name: "パナマ運河", sub: "1914年開通・80km", lng: -79.68, lat: 9.08, color: "#FF4D4F" }]
        }
      ]
    })
  },

  // 007: London is further north than Hokkaido yet mild!
  {
    file: "007_london_warmer_than_sapporo.json",
    data: makeEpisode({
      slug: "london_warmer_than_sapporo",
      title: "ロンドンは北海道よりずっと北なのに雪が少ない理由がヤバい #雑学 #地理 #科学",
      topicBadge: "気候の謎マップ検証",
      tags: ["雑学", "地理", "科学", "ロンドン", "海流", "Shorts"],
      beats: [
        {
          text: "イギリスのロンドンって、実は北海道のいちばん北『稚内』よりもさらにずっと北にあるって知ってましたか？",
          caption: [{ text: "ロンドン（北緯51.5°）は\n", accent: false }, { text: "北海道よりずっと北！", accent: "amber" }, { text: "\nなのに雪が少ない！？", accent: "cyan" }],
          sectionLabel: "驚きの緯度ギャップ",
          cameraStart: { center: [-0.13, 51.51], zoom: 4.4, pitch: 30, bearing: 0 },
          cameraEnd: { center: [-0.13, 51.51], zoom: 5.5, pitch: 38, bearing: 6 },
          latitudeLine: { lat: 51.51, startLng: -12.0, endLng: 18.0, label: "北緯 51.5° ロンドン" },
          pins: [{ id: "london", name: "ロンドン", sub: "北緯 51.5°", lng: -0.13, lat: 51.51, color: "#38BDF8" }]
        },
        {
          text: "北緯51.5度をそのまま東へたどると、日本の北海道を通り越してロシアの極寒エリア『サハリン』の中部と同じ高さです。",
          caption: [{ text: "北緯51.5°を東へ伸ばすと\n北海道より北の", accent: false }, { text: "サハリン！", accent: "amber" }],
          sectionLabel: "地球儀で真東へ追跡",
          cameraStart: { center: [40.0, 51.5], zoom: 2.2, pitch: 16, bearing: 0 },
          cameraEnd: { center: [142.0, 49.0], zoom: 3.4, pitch: 26, bearing: 0 },
          latitudeLine: { lat: 51.51, startLng: -0.13, endLng: 143.0, label: "北緯 51.5° ライン" },
          pins: [
            { id: "sakhalin", name: "サハリン中部", sub: "北緯 51.5°（極寒）", lng: 142.7, lat: 51.5, color: "#FF4D4F" },
            { id: "wakkanai", name: "稚内（北海道最北）", sub: "北緯 45.4°", lng: 141.67, lat: 45.41, color: "#F59E0B" }
          ]
        },
        {
          text: "なのに冬の気温は真逆。北海道の札幌が1月マイナス3.2度なのに対し、ずっと北のロンドンはプラス5.2度もあります。",
          caption: [{ text: "ずっと北のロンドンが\n札幌より", accent: false }, { text: "8℃以上も暖かい！", accent: "emerald" }],
          sectionLabel: "1月平均気温を比較",
          cameraStart: { center: [65.0, 50.0], zoom: 1.75, pitch: 12, bearing: 0 },
          cameraEnd: { center: [10.0, 51.0], zoom: 2.3, pitch: 18, bearing: 0 },
          chart: {
            title: "緯度と1月平均気温の逆転現象",
            subtitle: "北にあるロンドンの方が圧倒的に温暖",
            bars: [
              { city: "ロンドン (51.5°N)", value: 15, statText: "1月 +5.2℃（温暖）", color: "#34D399" },
              { city: "札幌 (43.1°N)", value: 7, statText: "1月 -3.2℃（豪雪）", color: "#38BDF8" },
              { city: "サハリン中部 (51.5°N)", value: 2, statText: "1月 -15℃前後（極寒）", color: "#FF4D4F" }
            ]
          }
        },
        {
          text: "ヨーロッパを温めている巨大なヒーターの正体、それがカリブ海から北上する暖流『メキシコ湾流』と『北大西洋海流』です。",
          caption: [{ text: "正体はカリブ海から届く\n", accent: false }, { text: "巨大ヒーター『暖流』！", accent: "amber" }],
          sectionLabel: "大西洋の熱輸送ベルト",
          cameraStart: { center: [-60.0, 32.0], zoom: 2.3, pitch: 20, bearing: 0 },
          cameraEnd: { center: [-28.0, 44.0], zoom: 2.7, pitch: 28, bearing: 6 },
          windFlow: { from: [-80.0, 25.0], via: [-40.0, 40.0], to: [-2.0, 52.0], label: "メキシコ湾流 → 北大西洋海流" },
          pins: [
            { id: "gulf", name: "メキシコ湾（熱源）", sub: "太陽で温められた海水", lng: -82.0, lat: 25.0, color: "#F59E0B" },
            { id: "uk", name: "イギリス・西欧", sub: "暖流＋偏西風で温暖", lng: -1.5, lat: 52.5, color: "#34D399" }
          ]
        },
        {
          text: "赤道付近の暖かい海水が川のように大西洋を北上し、その上を吹く偏西風が暖かい空気をロンドンやパリへ運び続けているんです。",
          caption: [{ text: "暖かい海流 × 偏西風が\n", accent: false }, { text: "西ヨーロッパを保温！", accent: "cyan" }],
          sectionLabel: "天然の床暖房システム",
          cameraStart: { center: [-28.0, 44.0], zoom: 2.7, pitch: 28, bearing: 6 },
          cameraEnd: { center: [-4.0, 50.0], zoom: 3.8, pitch: 35, bearing: 10 },
          windFlow: { from: [-45.0, 38.0], via: [-18.0, 48.0], to: [2.35, 48.86], label: "暖かい偏西風が欧州へ直撃" },
          pins: [
            { id: "london", name: "ロンドン", sub: "1月 +5.2℃", lng: -0.13, lat: 51.51, color: "#34D399" },
            { id: "paris", name: "パリ", sub: "北緯48.9° / 1月 +4.9℃", lng: 2.35, lat: 48.86, color: "#38BDF8" }
          ]
        },
        {
          text: "だから同じ北緯60度近いノルウェーの港でも、冬に海が凍らない『不凍港』になっているんです。",
          caption: [{ text: "北緯60°のノルウェーでも\n冬に海が凍らない", accent: false }, { text: "不凍港！", accent: "amber" }],
          sectionLabel: "北極圏手前まで届く暖流",
          cameraStart: { center: [4.0, 57.0], zoom: 3.5, pitch: 32, bearing: 0 },
          cameraEnd: { center: [8.0, 62.0], zoom: 4.1, pitch: 38, bearing: 8 },
          windFlow: { from: [-15.0, 52.0], via: [0.0, 59.0], to: [12.0, 66.0], label: "暖流が北欧沿岸まで到達" },
          pins: [{ id: "bergen", name: "ベルゲン（ノルウェー）", sub: "北緯60.4° でも不凍港", lng: 5.32, lat: 60.39, color: "#38BDF8" }]
        },
        {
          text: "海のたった1本の流れが、ヨーロッパ文明の暮らしを支えていたんですね。地球のシステムって凄いです！",
          caption: [{ text: "海流1本で気候が激変！\n", accent: false }, { text: "北大西洋海流の力", accent: "amber" }, { text: "\nあなたは知ってた？", accent: "cyan" }],
          sectionLabel: "まとめ",
          cameraStart: { center: [-20.0, 46.0], zoom: 2.3, pitch: 18, bearing: 0 },
          cameraEnd: { center: [-28.0, 42.0], zoom: 2.0, pitch: 14, bearing: 0 },
          windFlow: { from: [-78.0, 26.0], via: [-38.0, 41.0], to: [-0.13, 51.51], label: "天然の巨大ヒーター" }
        }
      ]
    })
  },

  // 008: Great circle route Tokyo -> NY via Alaska
  {
    file: "008_tokyo_ny_great_circle.json",
    data: makeEpisode({
      slug: "tokyo_ny_great_circle",
      title: "東京→ニューヨークの飛行機がわざわざ『アラスカ上空』を飛ぶ驚きの理由 #雑学 #地理 #飛行機",
      topicBadge: "空の最短ルート検証",
      tags: ["雑学", "地理", "飛行機", "大圏航路", "世界地図", "Shorts"],
      beats: [
        {
          text: "東京からニューヨークへ行く飛行機って、太平洋をまっすぐ東へ飛ばずに、わざわざアラスカ上空へ北上しますよね。",
          caption: [{ text: "東京→NYの飛行機が\nなぜ", accent: false }, { text: "アラスカ上空", accent: "amber" }, { text: "へ\n遠回りしているように見える？", accent: false }],
          sectionLabel: "フライトマップの謎",
          cameraStart: { center: [139.69, 35.69], zoom: 3.4, pitch: 26, bearing: 0 },
          cameraEnd: { center: [175.0, 56.0], zoom: 2.4, pitch: 20, bearing: 0 },
          routeArc: { from: [139.69, 35.69], to: [-149.9, 61.2], color: "#38BDF8", arcLiftDeg: 5, label: "北極圏ギリギリへ北上！" },
          pins: [
            { id: "tokyo", name: "東京", sub: "北緯 35.7°", lng: 139.69, lat: 35.69, color: "#FF4D4F" },
            { id: "alaska", name: "アラスカ上空", sub: "北緯 61〜65°", lng: -149.9, lat: 61.2, color: "#38BDF8" }
          ]
        },
        {
          text: "平面の世界地図で見ると大きく遠回りに見えますが、実は地球儀の上では『あれが一番短い直線』なんです！",
          caption: [{ text: "実は遠回りではなく\n地球儀では", accent: false }, { text: "最短の直線！", accent: "emerald" }, { text: "\n（大圏航路）", accent: "cyan" }],
          sectionLabel: "丸い地球のトリック",
          cameraStart: { center: [-170.0, 62.0], zoom: 2.1, pitch: 15, bearing: 0 },
          cameraEnd: { center: [-115.0, 58.0], zoom: 2.1, pitch: 18, bearing: 0 },
          routeArc: { from: [139.69, 35.69], to: [-74.01, 40.71], color: "#34D399", arcLiftDeg: 14, label: "大圏航路 約10,850km" },
          pins: [
            { id: "alaska", name: "アラスカ・カナダ北部", sub: "球面上のまっすぐな道", lng: -140.0, lat: 64.0, color: "#34D399" },
            { id: "ny", name: "ニューヨーク", sub: "北緯 40.7°", lng: -74.01, lat: 40.71, color: "#F59E0B" }
          ]
        },
        {
          text: "地球は丸いので、赤道よりも北極に近い高緯度ほど、地球の円周がギュッと細くなっています。",
          caption: [{ text: "北極に近いほど\n地球の輪っかが", accent: false }, { text: "細くなる！", accent: "amber" }, { text: "\n上をかすめる方が近道", accent: "cyan" }],
          sectionLabel: "球体ジオメトリ",
          cameraStart: { center: [-160.0, 72.0], zoom: 1.9, pitch: 10, bearing: 0 },
          cameraEnd: { center: [-130.0, 76.0], zoom: 2.1, pitch: 12, bearing: 0 },
          latitudeLine: { lat: 66.5, startLng: 130.0, endLng: -60.0, label: "北極圏（円周は赤道の約40%）" },
          pins: [{ id: "pole", name: "北極点付近", sub: "最短ルートの近道ゾーン", lng: -140.0, lat: 78.0, color: "#38BDF8" }]
        },
        {
          text: "もし地図上の見た目通り、北緯38度付近をまっすぐ東へ飛ぶと約1万2,200キロ。アラスカ経由なら約1万850キロで、1,300キロ以上も短いんです！",
          caption: [{ text: "見た目まっすぐ：", accent: false }, { text: "12,200km", accent: "amber" }, { text: "\nアラスカ経由：", accent: false }, { text: "10,850km！", accent: "emerald" }],
          sectionLabel: "距離の差は1,300km超",
          cameraStart: { center: [-145.0, 50.0], zoom: 1.85, pitch: 14, bearing: 0 },
          cameraEnd: { center: [-135.0, 48.0], zoom: 1.9, pitch: 16, bearing: 0 },
          chart: {
            title: "東京 → ニューヨークの飛行距離比較",
            subtitle: "北へ大きく回る方が1,350kmも短い",
            bars: [
              { city: "平面地図の直線（太平洋）", value: 12200, statText: "約 12,200 km", color: "#FF4D4F" },
              { city: "大圏航路（アラスカ経由）", value: 10850, statText: "約 10,850 km", color: "#34D399" }
            ]
          }
        },
        {
          text: "1,300キロというと東京から沖縄に迫る距離。燃料代も飛行時間も1時間半近く節約できる計算です。",
          caption: [{ text: "差は", accent: false }, { text: "約1,350km！", accent: "amber" }, { text: "\n燃料も時間も大幅カット", accent: "cyan" }],
          sectionLabel: "航空会社にとって死活問題",
          cameraStart: { center: [135.0, 32.0], zoom: 3.6, pitch: 28, bearing: 0 },
          cameraEnd: { center: [139.69, 35.69], zoom: 3.1, pitch: 24, bearing: 0 },
          metricCard: { title: "大圏航路のメリット", items: [{ label: "距離短縮", value: "約 1,350 km", color: "#34D399" }, { label: "時間短縮", value: "約 1.5時間", color: "#38BDF8" }] }
        },
        {
          text: "しかも太平洋の真ん中と違い、アラスカやカナダ上空なら緊急時に着陸できる空港も多いため、安全性でも一石二鳥なんです。",
          caption: [{ text: "陸地沿いなので\n", accent: false }, { text: "緊急着陸できる空港", accent: "emerald" }, { text: "も多く\n安全性もアップ！", accent: "cyan" }],
          sectionLabel: "最短かつ安全ルート",
          cameraStart: { center: [-149.9, 61.2], zoom: 3.6, pitch: 32, bearing: 0 },
          cameraEnd: { center: [-110.0, 56.0], zoom: 3.0, pitch: 26, bearing: 0 },
          pins: [
            { id: "anc", name: "アンカレッジ空港", sub: "北太平洋の要衝", lng: -149.9, lat: 61.2, color: "#34D399" },
            { id: "yeg", name: "カナダ北部ルート", sub: "代替空港を確保", lng: -113.5, lat: 53.5, color: "#38BDF8" }
          ]
        },
        {
          text: "次に国際線のフライトマップを見るときは、ぜひ『地球の丸さ』を感じてみてくださいね！",
          caption: [{ text: "地図の遠回りが\n", accent: false }, { text: "地球の最短ルート！", accent: "emerald" }, { text: "\nあなたは知ってた？", accent: "cyan" }],
          sectionLabel: "まとめ",
          cameraStart: { center: [-140.0, 56.0], zoom: 2.0, pitch: 16, bearing: 0 },
          cameraEnd: { center: [-160.0, 52.0], zoom: 1.8, pitch: 12, bearing: 0 },
          routeArc: { from: [139.69, 35.69], to: [-74.01, 40.71], color: "#34D399", arcLiftDeg: 14, label: "大圏航路 約10,850km" }
        }
      ]
    })
  },

  // 009: Atacama Desert
  {
    file: "009_atacama_driest_place.json",
    data: makeEpisode({
      slug: "atacama_driest_place",
      title: "海のすぐ隣なのに雨が降らない！？地球で一番乾いた場所『アタカマ砂漠』の秘密 #雑学 #地理",
      topicBadge: "極限気候マップ検証",
      tags: ["雑学", "地理", "科学", "アタカマ砂漠", "宇宙", "Shorts"],
      beats: [
        {
          text: "海が目の前にあるのに、地球で一番雨が降らない場所があるって知ってましたか？それが南米チリの『アタカマ砂漠』です。",
          caption: [{ text: "海のすぐ隣なのに\n", accent: false }, { text: "地球で一番雨が降らない！", accent: "amber" }, { text: "\n『アタカマ砂漠』", accent: "cyan" }],
          sectionLabel: "火星に一番近い地球",
          cameraStart: { center: [-69.13, -23.86], zoom: 3.5, pitch: 28, bearing: 0 },
          cameraEnd: { center: [-69.13, -23.86], zoom: 5.2, pitch: 40, bearing: 8 },
          pins: [{ id: "atacama", name: "アタカマ砂漠", sub: "チリ北部・太平洋沿い", lng: -69.13, lat: -23.86, color: "#F59E0B" }]
        },
        {
          text: "東京の年間降水量は約1,600ミリ。ところがアタカマ砂漠の中心部は、なんと年間わずか数ミリ以下。場所によっては数百年もまとまった雨が降っていません。",
          caption: [{ text: "東京：", accent: false }, { text: "年1,600mm", accent: "cyan" }, { text: "\nアタカマ：", accent: false }, { text: "年数mm以下！", accent: "amber" }],
          sectionLabel: "桁違いの超乾燥",
          cameraStart: { center: [-69.13, -23.86], zoom: 5.0, pitch: 38, bearing: 8 },
          cameraEnd: { center: [-69.13, -23.86], zoom: 4.5, pitch: 32, bearing: 0 },
          chart: {
            title: "年間降水量の比較（mm）",
            subtitle: "サハラ砂漠よりもはるかに乾燥している",
            bars: [
              { city: "東京", value: 1598, statText: "約 1,598 mm", color: "#38BDF8" },
              { city: "サハラ砂漠（平均）", value: 76, statText: "約 76 mm", color: "#F59E0B" },
              { city: "アタカマ中心部", value: 15, statText: "1〜15 mm以下！", color: "#FF4D4F" }
            ]
          }
        },
        {
          text: "すぐ隣に広大な太平洋があるのに、なぜ雲ができないのか？理由は『冷たい海』と『高すぎる山脈』のダブルブロックです。",
          caption: [{ text: "原因は", accent: false }, { text: "冷たい海流", accent: "cyan" }, { text: " ×\n", accent: false }, { text: "標高6,000mの山脈", accent: "amber" }, { text: "の\nダブルブロック！", accent: false }],
          sectionLabel: "雨を封じる2つの壁",
          cameraStart: { center: [-71.0, -24.0], zoom: 3.6, pitch: 32, bearing: 0 },
          cameraEnd: { center: [-70.0, -23.0], zoom: 4.4, pitch: 40, bearing: -8 },
          windFlow: { from: [-76.0, -38.0], via: [-73.0, -28.0], to: [-71.5, -20.0], label: "南極からのフンボルト寒流" },
          pins: [
            { id: "humboldt", name: "フンボルト寒流", sub: "海が冷たく蒸発しない", lng: -73.0, lat: -26.0, color: "#60A5FA" },
            { id: "andes", name: "アンデス山脈", sub: "東からの雨雲を遮断", lng: -67.5, lat: -23.5, color: "#FF4D4F" }
          ]
        },
        {
          text: "西側の海には南極からの冷たい『フンボルト寒流』が流れ、海水が冷えすぎて雨雲になるほど蒸発できません。",
          caption: [{ text: "西の海は", accent: false }, { text: "フンボルト寒流", accent: "cyan" }, { text: "で\n冷えすぎて雲ができない！", accent: false }],
          sectionLabel: "ブロック①：冷たい海",
          cameraStart: { center: [-73.0, -27.0], zoom: 4.4, pitch: 38, bearing: -8 },
          cameraEnd: { center: [-72.0, -23.5], zoom: 5.2, pitch: 44, bearing: 0 },
          windFlow: { from: [-75.5, -34.0], via: [-72.5, -26.5], to: [-71.2, -19.5], label: "冷たい海水 → 上昇気流が起きない" },
          pins: [{ id: "humboldt", name: "冷たい太平洋", sub: "霧は出ても雨にならない", lng: -72.0, lat: -24.0, color: "#60A5FA" }]
        },
        {
          text: "さらに東側には標高6,000メートル級のアンデス山脈がそびえ、アマゾン側からの湿った風を完全に壁のように遮断します。",
          caption: [{ text: "東の", accent: false }, { text: "アンデス山脈", accent: "amber" }, { text: "が\nアマゾンの雨雲を完全遮断！", accent: false }],
          sectionLabel: "ブロック②：巨大な壁",
          cameraStart: { center: [-65.0, -22.0], zoom: 4.4, pitch: 40, bearing: 10 },
          cameraEnd: { center: [-68.0, -23.5], zoom: 5.5, pitch: 48, bearing: 16 },
          pins: [
            { id: "amazon", name: "アマゾン側の湿気", sub: "山にぶつかり東側で雨", lng: -63.0, lat: -20.0, color: "#34D399" },
            { id: "andes", name: "アンデス山脈の壁", sub: "西のアタカマへ届かない", lng: -67.8, lat: -23.5, color: "#FF4D4F" }
          ]
        },
        {
          text: "雲がほとんど出ないおかげで、ここは世界一の天体観測地。日本も参加する巨大電波望遠鏡『アルマ』が置かれています。",
          caption: [{ text: "雲がないため", accent: false }, { text: "世界一の星空！", accent: "cyan" }, { text: "\n巨大望遠鏡『ALMA』が活躍", accent: "amber" }],
          sectionLabel: "世界最高峰の宇宙観測地",
          cameraStart: { center: [-67.75, -23.02], zoom: 5.8, pitch: 46, bearing: 12 },
          cameraEnd: { center: [-67.75, -23.02], zoom: 7.0, pitch: 52, bearing: 20 },
          pins: [{ id: "alma", name: "アルマ望遠鏡（標高5,000m）", sub: "日本も参加する国際天文台", lng: -67.75, lat: -23.02, color: "#38BDF8" }],
          metricCard: { title: "アタカマ砂漠のすごい用途", items: [{ label: "天体観測", value: "ALMA望遠鏡", color: "#38BDF8" }, { label: "NASA実験", value: "火星探査車テスト", color: "#F59E0B" }] }
        },
        {
          text: "海と山の配置ひとつで地球上に火星そっくりの環境が生まれるなんて面白いですよね。あなたは知ってましたか？",
          caption: [{ text: "寒流×アンデス山脈が生んだ\n", accent: false }, { text: "地球最乾のアタカマ砂漠！", accent: "amber" }, { text: "\nあなたは知ってた？", accent: "cyan" }],
          sectionLabel: "まとめ",
          cameraStart: { center: [-69.13, -23.86], zoom: 4.5, pitch: 32, bearing: 0 },
          cameraEnd: { center: [-70.0, -24.0], zoom: 2.8, pitch: 20, bearing: 0 },
          pins: [{ id: "atacama", name: "アタカマ砂漠", sub: "寒流×山脈のWブロック", lng: -69.13, lat: -23.86, color: "#F59E0B" }]
        }
      ]
    })
  },

  // 010: Russia & USA are only 3.8km apart (and 21 hours apart!)
  {
    file: "010_russia_usa_3800m.json",
    data: makeEpisode({
      slug: "russia_usa_3800m",
      title: "ロシアとアメリカは実はたった『3.8km』しか離れていない！しかも時差21時間 #雑学 #地理",
      topicBadge: "国境ミステリー検証",
      tags: ["雑学", "地理", "ロシア", "アメリカ", "世界地図", "Shorts"],
      beats: [
        {
          text: "大国アメリカとロシアって地球の反対側にあるイメージですよね？でも実は、たった3.8キロしか離れていないんです！",
          caption: [{ text: "アメリカとロシアは\n実はたった", accent: false }, { text: "3.8km", accent: "amber" }, { text: "の距離！\nしかも", accent: false }, { text: "時差21時間！？", accent: "cyan" }],
          sectionLabel: "意外すぎる超至近距離",
          cameraStart: { center: [-169.0, 65.77], zoom: 3.2, pitch: 25, bearing: 0 },
          cameraEnd: { center: [-169.0, 65.77], zoom: 5.4, pitch: 38, bearing: 0 },
          pins: [
            { id: "ru", name: "ロシア（東端）", sub: "チュクチ半島", lng: -170.5, lat: 66.0, color: "#FF4D4F" },
            { id: "us", name: "アメリカ（西端）", sub: "アラスカ", lng: -167.5, lat: 65.6, color: "#38BDF8" }
          ]
        },
        {
          text: "場所はアラスカとシベリアの間、ベーリング海峡のど真ん中に浮かぶ2つの小さな島『ダイオミード諸島』です。",
          caption: [{ text: "ベーリング海峡に浮かぶ\n", accent: false }, { text: "ダイオミード諸島", accent: "cyan" }, { text: "\n肉眼で見える近さ！", accent: "amber" }],
          sectionLabel: "海峡のど真ん中へズーム",
          cameraStart: { center: [-169.0, 65.77], zoom: 5.4, pitch: 38, bearing: 0 },
          cameraEnd: { center: [-169.0, 65.77], zoom: 8.2, pitch: 48, bearing: 8 },
          routeArc: { from: [-169.07, 65.78], to: [-168.95, 65.76], color: "#F59E0B", arcLiftDeg: 0, label: "わずか 約3.8km！" },
          pins: [
            { id: "big", name: "ビッグ・ダイオミード", sub: "ロシア領", lng: -169.07, lat: 65.78, color: "#FF4D4F" },
            { id: "little", name: "リトル・ダイオミード", sub: "アメリカ領", lng: -168.95, lat: 65.76, color: "#38BDF8" }
          ]
        },
        {
          text: "西側がロシア領、東側がアメリカ領。2つの島の間はたった3.8キロなので、晴れた日は相手の島がハッキリ見えます。",
          caption: [{ text: "西が", accent: false }, { text: "ロシア", accent: "amber" }, { text: "・東が", accent: false }, { text: "アメリカ", accent: "cyan" }, { text: "\n冬は海が凍って歩いて渡れる距離！", accent: false }],
          sectionLabel: "3.8kmの国境海峡",
          cameraStart: { center: [-169.0, 65.77], zoom: 8.2, pitch: 48, bearing: 8 },
          cameraEnd: { center: [-169.0, 65.77], zoom: 7.4, pitch: 42, bearing: -6 },
          pins: [
            { id: "big", name: "ロシア領（明日島）", sub: "UTC +12", lng: -169.07, lat: 65.78, color: "#FF4D4F" },
            { id: "little", name: "アメリカ領（昨日島）", sub: "UTC -9", lng: -168.95, lat: 65.76, color: "#38BDF8" }
          ],
          metricCard: { title: "2つの島の別名", items: [{ label: "ロシア側", value: "明日の島 (UTC+12)", color: "#FF4D4F" }, { label: "アメリカ側", value: "昨日の島 (UTC-9)", color: "#38BDF8" }] }
        },
        {
          text: "さらに面白いのが時刻のズレ！この3.8キロの隙間に『国際日付変更線』が通っているため、時差はなんと21時間もあります。",
          caption: [{ text: "間に", accent: false }, { text: "国際日付変更線", accent: "amber" }, { text: "が通り\n3.8km先が", accent: false }, { text: "21時間後の未来！", accent: "cyan" }],
          sectionLabel: "未来が見える島",
          cameraStart: { center: [-169.0, 65.77], zoom: 7.2, pitch: 38, bearing: 0 },
          cameraEnd: { center: [-169.0, 65.77], zoom: 6.4, pitch: 32, bearing: 0 },
          chart: {
            title: "わずか3.8kmのギャップ",
            subtitle: "アメリカ側からロシア側を見ると『明日』が見える",
            bars: [
              { city: "2島間の時差", value: 21, statText: "21時間差（ほぼ1日！）", color: "#FF4D4F" },
              { city: "2島間の距離", value: 3.8, statText: "わずか 3.8 km", color: "#38BDF8" }
            ]
          }
        },
        {
          text: "たとえばアメリカ側が日曜日の朝9時のとき、目の前のロシア側はすでに月曜日の朝6時。文字通り『明日を眺める』ことができます。",
          caption: [{ text: "米側が", accent: false }, { text: "日曜 朝9時", accent: "cyan" }, { text: "のとき\n目の前の露側は", accent: false }, { text: "月曜 朝6時！", accent: "amber" }],
          sectionLabel: "タイムマシンみたいな海",
          cameraStart: { center: [-169.0, 65.77], zoom: 6.4, pitch: 34, bearing: 0 },
          cameraEnd: { center: [-169.0, 65.77], zoom: 5.5, pitch: 30, bearing: 5 },
          metricCard: { title: "同じ瞬間の時計", items: [{ label: "アメリカ側", value: "日曜 09:00", color: "#38BDF8" }, { label: "ロシア側", value: "月曜 06:00", color: "#FF4D4F" }] }
        },
        {
          text: "ちなみに1867年、ロシアがアラスカをアメリカに売却したときに、この2つの島の間に国境線が引かれました。",
          caption: [{ text: "1867年の", accent: false }, { text: "アラスカ売却", accent: "amber" }, { text: "で\n2つの島の間に国境が誕生！", accent: false }],
          sectionLabel: "歴史が生んだ国境線",
          cameraStart: { center: [-165.0, 64.0], zoom: 3.8, pitch: 28, bearing: 0 },
          cameraEnd: { center: [-160.0, 63.0], zoom: 3.2, pitch: 22, bearing: 0 },
          pins: [
            { id: "ru", name: "ロシア（旧アラスカ領主）", sub: "1867年に売却", lng: -174.0, lat: 66.0, color: "#FF4D4F" },
            { id: "ak", name: "アラスカ（米国購入）", sub: "720万ドルで売買", lng: -152.0, lat: 64.0, color: "#38BDF8" }
          ]
        },
        {
          text: "地図の端っこに描かれがちな2つの国が、実は地球儀の裏側ではお隣さんだったんですね！",
          caption: [{ text: "露米は実は", accent: false }, { text: "3.8kmのお隣さん！", accent: "amber" }, { text: "\nあなたは知ってた？", accent: "cyan" }],
          sectionLabel: "まとめ",
          cameraStart: { center: [-169.0, 65.77], zoom: 3.6, pitch: 24, bearing: 0 },
          cameraEnd: { center: [-169.0, 62.0], zoom: 2.3, pitch: 15, bearing: 0 },
          pins: [{ id: "diomede", name: "ダイオミード諸島", sub: "距離3.8km・時差21時間", lng: -169.0, lat: 65.77, color: "#F59E0B" }]
        }
      ]
    })
  }
];

const queueDir = path.join(STUDIO_ROOT, "episodes", "queue");
fs.mkdirSync(queueDir, { recursive: true });

for (const ep of EPISODES) {
  const outPath = path.join(queueDir, ep.file);
  fs.writeFileSync(outPath, JSON.stringify(ep.data, null, 2), "utf8");
  console.log(`Wrote ${ep.file} (${ep.data.beats.length} beats)`);
}
console.log(`Seeded ${EPISODES.length} verified episodes into episodes/queue/`);
