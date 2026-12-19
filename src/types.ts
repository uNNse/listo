export type Priority = 0 | 1 | 2 | 3 // none, low, medium, high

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
}

export interface AppState {
  version: 1
  lists: TodoList[]
  settings: Settings
}

export type SmartView = 'today' | 'upcoming' | 'all' | 'done'

export type View = { kind: 'smart'; id: SmartView } | { kind: 'list'; id: string }
