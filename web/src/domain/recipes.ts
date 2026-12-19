import { ageInMonths } from './age'

export type Allergen = 'egg' | 'milk' | 'fish' | 'shellfish' | 'tree_nut' | 'peanut' | 'wheat' | 'soy' | 'sesame'
export type IngredientCategory = 'grain' | 'meat' | 'seafood' | 'egg_dairy' | 'vegetable' | 'fruit' | 'mushroom' | 'bean' | 'seasoning' | 'other'
export type AvoidReason = 'allergy' | 'avoid'

export const COMMON_UNITS = ['g', 'ml', '顆', '片', '杯', '包', '根', '匙', '小把', '適量'] as const
export const SUGGESTED_TAGS = ['主食', '粥', '湯', '配菜', '點心', '手指食物', '電鍋'] as const

/** 「1/3」「0.5」「1 1/2」「150」都接受；空白或無法辨識回傳 null */
export function parseQuantity(input: string): number | null {
  const s = input.trim()
  if (!s) return null
  const mixed = s.match(/^(\d+)\s+(\d+)\/(\d+)$/)
  if (mixed) return Number(mixed[1]) + Number(mixed[2]) / Number(mixed[3])
  const frac = s.match(/^(\d+)\/(\d+)$/)
  if (frac && Number(frac[2]) !== 0) return Number(frac[1]) / Number(frac[2])
  const n = Number(s)
  return Number.isFinite(n) && n > 0 ? n : null
}

const FRACTIONS: [number, string][] = [[1 / 4, '1/4'], [1 / 3, '1/3'], [1 / 2, '1/2'], [2 / 3, '2/3'], [3 / 4, '3/4']]

/** 顯示用：g、ml 取整數；其他單位小於 1 時顯示常見分數，否則最多一位小數 */
export function formatQuantity(n: number | null, unit = ''): string {
  if (n == null) return ''
  if (unit === 'g' || unit === 'ml') return String(Math.max(1, Math.round(n)))
  if (n < 1) {
    const hit = FRACTIONS.find(([v]) => Math.abs(n - v) < 0.04)
    if (hit) return hit[1]
  }
  return String(Math.round(n * 10) / 10)
}

/** 依份數換算數量 */
export function scaleQuantity(q: number | null, fromServings: number, toServings: number): number | null {
  if (q == null || fromServings <= 0) return q
  return (q * toServings) / fromServings
}

export type AvoidEntry = { ingredient_id: string; reason: AvoidReason; name: string }

/** 食譜裡有哪些寶寶過敏、避開的食材 */
export function checkAvoid(ingredientIds: string[], avoids: AvoidEntry[]) {
  const ids = new Set(ingredientIds)
  const hit = avoids.filter(a => ids.has(a.ingredient_id))
  return {
    allergy: hit.filter(a => a.reason === 'allergy').map(a => a.name),
    avoid: hit.filter(a => a.reason === 'avoid').map(a => a.name),
  }
}

/** 月齡判斷：沒有設定最小月齡或寶寶沒有生日時回傳 unknown */
export function ageStatus(minAgeMonths: number | null, birthDate: string | null, today: Date = new Date()): 'ok' | 'too-young' | 'unknown' {
  if (minAgeMonths == null || !birthDate) return 'unknown'
  return ageInMonths(birthDate, today) >= minAgeMonths ? 'ok' : 'too-young'
}
