import { describe, expect, it } from 'vitest'
import { dueReminders, reminderAt } from './reminders'
import { newTask } from './store'

const at = (y: number, mo: number, d: number, h: number, mi = 0) => new Date(y, mo - 1, d, h, mi).getTime()

describe('reminders', () => {
  it('computes the reminder moment', () => {
    expect(reminderAt(newTask('a', { due: '2026-12-20', time: '15:00', remind: 15 }))).toBe(at(2026, 12, 20, 14, 45))
    expect(reminderAt(newTask('a', { due: '2026-12-20', remind: 0 }))).toBe(at(2026, 12, 20, 9)) // default 09:00
    expect(reminderAt(newTask('a', { due: '2026-12-20' }))).toBeNull()
  })

  it('selects due, unfired, not-done, recent reminders', () => {
    const now = at(2026, 12, 20, 15, 1)
    const due = newTask('due', { due: '2026-12-20', time: '15:00', remind: 0 })
    const future = newTask('future', { due: '2026-12-20', time: '16:00', remind: 0 })
    const done = newTask('done', { due: '2026-12-20', time: '15:00', remind: 0, done: true })
    const stale = newTask('stale', { due: '2026-12-19', time: '08:00', remind: 0 })
    expect(dueReminders([due, future, done, stale], now, {}, {}).map((t) => t.title)).toEqual(['due'])
  })

  it('does not fire twice, and respects snooze', () => {
    const now = at(2026, 12, 20, 15, 1)
    const t = newTask('x', { due: '2026-12-20', time: '15:00', remind: 0 })
    const fired = { [`${t.id}@2026-12-20T15:00-0`]: now }
    expect(dueReminders([t], now, fired, {})).toHaveLength(0)
    expect(dueReminders([t], now, {}, { [t.id]: now + 60_000 })).toHaveLength(0)
    expect(dueReminders([t], now + 120_000, {}, { [t.id]: now + 60_000 })).toHaveLength(1)
  })
})
