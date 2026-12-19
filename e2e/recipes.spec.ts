import { test, expect } from '@playwright/test'
import { setupFamily } from './helpers'

test('食譜：新增、份數換算、過敏警告、連結記錄、從食譜記錄一餐、編輯、刪除', async ({ page }) => {
  await setupFamily(page)

  // 先有一筆同名的舊記錄，新增食譜時要自動連過來
  const logForm = page.locator('section', { hasText: '新增記錄' })
  await logForm.getByLabel('菜名', { exact: true }).fill('奶油鮭魚炊飯')
  await logForm.getByRole('radio', { name: '愛吃' }).click()
  await logForm.getByRole('button', { name: '儲存記錄' }).click()
  await expect(page.getByRole('status')).toContainText('已記錄')

  // 設定過敏食材
  await page.getByRole('link', { name: '設定' }).click()
  await page.getByText('過敏／避開的食材').click()
  await page.getByLabel('檸檬要避開的食材').fill('寶寶鮭魚')
  await page.getByRole('button', { name: '加入' }).click()
  await expect(page.getByRole('button', { name: '移除 寶寶鮭魚' })).toBeVisible()

  // 新增食譜
  await page.getByRole('link', { name: '食譜' }).click()
  await expect(page.getByText('還沒有食譜')).toBeVisible()
  await page.getByRole('link', { name: '＋ 新增食譜' }).click()
  await page.getByLabel('菜名', { exact: true }).fill('奶油鮭魚炊飯')
  await page.getByLabel('做出幾份').fill('2')
  await page.getByLabel('幾個月以上').fill('12')
  await page.getByRole('button', { name: '＋電鍋' }).click()
  await page.getByLabel('來源連結').fill('https://www.instagram.com/reel/DN4nXImkf0b/')
  await page.getByLabel('食材 1', { exact: true }).fill('米')
  await page.getByLabel('食材 1 數量').fill('3/4')
  await page.getByLabel('食材 1 單位').fill('杯')
  await page.getByLabel('食材 2', { exact: true }).fill('寶寶鮭魚')
  await page.getByLabel('食材 2 數量').fill('2')
  await page.getByLabel('食材 2 單位').fill('片')
  await page.getByLabel('食材 2 處理方式').fill('去刺、切塊')
  await page.getByLabel('食材 3', { exact: true }).fill('洋蔥')
  await page.getByLabel('食材 3 數量').fill('1/4')
  await page.getByLabel('食材 3 單位').fill('顆')
  await page.getByLabel('步驟 1', { exact: true }).fill('米和水放內鍋')
  await page.getByLabel('步驟 2', { exact: true }).fill('外鍋一杯水蒸熟')
  await page.getByRole('button', { name: '儲存食譜' }).click()

  // 詳情頁
  await expect(page.getByRole('heading', { name: '奶油鮭魚炊飯' })).toBeVisible()
  await expect(page.getByRole('alert')).toContainText('含有檸檬過敏的食材：寶寶鮭魚')
  const ing = page.locator('section', { hasText: '食材' })
  await expect(ing.getByText('3/4 杯')).toBeVisible()
  await expect(ing.getByText('1/4 顆')).toBeVisible()
  await page.getByRole('button', { name: '增加份數' }).click()
  await page.getByRole('button', { name: '增加份數' }).click() // 2 → 4 份
  await expect(ing.getByText('1.5 杯')).toBeVisible()
  await expect(ing.getByText('1/2 顆')).toBeVisible()
  await expect(ing.getByText('4 片')).toBeVisible()
  // 舊記錄自動連結
  await expect(page.getByText('吃過 1 次，愛吃 1 次')).toBeVisible()

  // 列表：過敏標示
  await page.getByRole('link', { name: '‹ 食譜' }).click()
  await expect(page.getByText('含過敏食材：寶寶鮭魚')).toBeVisible()

  // 從食譜記錄一餐 → 自動連結食譜
  await page.getByRole('link', { name: /奶油鮭魚炊飯/ }).click()
  await page.getByRole('button', { name: '記錄', exact: true }).click()
  // 有食譜時菜名是下拉選單，已自動選好這道食譜
  await expect(logForm.getByLabel('菜名', { exact: true }).locator('option:checked')).toHaveText('奶油鮭魚炊飯')
  await logForm.getByRole('radio', { name: '普通' }).click()
  await logForm.getByRole('button', { name: '儲存記錄' }).click()
  await expect(page.getByRole('status')).toContainText('已記錄')
  await page.getByRole('link', { name: '食譜' }).click()
  await page.getByRole('link', { name: /奶油鮭魚炊飯/ }).click()
  await expect(page.getByText('吃過 2 次，愛吃 1 次')).toBeVisible()

  // 有食譜時也可以自己填寫菜名
  await page.getByRole('link', { name: '記錄' }).click()
  await logForm.getByLabel('菜名', { exact: true }).selectOption('自己填寫菜名')
  await logForm.getByLabel('自己填寫的菜名').fill('蒸蛋')
  await logForm.getByRole('button', { name: '儲存記錄' }).click()
  await expect(page.getByRole('status')).toContainText('已記錄「蒸蛋」')
  await page.getByRole('link', { name: '食譜' }).click()
  await page.getByRole('link', { name: /奶油鮭魚炊飯/ }).click()

  // 編輯：改名、刪掉一項食材
  await page.getByRole('link', { name: '編輯' }).click()
  await expect(page.getByLabel('食材 1', { exact: true })).toHaveValue('米')
  await expect(page.getByLabel('食材 1 數量')).toHaveValue('3/4')
  await page.getByLabel('菜名', { exact: true }).fill('奶油鮭魚炊飯（減量）')
  await page.getByRole('button', { name: '刪除食材 3' }).click()
  await page.getByRole('button', { name: '儲存食譜' }).click()
  await expect(page.getByRole('heading', { name: '奶油鮭魚炊飯（減量）' })).toBeVisible()
  await expect(ing.getByText('洋蔥')).toHaveCount(0)

  // 刪除（軟刪除）
  await page.getByRole('link', { name: '編輯' }).click()
  await page.getByRole('button', { name: '刪除這道食譜' }).click()
  await page.getByRole('button', { name: '刪除', exact: true }).click()
  await expect(page.getByText('還沒有食譜')).toBeVisible()
})

