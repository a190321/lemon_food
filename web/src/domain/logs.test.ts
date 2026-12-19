import { describe, expect, it } from 'vitest'
import { defaultMeal, mapLegacyRecord, normalizeLegacyDate, topDishes, weekAgo } from './logs'

describe('defaultMeal', () => {
  const at = (h: number) => new Date(2026, 11, 19, h, 30)
  it('早上是早餐', () => expect(defaultMeal(at(8))).toBe('breakfast'))
  it('中午是午餐', () => expect(defaultMeal(at(12))).toBe('lunch'))
  it('下午是點心', () => expect(defaultMeal(at(15))).toBe('snack'))
  it('晚上是晚餐', () => expect(defaultMeal(at(19))).toBe('dinner'))
})

describe('topDishes', () => {
  it('依次數排序，同次數越近越前面，去掉空白與空字串', () =>
    expect(topDishes(['鮭魚炊飯', '牛肉燉飯 ', '', '牛肉燉飯', '南瓜粥', '鮭魚炊飯', '牛肉燉飯'], 3))
      .toEqual(['牛肉燉飯', '鮭魚炊飯', '南瓜粥']))
  it('沒有資料回傳空陣列', () => expect(topDishes([])).toEqual([]))
})

describe('weekAgo', () => {
  it('含今天共 7 天', () => expect(weekAgo(new Date(2026, 11, 19))).toBe('2026-12-13'))
  it('跨月', () => expect(weekAgo(new Date(2026, 11, 3))).toBe('2026-11-27'))
})

describe('normalizeLegacyDate', () => {
  it('標準格式不變', () => expect(normalizeLegacyDate('2026-12-18')).toBe('2026-12-18'))
  it('試算表轉出的日期字串', () =>
    expect(normalizeLegacyDate('Fri Dec 18 2026 00:00:00 GMT+0800 (Taipei Standard Time)')).toBe('2026-12-18'))
  it('無法辨識回傳 null', () => expect(normalizeLegacyDate('不是日期')).toBeNull())
})

describe('mapLegacyRecord', () => {
  it('對應反應、份量，食材併入備註', () =>
    expect(mapLegacyRecord({ id: 1734500000000, date: '2026-12-18', dish: '牛肉時蔬燉飯', ingredients: '牛絞肉、洋蔥',
      reaction: '愛吃', amount: '吃光', note: '花椰菜挑掉' })).toEqual({
      legacy_id: '1734500000000', date: '2026-12-18', dish_name: '牛肉時蔬燉飯',
      reaction: 'love', amount: 'all', note: '花椰菜挑掉\n食材：牛絞肉、洋蔥',
    }))
  it('沒有反應與份量時為 null', () => {
    const r = mapLegacyRecord({ id: '1', date: '2026-12-18', dish: '粥', reaction: '', amount: '' })
    expect(r?.reaction).toBeNull(); expect(r?.amount).toBeNull(); expect(r?.note).toBe('')
  })
  it('缺菜名或日期壞掉就不匯入', () => {
    expect(mapLegacyRecord({ id: '1', date: '2026-12-18', dish: ' ' })).toBeNull()
    expect(mapLegacyRecord({ id: '1', date: '???', dish: '粥' })).toBeNull()
  })
})
