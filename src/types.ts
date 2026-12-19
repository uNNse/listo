export type Priority = 0 | 1 | 2 | 3 // none, low, medium, high

export type Repeat = 'daily' | 'weekdays' | 'weekly' | 'monthly' | 'yearly'

export interface Subtask {
  id: string
  title: string
  done: boolean
}

export interface Task {
  id: string
  title: string
  notes: string
  done: boolean
  priority: Priority
  /** ISO date YYYY-MM-DD */
  due?: string
  /** Local time HH:MM (only meaningful with `due`) */
  time?: string
  /** Minutes before the due moment to remind; undefined = no reminder */
  remind?: number
  repeat?: Repeat
  tags: string[]
  subtasks: Subtask[]
  createdAt: number
  completedAt?: number
}

export interface TodoList {
  id: string
  name: string
  emoji: string
  color: string
  tasks: Task[]
  createdAt: number
}

export type Theme = 'system' | 'light' | 'dark'
export type Lang = 'pl' | 'en'
export type SortMode = 'manual' | 'due' | 'priority' | 'alpha'

export interface Settings {
  theme: Theme
  accent: string
  lang: Lang
  sort: SortMode
  showCompleted: boolean
  notifications: boolean
}

export interface AppState {
  version: 1
  lists: TodoList[]
  settings: Settings
}

export type SmartView = 'today' | 'upcoming' | 'calendar' | 'all' | 'done'

export type View = { kind: 'smart'; id: SmartView } | { kind: 'list'; id: string }
