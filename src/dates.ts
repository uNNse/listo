import type { Lang } from './types'
import type { T } from './i18n'
import { daysBetween, today } from './util'

export type DueTone = 'overdue' | 'today' | 'soon' | 'later'

export const locale = (lang: Lang) => (lang === 'pl' ? 'pl-PL' : 'en-US')

const nowHM = () => {
  const d = new Date()
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

export function dueInfo(due: string, t: T, lang: Lang, time?: string): { label: string; tone: DueTone } {
  const diff = daysBetween(today(), due)
  const [y, m, d] = due.split('-').map(Number)
  const date = new Date(y, m - 1, d)
  const withTime = (label: string) => (time ? `${label} ${time}` : label)
  if (diff === 0) return { label: withTime(t.today), tone: time && time < nowHM() ? 'overdue' : 'today' }
  if (diff === 1) return { label: withTime(t.tomorrow), tone: 'soon' }
  if (diff === -1) return { label: withTime(t.yesterday), tone: 'overdue' }
  if (diff > 1 && diff < 7) return { label: withTime(date.toLocaleDateString(locale(lang), { weekday: 'long' })), tone: 'soon' }
  const sameYear = y === new Date().getFullYear()
  const label = date.toLocaleDateString(locale(lang), { day: 'numeric', month: 'short', ...(sameYear ? {} : { year: 'numeric' }) })
  return { label: withTime(label), tone: diff < 0 ? 'overdue' : 'later' }
}
