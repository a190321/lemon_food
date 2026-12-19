# 寶貝吃什麼

寶寶副食品的食譜、備餐計畫與用餐記錄。以家庭為單位共用，食譜可以分享給其他家庭。

- 規格：[docs/spec.md](docs/spec.md)
- 環境設定與部署：[docs/setup.md](docs/setup.md)

## 技術

Vue 3 + TypeScript + Vite + Tailwind CSS（PWA）／Supabase（Postgres、Auth、RLS）／Cloudflare Workers

## 快速開始

```bash
npm install
npm run db:start      # 需要 Docker Desktop
copy .env.example .env  # Windows（Mac/Linux 用 cp）；填入 npx supabase status -o env 的 API_URL 與 ANON_KEY
npm run dev
```

## 目錄

| 路徑 | 說明 |
|---|---|
| `web/` | 前端原始碼 |
| `supabase/migrations/` | 資料庫 schema 與 RLS 權限 |
| `supabase/tests/` | RLS 權限測試 |
| `e2e/` | 端對端測試 |
| `docs/` | 規格與設定文件 |
| `index.html`、`Code.gs` | **舊版**（單一 HTML + Google Apps Script），GitHub Pages 還在使用；P2 搬完資料後移除 |

## 進度

| 階段 | 內容 | 狀態 |
|---|---|---|
| P1 基礎 | 專案架構、schema、RLS、Google 登入、家庭邀請、寶寶管理 | ✅ 已上線 |
| P2 記錄 | 用餐記錄、統計、搬遷舊資料 | ✅ 已上線 |
| P3 食譜 | 食譜編輯、食材字典、過敏與月齡提示 | ✅ 已上線 |
| P4 預計要煮 | 預計要煮清單、採買清單 | ✅ 已上線 |
| P5 分享 | 公開食譜、收藏、複製 | |
| P6 上線準備 | 隱私權政策、刪除帳號、監控、備份 | |
