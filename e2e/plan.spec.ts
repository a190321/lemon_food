import { test, expect, type Page } from '@playwright/test'
import { setupFamily } from './helpers'

async function newRecipe(page: Page, title: string, servings: string, ingredients: [string, string, string][]) {
  await page.getByRole('link', { name: '食譜', exact: true }).click()
  await page.getByRole('link', { name: '＋ 新增食譜' }).click()
  await page.getByLabel('菜名', { exact: true }).fill(title)
  await page.getByLabel('做出幾份').fill(servings)
  for (const [i, [name, qty, unit]] of ingredients.entries()) {
    await page.getByLabel(`食材 ${i + 1}`, { exact: true }).fill(name)
    await page.getByLabel(`食材 ${i + 1} 數量`).fill(qty)
    await page.getByLabel(`食材 ${i + 1} 單位`).fill(unit)
  }
  await page.getByRole('button', { name: '儲存食譜' }).click()
  await expect(page.getByRole('heading', { name: title })).toBeVisible()
}

test('預計要煮：加入、採買清單合併與勾選、移除、煮好了跳到記錄', async ({ page }) => {
  await setupFamily(page)
  await newRecipe(page, '南瓜粥', '2', [['南瓜', '100', 'g'], ['白米', '1/4', '杯'], ['水', '200', 'ml']])

  // 加入預計要煮：排日期、餐別
  await page.getByRole('button', { name: '＋ 加入預計要煮' }).click()
  await page.getByLabel('哪天煮（可不填）').fill('2099-01-05')
  await page.getByRole('radio', { name: '晚餐' }).click()
  await page.getByRole('button', { name: '加入清單' }).click()
  await expect(page.getByRole('status')).toHaveText('已加入預計要煮')
  await expect(page.getByText('已在清單：01/05・晚餐・2 份')).toBeVisible()

  // 第二道：不排日期，份數加倍
  await newRecipe(page, '香蕉燕麥粥', '1', [['燕麥', '30', 'g'], ['白米', '1/4', '杯']])
  await page.getByRole('button', { name: '增加份數' }).click()
  await page.getByRole('button', { name: '＋ 加入預計要煮' }).click()
  await page.getByRole('button', { name: '加入清單' }).click()
  await expect(page.getByText('已在清單：未排日期・2 份')).toBeVisible()

  // 清單分頁
  await page.getByRole('link', { name: '看清單' }).click()
  await expect(page.getByRole('tab', { name: '預計要煮（2）' })).toHaveAttribute('aria-selected', 'true')
  await expect(page.getByRole('heading', { name: /1\/5（.）/ })).toBeVisible()
  await expect(page.getByRole('heading', { name: '未排日期' })).toBeVisible()

  // 採買清單：白米合併（1/4 + 1/4×2 = 3/4 杯），水是常備不列入
  const shop = page.locator('section', { has: page.getByRole('heading', { name: '採買清單' }) })
  const line = (name: string) => page.getByRole('listitem', { name, exact: true })
  await expect(line('白米 杯')).toContainText('3/4 杯')
  await expect(line('燕麥 g')).toContainText('60 g')
  await expect(line('水 ml')).toHaveCount(0)
  await expect(shop.getByText('還要買 3 項')).toBeVisible()

  // 只算到某天：未來日期的南瓜粥不算
  await shop.getByLabel('只算到').check()
  await shop.getByLabel('採買算到哪一天').fill('2099-01-04')
  await expect(shop.getByText('還要買 2 項')).toBeVisible()
  await shop.getByLabel('只算到').uncheck()

  // 勾選會存起來（家人同步）
  await line('南瓜 g').getByRole('checkbox').check()
  await expect(shop.getByText('還要買 2 項')).toBeVisible()
  await page.reload()
  await expect(line('南瓜 g').getByRole('checkbox')).toBeChecked()

  // 只移除
  const oat = page.getByRole('listitem', { name: '香蕉燕麥粥' })
  await oat.getByRole('button', { name: '調整' }).click()
  await oat.getByRole('button', { name: '從清單移除' }).click()
  await expect(page.getByRole('listitem', { name: '香蕉燕麥粥' })).toHaveCount(0)
  await expect(page.getByRole('tab', { name: '預計要煮（1）' })).toBeVisible()

  // 煮好了 → 從清單移除，跳到記錄並選好這道
  await page.getByRole('listitem', { name: '南瓜粥' }).getByRole('button', { name: '煮好了' }).click()
  const logForm = page.locator('section', { hasText: '新增記錄' })
  await expect(logForm.getByLabel('菜名', { exact: true }).locator('option:checked')).toHaveText('南瓜粥')
  await logForm.getByRole('button', { name: '儲存記錄' }).click()
  await expect(page.getByRole('status')).toContainText('已記錄「南瓜粥」')

  await page.getByRole('link', { name: '食譜', exact: true }).click()
  await page.getByRole('tab', { name: '預計要煮' }).click()
  await expect(page.getByText('清單是空的')).toBeVisible()
})
