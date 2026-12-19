import { expect, type Page } from '@playwright/test'

export async function devLogin(page: Page, email: string, path = '/') {
  await page.goto(path)
  await page.getByLabel('測試帳號 email').fill(email)
  await page.getByRole('button', { name: '登入', exact: true }).click()
}

/** 新帳號登入 → 建立家庭 → 新增寶寶，停在首頁 */
export async function setupFamily(page: Page, babyName = '檸檬') {
  await devLogin(page, `u${Date.now()}${Math.random().toString(36).slice(2, 6)}@test.local`)
  await page.getByRole('button', { name: '建立家庭' }).click()
  await page.getByLabel('暱稱').fill(babyName)
  await page.getByRole('button', { name: '完成' }).click()
  await expect(page.getByRole('heading', { name: babyName })).toBeVisible()
}
