<script setup lang="ts">
import { reactive, ref } from 'vue'
import ChipGroup from './ChipGroup.vue'
import { errorMessage } from '@/lib/supabase'
import { useHouseholdStore } from '@/stores/household'
import { AMOUNTS, MEALS, REACTIONS, defaultMeal, type Amount, type Meal, type Reaction } from '@/domain/logs'
import { localDate } from '@/domain/age'
import { amountLabel, mealLabel, reactionChipLabel } from '@/i18n/zh-TW'

export type LogFormValue = {
  baby_id: string; date: string; meal: Meal | null; dish_name: string
  reaction: Reaction | null; amount: Amount | null; note: string
  /** 菜名和家庭裡某道食譜完全相同時自動連結 */
  recipe_id: string | null
}

const props = defineProps<{
  initial?: Partial<LogFormValue>
  recentDishes?: string[]
  /** 家庭的食譜（菜名自動完成、自動連結） */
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

async function submit() {
  if (!form.dish_name.trim()) { error.value = '請填菜名'; return }
  if (!form.baby_id) { error.value = '請選擇寶寶'; return }
  busy.value = true; error.value = ''
  try {
    const dish = form.dish_name.trim()
    const recipe_id = props.recipes?.find(r => r.title === dish)?.id ?? null
    await props.onSubmit({ ...form, dish_name: dish, note: form.note.trim(), recipe_id })
    if (props.resetOnSubmit) Object.assign(form, { dish_name: '', reaction: null, amount: null, note: '' })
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

    <label class="field" for="log-dish">菜名</label>
    <input id="log-dish" v-model="form.dish_name" class="input" maxlength="60" list="log-recipe-list" autocomplete="off" required>
    <datalist id="log-recipe-list">
      <option v-for="r in recipes" :key="r.id" :value="r.title" />
    </datalist>
    <div v-if="recentDishes?.length" class="mt-1.5 flex flex-wrap gap-1.5" aria-label="最近吃過的菜">
      <button
        v-for="d in recentDishes" :key="d" type="button"
        class="rounded-full bg-soft px-3 py-1 text-sm" @click="form.dish_name = d"
      >
        {{ d }}
      </button>
    </div>

    <span class="field">反應</span>
    <ChipGroup v-model="form.reaction" label="反應" :options="REACTIONS" :labels="reactionChipLabel" allow-empty />
    <span class="field">吃了多少</span>
    <ChipGroup v-model="form.amount" label="吃了多少" :options="AMOUNTS" :labels="amountLabel" allow-empty />

    <label class="field" for="log-note">備註</label>
    <textarea id="log-note" v-model="form.note" class="input" rows="2"></textarea>

    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <button type="submit" class="btn-primary mt-4 w-full" :disabled="busy">{{ busy ? '儲存中…' : submitLabel }}</button>
  </form>
</template>
