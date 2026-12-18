<script setup lang="ts">
import AppHeader from '@/components/AppHeader.vue'
import { useHouseholdStore } from '@/stores/household'
import { formatAge } from '@/domain/age'

const hh = useHouseholdStore()
</script>

<template>
  <AppHeader />
  <section class="card">
    <p class="text-sm text-muted">{{ hh.household?.name }}</p>
    <h2 class="text-xl font-bold">
      {{ hh.currentBaby?.nickname }}
      <span v-if="hh.currentBaby?.birth_date" class="text-base font-normal text-muted">・{{ formatAge(hh.currentBaby.birth_date) }}</span>
    </h2>
  </section>
  <section class="card text-muted">
    <p>用餐記錄、食譜和備餐計畫會在接下來的版本陸續加入。</p>
    <p class="mt-2">現在可以先到 <RouterLink to="/settings" class="btn-link">設定</RouterLink> 邀請家人加入、管理寶寶資料。</p>
  </section>
</template>
