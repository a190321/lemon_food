# 環境設定與部署

照順序做一次就好，大約 30 分鐘。做完後 `main` 分支每次 push 都會自動部署。

## 1. 本機開發

需要：Node.js LTS、Docker Desktop（要先開著）。

```bash
npm install
npm run db:start            # 啟動本機 Supabase（第一次會下載映像檔）
npx supabase status -o env  # 取得 API_URL 與 ANON_KEY
copy .env.example .env      # Windows cmd；Mac/Linux 用 cp。已經有 .env 就跳過，不然會被蓋掉
                            # 打開 .env 填入 VITE_SUPABASE_URL、VITE_SUPABASE_ANON_KEY
npm run dev                 # http://127.0.0.1:5173
```

本機的登入頁有「開發用測試帳號」，輸入任意 email 就能登入，不用設定 Google。

| 指令 | 用途 |
|---|---|
| `npm run db:reset` | 清空本機資料庫，重新套用 migration |
| `npm run db:test` | RLS 權限測試（pgTAP） |
| `npm run db:types` | schema 改了之後重新產生 TypeScript 型別 |
| `npm test` | 單元測試 |
| `npx playwright test` | 端對端測試（使用電腦上的 Edge） |
| `npm run lint` / `npm run typecheck` / `npm run build` | 檢查與建置 |

**新增 migration**：`npx supabase migration new <名稱>`，寫好後 `npm run db:reset`、`npm run db:test`、`npm run db:types`。

## 2. Supabase 正式專案

1. 到 https://supabase.com 註冊，新增專案 `lemon-food`，區域選 **Northeast Asia (Tokyo)**。資料庫密碼請存進密碼管理器。
2. 在本機連結專案並推送 schema：
   ```bash
   npx supabase login
   npx supabase link --project-ref <專案 ref，在網址 /project/ 後面那段>
   npx supabase db push --remote   # 一定要加 --remote，不然只會推到本機
   ```
3. Dashboard →「Authentication → Sign In / Providers」：
   - **Email：關閉**（正式環境只用 Google 登入）
   - Google：等第 3 步拿到 Client ID 再回來開
4. Dashboard →「Project Settings → API」：記下 **Project URL** 和 **anon / publishable key**，第 4 步要用。
   **service_role key 絕對不要放進前端或 repo。**

## 3. Google 登入（OAuth 用戶端）

1. 到 https://console.cloud.google.com 新增專案 `lemon-food`。
2.「API 和服務 → OAuth 同意畫面」：
   - User Type 選「外部」，填 App 名稱「寶貝吃什麼」和支援 email。
   - 自用階段維持「**測試中**」：到「目標對象 → 測試使用者」加入要登入的 Gmail，**自己的帳號也要加**。不在名單上的帳號不能登入。
   - 如果某個帳號被判定「不符合資格」：先檢查拼字；Family Link 兒童帳號和公司、學校的 Workspace 帳號常會這樣，請改用個人 Gmail。
   - 要開放給其他家庭時，在「品牌宣傳」填好應用程式名稱、支援 email、開發人員聯絡資訊（先不要上傳 logo，上傳了會觸發品牌驗證），再到「目標對象」按「發布應用程式」。只要求 email、名稱、大頭貼時不需要送審。
3.「憑證 → 建立憑證 → OAuth 用戶端 ID」：
   - 類型：網頁應用程式
   - 已授權的 JavaScript 來源：`https://<你的 pages 網址>.pages.dev`
   - 已授權的重新導向 URI：`https://<專案 ref>.supabase.co/auth/v1/callback`
4. 把 **Client ID** 和 **Client Secret** 填到 Supabase Dashboard 的 Google provider，然後啟用。
5. Supabase Dashboard →「Authentication → URL Configuration」：
   - Site URL：`https://<你的 pages 網址>.pages.dev`
   - Redirect URLs：加上 `https://<你的 pages 網址>.pages.dev/**`
6. **Google 登入按鈕**（讓 Google 畫面顯示我們的網址，而不是 `xxx.supabase.co`）：
   - 回到第 3 步的 OAuth 用戶端，在「已授權的 JavaScript 來源」加上：
     - `https://lemon-food.<帳號子網域>.workers.dev`（正式網址）
     - `http://localhost` 和 `http://localhost:5173`（本機測試用，Google 規定兩個都要加）
   - 把同一個 **Client ID**（不是 Secret）設成 Cloudflare 的建置變數 `VITE_GOOGLE_CLIENT_ID`（見第 4 步）。Client ID 是公開值，可以放在前端。
   - 沒設定 `VITE_GOOGLE_CLIENT_ID` 時，登入頁會退回原本的轉址登入，一樣能用，只是畫面會顯示 `xxx.supabase.co`。
   - Google 的設定可能要幾分鐘才會生效；如果按鈕出現「origin is not allowed」，等一下再試。

## 4. Cloudflare Workers（靜態網站）

部署設定已經寫在 repo 的 `wrangler.jsonc`（輸出目錄 `dist`、單頁應用路由）。

1. 到 https://dash.cloudflare.com →「Workers & Pages → 建立 → 匯入存放庫（Import a repository）」，選 GitHub 的 `lemon_food`。
2. 建置設定：
   | 項目 | 值 |
   |---|---|
   | 專案名稱 | `lemon-food`（**要和 `wrangler.jsonc` 的 `name` 一致**） |
   | 生產分支 | `main` |
   | 建置命令 | `npm run build` |
   | 部署命令 | `npx wrangler deploy`（預設值） |
3. 「設定 → 建置 → 變數和祕密」（**建置變數**，不是執行階段變數；Vite 在 build 時才會讀取）：
   | 名稱 | 值 |
   |---|---|
   | `VITE_SUPABASE_URL` | 第 2 步的 Project URL |
   | `VITE_SUPABASE_ANON_KEY` | 第 2 步的 anon / publishable key |
   | `VITE_GOOGLE_CLIENT_ID` | 第 3 步的 OAuth Client ID（選填，見第 3 步第 6 點） |
   | `NODE_VERSION` | `24` 以上的 LTS 版本 |
4. 部署完成後會得到 `https://lemon-food.<帳號子網域>.workers.dev`，回到第 3 步把這個網址填進 Google 和 Supabase 的設定（下文的「pages 網址」都換成這個網址）。

## 5. 上線後檢查

- 用你的 Google 帳號登入 → 建立家庭 → 新增寶寶。
- 設定頁產生邀請連結，傳給家人，對方登入後要能加入。
- 手機用 Safari 開啟 →「分享 → 加入主畫面」。之後部署新版時，App 裡會出現「有新版本了」的提示。
