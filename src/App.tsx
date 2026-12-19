import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { CalendarView } from './components/CalendarView'
import { CommandPalette, type PaletteAction } from './components/CommandPalette'
import { ImportDialog } from './components/ImportDialog'
import {
  IconBell, IconCalendar, IconCheckCircle, IconChevron, IconClock, IconFlag, IconGrid, IconInbox, IconMenu, IconMoon,
  IconMore, IconPlus, IconRepeat, IconSearch, IconSettings, IconShare, IconSort, IconSun, IconTrash, IconX,
} from './components/Icons'
import { StatsCard } from './components/StatsCard'
import { requestNotificationPermission, snoozeTask, useReminders, type NotificationAction } from './reminders'
import { SettingsDialog } from './components/SettingsDialog'
import { ShareDialog } from './components/ShareDialog'
import { Sidebar } from './components/Sidebar'
import { TaskDetail } from './components/TaskDetail'
import { TaskItem } from './components/TaskItem'
import { confetti } from './confetti'
import { I18n } from './ctx'
import { dueInfo } from './dates'
import { dictionaries } from './i18n'
import { downloadICS } from './ics'
import { parseQuickAdd } from './parse'
import { readShareFromHash, unpackList } from './share'
import { ACCENTS, LIST_EMOJIS, isValidState, mapList, mapTask, moveTask, newList, newTask, removeTask, toggleInState, useAppState } from './store'
import type { Settings, SmartView, SortMode, Task, TodoList, View } from './types'
import { addDays, cx, today, uid } from './util'

interface Toast { id: number; msg: string; undo?: boolean }
interface Row { task: Task; list: TodoList }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type InstallEvent = any

const PRIO_ORDER = (r: Row) => -r.task.priority
const sorters: Record<SortMode, ((a: Row, b: Row) => number) | null> = {
  manual: null,
  due: (a, b) => (a.task.due ?? '9999').localeCompare(b.task.due ?? '9999') || PRIO_ORDER(a) - PRIO_ORDER(b),
  priority: (a, b) => PRIO_ORDER(a) - PRIO_ORDER(b) || (a.task.due ?? '9999').localeCompare(b.task.due ?? '9999'),
  alpha: (a, b) => a.task.title.localeCompare(b.task.title),
}

const isTyping = (el: EventTarget | null) =>
  el instanceof HTMLElement && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable)

