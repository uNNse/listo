import { useMemo } from 'react'
import { useI18n } from '../ctx'
import { locale } from '../dates'
import { computeStats } from '../stats'
import type { Task } from '../types'
import { cx, today } from '../util'

export function StatsCard({ tasks }: { tasks: Task[] }) {
  const { t, lang } = useI18n()
  const s = useMemo(() => computeStats(tasks), [tasks])
  const max = Math.max(1, ...s.last7.map((d) => d.count))
  const d0 = today()

  return (
    <section className="stats" aria-label={t.stats}>
      <div className="stats-nums">
        <div className="stat">
          <span className="stat-big">🔥 {s.streak}</span>
          <span className="muted small">{t.streak(s.streak)}</span>
        </div>
        <div className="stat">
          <span className="stat-big">{s.week}</span>
          <span className="muted small">{t.doneThisWeek}</span>
        </div>
        <div className="stat">
          <span className="stat-big">{s.total}</span>
          <span className="muted small">{t.doneTotal}</span>
        </div>
      </div>
      <div className="bars">
        {s.last7.map(({ date, count }) => {
          const [y, m, d] = date.split('-').map(Number)
          return (
            <div key={date} className={cx('bar-col', date === d0 && 'is-today')} title={`${date}: ${count}`}>
              <span className="bar-val">{count || ''}</span>
              <div className="bar" style={{ height: `${(count / max) * 100}%` }} />
              <span className="bar-label">{new Date(y, m - 1, d).toLocaleDateString(locale(lang), { weekday: 'narrow' })}</span>
            </div>
          )
        })}
      </div>
    </section>
  )
}
