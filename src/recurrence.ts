import type { Repeat } from './types'
import { addDays } from './util'

const pad = (n: number) => String(n).padStart(2, '0')

/** Same day-of-month `months` later, clamped to the end of the target month (Jan 31 → Feb 28). */
function addMonths(iso: string, months: number): string {
  const [y, m, d] = iso.split('-').map(Number)
  const total = m - 1 + months
  const ty = y + Math.floor(total / 12)
  const tm = ((total % 12) + 12) % 12
  const last = new Date(ty, tm + 1, 0).getDate()
  return `${ty}-${pad(tm + 1)}-${pad(Math.min(d, last))}`
}

/** Next due date for a repeating task, strictly after `due`. */
export function nextDue(due: string, repeat: Repeat): string {
  switch (repeat) {
    case 'daily':
      return addDays(due, 1)
    case 'weekly':
      return addDays(due, 7)
    case 'weekdays': {
      let next = addDays(due, 1)
      for (;;) {
        const [y, m, d] = next.split('-').map(Number)
        const dow = new Date(y, m - 1, d).getDay()
        if (dow !== 0 && dow !== 6) return next
        next = addDays(next, 1)
      }
    }
    case 'monthly':
      return addMonths(due, 1)
    case 'yearly':
      return addMonths(due, 12)
  }
}
