<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import AppHeader from '@/components/AppHeader.vue'
import BabyForm, { type BabyInput } from '@/components/BabyForm.vue'
import LegacyImport from '@/components/LegacyImport.vue'
import BabyAvoidEditor from '@/components/BabyAvoidEditor.vue'
import { supabase, errorMessage } from '@/lib/supabase'
import { useAuthStore } from '@/stores/auth'
import { useHouseholdStore, type Baby } from '@/stores/household'
import { useRecipesStore } from '@/stores/recipes'
import { formatAge } from '@/domain/age'
import { roleLabel } from '@/i18n/zh-TW'

const auth = useAuthStore()
const hh = useHouseholdStore()
const router = useRouter()
const error = ref('')
const notice = ref('')

async function run(fn: () => Promise<unknown>, ok?: string) {
  error.value = ''; notice.value = ''
  try { await fn(); if (ok) notice.value = ok } catch (e) { error.value = errorMessage(e) }
}

// ---------- 我的資料 ----------
const me = computed(() => hh.members.find(m => m.user_id === auth.user?.id))
const myName = ref(me.value?.display_name ?? '')
const saveName = () => run(async () => {
  const { error: e } = await supabase.from('profiles').update({ display_name: myName.value.trim() }).eq('id', auth.user!.id)
  if (e) throw e
  await hh.load()
}, '已更新顯示名稱')

// ---------- 家庭 ----------
const householdName = ref(hh.household?.name ?? '')
const saveHousehold = () => run(() => hh.renameHousehold(householdName.value.trim()), '已更新家庭名稱')

const confirmRemove = ref<string | null>(null)
const removeMember = (uid: string) => run(async () => {
  await hh.removeMember(uid)
  confirmRemove.value = null
  if (uid === auth.user?.id) await router.replace('/onboarding') // 自己退出
})

// ---------- 邀請 ----------
const inviteLink = ref('')
const copied = ref(false)
const createInvite = () => run(async () => {
  const code = await hh.createInvite()
  inviteLink.value = `${location.origin}/invite/${code}`
  copied.value = false
})
async function copyInvite() {
  try { await navigator.clipboard.writeText(inviteLink.value); copied.value = true } catch { /* 手動複製 */ }
}

// ---------- 寶寶 ----------
const editingId = ref<string | null>(null)   // 'new' = 新增中
const archived = computed(() => hh.babies.filter(b => b.archived_at))
const addBaby = async (v: BabyInput) => { await hh.addBaby(v); editingId.value = null }
const updateBaby = (b: Baby) => async (v: BabyInput) => { await hh.updateBaby(b.id, v); editingId.value = null }
const setArchived = (b: Baby, on: boolean) => run(() => hh.updateBaby(b.id, { archived_at: on ? new Date().toISOString() : null }))

// ---------- 登出 ----------
async function signOut() {
  await auth.signOut()
  hh.reset()
  useRecipesStore().reset()
  await router.replace('/login')
}
</script>

