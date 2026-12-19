import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { useHouseholdStore } from './household'
import { addCookItem, listChecks, listPlan, pruneChecks, removeCookItem, setCheck, updateCookItem, type CookItemInput } from '@/lib/plan'
import { buildShoppingList, shoppingKey, sortPlan, type PlanItem } from '@/domain/plan'

/** 預計要煮清單＋採買勾選（食譜頁、食譜詳情頁共用） */
export const usePlanStore = defineStore('plan', () => {
  const items = ref<PlanItem[]>([])
  const checked = ref(new Set<string>())
  const loaded = ref(false)

  const sorted = computed(() => sortPlan(items.value))
  const hid = () => useHouseholdStore().household?.id ?? ''

  async function load() {
    if (!hid()) return
    const [p, c] = await Promise.all([listPlan(hid()), listChecks(hid())])
    items.value = p
    checked.value = new Set(c.map(x => shoppingKey(x.ingredient_id, x.unit)))
    loaded.value = true
    // 清單已經用不到的勾選刪掉，免得下次加入同樣食材時顯示成已買
    const needed = new Set(buildShoppingList(p).map(l => l.key))
    const stale = c.filter(x => !needed.has(shoppingKey(x.ingredient_id, x.unit)))
    if (stale.length) {
      await pruneChecks(hid(), stale)
      for (const s of stale) checked.value.delete(shoppingKey(s.ingredient_id, s.unit))
    }
  }

  async function add(v: Omit<CookItemInput, 'household_id'>, ingredientIds: string[]) {
    await addCookItem({ ...v, household_id: hid() }, ingredientIds)
    await load()
  }
  async function update(id: string, patch: Parameters<typeof updateCookItem>[1]) {
    await updateCookItem(id, patch)
    const it = items.value.find(i => i.id === id)
    if (it) Object.assign(it, patch)
  }
  async function remove(id: string) {
    await removeCookItem(id)
    items.value = items.value.filter(i => i.id !== id)
  }
  async function toggle(ingredientId: string, unit: string) {
    const key = shoppingKey(ingredientId, unit)
    const next = !checked.value.has(key)
    await setCheck(hid(), ingredientId, unit, next)
    const s = new Set(checked.value)
    if (next) s.add(key); else s.delete(key)
    checked.value = s
  }
  function reset() { items.value = []; checked.value = new Set(); loaded.value = false }

  return { items, sorted, checked, loaded, load, add, update, remove, toggle, reset }
})
