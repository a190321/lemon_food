<script setup lang="ts">
import { RouterView } from 'vue-router'
import PwaUpdate from './components/PwaUpdate.vue'
import { useHouseholdStore } from './stores/household'
import { useAuthStore } from './stores/auth'

const hh = useHouseholdStore()
const auth = useAuthStore()

function retry() {
  hh.loadError = ''
  location.reload()
}

async function signOut() {
  await auth.signOut()
  location.href = '/login'
}
</script>

<template>
  <main class="mx-auto max-w-[680px] px-4 pb-12">
    <div v-if="hh.loadError" class="pt-16" role="alert">
      <h1 class="text-2xl font-bold">🍋 載入資料時出了問題</h1>
      <div class="card">
        <p>{{ hh.loadError }}</p>
        <div class="mt-4 flex gap-2">
          <button class="btn-primary flex-1" @click="retry">重新載入</button>
          <button class="btn-ghost" @click="signOut">登出</button>
        </div>
      </div>
    </div>
    <RouterView v-else />
  </main>
  <PwaUpdate />
</template>
