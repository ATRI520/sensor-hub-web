/** datetime-local 值（本地时间）→ UTC ISO 字符串，供后端 API 使用 */
export function localDateTimeToUtcIso(local: string): string {
  const [datePart, timePart] = local.split('T')
  const [y, m, d] = datePart.split('-').map(Number)
  const [hh, mm] = (timePart || '00:00').split(':').map(Number)
  return new Date(y, m - 1, d, hh, mm, 0, 0).toISOString()
}

/** 当前本地时间，格式 yyyy-MM-ddTHH:mm（供 datetime-local） */
export function localNowIso(offsetHours = 0): string {
  const t = new Date(Date.now() - offsetHours * 3600_000)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}T${pad(t.getHours())}:${pad(t.getMinutes())}`
}
