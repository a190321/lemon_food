<script setup lang="ts">
import { RouterLink, useRoute } from 'vue-router'

const route = useRoute()
const tabs = [
  { to: '/', label: '記錄', match: (p: string) => p === '/' || p.startsWith('/logs') },
  { to: '/recipes', label: '食譜', match: (p: string) => p.startsWith('/recipes') },
  { to: '/settings', label: '設定', match: (p: string) => p.startsWith('/settings') },
]
</script>

<template>
  <nav class="fixed inset-x-0 bottom-0 z-10 border-t-[1.5px] border-ink bg-bg" style="padding-bottom: env(safe-area-inset-bottom)" aria-label="主要選單">
    <div class="mx-auto grid max-w-[680px] grid-cols-3">
      <RouterLink
        v-for="t in tabs" :key="t.to" :to="t.to"
        class="flex justify-center py-3.5 font-hand text-[17px]"
        :aria-current="t.match(route.path) ? 'page' : undefined"
      >
        <span :class="['px-1', t.match(route.path) ? 'marker font-bold text-ink' : 'text-muted']">{{ t.label }}</span>
      </RouterLink>
    </div>
  </nav>
</template>
