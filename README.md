# 南島慢旅行

公開的南島景點、美食與自駕範例，使用靜態 HTML / CSS / JavaScript 及 JSON。

- [網站首頁](https://ateam1316-cpu.github.io/south-island-guide/)
- [景點圖鑑](https://ateam1316-cpu.github.io/south-island-guide/attractions/)
- [美食指南](https://ateam1316-cpu.github.io/south-island-guide/food/)
- [16 天範例行程](https://ateam1316-cpu.github.io/south-island-guide/itinerary/)
- [互動行程編輯器](https://ateam1316-cpu.github.io/south-island-guide/planner/)

## 資料

`data/attractions.json` 收錄 62 處景點；`data/foods.json` 收錄 70 筆飲食選擇。每筆都有穩定 ID、地區、介紹、來源和地圖連結。`data/itinerary-template.json` 是可編輯的 16 天公開範例，以 `catalogId` 連結景點或美食。`data/itinerary-guide.json` 保留每日詳細建議。

## 編輯與保存

個人行程只存在使用者瀏覽器的 localStorage。沒有登入、伺服器資料庫、追蹤程式或自動上傳；換瀏覽器前請匯出 JSON。匯入會驗證格式和資料庫 ID。個人時間、日期、備註及介紹修改只影響本機行程副本，不改動公開資料庫。

## 本機預覽

以任一靜態 HTTP 伺服器啟動此目錄，例如 `python -m http.server 3000`，開啟 `http://localhost:3000/`。互動編輯器需要 HTTP(S) 以讀取 JSON。

## 發布

GitHub Pages 使用 `main` 分支根目錄。無需建置、API 金鑰或付費服務。公開資料不含姓名、私人訂位、實際旅遊日期或原始 PDF。

資料取自原旅遊指南，查核時間為 2026 年 12 月。價格、路況與營業時間需出發前重查。照片沿用原文件的 Wikimedia Commons 素材；作者、原圖與授權見 `data/photos.json` 及各頁照片說明。照片經縮放與壓縮，保留原有授權。
