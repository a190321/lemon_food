<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import ChipGroup from './ChipGroup.vue'
import { usePlanStore } from '@/stores/plan'
import { errorMessage } from '@/lib/supabase'
import { MEALS, type Meal } from '@/domain/logs'
import { buildShoppingList, inRange, type PlanItem } from '@/domain/plan'
import { formatQuantity } from '@/domain/recipes'
import { localDate } from '@/domain/age'
import { mealLabel } from '@/i18n/zh-TW'

const plan = usePlanStore()
const router = useRouter()
const error = ref('')
const editing = ref<string | null>(null)
const today = localDate()

async function run(fn: () => Promise<unknown>) {
  error.value = ''
  try { await fn() } catch (e) { error.value = errorMessage(e) }
}

// ---------- 清單：依日期分組 ----------
const WEEKDAY = ['日', '一', '二', '三', '四', '五', '六']
function dateLabel(d: string | null) {
  if (!d) return '未排日期'
  const [y = 0, m = 1, day = 1] = d.split('-').map(Number)
  const w = WEEKDAY[new Date(y, m - 1, day).getDay()]
  const rel = d === today ? '・今天' : d < today ? '・已過' : ''
  return `${m}/${day}（${w}）${rel}`
}
const groups = computed(() => {
  const out: { label: string; items: PlanItem[] }[] = []
  for (const it of plan.sorted) {
    const label = dateLabel(it.date)
    const g = out.at(-1)
    if (g && g.label === label) g.items.push(it); else out.push({ label, items: [it] })
  }
  return out
})

function cooked(it: PlanItem) {
  run(async () => {
    await plan.remove(it.id)
    const query: Record<string, string> = { dish: it.title, recipe: it.recipe_id }
    if (it.date && it.date <= today) query.date = it.date
    if (it.meal) query.meal = it.meal
    await router.push({ path: '/', query })
  })
}

// ---------- 採買清單 ----------
const limit = ref(false)
const until = ref(today)
const lines = computed(() => {
  const all = buildShoppingList(plan.items.filter(it => inRange(it, limit.value ? until.value : null)))
  const isChecked = (k: string) => plan.checked.has(k)
  return [...all.filter(l => !isChecked(l.key)), ...all.filter(l => isChecked(l.key))]
})
const remaining = computed(() => lines.value.filter(l => !plan.checked.has(l.key)).length)
</script>

