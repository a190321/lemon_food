// 預計要煮清單、採買清單的計算（純函式，方便測試）
import type { Meal } from './logs'
import type { IngredientCategory } from './recipes'

export type PlanIngredient = {
  ingredient_id: string; name: string; category: string; pantry: boolean
  quantity: number | null; unit: string
}
export type PlanItem = {
  id: string; recipe_id: string; title: string; recipe_servings: number; deleted: boolean
  servings: number; date: string | null; meal: Meal | null
  ingredients: PlanIngredient[]
}

export type ShoppingLine = {
  key: string; ingredient_id: string; name: string; category: string; unit: string
  /** 數量加總；所有來源都沒有數量（例如「適量」）時是 null */
  quantity: number | null
  /** 用在哪幾道菜 */
  dishes: string[]
}

const MEAL_ORDER: Record<Meal, number> = { breakfast: 0, lunch: 1, dinner: 2, snack: 3 }

/** 清單排序：有日期的照日期、餐別；沒排日期的放最後（依加入順序） */
export function sortPlan<T extends Pick<PlanItem, 'date' | 'meal'>>(items: T[]): T[] {
  return items
    .map((it, i) => ({ it, i }))
    .sort((a, b) => {
      if (a.it.date !== b.it.date) {
        if (!a.it.date) return 1
        if (!b.it.date) return -1
        return a.it.date < b.it.date ? -1 : 1
      }
      const ma = a.it.meal ? MEAL_ORDER[a.it.meal] : 9
      const mb = b.it.meal ? MEAL_ORDER[b.it.meal] : 9
      return ma - mb || a.i - b.i
    })
    .map(x => x.it)
}

/** 採買範圍：until 為 null 表示全部；沒排日期的菜一律算進去 */
export function inRange(item: Pick<PlanItem, 'date'>, until: string | null): boolean {
  return !until || !item.date || item.date <= until
}

export const shoppingKey = (ingredientId: string, unit: string) => `${ingredientId}|${unit}`

const CATEGORY_ORDER: IngredientCategory[] =
  ['vegetable', 'fruit', 'mushroom', 'meat', 'seafood', 'egg_dairy', 'bean', 'grain', 'seasoning', 'other']

/**
 * 把清單裡每道菜的食材依份數換算後合併：同一食材＋同一單位加總，單位不同就分開列。
 * 常備食材（水、鹽…）不列入。
 */
export function buildShoppingList(items: PlanItem[]): ShoppingLine[] {
  const lines = new Map<string, ShoppingLine>()
  for (const it of items) {
    const ratio = it.recipe_servings > 0 ? it.servings / it.recipe_servings : 1
    for (const ing of it.ingredients) {
      if (ing.pantry) continue
      const key = shoppingKey(ing.ingredient_id, ing.unit)
      const line = lines.get(key) ?? {
        key, ingredient_id: ing.ingredient_id, name: ing.name, category: ing.category, unit: ing.unit, quantity: null, dishes: [],
      }
      if (ing.quantity != null) line.quantity = (line.quantity ?? 0) + ing.quantity * ratio
      if (!line.dishes.includes(it.title)) line.dishes.push(it.title)
      lines.set(key, line)
    }
  }
  const rank = (c: string) => {
    const i = CATEGORY_ORDER.indexOf(c as IngredientCategory)
    return i < 0 ? CATEGORY_ORDER.length : i
  }
  return [...lines.values()].sort((a, b) => rank(a.category) - rank(b.category) || a.name.localeCompare(b.name, 'zh-Hant'))
}
