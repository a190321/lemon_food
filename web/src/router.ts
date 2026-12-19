import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from './stores/auth'
import { useHouseholdStore } from './stores/household'
import { errorMessage } from './lib/supabase'

declare module 'vue-router' {
  interface RouteMeta {
    public?: boolean      // 不用登入
    setup?: boolean       // 設定流程中的頁面：不要求已有家庭和寶寶
  }
}

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/login', name: 'login', component: () => import('./pages/LoginPage.vue'), meta: { public: true } },
    { path: '/invite/:code', name: 'invite', component: () => import('./pages/InvitePage.vue'), meta: { setup: true } },
    { path: '/onboarding', name: 'onboarding', component: () => import('./pages/OnboardingPage.vue'), meta: { setup: true } },
    { path: '/', name: 'home', component: () => import('./pages/HomePage.vue') },
    { path: '/logs/:id', name: 'log-edit', component: () => import('./pages/LogEditPage.vue') },
    { path: '/settings', name: 'settings', component: () => import('./pages/SettingsPage.vue') },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
})

router.beforeEach(async (to) => {
  const auth = useAuthStore()
  if (!auth.user) return to.meta.public ? true : { name: 'login', query: { next: to.fullPath } }
  if (to.name === 'login') return (to.query.next as string) || '/'

  const hh = useHouseholdStore()
  try {
    await hh.ensureLoaded()
  } catch (e) {
    console.error(e)
    hh.loadError = errorMessage(e)  // App.vue 會改顯示錯誤畫面，不要留白
    return true
  }
  const ready = !!hh.household && hh.activeBabies.length > 0
  if (!ready && !to.meta.setup) return { name: 'onboarding' }
  if (ready && to.name === 'onboarding') return '/'
  return true
})
