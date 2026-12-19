import { describe, expect, it } from 'vitest'
import { toICS } from './ics'
import { newList, newTask } from './store'

describe('toICS', () => {
  const list = newList('Home; stuff', {
    emoji: '🏠',
    tasks: [
      newTask('Gym, legs', { due: '2026-12-21', time: '07:30', repeat: 'weekdays', remind: 15, priority: 3, tags: ['health'] }),
      newTask('Pay rent', { due: '2027-01-01', remind: 0 }),
      newTask('No date'),
      newTask('Done', { due: '2026-12-20', done: true }),
    ],
  })
  const ics = toICS([list], new Date(Date.UTC(2026, 11, 19, 12)))

  it('produces a valid calendar with CRLF line endings', () => {
    expect(ics.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true)
    expect(ics.trimEnd().endsWith('END:VCALENDAR')).toBe(true)
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(2)
  })

  it('maps time, recurrence, alarms and escaping', () => {
    expect(ics).toContain('SUMMARY:Gym\\, legs')
    expect(ics).toContain('DTSTART:20261221T073000')
    expect(ics).toContain('RRULE:FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR')
    expect(ics).toContain('TRIGGER:-PT15M')
    expect(ics).toContain('PRIORITY:1')
    expect(ics).toContain('DTSTART;VALUE=DATE:20270101')
    expect(ics).toContain('DTEND;VALUE=DATE:20270102')
    expect(ics).toContain('TRIGGER:PT540M') // all-day: 09:00
    expect(ics).toContain('X-WR-CALNAME:🏠 Home\\; stuff')
  })

  it('folds long lines', () => {
    const long = toICS([newList('x', { tasks: [newTask('a'.repeat(200), { due: '2026-12-21' })] })])
    for (const line of long.split('\r\n')) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75)
  })
})
