import { describe, expect, it } from 'vitest'
import { computeStats } from './stats'
import { newTask } from './store'

const done = (y: number, m: number, d: number) => newTask('x', { done: true, completedAt: new Date(y, m - 1, d, 12).getTime() })

describe('computeStats', () => {
  const now = new Date(2026, 11, 19, 18)
  it('counts the last 7 days and the streak', () => {
    const s = computeStats([done(2026, 12, 19), done(2026, 12, 18), done(2026, 12, 18), done(2026, 12, 17), done(2026, 12, 10), newTask('open')], now)
    expect(s.total).toBe(5)
    expect(s.week).toBe(4)
    expect(s.streak).toBe(3)
    expect(s.last7.at(-1)).toEqual({ date: '2026-12-19', count: 1 })
  })
  it('keeps the streak alive until the end of today', () => {
    expect(computeStats([done(2026, 12, 18), done(2026, 12, 17)], now).streak).toBe(2)
    expect(computeStats([done(2026, 12, 16)], now).streak).toBe(0)
  })
})
