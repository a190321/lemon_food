<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import ChipGroup from './ChipGroup.vue'
import { errorMessage } from '@/lib/supabase'
import { useHouseholdStore } from '@/stores/household'
import { AMOUNTS, MEALS, REACTIONS, defaultMeal, type Amount, type Meal, type Reaction } from '@/domain/logs'
import { localDate } from '@/domain/age'
import { amountLabel, mealLabel, reactionColor, reactionLabel } from '@/i18n/zh-TW'

export type LogFormValue = {
  baby_id: string; date: string; meal: Meal | null; dish_name: string
  reaction: Reaction | null; amount: Amount | null; note: string
  /** 從食譜選的菜，或自己填寫但菜名和某道食譜完全相同時，連結到那道食譜 */
  recipe_id: string | null
}

const props = defineProps<{
  initial?: Partial<LogFormValue>
  recentDishes?: string[]
  /** 家庭的食譜：菜名可以從這裡選 */
  recipes?: { id: string; title: string }[]
  submitLabel: string
  /** 新增模式：存檔後清空表單（保留日期、餐別、寶寶） */
  resetOnSubmit?: boolean
  onSubmit: (v: LogFormValue) => Promise<void>
}>()

const hh = useHouseholdStore()
const blank = (): Omit<LogFormValue, 'recipe_id'> => ({
  baby_id: props.initial?.baby_id ?? hh.currentBaby?.id ?? '',
  date: props.initial?.date ?? localDate(),
  meal: props.initial?.meal !== undefined ? props.initial.meal : defaultMeal(),
  dish_name: props.initial?.dish_name ?? '',
  reaction: props.initial?.reaction ?? null,
  amount: props.initial?.amount ?? null,
  note: props.initial?.note ?? '',
})
const form = reactive(blank())
const busy = ref(false)
const error = ref('')

// ---------- 菜名：從食譜選，或自己填寫 ----------
const CUSTOM = '__custom'
const choice = ref('')          // 食譜 id、CUSTOM，或 ''（還沒選）
let touched = false              // 使用者動過就不再自動對應
const hasRecipes = computed(() => (props.recipes?.length ?? 0) > 0)
const chosenRecipe = computed(() => props.recipes?.find(r => r.id === choice.value) ?? null)

/** 依初始值決定下拉選單：有對應的食譜就選它，否則切到自己填寫 */
function resolveInitial() {
  if (touched) return
  const id = props.initial?.recipe_id ?? props.recipes?.find(r => r.title === form.dish_name.trim())?.id
  if (id && props.recipes?.some(r => r.id === id)) choice.value = id
  else if (form.dish_name.trim()) choice.value = CUSTOM
}
resolveInitial()
watch(() => props.recipes, resolveInitial)   // 食譜清單是非同步載入的

function onChoice(v: string) {
  touched = true
  choice.value = v
  if (v !== CUSTOM) form.dish_name = ''
}
function pickRecent(name: string) {
  touched = true
  const r = props.recipes?.find(x => x.title === name)
  choice.value = r ? r.id : CUSTOM
  form.dish_name = r ? '' : name
}

const dishName = computed(() => chosenRecipe.value?.title ?? form.dish_name.trim())
function recipeIdFor(dish: string): string | null {
  if (chosenRecipe.value) return chosenRecipe.value.id
  const byTitle = props.recipes?.find(r => r.title === dish)?.id
  if (byTitle) return byTitle
  // 編輯舊記錄：食譜已經刪除時，菜名沒改就保留原本的連結
  return dish === props.initial?.dish_name ? props.initial?.recipe_id ?? null : null
}

async function submit() {
  const dish = dishName.value
  if (!dish) { error.value = hasRecipes.value ? '請選擇食譜，或自己填寫菜名' : '請填菜名'; return }
  if (!form.baby_id) { error.value = '請選擇寶寶'; return }
  busy.value = true; error.value = ''
  try {
    await props.onSubmit({ ...form, dish_name: dish, note: form.note.trim(), recipe_id: recipeIdFor(dish) })
    if (props.resetOnSubmit) {
      Object.assign(form, { dish_name: '', reaction: null, amount: null, note: '' })
      choice.value = ''
      touched = false
    }
  } catch (e) {
    error.value = errorMessage(e)  // 存檔失敗保留表單內容（規格 6.4）
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <form @submit.prevent="submit">
    <template v-if="hh.needsBabyPicker">
      <span class="field">寶寶</span>
      <ChipGroup
        v-model="form.baby_id" label="寶寶" :options="hh.activeBabies.map(b => b.id)"
        :labels="Object.fromEntries(hh.activeBabies.map(b => [b.id, b.nickname]))"
      />
    </template>

    <label class="field" for="log-date">日期</label>
    <input id="log-date" v-model="form.date" class="input" type="date" :max="localDate()" required>
    <span class="field">餐別</span>
    <ChipGroup v-model="form.meal" label="餐別" :options="MEALS" :labels="mealLabel" allow-empty />

    <label class="field" :for="hasRecipes ? 'log-dish-choice' : 'log-dish'">菜名</label>
    <select
      v-if="hasRecipes" id="log-dish-choice" class="input" :value="choice"
      @change="onChoice(($event.target as HTMLSelectElement).value)"
    >
      <option value="" disabled>選擇食譜，或自己填寫…</option>
      <optgroup label="食譜">
        <option v-for="r in recipes" :key="r.id" :value="r.id">{{ r.title }}</option>
      </optgroup>
      <option :value="CUSTOM">自己填寫菜名</option>
    </select>
    <input
      v-if="!hasRecipes || choice === CUSTOM" id="log-dish" v-model="form.dish_name"
      :class="['input', hasRecipes ? 'mt-2' : '']" maxlength="60" autocomplete="off"
      :aria-label="hasRecipes ? '自己填寫的菜名' : undefined" placeholder="輸入菜名"
    >
    <div v-if="recentDishes?.length" class="mt-1.5 flex flex-wrap items-center gap-1.5">
      <span class="hand text-sm text-muted">最近吃過</span>
      <button
        v-for="d in recentDishes" :key="d" type="button"
        class="hand px-1 py-0.5 text-base underline decoration-muted decoration-dotted underline-offset-4" @click="pickRecent(d)"
      >
        {{ d }}
      </button>
    </div>

    <span class="field">反應</span>
    <ChipGroup v-model="form.reaction" label="反應" :options="REACTIONS" :labels="reactionLabel" :colors="reactionColor" allow-empty />
    <span class="field">吃了多少</span>
    <ChipGroup v-model="form.amount" label="吃了多少" :options="AMOUNTS" :labels="amountLabel" allow-empty />

    <label class="field" for="log-note">備註</label>
    <textarea id="log-note" v-model="form.note" class="input" rows="2"></textarea>

    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <button type="submit" class="btn-primary mt-4 w-full" :disabled="busy">{{ busy ? '儲存中…' : submitLabel }}</button>
  </form>
</template>