<template>
  <p v-if="error" class="error" role="alert">{{ error }}</p>

  <section class="card" aria-labelledby="plan-h">
    <h2 id="plan-h" class="text-lg font-bold">預計要煮</h2>
    <p v-if="!plan.loaded" class="mt-2 text-sm text-muted">讀取中…</p>
    <p v-else-if="!plan.items.length" class="mt-2 text-muted">清單是空的。到食譜裡按「加入預計要煮」。</p>

    <div v-for="g in groups" :key="g.label" class="mt-3">
      <h3 :class="['text-base font-bold', g.label.endsWith('已過') ? 'text-bad' : 'text-ink']">{{ g.label }}</h3>
      <ul>
        <li v-for="it in g.items" :key="it.id" class="border-b border-dashed border-line py-2 last:border-0" :aria-label="it.title">
          <div class="flex items-center gap-2">
            <div class="min-w-0 flex-1">
              <RouterLink :to="`/recipes/${it.recipe_id}`" class="hand block truncate text-[17px] font-bold">{{ it.title }}</RouterLink>
              <span class="text-xs text-muted">
                {{ it.servings }} 份<template v-if="it.meal">・{{ mealLabel[it.meal] }}</template>
                <template v-if="it.deleted">・食譜已刪除</template>
              </span>
            </div>
            <button class="btn-ghost shrink-0 px-3 py-1 text-sm font-bold shadow-[2px_2px_0_var(--color-lemon)]" @click="cooked(it)">煮好了</button>
            <button
              class="btn-ghost shrink-0 border-line px-3 py-1 text-sm" :aria-expanded="editing === it.id"
              @click="editing = editing === it.id ? null : it.id"
            >
              調整
            </button>
          </div>

          <div v-if="editing === it.id" class="panel mt-2">
            <label class="field mt-0" :for="`plan-date-${it.id}`">日期（可不填）</label>
            <div class="flex gap-2">
              <input
                :id="`plan-date-${it.id}`" class="input flex-1" type="date" :value="it.date ?? ''"
                @change="run(() => plan.update(it.id, { date: ($event.target as HTMLInputElement).value || null }))"
              >
              <button v-if="it.date" class="btn-ghost px-3 text-sm" @click="run(() => plan.update(it.id, { date: null }))">不排日期</button>
            </div>
            <span class="field">餐別（可不選）</span>
            <ChipGroup
              :model-value="it.meal" label="餐別" :options="MEALS" :labels="mealLabel" allow-empty
              @update:model-value="(m: Meal | null) => run(() => plan.update(it.id, { meal: m }))"
            />
            <span class="field">份數</span>
            <div class="flex items-center gap-2">
              <button
                class="btn-ghost size-9 p-0" :disabled="it.servings <= 1" aria-label="減少份數"
                @click="run(() => plan.update(it.id, { servings: it.servings - 1 }))"
              >
                −
              </button>
              <span class="w-14 text-center" aria-live="polite">{{ it.servings }} 份</span>
              <button
                class="btn-ghost size-9 p-0" :disabled="it.servings >= 99" aria-label="增加份數"
                @click="run(() => plan.update(it.id, { servings: it.servings + 1 }))"
              >
                ＋
              </button>
            </div>
            <button class="btn-link mt-3 text-bad" @click="run(() => plan.remove(it.id))">從清單移除</button>
          </div>
        </li>
      </ul>
    </div>
  </section>

  <section v-if="plan.items.length" class="card" aria-labelledby="shop-h">
    <h2 id="shop-h" class="text-lg font-bold">採買清單</h2>
    <div class="mt-1 flex flex-wrap items-center gap-2 text-sm">
      <label class="flex items-center gap-1.5">
        <input v-model="limit" type="checkbox" class="check">
        <span class="hand text-base">只算到</span>
      </label>
      <input v-model="until" type="date" class="input w-auto py-1" :disabled="!limit" aria-label="採買算到哪一天">
      <span class="text-xs text-muted">沒排日期的菜一律算進去</span>
    </div>

    <p v-if="!lines.length" class="mt-3 text-muted">沒有要買的食材。</p>
    <template v-else>
      <p class="mt-2 text-sm" aria-live="polite"><span class="marker px-0.5">還要買 <b>{{ remaining }}</b> 項</span>，共 {{ lines.length }} 項</p>
      <ul class="mt-1">
        <li v-for="l in lines" :key="l.key" class="border-b border-dashed border-line last:border-0" :aria-label="`${l.name} ${l.unit}`.trim()">
          <label class="flex cursor-pointer items-start gap-3 py-2">
            <input
              type="checkbox" class="check mt-1" :checked="plan.checked.has(l.key)"
              @change="run(() => plan.toggle(l.ingredient_id, l.unit))"
            >
            <span :class="['hand flex-1 text-[17px]', plan.checked.has(l.key) ? 'text-muted line-through decoration-bad decoration-[1.5px]' : '']">
              {{ l.name }}
              <span class="block font-sans text-xs text-muted no-underline">{{ l.dishes.join('、') }}</span>
            </span>
            <span :class="['num shrink-0', plan.checked.has(l.key) ? 'text-muted line-through decoration-bad decoration-[1.5px]' : '']">
              {{ formatQuantity(l.quantity, l.unit) }} {{ l.unit }}
            </span>
          </label>
        </li>
      </ul>
    </template>
    <p class="mt-2 text-xs text-muted">水、鹽、油、醬油等家裡常備的不列入。</p>
  </section>
</template>