export default function App() {
  const { state, update, undo } = useAppState()
  const { settings, lists } = state
  const t = dictionaries[settings.lang]
  const d = today()

  const [view, setView] = useState<View>(() => (lists[0] ? { kind: 'list', id: lists[0].id } : { kind: 'smart', id: 'all' }))
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const [draft, setDraft] = useState('')
  const [drawer, setDrawer] = useState(false)
  const [dialog, setDialog] = useState<null | 'share' | 'settings'>(null)
  const [incoming, setIncoming] = useState<{ list: TodoList | null } | null>(null)
  const [toast, setToast] = useState<Toast | null>(null)
  const [menu, setMenu] = useState<null | 'list' | 'sort' | 'emoji'>(null)
  const [doneOpen, setDoneOpen] = useState(true)
  const [installEvt, setInstallEvt] = useState<InstallEvent>(null)
  const [renaming, setRenaming] = useState(false)
  const [palette, setPalette] = useState(false)
  const [calDate, setCalDate] = useState(d)
  const [calMonth, setCalMonth] = useState(d.slice(0, 7))

  const addRef = useRef<HTMLInputElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const dragId = useRef<string | null>(null)

  // ---- theme & accent ----------------------------------------------------
  useEffect(() => {
    const root = document.documentElement
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const apply = () => {
      const dark = settings.theme === 'dark' || (settings.theme === 'system' && mq.matches)
      root.dataset.theme = dark ? 'dark' : 'light'
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0f0f17' : '#f6f5fb')
    }
    apply()
    root.style.setProperty('--accent', settings.accent)
    root.lang = settings.lang
    mq.addEventListener('change', apply)
    return () => mq.removeEventListener('change', apply)
  }, [settings.theme, settings.accent, settings.lang])

  // ---- incoming share links -------------------------------------------------
  useEffect(() => {
    const check = () => {
      const payload = readShareFromHash(window.location.hash)
      if (payload === null) return
      setIncoming({ list: unpackList(payload) })
      history.replaceState(null, '', window.location.pathname + window.location.search)
    }
    check()
    window.addEventListener('hashchange', check)
    return () => window.removeEventListener('hashchange', check)
  }, [])

  // ---- PWA install prompt ---------------------------------------------------
  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault()
      setInstallEvt(e)
    }
    window.addEventListener('beforeinstallprompt', onPrompt)
    return () => window.removeEventListener('beforeinstallprompt', onPrompt)
  }, [])

  // ---- toast ----------------------------------------------------------------
  const showToast = useCallback((msg: string, withUndo = false) => setToast({ id: Date.now(), msg, undo: withUndo }), [])
  useEffect(() => {
    if (!toast) return
    const id = setTimeout(() => setToast(null), 5000)
    return () => clearTimeout(id)
  }, [toast])

  // ---- derived data ---------------------------------------------------------
  const rows: Row[] = useMemo(() => lists.flatMap((list) => list.tasks.map((task) => ({ task, list }))), [lists])

  const counts = useMemo(() => {
    const c: Record<SmartView, number> = { today: 0, upcoming: 0, calendar: 0, all: 0, done: 0 }
    for (const { task } of rows) {
      if (task.done) c.done++
      else {
        c.all++
        if (task.due && task.due <= d) c.today++
        if (task.due && task.due > d) c.upcoming++
      }
    }
    return c
  }, [rows, d])

  const currentList = view.kind === 'list' ? lists.find((l) => l.id === view.id) : undefined
  useEffect(() => {
    if (view.kind === 'list' && !currentList) setView({ kind: 'smart', id: 'all' })
  }, [view, currentList])

  const isToday = (ts?: number) => !!ts && new Date(ts).toDateString() === new Date().toDateString()

  const { active, completed } = useMemo(() => {
    let base: Row[]
    if (view.kind === 'list') base = currentList ? currentList.tasks.map((task) => ({ task, list: currentList })) : []
    else if (view.id === 'today') base = rows.filter((r) => r.task.due && r.task.due <= d && (!r.task.done || isToday(r.task.completedAt)))
    else if (view.id === 'upcoming') base = rows.filter((r) => r.task.due && r.task.due > d)
    else if (view.id === 'calendar') base = rows.filter((r) => r.task.due === calDate)
    else base = rows

    const q = query.trim().toLowerCase()
    if (q) base = base.filter((r) => r.task.title.toLowerCase().includes(q) || r.task.notes.toLowerCase().includes(q) || r.task.tags.some((x) => x.includes(q.replace(/^#/, ''))))

    const byTime = (a: Row, b: Row) => (a.task.due ?? '').localeCompare(b.task.due ?? '') || (a.task.time ?? '99').localeCompare(b.task.time ?? '99')
    const sorter =
      view.kind === 'smart' && (view.id === 'upcoming' || view.id === 'calendar' || view.id === 'today') && settings.sort === 'manual'
        ? byTime
        : sorters[settings.sort]
    const act = base.filter((r) => !r.task.done)
    if (sorter) act.sort(sorter)
    const comp = base.filter((r) => r.task.done).sort((a, b) => (b.task.completedAt ?? 0) - (a.task.completedAt ?? 0))
    if (view.kind === 'smart' && view.id === 'done') return { active: [] as Row[], completed: comp }
    return { active: act, completed: comp }
  }, [view, currentList, rows, query, settings.sort, d, calDate])

  const selected = useMemo(() => rows.find((r) => r.task.id === selectedId), [rows, selectedId])

  // ---- actions --------------------------------------------------------------
  const setSettings = (patch: Partial<Settings>) => update((s) => ({ ...s, settings: { ...s.settings, ...patch } }))

  const selectView = (v: View) => {
    setView(v)
    setDrawer(false)
    setSelectedId(null)
    setMenu(null)
    setRenaming(false)
  }

  const onToggle = useCallback(
    (id: string, el: HTMLElement) => {
      const row = rows.find((r) => r.task.id === id)
      if (!row) return
      const completing = !row.task.done
      update((s) => toggleInState(s, id))
      if (completing) {
        navigator.vibrate?.(10)
        const rect = el.getBoundingClientRect()
        const remaining = row.list.tasks.filter((x) => !x.done && x.id !== id).length
        if (remaining === 0 && row.list.tasks.length > 1) confetti(rect.left + rect.width / 2, rect.top)
      }
    },
    [rows, update],
  )

  const onOpen = useCallback((id: string) => setSelectedId((cur) => (cur === id ? null : id)), [])

  const parsed = useMemo(() => parseQuickAdd(draft), [draft])

  const addTask = () => {
    if (!parsed.title) return
    let due = parsed.due
    let targetId: string
    if (view.kind === 'list') targetId = view.id
    else {
      targetId = lists[0]?.id
      if (!due && view.id === 'today') due = d
      if (!due && view.id === 'upcoming') due = addDays(d, 1)
      if (!due && view.id === 'calendar') due = calDate
    }
    if (!targetId) {
      const l = newList(t.untitledList)
      update((s) => ({ ...s, lists: [l, ...s.lists] }))
      targetId = l.id
    }
    const task = newTask(parsed.title, {
      due,
      priority: parsed.priority,
      tags: parsed.tags,
      time: parsed.time,
      repeat: parsed.repeat,
      remind: parsed.time && settings.notifications ? 0 : undefined,
    })
    update((s) => mapList(s, targetId, (l) => ({ ...l, tasks: settings.sort === 'manual' ? [task, ...l.tasks] : [...l.tasks, task] })))
    setDraft('')
  }

  const deleteTask = (id: string) => {
    update((s) => removeTask(s, id), true)
    setSelectedId(null)
    showToast(t.taskDeleted, true)
  }

  const createList = () => {
    const l = newList(t.newList, {
      emoji: LIST_EMOJIS[Math.floor(Math.random() * LIST_EMOJIS.length)],
      color: ACCENTS[lists.length % ACCENTS.length],
    })
    update((s) => ({ ...s, lists: [...s.lists, l] }))
    selectView({ kind: 'list', id: l.id })
    setRenaming(true)
  }

  const deleteList = (id: string) => {
    if (!confirm(t.deleteListConfirm)) return
    update((s) => ({ ...s, lists: s.lists.filter((l) => l.id !== id) }), true)
    selectView({ kind: 'smart', id: 'all' })
    showToast(t.listDeleted, true)
  }

  const importBackup = async (file: File) => {
    try {
      const data = JSON.parse(await file.text())
      if (!isValidState(data)) throw new Error('invalid')
      update(() => ({ ...data, settings: { ...settings, ...data.settings } }), true)
      setDialog(null)
      selectView(data.lists[0] ? { kind: 'list', id: data.lists[0].id } : { kind: 'smart', id: 'all' })
      showToast(t.importDone, true)
    } catch {
      showToast(t.importFailed)
    }
  }

  const importLink = (link: string) => {
    const payload = readShareFromHash(link.slice(link.indexOf('#')))
    if (payload === null) return
    setDialog(null)
    setIncoming({ list: unpackList(payload) })
  }

  const acceptIncoming = () => {
    const l = incoming?.list
    if (!l) return
    update((s) => ({ ...s, lists: [...s.lists, l] }))
    setIncoming(null)
    selectView({ kind: 'list', id: l.id })
    showToast(t.listImported)
  }

  const duplicateTask = (row: Row) => {
    const copy = {
      ...row.task,
      id: uid(),
      done: false,
      completedAt: undefined,
      createdAt: Date.now(),
      subtasks: row.task.subtasks.map((x) => ({ ...x, id: uid() })),
    }
    update((s) =>
      mapList(s, row.list.id, (l) => {
        const i = l.tasks.findIndex((x) => x.id === row.task.id)
        const tasks = [...l.tasks]
        tasks.splice(i + 1, 0, copy)
        return { ...l, tasks }
      }),
    )
    setSelectedId(copy.id)
  }

  const enableNotifications = async () => {
    const ok = await requestNotificationPermission()
    setSettings({ notifications: ok })
    if (!ok) setDialog('settings')
  }

  // ---- reminders & notification buttons -----------------------------------
  const onNotificationAction = useCallback(
    (action: NotificationAction, taskId: string) => {
      const row = rows.find((r) => r.task.id === taskId)
      if (!row) return
      if (action === 'done') {
        if (!row.task.done) update((s) => toggleInState(s, taskId))
        showToast(`${t.markedDone}: ${row.task.title}`)
      } else if (action === 'snooze') {
        snoozeTask(row.task)
        showToast(t.snoozed)
      } else {
        setView({ kind: 'list', id: row.list.id })
        setSelectedId(taskId)
      }
    },
    [rows, update, showToast, t],
  )
  useReminders(
    state,
    {
      done: t.notifDone,
      snooze: t.notifSnooze,
      body: (task) => {
        const list = lists.find((l) => l.tasks.some((x) => x.id === task.id))
        const due = task.due ? dueInfo(task.due, t, settings.lang, task.time).label : ''
        return [due, list && `${list.emoji} ${list.name}`].filter(Boolean).join(' · ')
      },
    },
    onNotificationAction,
  )

  // Badge on the installed app icon with the number of tasks for today.
  useEffect(() => {
    const nav = navigator as Navigator & { setAppBadge?: (n: number) => Promise<void>; clearAppBadge?: () => Promise<void> }
    if (counts.today > 0) nav.setAppBadge?.(counts.today).catch(() => {})
    else nav.clearAppBadge?.().catch(() => {})
  }, [counts.today])

  const install = async () => {
    if (!installEvt) return
    installEvt.prompt()
    await installEvt.userChoice
    setInstallEvt(null)
  }

  // ---- keyboard shortcuts ---------------------------------------------------
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPalette((p) => !p)
        return
      }
      if (e.key === 'Escape') {
        if (dialog || incoming || palette) return // handled by modal
        if (menu) return setMenu(null)
        if (selectedId) return setSelectedId(null)
        if (drawer) return setDrawer(false)
        if (searchOpen) {
          setQuery('')
          setSearchOpen(false)
        }
        return
      }
      if (isTyping(e.target) || e.metaKey || e.ctrlKey || e.altKey) return
      if (e.key === 'n' || e.key === 'N') {
        e.preventDefault()
        addRef.current?.focus()
      } else if (e.key === '/') {
        e.preventDefault()
        setSearchOpen(true)
        setTimeout(() => searchRef.current?.focus())
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [dialog, incoming, menu, selectedId, drawer, searchOpen, palette])

  // ---- drag & drop reordering (manual sort, list view) -----------------------
  const canDrag = view.kind === 'list' && settings.sort === 'manual' && !query
  const onDragStart = useCallback((id: string) => (dragId.current = id), [])
  const onDragOverItem = useCallback(
    (overId: string) => {
      const from = dragId.current
      if (!from || from === overId || view.kind !== 'list') return
      update((s) => {
        const l = s.lists.find((x) => x.id === view.id)
        const to = l?.tasks.findIndex((x) => x.id === overId) ?? -1
        return to < 0 ? s : moveTask(s, view.id, from, to)
      })
    },
    [update, view],
  )
  const onDragEnd = useCallback(() => (dragId.current = null), [])

  // ---- header info ----------------------------------------------------------
  const headerTitle =
    view.kind === 'list'
      ? currentList?.name ?? ''
      : { today: t.today, upcoming: t.upcoming, calendar: t.calendar, all: t.all, done: t.done }[view.id]
  const headerEmoji =
    view.kind === 'list' ? currentList?.emoji : { today: '☀️', upcoming: '🗓️', calendar: '📆', all: '📥', done: '✅' }[view.id]
  const headerColor = view.kind === 'list' ? currentList?.color ?? settings.accent : settings.accent
  const scope = view.kind === 'list' ? currentList?.tasks ?? [] : active.concat(completed).map((r) => r.task)
  const doneN = scope.filter((x) => x.done).length
  const pct = scope.length ? Math.round((doneN / scope.length) * 100) : 0
  const leftN = scope.length - doneN
  const dateLabel = new Date().toLocaleDateString(settings.lang === 'pl' ? 'pl-PL' : 'en-US', { weekday: 'long', day: 'numeric', month: 'long' })

  // group upcoming by date
  const groups: [string, Row[]][] = useMemo(() => {
    if (view.kind === 'smart' && view.id === 'today') {
      const overdue = active.filter((r) => r.task.due! < d)
      if (!overdue.length) return [['', active]]
      return [
        ['overdue', overdue],
        ['today', active.filter((r) => r.task.due! >= d)],
      ]
    }
    if (!(view.kind === 'smart' && view.id === 'upcoming')) return [['', active]]
    const m = new Map<string, Row[]>()
    for (const r of active) m.set(r.task.due!, [...(m.get(r.task.due!) ?? []), r])
    return [...m.entries()]
  }, [view, active])

  const isDark = document.documentElement.dataset.theme === 'dark'
  const paletteActions: PaletteAction[] = [
    { id: 'new-task', label: t.addShort, icon: <IconPlus width={16} height={16} />, hint: 'N', run: () => setTimeout(() => addRef.current?.focus()) },
    { id: 'new-list', label: t.newList, icon: <IconPlus width={16} height={16} />, run: createList },
    { id: 'today', label: t.today, icon: <IconSun width={16} height={16} />, run: () => selectView({ kind: 'smart', id: 'today' }) },
    { id: 'upcoming', label: t.upcoming, icon: <IconCalendar width={16} height={16} />, run: () => selectView({ kind: 'smart', id: 'upcoming' }) },
    { id: 'calendar', label: t.calendar, icon: <IconGrid width={16} height={16} />, run: () => selectView({ kind: 'smart', id: 'calendar' }) },
    { id: 'all', label: t.all, icon: <IconInbox width={16} height={16} />, run: () => selectView({ kind: 'smart', id: 'all' }) },
    { id: 'done', label: `${t.done} · ${t.stats}`, icon: <IconCheckCircle width={16} height={16} />, run: () => selectView({ kind: 'smart', id: 'done' }) },
    ...(currentList ? [{ id: 'share', label: `${t.share}: ${currentList.name}`, icon: <IconShare width={16} height={16} />, run: () => setDialog('share') }] : []),
    { id: 'theme', label: t.toggleTheme, icon: isDark ? <IconSun width={16} height={16} /> : <IconMoon width={16} height={16} />, run: () => setSettings({ theme: isDark ? 'light' : 'dark' }) },
    ...(!settings.notifications ? [{ id: 'notif', label: t.enableNotifications, icon: <IconBell width={16} height={16} />, run: enableNotifications }] : []),
    { id: 'lang', label: settings.lang === 'pl' ? 'Switch to English' : 'Przełącz na polski', icon: '🌐', run: () => setSettings({ lang: settings.lang === 'pl' ? 'en' : 'pl' }) },
    { id: 'settings', label: t.settings, icon: <IconSettings width={16} height={16} />, run: () => setDialog('settings') },
  ]

  const showListChip = view.kind === 'smart'
  const showCompletedSection = settings.showCompleted || (view.kind === 'smart' && view.id === 'done')

  const renderRow = (r: Row) => (
    <TaskItem
      key={r.task.id}
      task={r.task}
      list={showListChip ? r.list : undefined}
      selected={r.task.id === selectedId}
      draggable={canDrag && !r.task.done}
      onToggle={onToggle}
      onOpen={onOpen}
      onDelete={deleteTask}
      onDragStart={onDragStart}
      onDragOverItem={onDragOverItem}
      onDragEnd={onDragEnd}
    />
  )

  return (
    <I18n.Provider value={{ t, lang: settings.lang }}>
      <div className={cx('app', selected && 'has-detail', drawer && 'drawer-open')} style={{ ['--list-color' as string]: headerColor }}>
        <div className="drawer-scrim" onClick={() => setDrawer(false)} />
        <Sidebar
          lists={lists}
          view={view}
          counts={counts}
          onSelect={selectView}
          onNewList={createList}
          onSettings={() => {
            setDialog('settings')
            setDrawer(false)
          }}
          onPalette={() => {
            setPalette(true)
            setDrawer(false)
          }}
          installable={!!installEvt}
          onInstall={install}
        />

        <main className="main">
          <header className="main-head">
            <button className="icon-btn only-mobile" onClick={() => setDrawer(true)} aria-label="Menu">
              <IconMenu />
            </button>

            <div className="title-block">
              <div className="title-row">
                {view.kind === 'list' ? (
                  <button className="title-emoji" onClick={() => setMenu(menu === 'emoji' ? null : 'emoji')} aria-label="Emoji">
                    {headerEmoji}
                  </button>
                ) : (
                  <span className="title-emoji">{headerEmoji}</span>
                )}
                {view.kind === 'list' && renaming ? (
                  <input
                    className="title-input"
                    autoFocus
                    defaultValue={currentList?.name}
                    onFocus={(e) => e.currentTarget.select()}
                    onBlur={(e) => {
                      const name = e.currentTarget.value.trim() || t.untitledList
                      update((s) => mapList(s, view.id, (l) => ({ ...l, name })))
                      setRenaming(false)
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') e.currentTarget.blur()
                      if (e.key === 'Escape') setRenaming(false)
                    }}
                  />
                ) : (
                  <h1 className="title" onDoubleClick={() => view.kind === 'list' && setRenaming(true)}>
                    {headerTitle}
                  </h1>
                )}
              </div>
              <div className="subtitle">
                {view.kind === 'smart' && view.id === 'calendar' ? (
                  <span className="capitalize">
                    {new Date(calDate + 'T00:00').toLocaleDateString(settings.lang === 'pl' ? 'pl-PL' : 'en-US', { weekday: 'long', day: 'numeric', month: 'long' })}
                    {scope.length > 0 ? ' · ' : ''}
                  </span>
                ) : null}
                {view.kind === 'smart' && view.id === 'today' ? <span className="capitalize">{dateLabel}</span> : null}
                {view.kind === 'smart' && view.id === 'today' && scope.length > 0 ? ' · ' : null}
                {scope.length > 0 && <span>{leftN > 0 ? t.tasksLeft(leftN) : t.allDoneTitle}</span>}
              </div>
            </div>

            <div className="head-actions">
              <button
                className={cx('icon-btn search-btn', searchOpen && 'is-on')}
                onClick={() => {
                  setSearchOpen(!searchOpen)
                  if (searchOpen) setQuery('')
                  else setTimeout(() => searchRef.current?.focus())
                }}
                aria-label={t.search}
                title={`${t.search} (/)`}
              >
                <IconSearch />
              </button>
              <div className="menu-anchor">
                <button className="icon-btn" onClick={() => setMenu(menu === 'sort' ? null : 'sort')} aria-label={t.sort} title={t.sort}>
                  <IconSort />
                </button>
                {menu === 'sort' && (
                  <div className="menu" onMouseLeave={() => setMenu(null)}>
                    {([['manual', t.sortManual], ['due', t.sortDue], ['priority', t.sortPriority], ['alpha', t.sortAlpha]] as [SortMode, string][]).map(([m, label]) => (
                      <button key={m} className={cx('menu-item', settings.sort === m && 'is-on')} onClick={() => { setSettings({ sort: m }); setMenu(null) }}>
                        {label}
                      </button>
                    ))}
                    <div className="menu-sep" />
                    <label className="menu-item menu-check">
                      <input type="checkbox" checked={settings.showCompleted} onChange={(e) => setSettings({ showCompleted: e.target.checked })} />
                      {t.showCompleted}
                    </label>
                  </div>
                )}
              </div>
              {view.kind === 'list' && currentList && (
                <>
                  <button className="btn btn-primary btn-share" onClick={() => setDialog('share')}>
                    <IconShare width={16} height={16} /> <span className="hide-sm">{t.share}</span>
                  </button>
                  <div className="menu-anchor">
                    <button className="icon-btn" onClick={() => setMenu(menu === 'list' ? null : 'list')} aria-label="More">
                      <IconMore />
                    </button>
                    {menu === 'list' && (
                      <div className="menu" onMouseLeave={() => setMenu(null)}>
                        <button className="menu-item" onClick={() => { setRenaming(true); setMenu(null) }}>✏️ {t.rename}</button>
                        <div className="menu-swatches">
                          {ACCENTS.map((c) => (
                            <button
                              key={c}
                              className={cx('swatch swatch-sm', currentList.color === c && 'is-on')}
                              style={{ background: c }}
                              aria-label={c}
                              onClick={() => update((s) => mapList(s, currentList.id, (l) => ({ ...l, color: c })))}
                            />
                          ))}
                        </div>
                        <button
                          className="menu-item"
                          disabled={!currentList.tasks.some((x) => x.done)}
                          onClick={() => {
                            update((s) => mapList(s, currentList.id, (l) => ({ ...l, tasks: l.tasks.filter((x) => !x.done) })), true)
                            setMenu(null)
                            showToast(t.clearCompleted, true)
                          }}
                        >
                          🧹 {t.clearCompleted}
                        </button>
                        <button
                          className="menu-item"
                          onClick={() => {
                            downloadICS([currentList], `${currentList.name.replace(/[^\p{L}\p{N}]+/gu, '-').toLowerCase() || 'listo'}.ics`)
                            setMenu(null)
                          }}
                        >
                          📅 {t.exportIcs}
                        </button>
                        <div className="menu-sep" />
                        <button className="menu-item danger" onClick={() => { setMenu(null); deleteList(currentList.id) }}>
                          <IconTrash width={16} height={16} /> {t.deleteList}
                        </button>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>

            {menu === 'emoji' && currentList && (
              <div className="menu emoji-menu" onMouseLeave={() => setMenu(null)}>
                {LIST_EMOJIS.map((em) => (
                  <button
                    key={em}
                    className="emoji-btn"
                    onClick={() => {
                      update((s) => mapList(s, currentList.id, (l) => ({ ...l, emoji: em })))
                      setMenu(null)
                    }}
                  >
                    {em}
                  </button>
                ))}
              </div>
            )}
          </header>

          <div className="progress" aria-hidden={scope.length === 0}>
            <div className="progress-bar" style={{ width: `${pct}%` }} />
          </div>

          {searchOpen && (
            <div className="search">
              <IconSearch width={16} height={16} />
              <input ref={searchRef} placeholder={t.search} value={query} onChange={(e) => setQuery(e.target.value)} />
              {query && (
                <button className="icon-btn icon-btn-sm" onClick={() => setQuery('')} aria-label={t.close}>
                  <IconX width={14} height={14} />
                </button>
              )}
            </div>
          )}

          {view.kind === 'smart' && view.id === 'calendar' && (
            <CalendarView rows={rows} month={calMonth} selected={calDate} onMonth={setCalMonth} onSelect={setCalDate} />
          )}

          {!(view.kind === 'smart' && view.id === 'done') && (
            <form
              className="add"
              onSubmit={(e) => {
                e.preventDefault()
                addTask()
              }}
            >
              <span className="add-icon"><IconPlus /></span>
              <input
                ref={addRef}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder={window.innerWidth < 640 ? t.addShort : t.addPlaceholder}
                aria-label={t.addShort}
                enterKeyHint="done"
              />
              {draft && (parsed.due || parsed.priority > 0 || parsed.tags.length > 0) && (
                <span className="add-preview">
                  {parsed.due && (
                    <span className={cx('chip', `due-${dueInfo(parsed.due, t, settings.lang, parsed.time).tone}`)}>
                      {parsed.time ? <IconClock width={12} height={12} /> : <IconCalendar width={12} height={12} />}{' '}
                      {dueInfo(parsed.due, t, settings.lang, parsed.time).label}
                    </span>
                  )}
                  {parsed.repeat && (
                    <span className="chip chip-tag">
                      <IconRepeat width={12} height={12} /> {t[parsed.repeat]}
                    </span>
                  )}
                  {parsed.priority > 0 && (
                    <span className={cx('chip', `chip-prio-${parsed.priority}`)}>
                      <IconFlag width={12} height={12} /> {'!'.repeat(parsed.priority)}
                    </span>
                  )}
                  {parsed.tags.map((x) => <span key={x} className="chip chip-tag">#{x}</span>)}
                </span>
              )}
              <button className="add-btn" type="submit" disabled={!parsed.title} aria-label={t.addShort}>
                <IconPlus width={18} height={18} />
              </button>
            </form>
          )}

          <div className="scroll">
            {view.kind === 'smart' && view.id === 'done' && !query && <StatsCard tasks={rows.map((r) => r.task)} />}
            {active.length === 0 && completed.length === 0 ? (
              view.kind === 'smart' && view.id === 'calendar' ? (
                <p className="muted cal-empty">{t.nothingThisDay}</p>
              ) : (
                <div className="empty">
                  <div className="empty-art">{query ? '🔍' : view.kind === 'smart' && view.id === 'today' ? '🌤️' : '📝'}</div>
                  <h3>{query ? t.emptySearch : t.noTasksTitle}</h3>
                  {!query && <p className="muted">{t.noTasksBody}</p>}
                </div>
              )
            ) : active.length === 0 && !(view.kind === 'smart' && view.id === 'done') ? (
              <div className="empty empty-done">
                <div className="empty-art">🎉</div>
                <h3>{t.allDoneTitle}</h3>
                <p className="muted">{t.allDoneBody}</p>
              </div>
            ) : null}

            {groups.map(([date, items]) => (
              <section key={date || 'main'} className="group">
                {(date === 'overdue' || date === 'today') && (
                  <h4 className={cx('group-title', date === 'overdue' && 'is-overdue')}>{date === 'overdue' ? t.overdue : t.today}</h4>
                )}
                {date && date !== 'overdue' && date !== 'today' && (
                  <h4 className="group-title">
                    {dueInfo(date, t, settings.lang).label}
                    <span className="muted"> · {new Date(date + 'T00:00').toLocaleDateString(settings.lang === 'pl' ? 'pl-PL' : 'en-US', { day: 'numeric', month: 'short' })}</span>
                  </h4>
                )}
                <ul className="tasks">{items.map(renderRow)}</ul>
              </section>
            ))}

            {showCompletedSection && completed.length > 0 && (
              <section className="group">
                {!(view.kind === 'smart' && view.id === 'done') && (
                  <button className="group-toggle" onClick={() => setDoneOpen(!doneOpen)}>
                    <IconChevron width={16} height={16} className={cx('chev', doneOpen && 'open')} />
                    {t.completedCount} <span className="nav-count">{completed.length}</span>
                  </button>
                )}
                {(doneOpen || (view.kind === 'smart' && view.id === 'done')) && <ul className="tasks">{completed.map(renderRow)}</ul>}
              </section>
            )}
          </div>
        </main>

        {selected && (
          <>
            <div className="detail-scrim" onClick={() => setSelectedId(null)} />
            <TaskDetail
              key={selected.task.id}
              task={selected.task}
              lists={lists}
              listId={selected.list.id}
              onChange={(fn) => update((s) => mapTask(s, selected.task.id, fn))}
              onMove={(toId) =>
                update((s) => {
                  const removed = removeTask(s, selected.task.id)
                  return mapList(removed, toId, (l) => ({ ...l, tasks: [selected.task, ...l.tasks] }))
                })
              }
              onDelete={() => deleteTask(selected.task.id)}
              onDuplicate={() => duplicateTask(selected)}
              onClose={() => setSelectedId(null)}
              notificationsOn={settings.notifications}
              onEnableNotifications={enableNotifications}
            />
          </>
        )}

        {toast && (
          <div className="toast" key={toast.id} role="status">
            <span>{toast.msg}</span>
            {toast.undo && (
              <button className="toast-btn" onClick={() => { undo(); setToast(null) }}>
                {t.undo}
              </button>
            )}
          </div>
        )}

        {dialog === 'share' && currentList && <ShareDialog list={currentList} onClose={() => setDialog(null)} />}
        {dialog === 'settings' && (
          <SettingsDialog state={state} onSettings={setSettings} onImport={importBackup} onImportLink={importLink} onClose={() => setDialog(null)} />
        )}
        {palette && (
          <CommandPalette
            actions={paletteActions}
            lists={lists}
            rows={rows}
            onImportLink={importLink}
            onList={(id) => selectView({ kind: 'list', id })}
            onTask={(listId, taskId) => {
              selectView({ kind: 'list', id: listId })
              setSelectedId(taskId)
            }}
            onClose={() => setPalette(false)}
          />
        )}
        {incoming && <ImportDialog list={incoming.list} onAdd={acceptIncoming} onClose={() => setIncoming(null)} />}
      </div>
    </I18n.Provider>
  )
}
