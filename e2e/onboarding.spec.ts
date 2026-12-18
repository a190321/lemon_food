import { test, expect, type Page } from '@playwright/test'

const stamp = Date.now()
async function devLogin(page: Page, email: string, path = '/') {
  await page.goto(path)
  await page.getByLabel('測試帳號 email').fill(email)
  await page.getByRole('button', { name: '登入', exact: true }).click()
}

test('建立家庭 → 新增寶寶 → 邀請家人加入', async ({ browser }) => {
  // ---- A：第一次登入，建立家庭與寶寶 ----
  const a = await (await browser.newContext()).newPage()
  await devLogin(a, `a${stamp}@test.local`)
  await expect(a.getByText('第 1 步')).toBeVisible()
  await a.getByRole('button', { name: '建立家庭' }).click()
  await expect(a.getByText('第 2 步')).toBeVisible()
  await a.getByLabel('暱稱').fill('檸檬')
  await a.getByLabel(/生日/).fill('2025-06-18')
  await a.getByRole('button', { name: '完成' }).click()
  await expect(a.getByRole('heading', { name: /檸檬/ })).toBeVisible()
  // 只有一個寶寶：不顯示寶寶選擇器
  await expect(a.getByLabel('目前的寶寶')).toHaveCount(0)

  // ---- A：產生邀請連結 ----
  await a.getByLabel('設定').click()
  await a.getByRole('button', { name: '產生邀請連結' }).click()
  const link = (await a.locator('p.font-mono').textContent())!.trim()
  expect(link).toMatch(/\/invite\/[A-Z2-9]{8}$/)

  // ---- B：未登入打開邀請連結 → 登入後回到邀請頁 → 加入 ----
  const b = await (await browser.newContext()).newPage()
  await devLogin(b, `b${stamp}@test.local`, new URL(link).pathname)
  await expect(b.getByText('你被邀請加入')).toBeVisible()
  await b.getByRole('button', { name: '加入家庭' }).click()
  await expect(b.getByRole('heading', { name: /檸檬/ })).toBeVisible()

  // ---- 同一個連結不能再用 ----
  const c = await (await browser.newContext()).newPage()
  await devLogin(c, `c${stamp}@test.local`, new URL(link).pathname)
  await expect(c.getByText(/已經被使用過/)).toBeVisible()

  // ---- A：看到兩位成員；新增第二個寶寶後出現選擇器 ----
  await a.reload()
  await expect(a.locator('li').filter({ hasText: /建立者|成員/ })).toHaveCount(2)
  await a.getByRole('button', { name: '＋ 新增寶寶' }).click()
  await a.getByLabel('暱稱').fill('二寶')
  await a.getByRole('button', { name: '新增寶寶' }).click()
  await expect(a.getByLabel('目前的寶寶')).toBeVisible()
  await a.getByLabel('目前的寶寶').selectOption({ label: '二寶' })
  await a.goto('/')
  await expect(a.getByRole('heading', { name: /二寶/ })).toBeVisible()
})
