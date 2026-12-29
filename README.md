# South Island, Slowly · 南島慢旅行

[正式網站](https://ateam1316-cpu.github.io/south-island-guide/) · [English](https://ateam1316-cpu.github.io/south-island-guide/en/) · [探索地圖](https://ateam1316-cpu.github.io/south-island-guide/explore/) · [新版行程](https://ateam1316-cpu.github.io/south-island-guide/plan/)

## 本版範圍

100 個自然景點，中英文介紹及獨立可索引頁面。48 筆來自原指南的自然景點，新增 52 筆。原有 62 筆景點、70 筆美食、16 天範例及舊版編輯器保留。英文飲食頁提供原店名、地址、預算及官方菜單，完整原中文飲食筆記另有連結。

- 探索地圖依風景、步行預留上限及地區篩選。可選城鎮基地或在地圖點選住宿參考點，按直線距離篩選與排序。同圖可加入原指南美食。
- 最多比較 3 處景點的景觀、步行、總停留、體力和距離。手機用比較卡呈現。
- 新版編輯器支援拖曳、上下移動、跨天搬移、日期、時間、備註、自訂介紹、當天順序示意、列印與 JSON 匯入匯出。沿用 south-island-plan-v1，原資料不自動覆蓋。
- 地圖線段只示意順序。住宿城鎮點為概略中心。景點座標是景區或路線參考，不是已確認停車入口。
- 訪客同意後才載入免費 GA4。未啟用廣告個人化，不傳送行程、住宿自選座標、日期、搜尋文字、備註或表單內容。

## 資料與查核

`data/nature.json` 保存中英文名稱、獨立撰寫的摘要、景觀分類、時間預留、座標精度、來源網址與日期。原指南資料保留 2026-12-11 的查核日期。新增 52 筆查閱 DOC、地方旅遊組織及營運者網頁，日期為 2026-12-29。時間與體力為編輯規劃值，不表示即時開放或安全認證，沒有保證免門票、免停車費、無障礙或可涉水。

`walkMinutes` 是所述往返／環線路線的規劃值，不是單程。`walkBasis` 保留原時間欄位的含義或待確認狀態。`stayMinutes` 另加編輯停留預算，仍不含開車。DOC 地圖範圍中心以 NZTM2000 轉 WGS84。原 OSM 資料與新增建置時結果都列明來源。Tōtaranui 已選 Abel Tasman 的海灘，不是同名的 Queen Charlotte Sound。

## 修改與驗證

修改資料、`assets/nature.js`、`assets/nature.css` 或 `assets/analytics.js` 後執行 `python3 scripts/build-demo.py`。建置只需 Python 標準庫，不會呼叫付費 API 或地址查詢服務。生成頁面需一起提交。`data/page-updates.json` 依內容雜湊保留各頁實際更新日，沒有變更的重建不會刷新日期。

執行 `python3 tests_demo.py` 驗證資料、來源、座標、內部連結及 SEO。瀏覽器測試使用 Playwright，設定 `SOUTH_CHROMIUM` 指向現有 Chromium 後執行 `python3 tests_browser.py`。測試攔截所有外部圖磚和 GA4 請求，不污染正式統計。GitHub Pages 繼續發布 main 根目錄，不需後端資料庫或付費方案。

## GA4

沿用已授權的免費 GA4 資源，測量 ID G-L0PZSQJP5N。以網頁路徑 `/south-island-guide/` 篩選本網站。Cookie 前綴 `south_island` 與同源其他網站區分。訪客可從頁尾撤回，分析 Cookie 最長 180 天。以當月回訪使用者除以當月使用者總數計算回訪率，只涵蓋同意且沒有封鎖分析的瀏覽器。

| 事件 | 用途 | 可傳送參數 |
| --- | --- | --- |
| place_select | 從名單、地圖或獨立景點頁查看內容 | place_id、interaction |
| map_interaction | 拖曳、縮放、查看群集、結果範圍、選住宿點及行程順序圖 | interaction |
| itinerary_add | 成功加入且儲存到某一天 | place_id |
| itinerary_reorder | 拖曳或上下按鈕調整順序 | interaction |
| compare_select | 加入或移除比較清單 | place_id |
| filter_change | 改變固定選項篩選條件 | interaction |

GA4 已登錄 South Island place ID（place_id）及 Interaction type（interaction）事件維度。可在探索報表按景點 ID 及事件名稱分析，或從網頁路徑篩選 /south-island-guide/，以當月回訪使用者及使用者總數檢查回訪。

只傳固定事件、固定操作名稱與資料庫 ID，沒有使用者輸入文字。拒絕分析不影響網站功能。地圖仍會向 OSM 要求當前視窗圖磚，網站也有代管連線紀錄。

## 授權與備註

Leaflet 1.9.4 授權保留於 `assets/vendor/leaflet/LICENSE`。OSM 衍生位置資料依 ODbL-1.0，見 `data/MAP-LICENSE.md`。照片來源、作者、授權見 `data/photos.json`。新增 52 處沒有使用未授權照片。無自動更新景點營運資訊或即時導航服務。
