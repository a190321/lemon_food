// Google 官方登入按鈕（Google Identity Services）。
// 登入在我們自己的網址完成，Google 畫面顯示的是我們的網址，不會出現 xxx.supabase.co；
// 拿到的 ID token 再交給 Supabase 驗證（signInWithIdToken）。
import { supabase } from './supabase'

export const googleClientId: string = import.meta.env.VITE_GOOGLE_CLIENT_ID ?? ''

type CredentialResponse = { credential: string }
type GoogleId = {
  initialize(o: {
    client_id: string; callback: (r: CredentialResponse) => void; nonce: string
    use_fedcm_for_prompt?: boolean; auto_select?: boolean; itp_support?: boolean
  }): void
  renderButton(el: HTMLElement, o: Record<string, unknown>): void
}
declare global {
  interface Window { google?: { accounts: { id: GoogleId } } }
}

let loading: Promise<void> | null = null
function loadScript(): Promise<void> {
  loading ??= new Promise((resolve, reject) => {
    if (window.google?.accounts?.id) return resolve()
    const s = document.createElement('script')
    s.src = 'https://accounts.google.com/gsi/client'
    s.async = true
    s.onload = () => resolve()
    s.onerror = () => { loading = null; reject(new Error('無法載入 Google 登入，請檢查網路後重新整理')) }
    document.head.appendChild(s)
  })
  return loading
}

/** nonce：原始值給 Supabase，SHA-256 後的值給 Google，防止 token 被重放 */
async function makeNonce() {
  const raw = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(24))))
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw))
  const hashed = [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, '0')).join('')
  return { raw, hashed }
}

/**
 * 在 el 裡畫出 Google 登入按鈕；使用者登入完成後呼叫 onSignedIn，失敗呼叫 onError。
 */
export async function renderGoogleButton(el: HTMLElement, onSignedIn: () => void, onError: (e: unknown) => void) {
  await loadScript()
  const nonce = await makeNonce()
  const gid = window.google!.accounts.id
  gid.initialize({
    client_id: googleClientId,
    nonce: nonce.hashed,
    use_fedcm_for_prompt: true,
    itp_support: true,
    callback: async ({ credential }) => {
      const { error } = await supabase.auth.signInWithIdToken({ provider: 'google', token: credential, nonce: nonce.raw })
      if (error) onError(error); else onSignedIn()
    },
  })
  gid.renderButton(el, {
    type: 'standard', theme: 'outline', size: 'large', shape: 'rectangular',
    text: 'signin_with', logo_alignment: 'center', locale: 'zh-TW',
    width: Math.min(el.clientWidth || 320, 400),
  })
}
