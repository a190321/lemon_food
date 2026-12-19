// 預計要煮清單、採買勾選的資料存取
import { supabase } from './supabase'
import type { Meal } from '@/domain/logs'
import type { PlanItem } from '@/domain/plan'

export async function listPlan(householdId: string): Promise<PlanItem[]> {
  const { data, error } = await supabase.from('cook_items')
    .select('id, recipe_id, servings, date, meal, created_at, recipes(title, servings, deleted_at, recipe_ingredients(ingredient_id, quantity, unit, ingredients(name, category, pantry)))')
    .eq('household_id', householdId).order('created_at')
  if (error) throw error
  return data.map(d => ({
    id: d.id, recipe_id: d.recipe_id, servings: d.servings, date: d.date, meal: d.meal as Meal | null,
    title: d.recipes?.title ?? '', recipe_servings: d.recipes?.servings ?? 1, deleted: !!d.recipes?.deleted_at,
    ingredients: (d.recipes?.recipe_ingredients ?? []).map(i => ({
      ingredient_id: i.ingredient_id, quantity: i.quantity, unit: i.unit,
      name: i.ingredients?.name ?? '', category: i.ingredients?.category ?? 'other', pantry: i.ingredients?.pantry ?? false,
    })),
  }))
}

export type CookItemInput = { household_id: string; recipe_id: string; servings: number; date: string | null; meal: Meal | null }

/** 加入清單；這道菜的食材如果之前勾過「已買」，取消勾選（要再買一次） */
export async function addCookItem(v: CookItemInput, ingredientIds: string[]) {
  const { error } = await supabase.from('cook_items').insert(v)
  if (error) throw error
  if (ingredientIds.length) {
    const r = await supabase.from('shopping_checks').delete().eq('household_id', v.household_id).in('ingredient_id', ingredientIds)
    if (r.error) throw r.error
  }
}

export async function updateCookItem(id: string, patch: Partial<Pick<CookItemInput, 'servings' | 'date' | 'meal'>>) {
  const { error } = await supabase.from('cook_items').update(patch).eq('id', id)
  if (error) throw error
}

export async function removeCookItem(id: string) {
  const { error } = await supabase.from('cook_items').delete().eq('id', id)
  if (error) throw error
}

// ---------- 採買勾選 ----------
export async function listChecks(householdId: string): Promise<{ ingredient_id: string; unit: string }[]> {
  const { data, error } = await supabase.from('shopping_checks').select('ingredient_id, unit').eq('household_id', householdId)
  if (error) throw error
  return data
}

export async function setCheck(householdId: string, ingredientId: string, unit: string, checked: boolean) {
  const q = supabase.from('shopping_checks')
  const { error } = checked
    ? await q.upsert({ household_id: householdId, ingredient_id: ingredientId, unit }, { onConflict: 'household_id,ingredient_id,unit' })
    : await q.delete().eq('household_id', householdId).eq('ingredient_id', ingredientId).eq('unit', unit)
  if (error) throw error
}

/** 清單裡已經不需要的食材，把它的勾選刪掉（下次再需要時會是未勾選） */
export async function pruneChecks(householdId: string, stale: { ingredient_id: string; unit: string }[]) {
  for (const s of stale) await setCheck(householdId, s.ingredient_id, s.unit, false)
}
