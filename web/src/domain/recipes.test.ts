import { describe, expect, it } from 'vitest'
import { ageStatus, checkAvoid, formatQuantity, parseQuantity, scaleQuantity } from './recipes'

describe('parseQuantity', () => {
  it('整數與小數', () => { expect(parseQuantity('150')).toBe(150); expect(parseQuantity('0.5')).toBe(0.5) })
  it('分數', () => expect(parseQuantity('1/3')).toBeCloseTo(1 / 3))
  it('帶分數', () => expect(parseQuantity('1 1/2')).toBe(1.5))
  it('空白、0、文字回傳 null', () => {
    expect(parseQuantity('')).toBeNull(); expect(parseQuantity('0')).toBeNull(); expect(parseQuantity('一些')).toBeNull()
    expect(parseQuantity('1/0')).toBeNull()
  })
})

describe('formatQuantity', () => {
  it('g、ml 取整數', () => { expect(formatQuantity(249.6, 'g')).toBe('250'); expect(formatQuantity(0.2, 'ml')).toBe('1') })
  it('小於 1 顯示分數', () => { expect(formatQuantity(1 / 3, '顆')).toBe('1/3'); expect(formatQuantity(0.5, '杯')).toBe('1/2') })
  it('其他最多一位小數', () => { expect(formatQuantity(5 / 3, '顆')).toBe('1.7'); expect(formatQuantity(2, '片')).toBe('2') })
  it('沒有數量顯示空字串', () => expect(formatQuantity(null)).toBe(''))
})

describe('scaleQuantity', () => {
  it('3 份換成 5 份', () => expect(scaleQuantity(150, 3, 5)).toBe(250))
  it('沒有數量維持 null', () => expect(scaleQuantity(null, 3, 5)).toBeNull())
})

describe('checkAvoid', () => {
  const avoids = [
    { ingredient_id: 'egg', reason: 'allergy' as const, name: '雞蛋' },
    { ingredient_id: 'cauli', reason: 'avoid' as const, name: '花椰菜' },
    { ingredient_id: 'shrimp', reason: 'allergy' as const, name: '蝦仁' },
  ]
  it('分出過敏與避開', () => expect(checkAvoid(['rice', 'egg', 'cauli'], avoids)).toEqual({ allergy: ['雞蛋'], avoid: ['花椰菜'] }))
  it('都沒有', () => expect(checkAvoid(['rice'], avoids)).toEqual({ allergy: [], avoid: [] }))
})

describe('ageStatus', () => {
  const today = new Date(2026, 11, 19)
  it('滿月齡', () => expect(ageStatus(12, '2025-06-18', today)).toBe('ok'))
  it('月齡未到', () => expect(ageStatus(24, '2025-06-18', today)).toBe('too-young'))
  it('沒有資料', () => { expect(ageStatus(null, '2025-06-18', today)).toBe('unknown'); expect(ageStatus(12, null, today)).toBe('unknown') })
})
