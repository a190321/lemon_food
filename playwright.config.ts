import { defineConfig } from '@playwright/test'

// 本機端對端測試：需要先 npm run db:start；使用開發用測試帳號登入（不經過 Google）
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: false,
  use: { baseURL: 'http://127.0.0.1:5173', channel: 'msedge', locale: 'zh-TW', viewport: { width: 400, height: 860 } },
  webServer: { command: 'npm run dev', url: 'http://127.0.0.1:5173', reuseExistingServer: true },
})