<template>
  <AppHeader />
  <h1 class="mt-2 text-2xl font-bold">設定</h1>
  <p v-if="error" class="error" role="alert">{{ error }}</p>
  <p v-if="notice" class="mt-2 text-sm text-good" role="status">{{ notice }}</p>

  <section class="card">
    <h2 class="text-lg font-bold">寶寶</h2>
    <ul>
      <li v-for="b in hh.activeBabies" :key="b.id" class="border-b border-dashed border-line py-3 last:border-0">
        <BabyForm v-if="editingId === b.id" :initial="b" submit-label="儲存" cancelable :on-submit="updateBaby(b)" @cancel="editingId = null" />
        <div v-else class="flex items-start gap-2">
          <div class="flex-1">
            <b class="text-lg">{{ b.nickname }}</b>
            <span v-if="b.birth_date" class="text-sm text-muted">・{{ formatAge(b.birth_date) }}（{{ b.birth_date }}）</span>
            <p v-if="b.notes" class="text-sm text-muted">{{ b.notes }}</p>
            <BabyAvoidEditor :baby-id="b.id" :baby-name="b.nickname" />
          </div>
          <button class="btn-link" @click="editingId = b.id">編輯</button>
          <!-- 至少要保留一個寶寶，記錄才有對象 -->
          <button v-if="hh.activeBabies.length > 1" class="btn-link" @click="setArchived(b, true)">封存</button>
        </div>
      </li>
    </ul>
    <BabyForm v-if="editingId === 'new'" submit-label="新增寶寶" cancelable :on-submit="addBaby" @cancel="editingId = null" />
    <button v-else class="btn-ghost mt-2 w-full" @click="editingId = 'new'">＋ 新增寶寶</button>
    <details v-if="archived.length" class="mt-3 text-sm">
      <summary class="cursor-pointer text-muted">已封存的寶寶（{{ archived.length }}）</summary>
      <p class="mt-1 text-muted">封存後不會出現在選單裡，但歷史記錄都會保留。</p>
      <div v-for="b in archived" :key="b.id" class="mt-2 flex items-center">
        <span class="flex-1">{{ b.nickname }}</span>
        <button class="btn-link" @click="setArchived(b, false)">取消封存</button>
      </div>
    </details>
  </section>

  <section class="card">
    <h2 class="text-lg font-bold">家庭</h2>
    <form v-if="hh.isOwner" class="flex gap-2" @submit.prevent="saveHousehold">
      <input v-model="householdName" class="input" maxlength="50" aria-label="家庭名稱">
      <button class="btn-ghost shrink-0" :disabled="!householdName.trim() || householdName === hh.household?.name">儲存</button>
    </form>
    <p v-else class="text-lg">{{ hh.household?.name }}</p>

    <h3 class="field">成員</h3>
    <ul>
      <li v-for="m in hh.members" :key="m.user_id" class="flex items-center gap-2 py-1.5">
        <span class="flex-1">{{ m.display_name || '（未命名）' }}<span v-if="m.user_id === auth.user?.id" class="text-muted">（你）</span></span>
        <span class="rounded-full bg-soft px-2.5 text-xs">{{ roleLabel[m.role] }}</span>
        <template v-if="m.role !== 'owner' && (hh.isOwner || m.user_id === auth.user?.id)">
          <button v-if="confirmRemove !== m.user_id" class="btn-link" @click="confirmRemove = m.user_id">
            {{ m.user_id === auth.user?.id ? '退出' : '移除' }}
          </button>
          <span v-else class="flex gap-2 text-sm">
            確定？
            <button class="btn-link text-bad" @click="removeMember(m.user_id)">是</button>
            <button class="btn-link" @click="confirmRemove = null">否</button>
          </span>
        </template>
      </li>
    </ul>

    <h3 class="field">邀請家人</h3>
    <div v-if="inviteLink" class="rounded-xl bg-soft p-3">
      <p class="break-all font-mono text-sm">{{ inviteLink }}</p>
      <button class="btn-primary mt-2 px-4 py-2 text-sm" @click="copyInvite">{{ copied ? '已複製 ✓' : '複製連結' }}</button>
      <p class="mt-2 text-xs text-muted">把連結傳給家人，對方用 Google 登入後就會加入。連結 7 天內有效，只能使用一次。</p>
    </div>
    <button v-else class="btn-ghost w-full" @click="createInvite">產生邀請連結</button>
  </section>

  <section class="card">
    <LegacyImport />
  </section>

  <section class="card">
    <h2 class="text-lg font-bold">我的資料</h2>
    <form class="flex gap-2" @submit.prevent="saveName">
      <input v-model="myName" class="input" maxlength="30" aria-label="顯示名稱" placeholder="家人看到的名字">
      <button class="btn-ghost shrink-0" :disabled="myName.trim() === (me?.display_name ?? '')">儲存</button>
    </form>
    <p class="mt-1 text-sm text-muted">{{ auth.user?.email }}</p>
    <button class="btn-ghost mt-4 w-full" @click="signOut">登出</button>
  </section>
</template>
