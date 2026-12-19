import { describe, expect, it } from 'vitest'
import { nextDue } from './recurrence'

describe('nextDue', () => {
  it('handles simple intervals', () => {
    expect(nextDue('2026-12-31', 'daily')).toBe('2027-01-01')
    expect(nextDue('2026-12-28', 'weekly')).toBe('2027-01-04')
    expect(nextDue('2026-12-19', 'yearly')).toBe('2027-12-19')
  })
  it('skips weekends for weekdays', () => {
    expect(nextDue('2026-12-18', 'weekdays')).toBe('2026-12-21') // Fri → Mon
    expect(nextDue('2026-12-21', 'weekdays')).toBe('2026-12-22')
  })
  it('clamps months to their last day', () => {
    expect(nextDue('2027-01-31', 'monthly')).toBe('2027-02-28')
    expect(nextDue('2026-12-15', 'monthly')).toBe('2027-01-15')
    expect(nextDue('2028-02-29', 'yearly')).toBe('2029-02-28')
  })
})
