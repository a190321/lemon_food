import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'

export const useAuthStore = defineStore('auth', () => {
  const session = ref<Session | null>(null)
  const user = computed(() => session.value?.user ?? null)

  async function init() {
    const { data } = await supabase.auth.getSession()
    session.value = data.session
    supabase.auth.onAuthStateChange((_event, s) => { session.value = s })
  }

  /** Google 登入；next 是登入後要回到的頁面路徑 */
  async function signInWithGoogle(next = '/') {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: location.origin + next },
    })
    if (error) throw error
  }

  /** 只在本機開發用：正式環境的 Supabase 不開 email 登入 */
  async function devSignIn(email: string, password: string) {
    const r = await supabase.auth.signInWithPassword({ email, password })
    if (r.error) {
      const s = await supabase.auth.signUp({ email, password })
      if (s.error) throw s.error
    }
    const { data } = await supabase.auth.getSession()
    session.value = data.session
  }

  async function signOut() {
    await supabase.auth.signOut()
    session.value = null
  }

  return { session, user, init, signInWithGoogle, devSignIn, signOut }
})
