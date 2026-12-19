<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import AppHeader from '@/components/AppHeader.vue'
import ChipGroup from '@/components/ChipGroup.vue'
import { coverUrl, getRecipe, recipeHistory, type RecipeDetail } from '@/lib/recipes'
import { errorMessage } from '@/lib/supabase'
import { useHouseholdStore } from '@/stores/household'
import { useRecipesStore } from '@/stores/recipes'
import { usePlanStore } from '@/stores/plan'
import { ageStatus, checkAvoid, formatQuantity, scaleQuantity } from '@/domain/recipes'
import { MEALS, type Meal } from '@/domain/logs'
import { mealLabel, reactionLabel } from '@/i18n/zh-TW'

const route = useRoute()
const router = useRouter()
const hh = useHouseholdStore()
const rs = useRecipesStore()
const plan = usePlanStore()
const id = String(route.params.id)

const recipe = ref<RecipeDetail | null>(null)
const servings = ref(1)
const history = ref<Awaited<ReturnType<typeof recipeHistory>> | null>(null)
const loading = ref(true)
const error = ref('')

async function load() {
  loading.value = true; error.value = ''
  try {
    await Promise.all([rs.ensureLoaded(), plan.load()])
    recipe.value = await getRecipe(id)
    if (recipe.value) servings.value = recipe.value.servings
  } catch (e) { error.value = errorMessage(e) } finally { loading.value = false }
}
load()

watch(() => hh.currentBaby?.id, async babyId => {
  if (!babyId) return
  try { history.value = await recipeHistory(id, babyId) } catch { history.value = null }
}, { immediate: true })

const baby = computed(() => hh.currentBaby)
const avoid = computed(() => recipe.value
  ? checkAvoid(recipe.value.recipe_ingredients.map(i => i.ingredient_id), rs.avoidsByBaby.get(baby.value?.id ?? '') ?? [])
  : { allergy: [], avoid: [] })
const avoidReason = (ingredientId: string) =>
  (rs.avoidsByBaby.get(baby.value?.id ?? '') ?? []).find(a => a.ingredient_id === ingredientId)?.reason
const age = computed(() => ageStatus(recipe.value?.min_age_months ?? null, baby.value?.birth_date ?? null))
const img = computed(() => coverUrl(recipe.value?.cover_path ?? null))
const isOwn = computed(() => recipe.value?.household_id === hh.household?.id)

// ---------- 加入預計要煮 ----------
const adding = ref(false)
const planDate = ref('')
const planMeal = ref<Meal | null>(null)
const planBusy = ref(false)
const planNotice = ref('')
const inPlan = computed(() => plan.sorted.filter(it => it.recipe_id === id))
function openAdd() {
  adding.value = !adding.value
  planNotice.value = ''
}
async function addToPlan() {
  planBusy.value = true; error.value = ''
  try {
    await plan.add(
      { recipe_id: id, servings: servings.value, date: planDate.value || null, meal: planMeal.value },
      recipe.value!.recipe_ingredients.map(i => i.ingredient_id),
    )
    adding.value = false; planDate.value = ''; planMeal.value = null
    planNotice.value = '已加入預計要煮'
  } catch (e) { error.value = errorMessage(e) } finally { planBusy.value = false }
}
const planLabel = (it: { date: string | null; meal: Meal | null; servings: number }) =>
  [it.date ? it.date.slice(5).replace('-', '/') : '未排日期', it.meal ? mealLabel[it.meal] : '', `${it.servings} 份`].filter(Boolean).join('・')

function logThis() {
  router.push({ path: '/', query: { dish: recipe.value!.title, recipe: recipe.value!.id } })
}
</script>

