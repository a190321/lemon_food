<script setup lang="ts">
import { RouterLink, useRoute } from 'vue-router'

const route = useRoute()
const tabs = [
  { to: '/', label: '記錄', icon: '📝', match: (p: string) => p === '/' || p.startsWith('/logs') },
  { to: '/recipes', label: '食譜', icon: '📖', match: (p: string) => p.startsWith('/recipes') },
  { to: '/settings', label: '設定', icon: '⚙️', match: (p: string) => p.startsWith('/settings') },
]
</script>

<template>
  <nav class="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-card/95 backdrop-blur" style="padding-bottom: env(safe-area-inset-bottom)" aria-label="主要選單">
    <div class="mx-auto grid max-w-[680px] grid-cols-3">
      <RouterLink
        v-for="t in tabs" :key="t.to" :to="t.to"
        :class="['flex flex-col items-center py-2 text-xs', t.match(route.path) ? 'font-bold text-ink' : 'text-muted']"
        :aria-current="t.match(route.path) ? 'page' : undefined"
      >
        <span class="text-xl leading-tight" aria-hidden="true">{{ t.icon }}</span>{{ t.label }}
      </RouterLink>
    </div>
  </nav>
</template>
