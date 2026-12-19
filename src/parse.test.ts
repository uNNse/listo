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

describe('parseQuickAdd: time & repeat', () => {
  it('parses 24h times and defaults the date', () => {
    expect(parseQuickAdd('Call Anna 15:30', NOW)).toMatchObject({ title: 'Call Anna', time: '15:30', due: '2026-12-17' })
    expect(parseQuickAdd('Wake up at 7:00', NOW)).toMatchObject({ title: 'Wake up', time: '07:00', due: '2026-12-18' })
    expect(parseQuickAdd('Spotkanie jutro o 9:15', NOW)).toMatchObject({ title: 'Spotkanie', time: '09:15', due: '2026-12-18' })
  })

  it('parses 12h times', () => {
    expect(parseQuickAdd('Lunch at 1pm', NOW)).toMatchObject({ title: 'Lunch', time: '13:00' })
    expect(parseQuickAdd('Movie 9:30pm fri', NOW)).toMatchObject({ title: 'Movie', time: '21:30', due: '2026-12-18' })
    expect(parseQuickAdd('Brunch 12am', NOW).time).toBe('00:00')
  })

  it('does not treat plain numbers as times', () => {
    expect(parseQuickAdd('Buy 3 apples', NOW)).toEqual({ title: 'Buy 3 apples', priority: 0, tags: [] })
  })

  it('parses repeat phrases in English and Polish', () => {
    expect(parseQuickAdd('Stretch every day', NOW)).toMatchObject({ title: 'Stretch', repeat: 'daily', due: '2026-12-17' })
    expect(parseQuickAdd('Wynieś śmieci co tydzień pt', NOW)).toMatchObject({ title: 'Wynieś śmieci', repeat: 'weekly', due: '2026-12-18' })
    expect(parseQuickAdd('Standup weekdays 9:30', NOW)).toMatchObject({ title: 'Standup', repeat: 'weekdays', time: '09:30' })
    expect(parseQuickAdd('Pay rent monthly @1.01', NOW)).toMatchObject({ title: 'Pay rent', repeat: 'monthly', due: '2027-01-01' })
  })
})
