<script setup lang="ts">
import { useRegisterSW } from 'virtual:pwa-register/vue'

// 有新版本時提示，使用者按了才更新（解決「部署了但手機還是舊版」）
const { needRefresh, updateServiceWorker } = useRegisterSW({
  onRegisteredSW(_url, reg) {
    if (reg) setInterval(() => reg.update(), 60 * 60 * 1000) // 每小時檢查一次
  },
})
</script>

<template>
  <div
    v-if="needRefresh"
    class="fixed inset-x-4 z-20 mx-auto flex max-w-[640px] items-center gap-3 rounded-[3px] bg-ink px-4 py-3 text-bg shadow-[3px_3px_0_var(--color-lemon)]"
    style="bottom: calc(76px + env(safe-area-inset-bottom))"
    role="status"
  >
    <span class="flex-1">有新版本了</span>
    <button class="btn-primary px-4 py-2 text-sm" @click="updateServiceWorker(true)">更新</button>
    <button class="text-sm text-white/70" @click="needRefresh = false">稍後</button>
  </div>
</template>
