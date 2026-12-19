import { describe, expect, it } from 'vitest'
import { defaultMeal, topDishes, weekAgo } from './logs'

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
