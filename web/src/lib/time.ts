// 模块：基础 · 时间格式（Web）
// 职责：全站唯一的日期/相对时间/时钟格式来源

const pad = (value: number): string => String(value).padStart(2, '0')

export function parseIso(iso: string | null | undefined): Date | null {
  if (!iso) return null
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? null : date
}

/** 21:47 */
export function formatClock(date: Date = new Date()): string {
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`
}

/** 11月07日 */
export function formatMonthDay(iso: string | null | undefined): string {
  const date = parseIso(iso)
  if (!date) return ''
  return `${date.getMonth() + 1}月${pad(date.getDate())}日`
}

/** 11月07日 · 21:12 */
export function formatDateLine(iso: string | null | undefined): string {
  const date = parseIso(iso)
  if (!date) return ''
  return `${formatMonthDay(iso)} · ${formatClock(date)}`
}

/** 11-07 21:12（鸿蒙端的留言时间格式） */
export function formatShortDateTime(iso: string | null | undefined): string {
  const date = parseIso(iso)
  if (!date) return ''
  return `${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${formatClock(date)}`
}

/** 刚刚 / 12 分钟前 / 3 小时前 / 昨天 21:47 / 11月07日 */
export function formatRelative(iso: string | null | undefined): string {
  const date = parseIso(iso)
  if (!date) return ''
  const diff = Date.now() - date.getTime()
  const minute = 60_000
  const hour = 60 * minute
  const day = 24 * hour
  if (diff < minute) return '刚刚'
  if (diff < hour) return `${Math.floor(diff / minute)} 分钟前`
  if (diff < day) return `${Math.floor(diff / hour)} 小时前`
  if (diff < 2 * day) return `昨天 ${formatClock(date)}`
  if (diff < 7 * day) return `${Math.floor(diff / day)} 天前`
  return formatMonthDay(iso)
}

/** 时段问候：夜 / 早 / 日 */
export function periodOf(hour: number): 'night' | 'morning' | 'day' {
  if (hour >= 22 || hour < 5) return 'night'
  if (hour < 11) return 'morning'
  return 'day'
}

export function nowHour(): number {
  return new Date().getHours()
}
