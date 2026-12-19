import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

// 前端原始碼在 web/（根目錄的 index.html 是舊版，P2 搬完資料前保留）
export default defineConfig({
  root: 'web',
  envDir: '..',
  build: { outDir: '../dist', emptyOutDir: true },
  server: { host: '127.0.0.1', port: 5173, strictPort: true },
  resolve: { alias: { '@': fileURLToPath(new URL('./web/src', import.meta.url)) } },
  plugins: [
    vue(),
    tailwindcss(),
    VitePWA({
      registerType: 'prompt', // 有新版時由 PwaUpdate 元件提示使用者更新
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: '寶貝吃什麼',
        short_name: '寶貝吃什麼',
        description: '寶寶副食品的食譜、備餐與用餐記錄',
        lang: 'zh-Hant-TW',
        theme_color: '#fdfbf6',
        background_color: '#fdfbf6',
        display: 'standalone',
        start_url: '/',
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // 只快取 app 本身的檔案；不快取 Supabase API（規格：不做離線資料）
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        navigateFallback: '/index.html',
      },
    }),
  ],
  test: {
    root: '.',
    include: ['web/src/**/*.test.ts'],
    environment: 'jsdom',
  },
})