test('數量看不懂時提示，不會存檔', async ({ page }) => {
  await setupFamily(page)
  await page.goto('/recipes/new')
  await page.getByLabel('菜名', { exact: true }).fill('南瓜粥')
  await page.getByLabel('食材 1', { exact: true }).fill('南瓜')
  await page.getByLabel('食材 1 數量').fill('一些')
  await page.getByRole('button', { name: '儲存食譜' }).click()
  await expect(page.getByRole('alert')).toContainText('「南瓜」的數量看不懂')
})

test('封面照片：壓縮後上傳，詳情頁看得到', async ({ page }) => {
  await setupFamily(page)
  await page.goto('/recipes/new')
  await page.getByLabel('菜名', { exact: true }).fill('香蕉燕麥餅')
  // 用 canvas 產生一張 2000x1500 的測試圖
  const png = await page.evaluate(async () => {
    const c = document.createElement('canvas'); c.width = 2000; c.height = 1500
    const g = c.getContext('2d')!; g.fillStyle = '#f5c542'; g.fillRect(0, 0, 2000, 1500)
    const b: Blob = await new Promise(r => c.toBlob(x => r(x!), 'image/png'))
    return Array.from(new Uint8Array(await b.arrayBuffer()))
  })
  await page.locator('input[type=file]').setInputFiles({ name: 'cover.png', mimeType: 'image/png', buffer: Buffer.from(png) })
  await expect(page.getByRole('img', { name: '封面照片' })).toBeVisible()
  await page.getByRole('button', { name: '儲存食譜' }).click()
  await expect(page.getByRole('heading', { name: '香蕉燕麥餅' })).toBeVisible()
  const img = page.locator('img').first()
  await expect(img).toHaveAttribute('src', /recipe-covers\/.+\.(webp|jpg)$/)
  // 圖片真的載得到，而且被縮到 1200px 以內
  await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth)).toBe(1200)
})
