import type { Tables } from '@/types/database'
import { localDate } from './age'

export type MealLog = Tables<'meal_logs'>
export type Reaction = 'love' | 'ok' | 'refuse'
export type Amount = 'all' | 'most' | 'half' | 'few'
export type Meal = 'breakfast' | 'lunch' | 'dinner' | 'snack'

export const REACTIONS: Reaction[] = ['love', 'ok', 'refuse']
export const AMOUNTS: Amount[] = ['all', 'most', 'half', 'few']
export const MEALS: Meal[] = ['breakfast', 'lunch', 'snack', 'dinner']

/** 依現在時間猜是哪一餐，新增記錄時預設選好，使用者可以改 */
export function defaultMeal(now: Date = new Date()): Meal {
  const h = now.getHours()
  if (h < 10) return 'breakfast'
  if (h < 14) return 'lunch'
  if (h < 17) return 'snack'
  return 'dinner'
}

/** 最近吃過的菜：依出現次數排序，次數相同時越近越前面。names 需依時間新到舊排列 */
export function topDishes(names: string[], n = 6): string[] {
  const stats = new Map<string, { count: number; firstSeen: number }>()
  names.forEach((raw, i) => {
    const name = raw.trim()
    if (!name) return
    const s = stats.get(name)
    if (s) s.count++
    else stats.set(name, { count: 1, firstSeen: i })
  })
  return [...stats.entries()]
    .sort((a, b) => b[1].count - a[1].count || a[1].firstSeen - b[1].firstSeen)
    .slice(0, n)
    .map(([name]) => name)
}

/** 最近 7 天（含今天）的起始日期 */
export function weekAgo(today: Date = new Date()): string {
  const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 6)
  return localDate(d)
}

// ---------------- 舊版（Google 試算表）匯入 ----------------

export type LegacyRecord = {
  id?: unknown; date?: unknown; dish?: unknown; ingredients?: unknown
  reaction?: unknown; amount?: unknown; note?: unknown
}

export type ImportRow = {
  legacy_id: string
  date: string
  dish_name: string
  reaction: Reaction | null
  amount: Amount | null
  note: string
}

const LEGACY_REACTION: Record<string, Reaction> = { 愛吃: 'love', 普通: 'ok', 不吃: 'refuse' }
const LEGACY_AMOUNT: Record<string, Amount> = { 吃光: 'all', 大半: 'most', 一半: 'half', 幾口: 'few' }

/** 舊資料的日期可能是 "Fri Dec 18 2026 00:00:00 GMT+0800 ..."，統一轉成 YYYY-MM-DD */
export function normalizeLegacyDate(s: string): string | null {
  const v = s.trim()
  if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return v
  const d = new Date(v)
  return isNaN(d.getTime()) ? null : localDate(d)
}

/** 轉成新版的記錄；缺菜名或日期無法辨識的回傳 null（不匯入） */
export function mapLegacyRecord(r: LegacyRecord): ImportRow | null {
  const str = (v: unknown) => (v == null ? '' : String(v)).trim()
  const id = str(r.id), dish = str(r.dish).slice(0, 60)
  const date = normalizeLegacyDate(str(r.date))
  if (!id || !dish || !date) return null
  // 新版的食材屬於食譜（P3），舊記錄的食材先放進備註，資訊不會遺失
  const ingredients = str(r.ingredients), note = str(r.note)
  return {
    legacy_id: id,
    date,
    dish_name: dish,
    reaction: LEGACY_REACTION[str(r.reaction)] ?? null,
    amount: LEGACY_AMOUNT[str(r.amount)] ?? null,
    note: [note, ingredients && `食材：${ingredients}`].filter(Boolean).join('\n'),
  }
}
