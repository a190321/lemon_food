/** 以「滿幾個月」計算月齡；生日在當月日期之後就還沒滿 */
export function ageInMonths(birthDate: string, today: Date = new Date()): number {
  const [y, m, d] = birthDate.split('-').map(Number) as [number, number, number]
  let months = (today.getFullYear() - y) * 12 + (today.getMonth() + 1 - m)
  if (today.getDate() < d) months -= 1
  return Math.max(0, months)
}

/** 顯示用：未滿 2 歲顯示「N 個月」，之後顯示「X 歲 Y 個月」 */
export function formatAge(birthDate: string | null, today: Date = new Date()): string {
  if (!birthDate) return ''
  const total = ageInMonths(birthDate, today)
  if (total < 24) return `${total} 個月`
  const y = Math.floor(total / 12), mm = total % 12
  return mm ? `${y} 歲 ${mm} 個月` : `${y} 歲`
}

/** 裝置本地日期的 YYYY-MM-DD（避免 toISOString 用 UTC 造成早上 8 點前變成昨天） */
export function localDate(d: Date = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
