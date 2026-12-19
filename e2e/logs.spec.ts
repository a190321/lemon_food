import { test, expect, type Page } from '@playwright/test'
import { setupFamily } from './helpers'

const stat = (page: Page, label: string) => page.locator('div', { hasText: new RegExp(`^\\d+${label}$`) }).locator('b')

async function addLog(page: Page, dish: string, reaction?: string, amount?: string) {
  const form = page.locator('section', { hasText: '新增記錄' })
  await form.getByLabel('菜名').fill(dish)
  if (reaction) await form.getByRole('radiogroup', { name: '反應' }).getByRole('radio', { name: reaction }).click()
  if (amount) await form.getByRole('radiogroup', { name: '吃了多少' }).getByRole('radio', { name: amount }).click()
  await form.getByRole('button', { name: '儲存記錄' }).click()
  await expect(page.getByRole('status')).toContainText(`已記錄「${dish}」`)
}

test('新增、篩選、編輯、刪除用餐記錄', async ({ page }) => {
  await setupFamily(page)
  await expect(page.getByText('還沒有記錄')).toBeVisible()

  await addLog(page, '牛肉時蔬燉飯', '愛吃', '吃光')
  await addLog(page, '奶油鮭魚炊飯', '不吃', '幾口')
  await expect(stat(page, '總記錄')).toHaveText('2')
  await expect(stat(page, '愛吃')).toHaveText('1')
  await expect(stat(page, '最近 7 天')).toHaveText('2')

  // 存檔後表單清空、反應不會帶到下一筆
  const form = page.locator('section', { hasText: '新增記錄' })
  await expect(form.getByLabel('菜名')).toHaveValue('')
  await expect(form.getByRole('radio', { checked: true }).filter({ hasText: '不吃' })).toHaveCount(0)
  // 最近吃過的菜：點一下帶入
  await form.getByRole('button', { name: '牛肉時蔬燉飯' }).click()
  await expect(form.getByLabel('菜名')).toHaveValue('牛肉時蔬燉飯')

  // 篩選
  const history = page.locator('section', { hasText: '歷史記錄' })
  await history.getByRole('radio', { name: '不吃' }).click()
  await expect(history.getByRole('link')).toHaveCount(1)
  await expect(history.getByRole('link')).toContainText('奶油鮭魚炊飯')
  await history.getByRole('radio', { name: '不吃' }).click() // 再點一次取消篩選
  await expect(history.getByRole('link')).toHaveCount(2)

  // 編輯
  await history.getByRole('link', { name: /奶油鮭魚炊飯/ }).click()
  await expect(page.getByRole('heading', { name: '編輯記錄' })).toBeVisible()
  await page.getByLabel('備註').fill('鮭魚要切更碎')
  await page.getByRole('button', { name: '儲存修改' }).click()
  await expect(history.getByText('鮭魚要切更碎')).toBeVisible()

  // 刪除（需要二次確認）
  await history.getByRole('link', { name: /奶油鮭魚炊飯/ }).click()
  await page.getByRole('button', { name: '刪除這筆記錄' }).click()
  await page.getByRole('button', { name: '刪除', exact: true }).click()
  await expect(history.getByRole('link')).toHaveCount(1)
  await expect(stat(page, '總記錄')).toHaveText('1')
})
