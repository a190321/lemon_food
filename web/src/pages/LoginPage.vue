<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { errorMessage } from '@/lib/supabase'
import { googleClientId, renderGoogleButton } from '@/lib/googleSignIn'
import { t } from '@/i18n/zh-TW'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()
const next = (route.query.next as string) || '/'
const error = ref('')
const busy = ref(false)

// 有設定 VITE_GOOGLE_CLIENT_ID 時用 Google 官方按鈕（畫面顯示我們的網址）；
// 沒設定時退回原本的轉址登入（會經過 xxx.supabase.co）
const useGis = !!googleClientId
const gisEl = ref<HTMLElement | null>(null)
onMounted(() => {
  if (!useGis || !gisEl.value) return
  renderGoogleButton(gisEl.value, async () => {
    await auth.refresh()
    await router.replace(next)
  }, e => { error.value = errorMessage(e) }).catch(e => { error.value = errorMessage(e) })
})

async function google() {
  busy.value = true; error.value = ''
  try { await auth.signInWithGoogle(next) } catch (e) { error.value = errorMessage(e); busy.value = false }
}

// ---- 只在 npm run dev 出現：用本機 Supabase 的測試帳號登入，不用設定 Google ----
const isDev = import.meta.env.DEV
const devEmail = ref('a@test.local')
async function devLogin() {
  busy.value = true; error.value = ''
  try { await auth.devSignIn(devEmail.value, 'password123'); await router.replace(next) }
  catch (e) { error.value = errorMessage(e) } finally { busy.value = false }
}
</script>

<template>
  <div class="flex min-h-[80vh] flex-col justify-center">
    <h1 class="text-3xl font-bold">{{ t.appName }}</h1>
    <p class="hand mt-1 text-lg text-muted">{{ t.tagline }}</p>
    <div class="card mt-8">
      <div v-if="useGis" ref="gisEl" class="flex min-h-11 justify-center" aria-label="使用 Google 帳號登入"></div>
      <button v-else class="btn-ghost w-full" :disabled="busy" @click="google">
        <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" /><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" /><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" /><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" /></svg>
        使用 Google 帳號登入
      </button>
      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <p class="mt-3 text-center text-xs text-muted">登入後可以建立家庭，或用邀請連結加入家人的家庭。</p>
    </div>

    <div v-if="isDev" class="card border-dashed">
      <p class="text-sm font-bold">開發用測試帳號（只在本機出現）</p>
      <div class="mt-2 flex gap-2">
        <input v-model="devEmail" class="input" aria-label="測試帳號 email">
        <button class="btn-primary shrink-0" :disabled="busy" @click="devLogin">登入</button>
      </div>
    </div>
  </div>
</template>
