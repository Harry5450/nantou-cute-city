# 🏡 南投市區 3D 可愛等角視地圖

👉 **線上互動版**：https://harry5450.github.io/nantou-cute-city/

以日系卡通 3D 等角視（Isometric）風格呈現台灣南投市區到八卦山脈，所有道路、河川、建築與地形高程皆依據真實地理相對位置等比例建置。

## 資料來源
- **OpenStreetMap**：道路路網、貓羅溪等水系、公園／農田／學校等土地利用
- **Overture Maps**：7,831 棟真實建築輪廓
- **AWS Terrain Tiles**：真實地形高程 DEM（貓羅溪谷地至八卦山脈）
- **Open-Meteo**：南投市區即時氣溫與風速（驅動樹木搖曳與雲朵飄動）

## 主要地標
- 🏮 配天宮
- 📜 藍田書院
- 🏛️ 南投縣政府
- 🏢 南投市公所
- 🏟️ 南投縣體育場
- 🍶 南投酒廠
- 🏞️ 貓羅溪
- 🌉 猴探井天空之橋

## 本地開發與建置
```bash
npm install
npm run dev      # 開發模式
npx vite build   # 打包成單一 HTML (dist/index.html)
```
