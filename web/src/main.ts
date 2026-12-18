import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import { router } from './router'
import { useAuthStore } from './stores/auth'
import './style.css'

const app = createApp(App)
app.use(createPinia())
await useAuthStore().init() // 先確定登入狀態，再讓路由判斷要去哪
app.use(router)
app.mount('#app')
