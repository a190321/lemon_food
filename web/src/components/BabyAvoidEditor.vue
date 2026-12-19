<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRecipesStore } from '@/stores/recipes'
import { ensureIngredient, removeAvoid, setAvoid } from '@/lib/recipes'
import { errorMessage } from '@/lib/supabase'
import type { AvoidReason } from '@/domain/recipes'

const props = defineProps<{ babyId: string; babyName: string }>()
const rs = useRecipesStore()
const name = ref('')
const reason = ref<AvoidReason>('allergy')
const busy = ref(false)
const error = ref('')

onMounted(() => rs.ensureLoaded().catch(e => { error.value = errorMessage(e) }))
const list = computed(() => rs.avoidsByBaby.get(props.babyId) ?? [])

async function add() {
  if (!name.value.trim()) return
  busy.value = true; error.value = ''
  try {
    const id = await ensureIngredient(name.value)
    await setAvoid(props.babyId, id, reason.value)
    await rs.load()
    name.value = ''
  } catch (e) { error.value = errorMessage(e) } finally { busy.value = false }
}

async function remove(ingredientId: string) {
  try { await removeAvoid(props.babyId, ingredientId); await rs.load() } catch (e) { error.value = errorMessage(e) }
}
</script>

<template>
  <details class="mt-2 text-sm" :open="list.length > 0">
    <summary class="cursor-pointer text-muted">過敏／避開的食材（{{ list.length }}）</summary>
    <p class="mt-1 text-xs text-muted">食譜裡有這些食材時會提醒：過敏顯示紅色警告，避開顯示黃色提示。</p>
    <div class="mt-2 flex flex-wrap gap-1.5">
      <button
        v-for="a in list" :key="a.ingredient_id" type="button"
        :class="['rounded-[3px] border-[1.5px] px-2.5 py-0.5', a.reason === 'allergy' ? 'border-bad font-bold text-bad' : 'border-ok']"
        :aria-label="`移除 ${a.name}`" @click="remove(a.ingredient_id)"
      >
        {{ a.reason === 'allergy' ? '過敏' : '避開' }}：{{ a.name }} ✕
      </button>
    </div>
    <form class="mt-2 flex gap-1.5" @submit.prevent="add">
      <input
        v-model="name" class="input min-w-0 flex-1 py-1.5 text-sm" :list="`avoid-list-${babyId}`" maxlength="30"
        :aria-label="`${babyName}要避開的食材`" placeholder="食材"
      >
      <datalist :id="`avoid-list-${babyId}`">
        <option v-for="i in rs.ingredients" :key="i.id" :value="i.name" />
      </datalist>
      <select v-model="reason" class="input w-auto py-1.5 text-sm" aria-label="原因">
        <option value="allergy">過敏</option>
        <option value="avoid">避開</option>
      </select>
      <button class="btn-ghost shrink-0 px-3 py-1.5 text-sm" :disabled="busy || !name.trim()">加入</button>
    </form>
    <p v-if="error" class="error" role="alert">{{ error }}</p>
  </details>
</template>
