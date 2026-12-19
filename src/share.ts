import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from 'lz-string'
import type { Priority, Repeat, Task, TodoList } from './types'
import { uid } from './util'

/**
 * Serverless sharing: the list is serialized to a compact array format,
 * compressed with lz-string and put in the URL *fragment* (after #).
 * Fragments are never sent to a web server, so the data stays between you and
 * the person you send the link to.
 */

type PackedTask = [
  title: string, done: 0 | 1, priority: Priority, due: string, tags: string, notes: string, subtasks: [string, 0 | 1][],
  // added later — optional so older links keep working
  time?: string, remind?: number | null, repeat?: Repeat | '',
]
const REPEATS: Repeat[] = ['daily', 'weekdays', 'weekly', 'monthly', 'yearly']
type Packed = { v: 1; n: string; e: string; c: string; t: PackedTask[] }

export const SHARE_PARAM = 'share='

export function packList(list: TodoList): string {
  const packed: Packed = {
    v: 1,
    n: list.name,
    e: list.emoji,
    c: list.color,
    t: list.tasks.map((t) => [
      t.title,
      t.done ? 1 : 0,
      t.priority,
      t.due ?? '',
      t.tags.join(','),
      t.notes,
      t.subtasks.map((s) => [s.title, s.done ? 1 : 0] as [string, 0 | 1]),
      t.time ?? '',
      t.remind ?? null,
      t.repeat ?? '',
    ]),
  }
  return compressToEncodedURIComponent(JSON.stringify(packed))
}

export function unpackList(payload: string): TodoList | null {
  try {
    const json = decompressFromEncodedURIComponent(payload)
    if (!json) return null
    const p = JSON.parse(json) as Packed
    if (p.v !== 1 || typeof p.n !== 'string' || !Array.isArray(p.t)) return null
    const now = Date.now()
    const tasks: Task[] = p.t.map(([title, done, priority, due, tags, notes, subtasks, time, remind, repeat]) => ({
      id: uid(),
      title: String(title),
      done: done === 1,
      priority: ([0, 1, 2, 3].includes(priority) ? priority : 0) as Priority,
      due: /^\d{4}-\d{2}-\d{2}$/.test(due) ? due : undefined,
      tags: tags ? String(tags).split(',').filter(Boolean) : [],
      notes: String(notes ?? ''),
      subtasks: (subtasks ?? []).map(([st, sd]) => ({ id: uid(), title: String(st), done: sd === 1 })),
      createdAt: now,
      completedAt: done === 1 ? now : undefined,
      time: time && /^\d{2}:\d{2}$/.test(time) ? time : undefined,
      remind: typeof remind === 'number' ? remind : undefined,
      repeat: repeat && REPEATS.includes(repeat) ? repeat : undefined,
    }))
    return { id: uid(), name: p.n, emoji: p.e || '📋', color: p.c || '#6d5dfc', tasks, createdAt: now }
  } catch {
    return null
  }
}

export function shareUrl(list: TodoList): string {
  const { origin, pathname } = window.location
  return `${origin}${pathname}#${SHARE_PARAM}${packList(list)}`
}

export function readShareFromHash(hash: string): string | null {
  const h = hash.startsWith('#') ? hash.slice(1) : hash
  return h.startsWith(SHARE_PARAM) ? h.slice(SHARE_PARAM.length) : null
}

export function listToMarkdown(list: TodoList): string {
  const lines = [`${list.emoji} ${list.name}`, '']
  for (const t of list.tasks) {
    const meta = [t.due && `📅 ${t.due}${t.time ? ` ${t.time}` : ''}`, t.repeat && `🔁 ${t.repeat}`, t.priority && '❗'.repeat(t.priority), ...t.tags.map((x) => `#${x}`)]
      .filter(Boolean)
      .join(' ')
    lines.push(`- [${t.done ? 'x' : ' '}] ${t.title}${meta ? `  ${meta}` : ''}`)
    for (const s of t.subtasks) lines.push(`  - [${s.done ? 'x' : ' '}] ${s.title}`)
  }
  return lines.join('\n')
}
