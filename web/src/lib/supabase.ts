import { createClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY
if (!url || !key) throw new Error('缺少 VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY，請參考 .env.example')

export const supabase = createClient<Database>(url, key, {
  auth: { flowType: 'pkce', detectSessionInUrl: true, persistSession: true },
})

/** 把 Supabase / Postgres 錯誤轉成給使用者看的訊息 */
export function errorMessage(e: unknown): string {
  const msg = typeof e === 'object' && e && 'message' in e ? String((e as { message: unknown }).message) : String(e)
  const known: Record<string, string> = {
    'invite not found': '找不到這個邀請碼，請確認有沒有打錯',
    'invite used': '這個邀請碼已經被使用過了，請對方再產生一個新的',
    'invite expired': '這個邀請碼已經過期了，請對方再產生一個新的',
    'Failed to fetch': '連不上伺服器，請檢查網路後再試一次',
  }
  for (const [k, v] of Object.entries(known)) if (msg.includes(k)) return v
  return '發生錯誤，請稍後再試一次（' + msg + '）'
}
