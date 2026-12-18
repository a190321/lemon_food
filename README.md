# 檸檬煮食記錄

記錄煮了哪些菜、吃得如何的手機網頁，裡面也有一週的備餐卡。前端是單一 HTML 檔，後端用 Google Apps Script，資料存在 Google 試算表。

## 檔案

| 檔案 | 說明 |
|---|---|
| `index.html` | 前端。HTML、CSS、JS 都在同一個檔案，不需要建置 |
| `Code.gs` | 後端。Google Apps Script 網頁應用程式，負責讀寫試算表 |

## 資料格式

資料存在試算表的 `records` 工作表，第一列是欄位名稱。工作表不存在時，`sheet_()` 會自動建立；每次執行時也會把 A、B 兩欄（`id`、`date`）設成純文字格式。

| 欄位 | 說明 | 值 |
|---|---|---|
| `id` | 唯一識別 | 前端以 `Date.now().toString()` 產生 |
| `date` | 日期 | `YYYY-MM-DD`，預設為裝置的本地日期 |
| `dish` | 菜名 | 必填 |
| `ingredients` | 食材 | 自由文字，以「、」分隔 |
| `reaction` | 反應 | `愛吃` / `普通` / `不吃` / 空 |
| `amount` | 吃了多少 | `吃光` / `大半` / `一半` / `幾口` / 空 |
| `note` | 備註 | 自由文字 |

## 後端 API（`Code.gs`）

部署後的網頁應用程式網址就是 API 端點。

- **`GET`**：回傳全部記錄的 JSON 陣列。試算表裡已經被轉成 Date 的值，會依試算表時區轉回 `yyyy-MM-dd`。
- **`POST`**：body 是 JSON 字串，用 `LockService` 保證同一時間只有一個寫入。
  - `{"action":"add","rec":{...}}`：新增一列。如果同一個 `id` 已經存在，就略過不寫（冪等）。
  - `{"action":"delete","id":"..."}`：刪除 `id` 相符的列。重複執行也沒有影響。
  - 成功回 `{"ok":true}`，失敗回 `{"ok":false,"error":"..."}`。

前端送 POST 時不設定 `Content-Type`，所以會當成 simple request 送出，不會觸發 CORS preflight。這是 Apps Script 能被外部網頁呼叫的關鍵，修改時要保留這個寫法。

## 前端（`index.html`）

頁面分成兩個分頁，網址加上 `#plan` 會直接打開備餐卡：

- **📝 記錄**：統計（總數、愛吃、最近 7 天）、新增記錄、可依反應篩選的歷史列表
- **🍱 備餐卡**：週一到週五的菜單、採買清單、煮的順序、兩道食譜、冷凍與加熱說明
  - 點某一天，會帶入那道菜和本週那天的日期，然後切到記錄分頁。
  - 採買清單的勾選狀態存在 `localStorage`，可以用「清除勾選」重設。

**設定**：script 最上方的 `API_URL`。留空的話，資料只存在這支手機。

**localStorage keys**（定義在 `LS`）

| key | 內容 |
|---|---|
| `lemonFood` | 沒設定 `API_URL` 時的全部資料。舊版同步失敗時也會存在這裡 |
| `lemonFoodCache` | 上次從雲端讀到的資料，離線時拿來顯示 |
| `lemonFoodPending` | 還沒同步成功的操作佇列 |
| `lemonShop` | 採買清單勾了哪幾項 |

**同步流程**

1. 新增和刪除都先在畫面上生效，接著 `enqueue()` 放進 `lemonFoodPending`，再呼叫 `flush()`。
2. `flush()` 依序送出佇列裡的操作，收到 `ok:true` 才把那一筆移除；失敗的就留在佇列裡。
3. `load()` 先顯示快取，再抓雲端資料，用 `applyPending()` 把還沒送出的操作疊上去，最後呼叫 `flush()`。
4. 這些時候會自動重試：網路恢復（`online`）、切回這個 app（`visibilitychange`）、下次打開頁面。
5. 還沒同步的記錄會標上「未同步」。
6. 舊版留在 `lemonFood` 裡、但雲端沒有的記錄，由 `checkLegacy()` 列出來，讓使用者選擇要上傳還是捨棄。

**日期**：`normDate()` 會把非 `YYYY-MM-DD` 格式的日期轉回 `YYYY-MM-DD`，以相容舊資料。

**常用菜**：放在 `#preset` 的按鈕上，用 `data-dish` 和 `data-ing` 設定菜名與食材。備餐卡 `#week` 裡每一天的 `data-dish` 也會到這裡找對應的食材。

**XSS**：所有輸出的內容都經過 `esc()` 跳脫。

## 部署

1. 新增一個 Google 試算表，從選單「擴充功能 → Apps Script」打開編輯器，貼上 `Code.gs`。
2. 選「部署 → 新增部署作業 → 網頁應用程式」，執行身分選「我」，存取權選「任何人」。
3. 把拿到的網址填進 `index.html` 的 `API_URL`。
4. 把 `index.html` 放到任一個靜態託管服務，例如 GitHub Pages、Cloudflare Pages 或 Netlify。

修改 `Code.gs` 之後，要在「管理部署作業」裡編輯原本的部署並選「新版本」，網址才會維持不變。

## 已知限制

- **沒有驗證**：任何拿到網址的人都能讀取、新增、刪除資料。
- **只有兩道固定菜色**：備餐卡寫死在 HTML 裡，換菜色要直接改檔案。
- **不能編輯**：已經存下的記錄只能刪除後重新新增。
