<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import AppHeader from '@/components/AppHeader.vue'
import CookPlan from '@/components/CookPlan.vue'
import RecipeCard from '@/components/RecipeCard.vue'
import { useHouseholdStore } from '@/stores/household'
import { usePlanStore } from '@/stores/plan'
import { useRecipesStore } from '@/stores/recipes'
import { errorMessage } from '@/lib/supabase'
import { ageStatus } from '@/domain/recipes'

const hh = useHouseholdStore()
const rs = useRecipesStore()
const plan = usePlanStore()
const route = useRoute()
const router = useRouter()
/** 分頁：所有食譜／預計要煮（記在網址，重新整理或返回時保留） */
const tab = computed(() => (route.query.tab === 'plan' ? 'plan' : 'all'))
const setTab = (t: 'all' | 'plan') => router.replace({ query: t === 'plan' ? { tab: 'plan' } : {} })
const q = ref('')
const tag = ref<string | null>(null)
const onlySuitable = ref(true)
const error = ref('')

onMounted(async () => {
  try { await Promise.all([rs.load(), plan.load()]) } catch (e) { error.value = errorMessage(e) }
})

const allTags = computed(() => [...new Set(rs.recipes.flatMap(r => r.tags))].sort())
const canFilterAge = computed(() => !!hh.currentBaby?.birth_date)
const list = computed(() => rs.recipes.filter(r =>
  (!q.value.trim() || r.title.includes(q.value.trim())) &&
  (!tag.value || r.tags.includes(tag.value)) &&
  (!onlySuitable.value || !canFilterAge.value || ageStatus(r.min_age_months, hh.currentBaby?.birth_date ?? null) !== 'too-young'),
))
</script>

<template>
  <AppHeader />
  <div class="mt-1 flex items-center gap-2">
    <h1 class="flex-1 text-2xl font-bold">食譜</h1>
    <RouterLink to="/recipes/new" class="btn-primary px-4 py-2 text-sm">＋ 新增食譜</RouterLink>
  </div>

  <div class="mt-3 grid grid-cols-2 rounded-xl bg-soft p-1" role="tablist" aria-label="食譜分頁">
    <button
      v-for="[k, label] in ([['all', '所有食譜'], ['plan', '預計要煮']] as const)" :key="k" type="button" role="tab"
      :aria-selected="tab === k" :class="['rounded-lg py-2 font-bold', tab === k ? 'bg-white shadow-sm' : 'text-muted']"
      @click="setTab(k)"
    >
      {{ label }}<template v-if="k === 'plan' && plan.items.length">（{{ plan.items.length }}）</template>
    </button>
  </div>

  <template v-if="tab === 'plan'">
    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <CookPlan v-else />
  </template>

  <section v-else class="card">
    <input v-model="q" class="input" type="search" placeholder="搜尋菜名" aria-label="搜尋菜名">
    <div v-if="allTags.length" class="mt-2 flex flex-wrap gap-1.5" role="radiogroup" aria-label="標籤">
      <button
        v-for="t in allTags" :key="t" type="button" role="radio" :aria-checked="tag === t"
        :class="['rounded-full border px-3 py-1 text-sm', tag === t ? 'border-lemon bg-lemon font-bold' : 'border-line bg-white']"
        @click="tag = tag === t ? null : t"
      >
        {{ t }}
      </button>
    </div>
    <label v-if="canFilterAge" class="mt-2 flex items-center gap-2 text-sm">
      <input v-model="onlySuitable" type="checkbox" class="size-4 accent-[#d99a16]">
      只顯示適合{{ hh.currentBaby?.nickname }}月齡的
    </label>

    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <p v-else-if="!rs.loaded" class="mt-3 text-sm text-muted">讀取中…</p>
    <p v-else-if="!rs.recipes.length" class="mt-3 text-muted">還沒有食譜。按「新增食譜」加入第一道吧。</p>
    <p v-else-if="!list.length" class="mt-3 text-muted">沒有符合條件的食譜。</p>
    <div class="mt-1">
      <RecipeCard v-for="r in list" :key="r.id" :recipe="r" />
    </div>
  </section>
</template>
