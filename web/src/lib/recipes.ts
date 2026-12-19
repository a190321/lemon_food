// 食譜、食材字典、寶寶避開食材的資料存取
import { supabase } from './supabase'
import type { AvoidReason } from '@/domain/recipes'

const COVER_BUCKET = 'recipe-covers'

export type RecipeSummary = {
  id: string; title: string; min_age_months: number | null; tags: string[]
  cover_path: string | null; servings: number; ingredient_ids: string[]
}

export async function listRecipes(householdId: string): Promise<RecipeSummary[]> {
  const { data, error } = await supabase.from('recipes')
    .select('id, title, min_age_months, tags, cover_path, servings, recipe_ingredients(ingredient_id)')
    .eq('household_id', householdId).is('deleted_at', null).order('title')
  if (error) throw error
  return data.map(({ recipe_ingredients, ...r }) => ({ ...r, ingredient_ids: recipe_ingredients.map(i => i.ingredient_id) }))
}

export async function getRecipe(id: string) {
  const { data, error } = await supabase.from('recipes')
    .select('*, recipe_ingredients(id, ingredient_id, quantity, unit, prep_note, position, ingredients(name, allergens)), recipe_steps(id, position, body)')
    .eq('id', id).maybeSingle()
  if (error) throw error
  if (!data) return null
  data.recipe_ingredients.sort((a, b) => a.position - b.position)
  data.recipe_steps.sort((a, b) => a.position - b.position)
  return data
}
export type RecipeDetail = NonNullable<Awaited<ReturnType<typeof getRecipe>>>

export type RecipeSave = {
  id?: string; household_id: string; title: string; description: string; servings: number
  min_age_months: number | null; source_url: string; source_credit: string; tags: string[]; cover_path: string | null
  ingredients: { name: string; quantity: number | null; unit: string; prep_note: string }[]
  steps: string[]
}

/** 食譜、食材、步驟在資料庫的同一個交易裡寫入 */
export async function saveRecipe(r: RecipeSave): Promise<string> {
  const { data, error } = await supabase.rpc('save_recipe', { p: r })
  if (error) throw error
  return data
}

export async function softDeleteRecipe(id: string) {
  const { error } = await supabase.from('recipes').update({ deleted_at: new Date().toISOString() }).eq('id', id)
  if (error) throw error
}

/** 這道菜的用餐紀錄（目前選的寶寶） */
export async function recipeHistory(recipeId: string, babyId: string) {
  const { data, error } = await supabase.from('meal_logs').select('date, reaction')
    .eq('recipe_id', recipeId).eq('baby_id', babyId).order('date', { ascending: false })
  if (error) throw error
  return { count: data.length, love: data.filter(d => d.reaction === 'love').length, last: data[0] ?? null }
}

// ---------- 食材字典 ----------
export type Ingredient = { id: string; name: string; category: string; allergens: string[] }

export async function listIngredients(): Promise<Ingredient[]> {
  const { data, error } = await supabase.from('ingredients').select('id, name, category, allergens').order('name')
  if (error) throw error
  return data
}

export async function ensureIngredient(name: string): Promise<string> {
  const n = name.trim()
  const found = await supabase.from('ingredients').select('id').eq('name', n).maybeSingle()
  if (found.error) throw found.error
  if (found.data) return found.data.id
  const { data, error } = await supabase.from('ingredients').insert({ name: n }).select('id').single()
  if (error) throw error
  return data.id
}

// ---------- 寶寶避開的食材 ----------
export type BabyAvoid = { baby_id: string; ingredient_id: string; reason: AvoidReason; name: string }

export async function listAvoids(babyIds: string[]): Promise<BabyAvoid[]> {
  if (!babyIds.length) return []
  const { data, error } = await supabase.from('baby_avoid_ingredients')
    .select('baby_id, ingredient_id, reason, ingredients(name)').in('baby_id', babyIds)
  if (error) throw error
  return data.map(d => ({ baby_id: d.baby_id, ingredient_id: d.ingredient_id, reason: d.reason as AvoidReason, name: d.ingredients?.name ?? '' }))
}

export async function setAvoid(babyId: string, ingredientId: string, reason: AvoidReason) {
  const { error } = await supabase.from('baby_avoid_ingredients')
    .upsert({ baby_id: babyId, ingredient_id: ingredientId, reason }, { onConflict: 'baby_id,ingredient_id' })
  if (error) throw error
}

export async function removeAvoid(babyId: string, ingredientId: string) {
  const { error } = await supabase.from('baby_avoid_ingredients').delete().eq('baby_id', babyId).eq('ingredient_id', ingredientId)
  if (error) throw error
}

// ---------- 封面照片 ----------
export async function uploadCover(householdId: string, blob: Blob): Promise<string> {
  const ext = blob.type === 'image/webp' ? 'webp' : 'jpg'
  const path = `${householdId}/${crypto.randomUUID()}.${ext}`
  const { error } = await supabase.storage.from(COVER_BUCKET).upload(path, blob, { contentType: blob.type, cacheControl: '31536000' })
  if (error) throw error
  return path
}

export function coverUrl(path: string | null): string | null {
  return path ? supabase.storage.from(COVER_BUCKET).getPublicUrl(path).data.publicUrl : null
}
