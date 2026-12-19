// 用餐記錄的資料存取。權限由 RLS 控制，這裡只負責組查詢。
import { supabase } from './supabase'
import type { TablesInsert, TablesUpdate } from '@/types/database'
import { weekAgo, type ImportRow, type MealLog, type Reaction } from '@/domain/logs'

export const PAGE_SIZE = 30

export type LogInput = Pick<TablesInsert<'meal_logs'>, 'baby_id' | 'date' | 'meal' | 'dish_name' | 'recipe_id' | 'reaction' | 'amount' | 'note'>

export async function listLogs(babyId: string, opts: { reaction?: Reaction | null; offset?: number } = {}) {
  let q = supabase.from('meal_logs').select('*').eq('baby_id', babyId)
  if (opts.reaction) q = q.eq('reaction', opts.reaction)
  const from = opts.offset ?? 0
  const { data, error } = await q
    .order('date', { ascending: false })
    .order('created_at', { ascending: false })
    .range(from, from + PAGE_SIZE - 1)
  if (error) throw error
  return data
}

export async function getLog(id: string): Promise<MealLog | null> {
  const { data, error } = await supabase.from('meal_logs').select('*').eq('id', id).maybeSingle()
  if (error) throw error
  return data
}

/** 統計：總記錄、愛吃、最近 7 天（只回傳筆數，不抓資料） */
export async function logStats(babyId: string) {
  const count = async (build: (q: ReturnType<typeof base>) => ReturnType<typeof base>) => {
    const { count: n, error } = await build(base())
    if (error) throw error
    return n ?? 0
  }
  const base = () => supabase.from('meal_logs').select('id', { count: 'exact', head: true }).eq('baby_id', babyId)
  const [total, love, week] = await Promise.all([
    count(q => q),
    count(q => q.eq('reaction', 'love')),
    count(q => q.gte('date', weekAgo())),
  ])
  return { total, love, week }
}

/** 最近 100 筆的菜名（新到舊），給「最近吃過的菜」用 */
export async function recentDishNames(babyId: string): Promise<string[]> {
  const { data, error } = await supabase.from('meal_logs').select('dish_name').eq('baby_id', babyId)
    .order('date', { ascending: false }).order('created_at', { ascending: false }).limit(100)
  if (error) throw error
  return data.map(r => r.dish_name)
}

export async function createLog(householdId: string, input: LogInput) {
  const { data, error } = await supabase.from('meal_logs').insert({ ...input, household_id: householdId }).select().single()
  if (error) throw error
  return data
}

export async function updateLog(id: string, patch: TablesUpdate<'meal_logs'>) {
  const { error } = await supabase.from('meal_logs').update(patch).eq('id', id)
  if (error) throw error
}

export async function deleteLog(id: string) {
  const { error } = await supabase.from('meal_logs').delete().eq('id', id)
  if (error) throw error
}

/** 匯入舊資料：同一個 legacy_id 已經匯入過就略過。回傳實際新增的筆數 */
export async function importLegacyLogs(householdId: string, babyId: string, rows: ImportRow[]): Promise<number> {
  let inserted = 0
  for (let i = 0; i < rows.length; i += 200) {
    const chunk = rows.slice(i, i + 200).map(r => ({ ...r, household_id: householdId, baby_id: babyId }))
    const { data, error } = await supabase.from('meal_logs')
      .upsert(chunk, { onConflict: 'household_id,legacy_id', ignoreDuplicates: true })
      .select('id')
    if (error) throw error
    inserted += data.length
  }
  return inserted
}
