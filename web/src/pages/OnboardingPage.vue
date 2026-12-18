<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useHouseholdStore } from '@/stores/household'
import { errorMessage } from '@/lib/supabase'
import BabyForm, { type BabyInput } from '@/components/BabyForm.vue'

const hh = useHouseholdStore()
const router = useRouter()
const step = computed(() => (hh.household ? 'baby' : 'household'))

const mode = ref<'create' | 'join'>('create')
const name = ref('我們家')
const code = ref('')
const busy = ref(false)
const error = ref('')

async function createHousehold() {
  if (!name.value.trim()) { error.value = '請填家庭名稱'; return }
  busy.value = true; error.value = ''
  try { await hh.createHousehold(name.value.trim()) } catch (e) { error.value = errorMessage(e) } finally { busy.value = false }
}

function join() {
  // 邀請連結可能整串貼進來，取最後一段當邀請碼
  const c = code.value.trim().split('/').pop()?.toUpperCase() ?? ''
  if (!c) { error.value = '請貼上邀請連結或輸入邀請碼'; return }
  router.push({ name: 'invite', params: { code: c } })
}

async function addBaby(v: BabyInput) {
  await hh.addBaby(v)
  await router.replace('/')
}
</script>

<template>
  <div class="pt-8">
    <h1 class="text-2xl font-bold">🍋 歡迎！</h1>
    <p class="text-muted">{{ step === 'household' ? '第 1 步：建立家庭，或加入家人的家庭' : '第 2 步：新增寶寶' }}</p>

    <section v-if="step === 'household'" class="card">
      <div class="mb-2 grid grid-cols-2 gap-1 rounded-full bg-soft p-1" role="tablist">
        <button
          v-for="m in (['create', 'join'] as const)" :key="m" role="tab" :aria-selected="mode === m"
          :class="['rounded-full py-2', mode === m ? 'bg-card font-bold shadow-sm' : 'text-muted']"
          @click="mode = m; error = ''"
        >
          {{ m === 'create' ? '建立新家庭' : '我有邀請碼' }}
        </button>
      </div>

      <form v-if="mode === 'create'" @submit.prevent="createHousehold">
        <label class="field" for="hh-name">家庭名稱</label>
        <input id="hh-name" v-model="name" class="input" maxlength="50">
        <p class="mt-2 text-sm text-muted">建立後可以在設定頁產生邀請連結，讓另一半加入。</p>
        <button class="btn-primary mt-4 w-full" :disabled="busy">{{ busy ? '建立中…' : '建立家庭' }}</button>
      </form>

      <form v-else @submit.prevent="join">
        <label class="field" for="invite-code">邀請連結或邀請碼</label>
        <input id="invite-code" v-model="code" class="input" placeholder="例如：K7QM2XPA" autocapitalize="characters">
        <button class="btn-primary mt-4 w-full">下一步</button>
      </form>
      <p v-if="error" class="error" role="alert">{{ error }}</p>
    </section>

    <section v-else class="card">
      <p class="mb-1 text-sm text-muted">家庭「{{ hh.household?.name }}」已建立。之後可以在設定頁新增更多寶寶。</p>
      <BabyForm submit-label="完成" :on-submit="addBaby" />
    </section>
  </div>
</template>
