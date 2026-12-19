<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppHeader from '@/components/AppHeader.vue'
import LogForm, { type LogFormValue } from '@/components/LogForm.vue'
import { errorMessage } from '@/lib/supabase'
import { deleteLog, getLog, updateLog } from '@/lib/logs'
import { useRecipesStore } from '@/stores/recipes'
import type { Amount, Meal, MealLog, Reaction } from '@/domain/logs'

const route = useRoute()
const router = useRouter()
const id = String(route.params.id)
const log = ref<MealLog | null>(null)
const loading = ref(true)
const error = ref('')
const confirmDelete = ref(false)
const rs = useRecipesStore()
rs.ensureLoaded().catch(() => {})

onMounted(async () => {
  try { log.value = await getLog(id) } catch (e) { error.value = errorMessage(e) } finally { loading.value = false }
})

async function save(v: LogFormValue) {
  await updateLog(id, v)
  await router.push('/')
}

async function remove() {
  try { await deleteLog(id); await router.push('/') } catch (e) { error.value = errorMessage(e) }
}
</script>

<template>
  <AppHeader />
  <RouterLink to="/" class="btn-link">‹ 回記錄</RouterLink>
  <h1 class="mt-1 text-2xl font-bold">編輯記錄</h1>
  <p v-if="error" class="error" role="alert">{{ error }}</p>
  <p v-if="loading" class="mt-4 text-muted">讀取中…</p>
  <p v-else-if="!log && !error" class="mt-4">找不到這筆記錄，可能已經被刪除了。</p>
  <template v-else-if="log">
    <section class="card">
      <LogForm
        submit-label="儲存修改" :on-submit="save" :initial="{
          baby_id: log.baby_id, date: log.date, recipe_id: log.recipe_id, meal: log.meal as Meal | null, dish_name: log.dish_name,
          reaction: log.reaction as Reaction | null, amount: log.amount as Amount | null, note: log.note,
        }"
      />
    </section>
    <section class="card">
      <button v-if="!confirmDelete" class="btn-ghost w-full text-bad" @click="confirmDelete = true">刪除這筆記錄</button>
      <div v-else class="flex items-center gap-2">
        <span class="flex-1">確定刪除？刪除後無法復原。</span>
        <button class="btn bg-bad text-white" @click="remove">刪除</button>
        <button class="btn-ghost" @click="confirmDelete = false">取消</button>
      </div>
    </section>
  </template>
</template>
