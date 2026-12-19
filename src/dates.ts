import type { Lang } from './types'
import type { T } from './i18n'
import { daysBetween, today } from './util'

export type DueTone = 'overdue' | 'today' | 'soon' | 'later'

export function dueInfo(due: string, t: T, lang: Lang): { label: string; tone: DueTone } {
  const diff = daysBetween(today(), due)
  const [y, m, d] = due.split('-').map(Number)
  const date = new Date(y, m - 1, d)
  const locale = lang === 'pl' ? 'pl-PL' : 'en-US'
  if (diff === 0) return { label: t.today, tone: 'today' }
  if (diff === 1) return { label: t.tomorrow, tone: 'soon' }
  if (diff === -1) return { label: t.yesterday, tone: 'overdue' }
  if (diff > 1 && diff < 7)
    return { label: date.toLocaleDateString(locale, { weekday: 'long' }), tone: 'soon' }
  const sameYear = y === new Date().getFullYear()
  const label = date.toLocaleDateString(locale, { day: 'numeric', month: 'short', ...(sameYear ? {} : { year: 'numeric' }) })
  return { label, tone: diff < 0 ? 'overdue' : 'later' }
}
