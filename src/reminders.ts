import { useEffect, useRef } from 'react'
import { isTauri, tauri } from './platform'
import type { AppState, Task } from './types'

/**
 * Local reminders.
 *
 * Listo has no server, so there is no push service. Instead the open app (a tab,
 * or the installed PWA window) checks every few seconds which reminders are due
 * and shows a system notification through the service worker. Notification
 * buttons are routed back to the app (see sw.ts).
 */

export const DEFAULT_TIME = '09:00'
export const SNOOZE_MINUTES = 10
/** Missed reminders older than this are skipped instead of firing late. */
const LATE_WINDOW_MS = 6 * 60 * 60 * 1000
const FIRED_KEY = 'listo:fired'
const SNOOZE_KEY = 'listo:snooze'

export const REMIND_OPTIONS = [0, 5, 15, 30, 60, 120, 1440] as const

/** Epoch ms when the task is due (local time), or null. */
export function dueAt(task: Pick<Task, 'due' | 'time'>): number | null {
  if (!task.due) return null
  const [y, m, d] = task.due.split('-').map(Number)
  const [hh, mm] = (task.time ?? DEFAULT_TIME).split(':').map(Number)
  return new Date(y, m - 1, d, hh, mm).getTime()
}

/** Epoch ms when the reminder should fire, or null if the task has no reminder. */
export function reminderAt(task: Pick<Task, 'due' | 'time' | 'remind'>): number | null {
  const at = dueAt(task)
  if (at === null || task.remind === undefined) return null
  return at - task.remind * 60_000
}

const key = (t: Task) => `${t.id}@${t.due}T${t.time ?? ''}-${t.remind}`

function readMap(k: string): Record<string, number> {
  try {
    return JSON.parse(localStorage.getItem(k) ?? '{}')
  } catch {
    return {}
  }
}

function writeMap(k: string, map: Record<string, number>) {
  try {
    localStorage.setItem(k, JSON.stringify(map))
  } catch {
    /* ignore */
  }
}

/** Pure: which tasks should notify now. Exported for tests. */
export function dueReminders(
  tasks: Task[],
  now: number,
  fired: Record<string, number>,
  snoozed: Record<string, number>,
): Task[] {
  return tasks.filter((t) => {
    if (t.done) return false
    const at = reminderAt(t)
    if (at === null) return false
    const snoozeUntil = snoozed[t.id]
    const effective = snoozeUntil ? Math.max(at, snoozeUntil) : at
    if (effective > now || now - effective > LATE_WINDOW_MS) return false
    return !fired[key(t)]
  })
}

export const notificationsSupported = () => isTauri() || (typeof window !== 'undefined' && 'Notification' in window)

/** Current permission, also for the desktop app (where it is resolved asynchronously). */
export async function notificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  const native = tauri()?.notification
  if (native) return (await native.isPermissionGranted()) ? 'granted' : 'default'
  return 'Notification' in window ? Notification.permission : 'unsupported'
}

export async function requestNotificationPermission(): Promise<boolean> {
  const native = tauri()?.notification
  if (native) return (await native.isPermissionGranted()) || (await native.requestPermission()) === 'granted'
  if (!notificationsSupported()) return false
  if (Notification.permission === 'granted') return true
  if (Notification.permission === 'denied') return false
  return (await Notification.requestPermission()) === 'granted'
}

export function snoozeTask(task: Task, minutes = SNOOZE_MINUTES) {
  const fired = readMap(FIRED_KEY)
  delete fired[key(task)]
  writeMap(FIRED_KEY, fired)
  const snoozed = readMap(SNOOZE_KEY)
  snoozed[task.id] = Date.now() + minutes * 60_000
  writeMap(SNOOZE_KEY, snoozed)
}

interface Labels {
  done: string
  snooze: string
  body: (t: Task) => string
}

async function show(task: Task, labels: Labels) {
  const native = tauri()?.notification
  if (native) return native.sendNotification({ title: task.title, body: labels.body(task) })
  const icon = `${import.meta.env.BASE_URL}pwa-192x192.png`
  const options: NotificationOptions & { actions?: { action: string; title: string }[] } = {
    body: labels.body(task),
    tag: task.id,
    icon,
    badge: `${import.meta.env.BASE_URL}pwa-64x64.png`,
    data: { taskId: task.id },
    actions: [
      { action: 'done', title: labels.done },
      { action: 'snooze', title: labels.snooze },
    ],
  }
  const reg = 'serviceWorker' in navigator ? await navigator.serviceWorker.getRegistration() : undefined
  if (reg) return reg.showNotification(task.title, options)
  // Without a service worker only plain notifications are allowed (no buttons).
  const { actions: _actions, ...plain } = options
  void _actions
  const n = new Notification(task.title, plain)
  n.onclick = () => {
    window.focus()
    n.close()
  }
}

export type NotificationAction = 'open' | 'done' | 'snooze'

/** Runs the reminder loop and routes notification button presses to `onAction`. */
export function useReminders(
  state: AppState,
  labels: Labels,
  onAction: (action: NotificationAction, taskId: string) => void,
) {
  const stateRef = useRef(state)
  const labelsRef = useRef(labels)
  const actionRef = useRef(onAction)
  stateRef.current = state
  labelsRef.current = labels
  actionRef.current = onAction

  const enabled = state.settings.notifications

  useEffect(() => {
    if (!enabled || !notificationsSupported()) return
    let granted = false
    notificationPermission().then((p) => (granted = p === 'granted'))
    const tick = () => {
      if (!granted && !('Notification' in window && Notification.permission === 'granted')) return
      const tasks = stateRef.current.lists.flatMap((l) => l.tasks)
      const fired = readMap(FIRED_KEY)
      const snoozed = readMap(SNOOZE_KEY)
      const now = Date.now()
      const due = dueReminders(tasks, now, fired, snoozed)
      if (!due.length) return
      for (const t of due) {
        fired[key(t)] = now
        delete snoozed[t.id]
        show(t, labelsRef.current).catch(() => {})
      }
      // keep the maps small
      for (const [k, v] of Object.entries(fired)) if (now - v > 30 * 86_400_000) delete fired[k]
      writeMap(FIRED_KEY, fired)
      writeMap(SNOOZE_KEY, snoozed)
    }
    tick()
    const id = setInterval(tick, 15_000)
    const onVisible = () => document.visibilityState === 'visible' && tick()
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [enabled])

  // Button presses from the service worker, or from the URL when the app was closed.
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.data?.type === 'listo-notification') actionRef.current(e.data.action, e.data.taskId)
    }
    navigator.serviceWorker?.addEventListener('message', onMessage)
    const params = new URLSearchParams(window.location.search)
    const action = params.get('notif') as NotificationAction | null
    const taskId = params.get('task')
    if (action && taskId) {
      history.replaceState(null, '', window.location.pathname + window.location.hash)
      // let the first render settle
      setTimeout(() => actionRef.current(action, taskId))
    }
    return () => navigator.serviceWorker?.removeEventListener('message', onMessage)
  }, [])
}