<template>
  <AppHeader />
  <RouterLink to="/recipes" class="btn-link">‹ 食譜</RouterLink>
  <p v-if="error" class="error" role="alert">{{ error }}</p>
  <p v-if="loading" class="mt-4 text-muted">讀取中…</p>
  <p v-else-if="!recipe && !error" class="mt-4">找不到這道食譜。</p>

  <template v-else-if="recipe">
    <img v-if="img" :src="img" alt="" class="mt-2 aspect-[4/3] w-full rounded-2xl object-cover">
    <div class="mt-2 flex items-start gap-2">
      <h1 class="flex-1 text-2xl font-bold">{{ recipe.title }}</h1>
      <RouterLink v-if="isOwn" :to="`/recipes/${recipe.id}/edit`" class="btn-ghost shrink-0 px-4 py-1.5 text-sm">編輯</RouterLink>
      <button v-if="!recipe.deleted_at" class="btn-primary shrink-0 px-4 py-1.5 text-sm" @click="logThis">記錄</button>
    </div>
    <p v-if="recipe.deleted_at" class="mt-1 rounded-xl bg-line px-3 py-1.5 text-sm">這道食譜已經刪除，只保留給舊記錄查看。</p>
    <div class="mt-1 flex flex-wrap gap-1 text-xs">
      <span v-if="recipe.min_age_months != null" :class="['rounded-full px-2', age === 'too-young' ? 'bg-line' : 'bg-soft']">
        {{ recipe.min_age_months }} 個月以上{{ age === 'too-young' ? `（${baby?.nickname}月齡未到）` : '' }}
      </span>
      <span v-for="t in recipe.tags" :key="t" class="rounded-full border border-line px-2 text-muted">{{ t }}</span>
    </div>

    <div v-if="avoid.allergy.length" class="mt-3 rounded-xl bg-bad px-3 py-2 text-white" role="alert">
      ⚠ 含有{{ baby?.nickname }}過敏的食材：<b>{{ avoid.allergy.join('、') }}</b>
    </div>
    <div v-if="avoid.avoid.length" class="mt-2 rounded-xl bg-[#f3d58a] px-3 py-2">
      含有{{ baby?.nickname }}要避開的食材：{{ avoid.avoid.join('、') }}
    </div>

    <div v-if="!recipe.deleted_at" class="mt-3">
      <button class="btn-ghost w-full" :aria-expanded="adding" @click="openAdd">＋ 加入預計要煮</button>
      <p v-if="planNotice" class="mt-1 text-sm text-good" role="status">{{ planNotice }}</p>
      <p v-if="inPlan.length" class="mt-1 text-sm text-muted">
        已在清單：{{ inPlan.map(planLabel).join('；') }}
        <RouterLink to="/recipes?tab=plan" class="btn-link">看清單</RouterLink>
      </p>
      <form v-if="adding" class="mt-2 rounded-xl bg-soft p-3" @submit.prevent="addToPlan">
        <label class="field mt-0" for="plan-date">哪天煮（可不填）</label>
        <input id="plan-date" v-model="planDate" class="input" type="date">
        <span class="field">餐別（可不選）</span>
        <ChipGroup v-model="planMeal" label="餐別" :options="MEALS" :labels="mealLabel" allow-empty />
        <p class="mt-2 text-sm">份數：<b>{{ servings }} 份</b><span class="text-muted">（在下方「食材」調整）</span></p>
        <button type="submit" class="btn-primary mt-3 w-full" :disabled="planBusy">{{ planBusy ? '加入中…' : '加入清單' }}</button>
      </form>
    </div>

    <p v-if="recipe.description" class="mt-3 whitespace-pre-line">{{ recipe.description }}</p>
    <p v-if="recipe.source_credit || recipe.source_url" class="mt-1 text-sm text-muted">
      來源：{{ recipe.source_credit }}
      <a v-if="recipe.source_url" :href="recipe.source_url" target="_blank" rel="noopener" class="btn-link">原影片／原文</a>
    </p>

    <section class="card">
      <div class="flex items-center gap-2">
        <h2 class="flex-1 text-lg font-bold">食材</h2>
        <button class="btn-ghost size-9 p-0" :disabled="servings <= 1" aria-label="減少份數" @click="servings--">−</button>
        <span class="w-14 text-center" aria-live="polite">{{ servings }} 份</span>
        <button class="btn-ghost size-9 p-0" aria-label="增加份數" @click="servings++">＋</button>
      </div>
      <p v-if="servings !== recipe.servings" class="text-xs text-muted">原食譜 {{ recipe.servings }} 份，已依份數換算</p>
      <ul class="mt-2">
        <li
          v-for="i in recipe.recipe_ingredients" :key="i.id"
          :class="['flex gap-2 border-b border-dashed border-line py-1.5 last:border-0',
                   avoidReason(i.ingredient_id) === 'allergy' ? 'font-bold text-bad' : '']"
        >
          <span class="flex-1">
            {{ i.ingredients?.name }}
            <span v-if="i.prep_note" class="text-sm text-muted">（{{ i.prep_note }}）</span>
            <span v-if="avoidReason(i.ingredient_id) === 'allergy'" class="text-xs">⚠ 過敏</span>
            <span v-else-if="avoidReason(i.ingredient_id) === 'avoid'" class="text-xs text-muted">・避開</span>
          </span>
          <span class="shrink-0 tabular-nums">
            {{ formatQuantity(scaleQuantity(i.quantity, recipe.servings, servings), i.unit) }} {{ i.unit }}
          </span>
        </li>
      </ul>
    </section>

    <section v-if="recipe.recipe_steps.length" class="card">
      <h2 class="text-lg font-bold">步驟</h2>
      <ol class="mt-1 list-decimal pl-6">
        <li v-for="s in recipe.recipe_steps" :key="s.id" class="my-1.5 whitespace-pre-line">{{ s.body }}</li>
      </ol>
    </section>

    <section class="card">
      <h2 class="text-lg font-bold">{{ baby?.nickname }}吃這道的紀錄</h2>
      <p v-if="!history || history.count === 0" class="text-muted">還沒有記錄。</p>
      <p v-else>
        吃過 <b>{{ history.count }}</b> 次，愛吃 <b>{{ history.love }}</b> 次。
        最近一次 {{ history.last?.date }}<template v-if="history.last?.reaction">：{{ reactionLabel[history.last.reaction as keyof typeof reactionLabel] }}</template>
      </p>
      <button v-if="!recipe.deleted_at" class="btn-primary mt-3 w-full" @click="logThis">記錄這一餐</button>
    </section>
  </template>
</template>
