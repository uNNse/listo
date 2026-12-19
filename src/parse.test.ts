import { describe, expect, it } from 'vitest'
import { parseQuickAdd } from './parse'

// Thursday, 2026-12-17
const NOW = new Date(2026, 11, 17, 10, 0)

describe('parseQuickAdd', () => {
  it('keeps plain titles', () => {
    expect(parseQuickAdd('Call mom', NOW)).toEqual({ title: 'Call mom', priority: 0, tags: [] })
  })

  it('parses tags, priority and relative dates', () => {
    expect(parseQuickAdd('Kup mleko jutro !3 #dom #Zakupy', NOW)).toEqual({
      title: 'Kup mleko',
      due: '2026-12-18',
      priority: 3,
      tags: ['dom', 'zakupy'],
    })
  })

  it('supports !!! style priority', () => {
    expect(parseQuickAdd('Fix bug !!', NOW).priority).toBe(2)
  })

  it('resolves weekdays to the next occurrence', () => {
    expect(parseQuickAdd('Gym friday', NOW).due).toBe('2026-12-18')
    expect(parseQuickAdd('Gym czw', NOW).due).toBe('2026-12-24') // same weekday → next week
    expect(parseQuickAdd('Gym pon', NOW).due).toBe('2026-12-21')
  })

  it('parses explicit dates and rolls past dates into next year', () => {
    expect(parseQuickAdd('Wigilia @24.12', NOW).due).toBe('2026-12-24')
    expect(parseQuickAdd('Dentist @3.01', NOW).due).toBe('2027-01-03')
    expect(parseQuickAdd('Trip @2027-05-01', NOW).due).toBe('2027-05-01')
  })

  it('only uses the first date keyword', () => {
    const r = parseQuickAdd('Plan today tomorrow', NOW)
    expect(r.due).toBe('2026-12-17')
    expect(r.title).toBe('Plan tomorrow')
  })
})
