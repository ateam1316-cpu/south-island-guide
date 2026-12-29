# 南島慢旅行

公開的南島景點、美食與自駕範例，使用靜態 HTML / CSS / JavaScript 及 JSON。

- [網站首頁](https://ateam1316-cpu.github.io/south-island-guide/)
- [景點圖鑑](https://ateam1316-cpu.github.io/south-island-guide/attractions/)
- [美食指南](https://ateam1316-cpu.github.io/south-island-guide/food/)
- [景點美食互動地圖](https://ateam1316-cpu.github.io/south-island-guide/map/)
- [16 天範例行程](https://ateam1316-cpu.github.io/south-island-guide/itinerary/)
- [互動行程編輯器](https://ateam1316-cpu.github.io/south-island-guide/planner/)

## 資料

`data/attractions.json` 收錄 62 處景點；`data/foods.json` 收錄 70 筆飲食選擇。每筆都有穩定 ID、地區、介紹、來源和地圖連結。`data/itinerary-template.json` 是可編輯的 16 天公開範例，以 `catalogId` 連結景點或美食。`data/itinerary-guide.json` 保留每日詳細建議。

`data/areas.json` 將景點與美食對應到 13 個共用旅遊地區，包含地區特色、時間抓法、精選名單與可帶入行程的組合。地區分類與精選屬編輯建議，不是新的營業或價格查核。飲食預算分組依原估值上限，原價目及 M／B 依據保留。

## 更新景點與美食頁面

修改公開 JSON 後，執行 `python scripts/build-catalog.py` 重建兩頁；不需要私人 PDF。`data/catalog-notes.json` 保存原指南補充說明。頁面預設顯示精選，搜尋及條件篩選涵蓋完整資料，網址可使用 `?area=cook` 等地區參數，搭配穩定的景點／美食錨點。

## 共用互動地圖

地圖將 62 處景點與 70 筆飲食選擇放在同一畫面，可按 13 個地區、類型及關鍵字篩選。相近或相同位置會合併成數字標記；點選可查看名單與完整介紹，再加入既有行程。網址支援 `map/?area=cook` 或 `map/?place=f16`。

`data/map-points.json` 是輕量的位置資料庫，以 `catalogId` 連結原介紹；`data/map-location-selections.json` 保存逐筆審閱的 OpenStreetMap 參考 ID 或公開地址結果。景區、步道路段、餐車停靠道路及僅核對地址的標記都有精度與提醒，不將範圍中心誤稱為停車入口。

位置資料只在建置時取得並快取，瀏覽網站不會呼叫地址查詢服務。底圖使用 OpenStreetMap 標準圖磚，依使用者當下視窗載入，保留可見歸屬與瀏覽器快取；不預抓離線圖磚。底圖暫時無法連線時，位置名單、介紹與加入行程仍可使用。沒有 API 金鑰、付費地圖方案、登入或使用者定位要求。

Leaflet 1.9.4 已隨站台保存，授權見 `assets/vendor/leaflet/LICENSE`。OSM 衍生位置資料依 ODbL-1.0 提供，見 `data/MAP-LICENSE.md`。更新已審閱位置後執行 `python scripts/build-map-points.py`；更新導覽與靜態檔版本可執行 `python scripts/update-map-navigation.py`。

## 編輯與保存

個人行程只存在使用者瀏覽器的 localStorage。沒有登入、伺服器資料庫、追蹤程式或自動上傳；換瀏覽器前請匯出 JSON。匯入會驗證格式和資料庫 ID。個人時間、日期、備註及介紹修改只影響本機行程副本，不改動公開資料庫。

## 本機預覽

以任一靜態 HTTP 伺服器啟動此目錄，例如 `python -m http.server 3000`，開啟 `http://localhost:3000/`。互動編輯器需要 HTTP(S) 以讀取 JSON。

## 發布

GitHub Pages 使用 `main` 分支根目錄。無需建置、API 金鑰或付費服務。公開資料不含姓名、私人訂位、實際旅遊日期或原始 PDF。

資料取自原旅遊指南，查核時間為 2026 年 12 月。價格、路況與營業時間需出發前重查。照片沿用原文件的 Wikimedia Commons 素材；作者、原圖與授權見 `data/photos.json` 及各頁照片說明。照片經縮放與壓縮，保留原有授權。
