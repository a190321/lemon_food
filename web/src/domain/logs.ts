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
