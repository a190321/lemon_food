<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { useHouseholdStore } from '@/stores/household'
import { t } from '@/i18n/zh-TW'

const hh = useHouseholdStore()
</script>

<template>
  <header class="sticky top-0 z-10 -mx-4 mb-1 flex items-center gap-3 bg-bg/95 px-4 py-3 backdrop-blur" style="top: env(safe-area-inset-top)">
    <RouterLink to="/" class="text-xl font-bold">🍋 {{ t.appName }}</RouterLink>
    <!-- 只有一個寶寶時不顯示選擇器 -->
    <select
      v-if="hh.needsBabyPicker"
      class="ml-auto rounded-full border border-line bg-white px-3 py-1.5 text-sm"
      :value="hh.currentBaby?.id"
      aria-label="目前的寶寶"
      @change="hh.selectBaby(($event.target as HTMLSelectElement).value)"
    >
      <option v-for="b in hh.activeBabies" :key="b.id" :value="b.id">{{ b.nickname }}</option>
    </select>
    <RouterLink to="/settings" :class="['text-2xl', hh.needsBabyPicker ? '' : 'ml-auto']" aria-label="設定">⚙️</RouterLink>
  </header>
</template>
