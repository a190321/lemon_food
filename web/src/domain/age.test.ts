import { describe, expect, it } from 'vitest'
import { ageInMonths, formatAge, localDate } from './age'

describe('ageInMonths', () => {
  it('滿月當天算滿', () => expect(ageInMonths('2025-06-18', new Date(2026, 11, 18))).toBe(18))
  it('差一天還沒滿', () => expect(ageInMonths('2025-06-19', new Date(2026, 11, 18))).toBe(17))
  it('跨年', () => expect(ageInMonths('2025-12-31', new Date(2026, 0, 31))).toBe(1))
  it('還沒出生不會是負數', () => expect(ageInMonths('2027-01-01', new Date(2026, 11, 18))).toBe(0))
})

describe('formatAge', () => {
  it('沒有生日顯示空字串', () => expect(formatAge(null)).toBe(''))
  it('未滿 2 歲顯示月', () => expect(formatAge('2025-06-18', new Date(2026, 11, 18))).toBe('18 個月'))
  it('2 歲以上顯示歲與月', () => expect(formatAge('2024-03-01', new Date(2026, 11, 18))).toBe('2 歲 9 個月'))
  it('剛好整歲', () => expect(formatAge('2023-12-18', new Date(2026, 11, 18))).toBe('3 歲'))
})

describe('localDate', () => {
  it('用本地日期而不是 UTC', () => expect(localDate(new Date(2026, 11, 18, 0, 30))).toBe('2026-12-18'))
})
