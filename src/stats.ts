import type { Task } from './types'
import { addDays, toISODate } from './util'

export interface Stats {
  last7: { date: string; count: number }[]
  week: number
  total: number
  streak: number
}

/** Completion stats from `completedAt` timestamps. */
export function computeStats(tasks: Task[], now = new Date()): Stats {
  const perDay = new Map<string, number>()
  let total = 0
  for (const t of tasks) {
    if (!t.done || !t.completedAt) continue
    total++
    const d = toISODate(new Date(t.completedAt))
    perDay.set(d, (perDay.get(d) ?? 0) + 1)
  }
  const todayIso = toISODate(now)
  const last7 = Array.from({ length: 7 }, (_, i) => {
    const date = addDays(todayIso, i - 6)
    return { date, count: perDay.get(date) ?? 0 }
  })
  // streak: consecutive days with ≥1 completion, ending today (or yesterday if nothing yet today)
  let streak = 0
  let cursor = perDay.has(todayIso) ? todayIso : addDays(todayIso, -1)
  while (perDay.has(cursor)) {
    streak++
    cursor = addDays(cursor, -1)
  }
  return { last7, week: last7.reduce((a, b) => a + b.count, 0), total, streak }
}
