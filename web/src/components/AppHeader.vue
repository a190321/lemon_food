<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { useHouseholdStore } from '@/stores/household'
import { t } from '@/i18n/zh-TW'

const hh = useHouseholdStore()
</script>

<template>
  <header class="sticky top-0 z-10 -mx-5 mb-1 flex items-center gap-3 bg-bg/95 px-5 py-3 backdrop-blur" style="top: env(safe-area-inset-top)">
    <!-- 紙膠帶 -->
    <span class="pointer-events-none absolute -top-1.5 right-10 h-5 w-16 rotate-3 bg-lemon/55" aria-hidden="true"></span>
    <RouterLink to="/" class="font-hand text-2xl font-bold">{{ t.appName }}</RouterLink>
    <!-- 只有一個寶寶時不顯示選擇器 -->
    <select
      v-if="hh.needsBabyPicker"
      class="ml-auto border-0 border-b-[1.5px] border-ink bg-transparent px-1 py-1 text-sm"
      :value="hh.currentBaby?.id"
      aria-label="目前的寶寶"
      @change="hh.selectBaby(($event.target as HTMLSelectElement).value)"
    >
      <option v-for="b in hh.activeBabies" :key="b.id" :value="b.id">{{ b.nickname }}</option>
    </select>
  </header>
</template>
