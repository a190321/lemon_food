import { describe, expect, it } from 'vitest'
import { buildShoppingList, inRange, sortPlan, type PlanIngredient, type PlanItem } from './plan'

const ing = (id: string, name: string, quantity: number | null, unit: string, extra: Partial<PlanIngredient> = {}): PlanIngredient =>
  ({ ingredient_id: id, name, category: 'vegetable', pantry: false, quantity, unit, ...extra })

const item = (over: Partial<PlanItem>): PlanItem => ({
  id: 'i', recipe_id: 'r', title: '菜', recipe_servings: 2, deleted: false, servings: 2, date: null, meal: null, ingredients: [], ...over,
})

describe('sortPlan', () => {
  it('依日期、餐別排序，沒排日期的放最後並保持加入順序', () => {
    const list = sortPlan([
      item({ id: 'a' }),
      item({ id: 'b', date: '2026-12-22', meal: 'dinner' }),
      item({ id: 'c', date: '2026-12-21' }),
      item({ id: 'd', date: '2026-12-22', meal: 'lunch' }),
      item({ id: 'e' }),
    ])
    expect(list.map(i => i.id)).toEqual(['c', 'd', 'b', 'a', 'e'])
  })
})

describe('inRange', () => {
  it('until 為 null 時全部算；沒排日期的一律算', () => {
    expect(inRange({ date: '2027-01-30' }, null)).toBe(true)
    expect(inRange({ date: null }, '2026-12-20')).toBe(true)
    expect(inRange({ date: '2026-12-20' }, '2026-12-20')).toBe(true)
    expect(inRange({ date: '2026-12-21' }, '2026-12-20')).toBe(false)
  })
})

describe('buildShoppingList', () => {
  it('依份數換算，同食材同單位加總，單位不同分開列', () => {
    const list = buildShoppingList([
      item({ title: '燉飯', recipe_servings: 3, servings: 6, ingredients: [ing('rice', '白米', 0.5, '杯'), ing('onion', '洋蔥', 0.25, '顆')] }),
      item({ title: '炊飯', recipe_servings: 2, servings: 2, ingredients: [ing('rice', '白米', 0.75, '杯'), ing('onion', '洋蔥', 30, 'g')] }),
    ])
    const rice = list.find(l => l.name === '白米')!
    expect(rice.quantity).toBeCloseTo(1.75)
    expect(rice.dishes).toEqual(['燉飯', '炊飯'])
    expect(list.filter(l => l.name === '洋蔥').map(l => l.unit).sort()).toEqual(['g', '顆'])
  })

  it('常備食材不列入；沒有數量的保留 null', () => {
    const list = buildShoppingList([
      item({ ingredients: [ing('w', '水', 300, 'ml', { pantry: true }), ing('s', '海苔', null, '適量')] }),
    ])
    expect(list.map(l => l.name)).toEqual(['海苔'])
    expect(list[0]?.quantity).toBeNull()
  })

  it('依類別排序：蔬菜在肉類前面', () => {
    const list = buildShoppingList([
      item({ ingredients: [ing('b', '牛肉', 100, 'g', { category: 'meat' }), ing('c', '紅蘿蔔', 1, '根')] }),
    ])
    expect(list.map(l => l.name)).toEqual(['紅蘿蔔', '牛肉'])
  })
})
