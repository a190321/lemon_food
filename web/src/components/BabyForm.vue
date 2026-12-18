<script setup lang="ts">
import { reactive, ref } from 'vue'
import { errorMessage } from '@/lib/supabase'
import { localDate } from '@/domain/age'

export type BabyInput = { nickname: string; birth_date: string | null; notes: string }

const props = defineProps<{
  initial?: Partial<BabyInput>
  submitLabel: string
  cancelable?: boolean
  onSubmit: (v: BabyInput) => Promise<void>
}>()
const emit = defineEmits<{ cancel: [] }>()

const form = reactive({
  nickname: props.initial?.nickname ?? '',
  birth_date: props.initial?.birth_date ?? '',
  notes: props.initial?.notes ?? '',
})
const busy = ref(false)
const error = ref('')
const today = localDate()

async function submit() {
  if (!form.nickname.trim()) { error.value = '請填寶寶的暱稱'; return }
  busy.value = true; error.value = ''
  try {
    await props.onSubmit({ nickname: form.nickname.trim(), birth_date: form.birth_date || null, notes: form.notes.trim() })
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <form @submit.prevent="submit">
    <label class="field" for="baby-nickname">暱稱</label>
    <input id="baby-nickname" v-model="form.nickname" class="input" maxlength="30" placeholder="例如：檸檬" required>
    <label class="field" for="baby-birth">生日（選填，用來判斷適合的食譜）</label>
    <input id="baby-birth" v-model="form.birth_date" class="input" type="date" :max="today">
    <label class="field" for="baby-notes">備註（選填）</label>
    <textarea id="baby-notes" v-model="form.notes" class="input" rows="2" placeholder="例如：還在練習咀嚼，食物要切小丁"></textarea>
    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <div class="mt-4 flex gap-2">
      <button type="submit" class="btn-primary flex-1" :disabled="busy">{{ busy ? '儲存中…' : submitLabel }}</button>
      <button v-if="cancelable" type="button" class="btn-ghost" @click="emit('cancel')">取消</button>
    </div>
  </form>
</template>
