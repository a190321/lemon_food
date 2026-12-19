<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppHeader from '@/components/AppHeader.vue'
import ChipGroup from '@/components/ChipGroup.vue'
import LogForm, { type LogFormValue } from '@/components/LogForm.vue'
import LogItem from '@/components/LogItem.vue'
import { useHouseholdStore } from '@/stores/household'
import { useRecipesStore } from '@/stores/recipes'
import { errorMessage } from '@/lib/supabase'
import { PAGE_SIZE, createLog, listLogs, logStats, recentDishNames } from '@/lib/logs'
import { MEALS, REACTIONS, topDishes, type Meal, type MealLog, type Reaction } from '@/domain/logs'
import { formatAge, localDate } from '@/domain/age'
import { reactionColor, reactionLabel } from '@/i18n/zh-TW'

const hh = useHouseholdStore()
const rs = useRecipesStore()
const route = useRoute()
const router = useRouter()
// 從食譜頁按「記錄這一餐」會帶 ?dish=菜名
const presetDish = computed(() => (typeof route.query.dish === 'string' ? route.query.dish : ''))
const presetRecipe = computed(() => (typeof route.query.recipe === 'string' ? route.query.recipe : null))
// 從「預計要煮」按「煮好了」還會帶日期、餐別
const presetDate = computed(() => (typeof route.query.date === 'string' && route.query.date <= localDate() ? route.query.date : undefined))
const presetMeal = computed(() => (MEALS as readonly string[]).includes(String(route.query.meal)) ? route.query.meal as Meal : undefined)
rs.ensureLoaded().catch(() => {})
const baby = computed(() => hh.currentBaby)

const stats = ref({ total: 0, love: 0, week: 0 })
const dishes = ref<string[]>([])
const logs = ref<MealLog[]>([])
const filter = ref<Reaction | null>(null)
const hasMore = ref(false)
const loading = ref(false)
const error = ref('')
const notice = ref('')

async function refresh() {
  if (!baby.value) return
  loading.value = true; error.value = ''
  try {
    const id = baby.value.id
    const [s, names, page] = await Promise.all([logStats(id), recentDishNames(id), listLogs(id, { reaction: filter.value })])
    stats.value = s
    dishes.value = topDishes(names)
    logs.value = page
    hasMore.value = page.length === PAGE_SIZE
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    loading.value = false
  }
}

async function loadMore() {
  if (!baby.value) return
  try {
    const page = await listLogs(baby.value.id, { reaction: filter.value, offset: logs.value.length })
    logs.value.push(...page)
    hasMore.value = page.length === PAGE_SIZE
  } catch (e) { error.value = errorMessage(e) }
}

async function save(v: LogFormValue) {
  await createLog(hh.household!.id, v)
  const name = hh.activeBabies.find(b => b.id === v.baby_id)?.nickname ?? ''
  notice.value = `已記錄「${v.dish_name}」` + (hh.needsBabyPicker ? `（${name}）` : '')
  setTimeout(() => (notice.value = ''), 3000)
  if (presetDish.value) await router.replace('/')
  await refresh()
}

watch([() => baby.value?.id, filter], refresh, { immediate: true })
</script>

<template>
  <AppHeader />

  <section class="mt-2">
    <h2 class="text-lg font-bold">
      {{ baby?.nickname }}<span v-if="baby?.birth_date" class="ml-2 font-sans text-sm font-normal text-muted">{{ formatAge(baby.birth_date) }}</span>
    </h2>
    <div class="mt-3 grid grid-cols-3">
      <div><b class="num block text-3xl leading-none">{{ stats.total }}</b><span class="hand text-sm text-muted">總記錄</span></div>
      <div><b class="num block text-3xl leading-none text-good">{{ stats.love }}</b><span class="hand text-sm text-muted">愛吃</span></div>
      <div><b class="num block text-3xl leading-none">{{ stats.week }}</b><span class="hand text-sm text-muted">最近 7 天</span></div>
    </div>
  </section>

  <section class="card">
    <h2 class="text-lg font-bold">新增記錄</h2>
    <LogForm
      :key="`${baby?.id}-${presetDish}`" submit-label="儲存記錄" reset-on-submit :recent-dishes="dishes"
      :recipes="rs.recipes" :initial="presetDish ? { dish_name: presetDish, recipe_id: presetRecipe, date: presetDate, meal: presetMeal } : undefined" :on-submit="save"
    />
    <p v-if="notice" class="mt-2 text-center text-sm text-good" role="status">{{ notice }}</p>
  </section>

  <section class="card">
    <h2 class="text-lg font-bold">歷史記錄</h2>
    <ChipGroup v-model="filter" label="依反應篩選" :options="REACTIONS" :labels="reactionLabel" :colors="reactionColor" size="sm" allow-empty />
    <p v-if="error" class="error" role="alert">{{ error }} <button class="btn-link" @click="refresh">重試</button></p>
    <p v-else-if="loading && !logs.length" class="text-sm text-muted">讀取中…</p>
    <p v-else-if="!logs.length" class="text-sm text-muted">
      {{ filter ? '沒有符合的記錄。' : '還沒有記錄，煮第一道就記下來吧。' }}
    </p>
    <LogItem v-for="l in logs" :key="l.id" :log="l" />
    <button v-if="hasMore" class="btn-ghost mt-2 w-full" @click="loadMore">載入更多</button>
  </section>
</template>
