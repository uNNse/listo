import type { Priority, Repeat } from './types'
import { addDays, toISODate } from './util'

export interface ParsedInput {
  title: string
  due?: string
  priority: Priority
  tags: string[]
  time?: string
  repeat?: Repeat
}

// Weekday names → JS getDay() index (0 = Sunday). Polish + English, with and without diacritics.
const WEEKDAYS: Record<string, number> = {
  nd: 0, niedziela: 0, niedz: 0, sun: 0, sunday: 0,
  pon: 1, poniedzialek: 1, poniedziałek: 1, mon: 1, monday: 1,
  wt: 2, wtorek: 2, tue: 2, tuesday: 2,
  sr: 3, śr: 3, sroda: 3, środa: 3, wed: 3, wednesday: 3,
  czw: 4, czwartek: 4, thu: 4, thursday: 4,
  pt: 5, piatek: 5, piątek: 5, fri: 5, friday: 5,
  sob: 6, sobota: 6, sat: 6, saturday: 6,
}

const RELATIVE: Record<string, number> = {
  dzis: 0, dziś: 0, dzisiaj: 0, today: 0, tod: 0,
  jutro: 1, tomorrow: 1, tmr: 1,
  pojutrze: 2,
}

// Multi-word phrases are matched on the whole string before tokenizing.
// (?<!\p{L}) / (?!\p{L}) act as unicode-aware word boundaries.
const B = (s: string) => new RegExp(`(?<![\\p{L}\\d])(?:${s})(?![\\p{L}\\d])`, 'iu')
const REPEATS: [RegExp, Repeat][] = [
  [B('every weekday|weekdays|w dni robocze|dni robocze'), 'weekdays'],
  [B('every day|daily|codziennie|każdego dnia|kazdego dnia'), 'daily'],
  [B('every week|weekly|co tydzień|co tydzien|cotygodniowo'), 'weekly'],
  [B('every month|monthly|co miesiąc|co miesiac|comiesięcznie'), 'monthly'],
  [B('every year|yearly|annually|co rok|corocznie'), 'yearly'],
]
const TIME_24 = B('(?:at\\s+|o\\s+|godz\\.?\\s*)?([01]?\\d|2[0-3]):([0-5]\\d)')
const TIME_12 = B('(?:at\\s+)?(1[0-2]|0?[1-9])(?::([0-5]\\d))?\\s*(am|pm)')

const pad2 = (n: number) => String(n).padStart(2, '0')

/**
 * Parses quick-add input like "Buy milk tomorrow !3 #home".
 * - `#tag`                      → tag
 * - `!1` `!2` `!3` / `!!!`      → priority
 * - today / jutro / friday / pt → due date (next occurrence)
 * - `@24.12` `@2026-12-24`      → due date
 * - `15:30` `at 3pm` `o 9:00`     → time (today, or tomorrow if already past)
 * - every day / weekly / co tydzień… → repeat
 */
export function parseQuickAdd(input: string, now: Date = new Date()): ParsedInput {
  const base = toISODate(now)
  const tags: string[] = []
  let priority: Priority = 0
  let due: string | undefined
  const kept: string[] = []
  let time: string | undefined
  let repeat: Repeat | undefined
  let text = input

  for (const [re, r] of REPEATS) {
    if (re.test(text)) {
      repeat = r
      text = text.replace(re, ' ')
      break
    }
  }
  let m = TIME_24.exec(text)
  if (m) {
    time = `${pad2(Number(m[1]))}:${m[2]}`
    text = text.replace(TIME_24, ' ')
  } else if ((m = TIME_12.exec(text))) {
    const h = (Number(m[1]) % 12) + (m[3].toLowerCase() === 'pm' ? 12 : 0)
    time = `${pad2(h)}:${m[2] ?? '00'}`
    text = text.replace(TIME_12, ' ')
  }

  for (const word of text.trim().split(/\s+/)) {
    if (!word) continue
    const lower = word.toLowerCase()

    const tag = /^#([\p{L}\p{N}_-]+)$/u.exec(word)
    if (tag) {
      if (!tags.includes(tag[1].toLowerCase())) tags.push(tag[1].toLowerCase())
      continue
    }

    const prio = /^!([1-3])$/.exec(word) ?? (/^(!{1,3})$/.exec(word) ? [word, String(word.length)] : null)
    if (prio) {
      priority = Number(prio[1]) as Priority
      continue
    }

    if (!due && lower in RELATIVE) {
      due = addDays(base, RELATIVE[lower])
      continue
    }

    if (!due && lower in WEEKDAYS) {
      const diff = (WEEKDAYS[lower] - now.getDay() + 7) % 7 || 7
      due = addDays(base, diff)
      continue
    }

    const iso = /^@(\d{4})-(\d{2})-(\d{2})$/.exec(word)
    if (!due && iso) {
      due = `${iso[1]}-${iso[2]}-${iso[3]}`
      continue
    }

    const dm = /^@(\d{1,2})[./](\d{1,2})(?:[./](\d{4}))?$/.exec(word)
    if (!due && dm) {
      const day = Number(dm[1])
      const month = Number(dm[2])
      let year = dm[3] ? Number(dm[3]) : now.getFullYear()
      let candidate = toISODate(new Date(year, month - 1, day))
      if (!dm[3] && candidate < base) candidate = toISODate(new Date(++year, month - 1, day))
      due = candidate
      continue
    }

    kept.push(word)
  }

  if (time && !due) {
    const nowHM = `${pad2(now.getHours())}:${pad2(now.getMinutes())}`
    due = time >= nowHM ? base : addDays(base, 1)
  }
  if (repeat && !due) due = base

  const out: ParsedInput = { title: kept.join(' '), due, priority, tags }
  if (time) out.time = time
  if (repeat) out.repeat = repeat
  return out
}
