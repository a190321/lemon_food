<script setup lang="ts">
// 從舊版（單一 HTML + Google 試算表）匯入用餐記錄。用登入者自己的權限寫入，不需要 service role key。
import { ref } from 'vue'
import { errorMessage } from '@/lib/supabase'
import { importLegacyLogs } from '@/lib/logs'
import { useHouseholdStore } from '@/stores/household'
import { mapLegacyRecord, type ImportRow } from '@/domain/logs'

const hh = useHouseholdStore()
const url = ref('')
const babyId = ref(hh.currentBaby?.id ?? '')
const rows = ref<ImportRow[] | null>(null)
const skipped = ref(0)
const busy = ref(false)
const error = ref('')
const result = ref('')

async function load() {
  error.value = ''; result.value = ''; rows.value = null
  const u = url.value.trim()
  if (!/^https:\/\/script\.google(usercontent)?\.com\//.test(u)) {
    error.value = '請貼上舊版 index.html 裡 API_URL 的網址（https://script.google.com/macros/s/…/exec）'
    return
  }
  busy.value = true
  try {
    const res = await fetch(u + (u.includes('?') ? '&' : '?') + 'action=list')
    const data: unknown = await res.json()
    if (!Array.isArray(data)) throw new Error('舊版回傳的資料格式不對')
    const mapped = data.map(mapLegacyRecord)
    rows.value = mapped.filter((r): r is ImportRow => r !== null)
    skipped.value = mapped.length - rows.value.length
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    busy.value = false
  }
}

async function run() {
  if (!rows.value || !hh.household) return
  busy.value = true; error.value = ''
  try {
    const n = await importLegacyLogs(hh.household.id, babyId.value, rows.value)
    const dup = rows.value.length - n
    result.value = `匯入完成：新增 ${n} 筆` + (dup ? `，${dup} 筆之前已經匯入過，已略過` : '') + '。'
    rows.value = null
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <details class="text-sm">
    <summary class="cursor-pointer text-base font-bold">從舊版匯入記錄</summary>
    <p class="mt-2 text-muted">讀取舊版（Google 試算表）裡的用餐記錄，匯入到這裡。重複匯入不會產生重複的記錄。舊記錄的食材會放進備註。</p>
    <label class="field" for="legacy-url">舊版 API 網址</label>
    <div class="flex gap-2">
      <input id="legacy-url" v-model="url" class="input text-sm" inputmode="url" autocomplete="off">
      <button class="btn-ghost shrink-0" :disabled="busy || !url.trim()" @click="load">讀取</button>
    </div>

    <div v-if="rows" class="mt-3 rounded-xl bg-soft p-3">
      <p>找到 <b>{{ rows.length }}</b> 筆可以匯入的記錄<template v-if="skipped">（另有 {{ skipped }} 筆缺少菜名或日期，不會匯入）</template>。</p>
      <template v-if="hh.needsBabyPicker">
        <label class="field" for="legacy-baby">匯入給哪個寶寶</label>
        <select id="legacy-baby" v-model="babyId" class="input">
          <option v-for="b in hh.activeBabies" :key="b.id" :value="b.id">{{ b.nickname }}</option>
        </select>
      </template>
      <p v-else class="mt-1">會匯入給「{{ hh.currentBaby?.nickname }}」。</p>
      <button class="btn-primary mt-3 w-full" :disabled="busy || !rows.length" @click="run">{{ busy ? '匯入中…' : `匯入 ${rows.length} 筆` }}</button>
    </div>
    <p v-if="result" class="mt-2 text-good" role="status">{{ result }}</p>
    <p v-if="error" class="error" role="alert">{{ error }}</p>
  </details>
</template>
