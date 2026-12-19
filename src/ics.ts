import type { Repeat, Task, TodoList } from './types'
import { addDays } from './util'

/**
 * iCalendar (.ics) export. Importing the file into Google Calendar, Apple
 * Calendar or Outlook gives you reliable, system-level reminders on every
 * device, with no server involved.
 */

const RRULE: Record<Repeat, string> = {
  daily: 'FREQ=DAILY',
  weekdays: 'FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR',
  weekly: 'FREQ=WEEKLY',
  monthly: 'FREQ=MONTHLY',
  yearly: 'FREQ=YEARLY',
}

const esc = (s: string) =>
  s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n')

/** Folds lines longer than 75 octets as required by RFC 5545. */
function fold(line: string): string {
  const out: string[] = []
  let cur = ''
  let bytes = 0
  for (const ch of line) {
    const b = new TextEncoder().encode(ch).length
    if (bytes + b > 74) {
      out.push(cur)
      cur = ' '
      bytes = 1
    }
    cur += ch
    bytes += b
  }
  out.push(cur)
  return out.join('\r\n')
}

const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')

export function toICS(lists: TodoList[], now = new Date()): string {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Listo//Listo to-do//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH']
  const name = lists.length === 1 ? `${lists[0].emoji} ${lists[0].name}` : 'Listo'
  lines.push(`X-WR-CALNAME:${esc(name)}`)
  for (const list of lists) {
    for (const t of list.tasks) {
      if (t.done || !t.due) continue
      lines.push(...event(t, list, now))
    }
  }
  lines.push('END:VCALENDAR')
  return lines.map(fold).join('\r\n') + '\r\n'
}

function event(t: Task, list: TodoList, now: Date): string[] {
  const date = t.due!.replace(/-/g, '')
  const ev = ['BEGIN:VEVENT', `UID:${t.id}@listo`, `DTSTAMP:${stamp(now)}`, `SUMMARY:${esc(t.title)}`]
  if (t.time) {
    const time = t.time.replace(':', '') + '00'
    ev.push(`DTSTART:${date}T${time}`, 'DURATION:PT30M')
  } else {
    ev.push(`DTSTART;VALUE=DATE:${date}`, `DTEND;VALUE=DATE:${addDays(t.due!, 1).replace(/-/g, '')}`)
  }
  if (t.repeat) ev.push(`RRULE:${RRULE[t.repeat]}`)
  const desc = [t.notes, ...t.subtasks.map((s) => `${s.done ? '☑' : '☐'} ${s.title}`), `${list.emoji} ${list.name}`]
    .filter(Boolean)
    .join('\n')
  ev.push(`DESCRIPTION:${esc(desc)}`)
  if (t.tags.length) ev.push(`CATEGORIES:${t.tags.map(esc).join(',')}`)
  if (t.priority) ev.push(`PRIORITY:${[0, 9, 5, 1][t.priority]}`)
  if (t.remind !== undefined) {
    // all-day events: remind relative to 09:00 like the app does
    const minutes = t.time ? t.remind : t.remind - 9 * 60
    const trigger = minutes >= 0 ? `-PT${minutes}M` : `PT${-minutes}M`
    ev.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(t.title)}`, `TRIGGER:${trigger}`, 'END:VALARM')
  }
  ev.push('END:VEVENT')
  return ev
}

export function downloadICS(lists: TodoList[], filename: string) {
  const blob = new Blob([toICS(lists)], { type: 'text/calendar;charset=utf-8' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
