<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { supabase, errorMessage } from '@/lib/supabase'
import { useHouseholdStore } from '@/stores/household'

const route = useRoute()
const router = useRouter()
const hh = useHouseholdStore()
const code = String(route.params.code ?? '').toUpperCase()
const info = ref<{ household_name: string; status: string } | null>(null)
const loading = ref(true)
const busy = ref(false)
const error = ref('')

onMounted(async () => {
  const { data, error: e } = await supabase.rpc('get_invite', { p_code: code })
  if (e) error.value = errorMessage(e)
  info.value = data?.[0] ?? null
  loading.value = false
})

async function join() {
  busy.value = true; error.value = ''
  try {
    await hh.joinHousehold(code)
    await router.replace(hh.activeBabies.length ? '/' : '/onboarding')
  } catch (e) { error.value = errorMessage(e) } finally { busy.value = false }
}
</script>

<template>
  <div class="pt-10">
    <h1 class="text-2xl font-bold">🍋 加入家庭</h1>
    <div class="card">
      <p v-if="loading" class="text-muted">讀取邀請中…</p>
      <template v-else-if="!info">
        <p>找不到這個邀請碼（{{ code }}），請確認連結是否完整。</p>
      </template>
      <template v-else-if="hh.household && hh.household.name !== info.household_name">
        <p>你已經在「{{ hh.household.name }}」家庭裡了。目前一個帳號只能屬於一個家庭。</p>
        <RouterLink to="/" class="btn-ghost mt-3">回首頁</RouterLink>
      </template>
      <template v-else-if="info.status !== 'valid'">
        <p>「{{ info.household_name }}」的這個邀請{{ info.status === 'used' ? '已經被使用過' : '已經過期' }}了，請對方在設定頁再產生一個新的邀請連結。</p>
      </template>
      <template v-else>
        <p>你被邀請加入<b>「{{ info.household_name }}」</b>，加入後會和家人共用寶寶資料、食譜和記錄。</p>
        <button class="btn-primary mt-4 w-full" :disabled="busy" @click="join">{{ busy ? '加入中…' : '加入家庭' }}</button>
      </template>
      <p v-if="error" class="error" role="alert">{{ error }}</p>
    </div>
  </div>
</template>
