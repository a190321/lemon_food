import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from './auth'
import type { Tables, TablesInsert, TablesUpdate } from '@/types/database'

export type Household = Tables<'households'>
export type Baby = Tables<'babies'>
export type Member = { user_id: string; role: 'owner' | 'member'; display_name: string }

const CURRENT_BABY_KEY = 'lemon.currentBabyId'
const storage = {
  get: (k: string) => { try { return localStorage.getItem(k) } catch { return null } },
  set: (k: string, v: string) => { try { localStorage.setItem(k, v) } catch { /* 無痕模式等情況忽略 */ } },
}

export const useHouseholdStore = defineStore('household', () => {
  const household = ref<Household | null>(null)
  const members = ref<Member[]>([])
  const babies = ref<Baby[]>([])        // 含已封存
  const loaded = ref(false)
  const loadError = ref('')            // 載入失敗時由 App.vue 顯示錯誤畫面
  const selectedBabyId = ref<string | null>(storage.get(CURRENT_BABY_KEY))

  const activeBabies = computed(() => babies.value.filter(b => !b.archived_at))
  /** 只有一個寶寶時，畫面上不需要出現任何寶寶選擇器 */
  const needsBabyPicker = computed(() => activeBabies.value.length > 1)
  /** 新增記錄時預設帶入的寶寶：只有一個就是他；多個就用上次選的 */
  const currentBaby = computed<Baby | null>(() => {
    const list = activeBabies.value
    if (list.length === 0) return null
    if (list.length === 1) return list[0]!
    return list.find(b => b.id === selectedBabyId.value) ?? list[0]!
  })
  const isOwner = computed(() => {
    const uid = useAuthStore().user?.id
    return members.value.some(m => m.user_id === uid && m.role === 'owner')
  })

  function selectBaby(id: string) {
    selectedBabyId.value = id
    storage.set(CURRENT_BABY_KEY, id)
  }

  function reset() {
    household.value = null; members.value = []; babies.value = []; loaded.value = false
  }

  /** v1：一個使用者只屬於一個家庭，取最早加入的那個 */
  async function load() {
    const uid = useAuthStore().user?.id
    if (!uid) { reset(); return }
    const { data: mine, error } = await supabase.from('household_members')
      .select('household_id').eq('user_id', uid).order('joined_at').limit(1)
    if (error) throw error
    const hid = mine[0]?.household_id
    if (!hid) { reset(); loaded.value = true; return }

    const [h, m, b] = await Promise.all([
      supabase.from('households').select('*').eq('id', hid).single(),
      supabase.from('household_members').select('user_id, role, profiles(display_name)').eq('household_id', hid).order('joined_at'),
      supabase.from('babies').select('*').eq('household_id', hid).order('created_at'),
    ])
    if (h.error) throw h.error
    if (m.error) throw m.error
    if (b.error) throw b.error
    household.value = h.data
    members.value = m.data.map(x => ({
      user_id: x.user_id,
      role: x.role as Member['role'],
      display_name: x.profiles?.display_name ?? '',
    }))
    babies.value = b.data
    loaded.value = true
  }

  async function ensureLoaded() { if (!loaded.value) await load() }

  async function createHousehold(name: string) {
    const { error } = await supabase.rpc('create_household', { p_name: name })
    if (error) throw error
    await load()
  }

  async function joinHousehold(code: string) {
    const { error } = await supabase.rpc('accept_invite', { p_code: code })
    if (error) throw error
    await load()
  }

  async function renameHousehold(name: string) {
    if (!household.value) return
    const { error } = await supabase.from('households').update({ name }).eq('id', household.value.id)
    if (error) throw error
    household.value.name = name
  }

  async function createInvite(): Promise<string> {
    if (!household.value) throw new Error('no household')
    const { data, error } = await supabase.rpc('create_invite', { p_household_id: household.value.id })
    if (error) throw error
    return data
  }

  async function removeMember(userId: string) {
    if (!household.value) return
    const { error } = await supabase.from('household_members').delete()
      .eq('household_id', household.value.id).eq('user_id', userId)
    if (error) throw error
    await load()
  }

  async function addBaby(input: Omit<TablesInsert<'babies'>, 'household_id'>) {
    if (!household.value) throw new Error('no household')
    const { data, error } = await supabase.from('babies')
      .insert({ ...input, household_id: household.value.id }).select().single()
    if (error) throw error
    babies.value.push(data)
    return data
  }

  async function updateBaby(id: string, patch: TablesUpdate<'babies'>) {
    const { data, error } = await supabase.from('babies').update(patch).eq('id', id).select().single()
    if (error) throw error
    const i = babies.value.findIndex(b => b.id === id)
    if (i >= 0) babies.value[i] = data
  }

  return {
    household, members, babies, loaded, loadError, activeBabies, needsBabyPicker, currentBaby, isOwner,
    selectBaby, reset, load, ensureLoaded, createHousehold, joinHousehold, renameHousehold,
    createInvite, removeMember, addBaby, updateBaby,
  }
})
