import { useMemo } from 'react'
import { useI18n } from '../ctx'
import { locale } from '../dates'
import type { Task, TodoList } from '../types'
import { cx, toISODate, today } from '../util'
import { IconChevron, IconChevronLeft } from './Icons'

interface Props {
  rows: { task: Task; list: TodoList }[]
  month: string // YYYY-MM
  selected: string // YYYY-MM-DD
  onMonth: (m: string) => void
  onSelect: (d: string) => void
}

export function CalendarView({ rows, month, selected, onMonth, onSelect }: Props) {
  const { lang } = useI18n()
  const [y, m] = month.split('-').map(Number)
  const d0 = today()

  const byDay = useMemo(() => {
    const map = new Map<string, { task: Task; list: TodoList }[]>()
    for (const r of rows) if (r.task.due) map.set(r.task.due, [...(map.get(r.task.due) ?? []), r])
    return map
  }, [rows])

  // Monday-first grid covering the whole month
  const first = new Date(y, m - 1, 1)
  const offset = (first.getDay() + 6) % 7
  const daysInMonth = new Date(y, m, 0).getDate()
  const cells = Math.ceil((offset + daysInMonth) / 7) * 7
  const days = Array.from({ length: cells }, (_, i) => toISODate(new Date(y, m - 1, 1 - offset + i)))

  const weekdayNames = Array.from({ length: 7 }, (_, i) =>
    new Date(2024, 0, 1 + i).toLocaleDateString(locale(lang), { weekday: 'short' }),
  )
  const title = first.toLocaleDateString(locale(lang), { month: 'long', year: 'numeric' })
  const shift = (n: number) => onMonth(toISODate(new Date(y, m - 1 + n, 1)).slice(0, 7))

  return (
    <div className="cal">
      <div className="cal-head">
        <button className="icon-btn" onClick={() => shift(-1)} aria-label="Previous month"><IconChevronLeft /></button>
        <button className="cal-title" onClick={() => { onMonth(d0.slice(0, 7)); onSelect(d0) }}>{title}</button>
        <button className="icon-btn" onClick={() => shift(1)} aria-label="Next month"><IconChevron /></button>
      </div>
      <div className="cal-grid">
        {weekdayNames.map((w) => <div key={w} className="cal-wd">{w}</div>)}
        {days.map((day) => {
          const items = byDay.get(day) ?? []
          const open = items.filter((r) => !r.task.done)
          return (
            <button
              key={day}
              className={cx(
                'cal-day',
                day.slice(0, 7) !== month && 'is-out',
                day === d0 && 'is-today',
                day === selected && 'is-selected',
                open.length > 0 && day < d0 && 'is-overdue',
              )}
              onClick={() => onSelect(day)}
            >
              <span className="cal-num">{Number(day.slice(8))}</span>
              <span className="cal-dots">
                {items.slice(0, 4).map((r) => (
                  <span key={r.task.id} className={cx('cal-dot', r.task.done && 'is-done')} style={{ background: r.list.color }} />
                ))}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
