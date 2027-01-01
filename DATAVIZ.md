# Dataviz.jp フォークの保存と公開シェア

このリポジトリは kepler.gl の dataviz.jp フォーク。上流ドキュメントの「client-side only / Dropbox のみ」は、このフォークの Dataviz Cloud 経路には当てはまらない。

公開 URL 形は **`/shares/:id`**。`share.html` に寄せない。

## Identity

| 項目 | 値 |
|---|---|
| `appName` | `kepler-gl` |
| 公開ホスト | https://kepler-gl.dataviz.jp |
| プロジェクト保存 | `dataviz-tool-header` + Dataviz Cloud provider |
| publish 関数 | `publish-kepler-gl-share` |
| 読取関数 | `get-kepler-gl-share` |
| テーブル | `kepler_gl_shares` |
| スナップショット | Storage バケット `kepler-gl-shares` |
| 公開 URL | `/shares/:id` |

## 流れ

1. マップを Dataviz Cloud に保存する（未保存では公開しない）。
2. 公開シェア時、クライアントは `POST functions/v1/publish-kepler-gl-share` を呼ぶ。
   - Header: `X-Dataviz-Authorization: Bearer <dataviz access token>`
   - Body: `{ projectId, fallbackTitle }`
3. Edge Function が `api.dataviz.jp` の保存プロジェクトを読み、`kepler_gl_shares` を `source_project_id` 単位で更新する。
   - 保存プロジェクトの JSON は数十 MB になるので、Edge Function はパースしない。`api.dataviz.jp` のレスポンスをストリームのまま Storage へ渡す（Edge Function の上限はメモリ 256MB・CPU 2 秒）。
   - 所有者とプロジェクト名は `projects` テーブルの行から読む。タイトルはクライアントが送る `fallbackTitle`、なければプロジェクト名。
4. 公開 URL は `https://kepler-gl.dataviz.jp/shares/<id>`。

実装: `examples/demo-app/src/cloud-providers/dataviz/dataviz-provider.js`

上流の画像 / CSV / HTML / JSON / Dropbox 書き出しは `docs/user-guides/k-save-and-export.md` のまま。

このフォークでは「画像を出力」に SVG 形式を追加している。geojson / point / arc / line レイヤーはベクター、Heatmap と背景地図は画像として、それぞれ別グループに入れる（`src/utils/src/export-svg.ts`、`src/components/src/svg-export-container.tsx`）。ZIP 出力を選ぶと、SVG と背景地図・Heatmap の PNG ファイルを 1 つの ZIP にまとめる。

## ラスター・データ・エディタのスタイル

[ラスター・データ・エディタ](https://data-visualization-lectures.github.io/raster-style-editor/)（`data-visualization-lectures/raster-style-editor`）の「kepler.gl 用」で書き出した `data:` URL を、「マップスタイル追加」のスタイル URL に貼り付けると背景地図として使える。

そのスタイルは次の変換でタイルを読む。変換処理は `examples/demo-app/src/utils/raster-style-lab-protocols.js` にあり、`main.js` で MapLibre に登録している。エディタ側の `kepler/raster-style-lab-protocols.js` と同じ内容に保つ。

- `gsidem://`：地理院の標高タイルを、陰影用の raster-dem として読む
- `gsirelief://`：地理院の標高タイルを、段彩を塗った画像タイルにする
- `labcog://`：Web メルカトル（EPSG:3857）の Cloud Optimized GeoTIFF から、タイルの範囲だけを geotiff.js で読み、色を付けた画像タイルにする（単バンドと衛星画像）

MapLibre 3.6.2 は `color-relief` レイヤーと `hillshade-method` を持たないので、段彩は画像タイルとして渡し、陰影は standard になる。
