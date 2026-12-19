import { useCallback, useEffect, useRef, useState } from 'react'
import { detectLang } from './i18n'
import type { AppState, Task, TodoList } from './types'
import { nextDue } from './recurrence'
import { addDays, today, uid } from './util'

const KEY = 'listo:v1'

export const ACCENTS = ['#6d5dfc', '#e0559e', '#f97316', '#22c55e', '#06b6d4', '#3b82f6', '#eab308', '#ef4444']
export const LIST_EMOJIS = ['📋', '🏠', '💼', '🛒', '🎯', '📚', '💪', '✈️', '🎁', '💡', '🎮', '🌱', '🎵', '❤️', '🧹', '💰']

export const newTask = (title: string, extra: Partial<Task> = {}): Task => ({
  id: uid(),
  title,
  notes: '',
  done: false,
  priority: 0,
  tags: [],
  subtasks: [],
  createdAt: Date.now(),
  ...extra,
})

export const newList = (name: string, extra: Partial<TodoList> = {}): TodoList => ({
  id: uid(),
  name,
  emoji: '📋',
  color: ACCENTS[0],
  tasks: [],
  createdAt: Date.now(),
  ...extra,
})

function seed(): AppState {
  const lang = detectLang()
  const pl = lang === 'pl'
  const d = today()
  const welcome = newList(pl ? 'Na start' : 'Getting started', {
    emoji: '👋',
    color: '#6d5dfc',
    tasks: [
      newTask(pl ? 'Witaj w Listo! Odhacz mnie ✔' : 'Welcome to Listo! Check me off ✔', { due: d, priority: 2 }),
      newTask(pl ? 'Kliknij zadanie, żeby dodać notatki i podzadania' : 'Click a task to add notes and subtasks', {
        subtasks: [
          { id: uid(), title: pl ? 'Spróbuj podzadań' : 'Try subtasks', done: true },
          { id: uid(), title: pl ? 'Ustaw termin' : 'Set a due date', done: false },
        ],
      }),
      newTask(
        pl
          ? 'Wpisz w polu dodawania: „Siłownia jutro 7:30 co tydzień !2 #zdrowie”'
          : 'Type in the add box: "Gym tomorrow 7:30 every week !2 #health"',
        { tags: ['tip'], due: addDays(d, 1), time: '10:00', repeat: 'weekly' },
      ),
      newTask(pl ? 'Włącz przypomnienia w Ustawieniach 🔔' : 'Turn on reminders in Settings 🔔', { tags: ['tip'] }),
      newTask(pl ? 'Udostępnij listę znajomemu — bez serwera, przez link 🔗' : 'Share a list with a friend — via link, no server 🔗', {
        tags: ['tip'],
      }),
      newTask(pl ? 'Na telefonie: przesuń w prawo = zrobione, w lewo = usuń 👆' : 'On your phone: swipe right to complete, left to delete 👆', {
        tags: ['tip'],
      }),
      newTask(pl ? 'Naciśnij Ctrl+K, żeby szybko wszystko znaleźć ⚡' : 'Press Ctrl+K to find anything fast ⚡', { tags: ['tip'] }),
      newTask(pl ? 'Zainstaluj aplikację na telefonie i komputerze' : 'Install the app on your phone and computer', {
        priority: 1,
      }),
    ],
  })
  const personal = newList(pl ? 'Osobiste' : 'Personal', { emoji: '🏠', color: '#22c55e' })
  const work = newList(pl ? 'Praca' : 'Work', { emoji: '💼', color: '#3b82f6' })
  return {
    version: 1,
    lists: [welcome, personal, work],
    settings: { theme: 'system', accent: ACCENTS[0], lang, sort: 'manual', showCompleted: true, notifications: false },
  }
}

export function load(): AppState {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as AppState
      if (parsed.version === 1 && Array.isArray(parsed.lists)) {
        return { ...parsed, settings: { ...seed().settings, ...parsed.settings } }
      }
    }
  } catch {
    /* corrupted or unavailable storage → start fresh */
  }
  return seed()
}

export function isValidState(x: unknown): x is AppState {
  const s = x as AppState
  return !!s && s.version === 1 && Array.isArray(s.lists) && s.lists.every((l) => typeof l.name === 'string' && Array.isArray(l.tasks))
}

/** App state with localStorage persistence, cross-tab sync and a one-step undo. */
export function useAppState() {
  const [state, setState] = useState<AppState>(load)
  const undoRef = useRef<AppState | null>(null)

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state))
    } catch {
      /* storage full / private mode */
    }
  }, [state])

  // Keep multiple open windows/tabs in sync.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY && e.newValue) {
        try {
          setState(JSON.parse(e.newValue))
        } catch {
          /* ignore */
        }
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const update = useCallback((fn: (s: AppState) => AppState, undoable = false) => {
    setState((prev) => {
      if (undoable) undoRef.current = prev
      return fn(prev)
    })
  }, [])

  const undo = useCallback(() => {
    if (undoRef.current) {
      const snap = undoRef.current
      undoRef.current = null
      setState(snap)
    }
  }, [])

  return { state, update, undo }
}

// ---- pure helpers -------------------------------------------------------

export const mapList = (s: AppState, listId: string, fn: (l: TodoList) => TodoList): AppState => ({
  ...s,
  lists: s.lists.map((l) => (l.id === listId ? fn(l) : l)),
})

export const mapTask = (s: AppState, taskId: string, fn: (t: Task) => Task): AppState => ({
  ...s,
  lists: s.lists.map((l) =>
    l.tasks.some((t) => t.id === taskId) ? { ...l, tasks: l.tasks.map((t) => (t.id === taskId ? fn(t) : t)) } : l,
  ),
})

export const removeTask = (s: AppState, taskId: string): AppState => ({
  ...s,
  lists: s.lists.map((l) => ({ ...l, tasks: l.tasks.filter((t) => t.id !== taskId) })),
})

export const toggleTask = (t: Task): Task =>
  t.done ? { ...t, done: false, completedAt: undefined } : { ...t, done: true, completedAt: Date.now() }

/**
 * Toggles a task. Completing a repeating task also inserts its next occurrence
 * right after it (fresh id, next due date, subtasks reset).
 */
export const toggleInState = (s: AppState, taskId: string): AppState => ({
  ...s,
  lists: s.lists.map((l) => {
    const i = l.tasks.findIndex((t) => t.id === taskId)
    if (i < 0) return l
    const t = l.tasks[i]
    const tasks = [...l.tasks]
    tasks[i] = toggleTask(t)
    if (!t.done && t.repeat) {
      const already = l.tasks.some((x) => x.id !== t.id && !x.done && x.title === t.title && x.repeat === t.repeat && x.due && t.due && x.due > t.due)
      if (!already) {
        const next: Task = {
          ...t,
          id: uid(),
          done: false,
          completedAt: undefined,
          createdAt: Date.now(),
          due: nextDue(t.due ?? today(), t.repeat),
          subtasks: t.subtasks.map((x) => ({ ...x, id: uid(), done: false })),
        }
        tasks.splice(i + 1, 0, next)
      }
    }
    return { ...l, tasks }
  }),
})

export const moveTask = (s: AppState, listId: string, taskId: string, toIndex: number): AppState =>
  mapList(s, listId, (l) => {
    const from = l.tasks.findIndex((t) => t.id === taskId)
    if (from < 0) return l
    const tasks = [...l.tasks]
    const [item] = tasks.splice(from, 1)
    tasks.splice(Math.max(0, Math.min(toIndex, tasks.length)), 0, item)
    return { ...l, tasks }
  })
