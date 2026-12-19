import type { ReactNode } from 'react'
import { useI18n } from '../ctx'
import type { SmartView, TodoList, View } from '../types'
import { cx } from '../util'
import { IconCalendar, IconCheckCircle, IconGrid, IconInbox, IconSearch, IconPlus, IconSettings, IconSun } from './Icons'

interface Props {
  lists: TodoList[]
  view: View
  counts: Record<SmartView, number>
  onSelect: (v: View) => void
  onNewList: () => void
  onSettings: () => void
  onPalette: () => void
  installable: boolean
  onInstall: () => void
}

export function Sidebar({ lists, view, counts, onSelect, onNewList, onSettings, onPalette, installable, onInstall }: Props) {
  const { t } = useI18n()
  const smart: [SmartView, string, ReactNode][] = [
    ['today', t.today, <IconSun key="i" />],
    ['upcoming', t.upcoming, <IconCalendar key="i" />],
    ['calendar', t.calendar, <IconGrid key="i" />],
    ['all', t.all, <IconInbox key="i" />],
    ['done', t.done, <IconCheckCircle key="i" />],
  ]

  return (
    <nav className="sidebar">
      <div className="brand">
        <img src={`${import.meta.env.BASE_URL}logo.svg`} alt="" width={30} height={30} />
        <span className="brand-name">Listo</span>
        <span className="badge-wip" title={t.wip}>WIP</span>
      </div>

      <ul className="nav-group">
        {smart.map(([id, label, icon]) => (
          <li key={id}>
            <button
              className={cx('nav-item', view.kind === 'smart' && view.id === id && 'is-active', `smart-${id}`)}
              onClick={() => onSelect({ kind: 'smart', id })}
            >
              <span className="nav-icon">{icon}</span>
              <span className="nav-label">{label}</span>
              {counts[id] > 0 && id !== 'done' && id !== 'calendar' && <span className="nav-count">{counts[id]}</span>}
            </button>
          </li>
        ))}
      </ul>

      <div className="nav-heading">{t.lists}</div>
      <ul className="nav-group nav-lists">
        {lists.map((l) => {
          const total = l.tasks.length
          const done = l.tasks.filter((x) => x.done).length
          const left = total - done
          const pct = total ? done / total : 0
          return (
            <li key={l.id}>
              <button
                className={cx('nav-item', view.kind === 'list' && view.id === l.id && 'is-active')}
                onClick={() => onSelect({ kind: 'list', id: l.id })}
                style={{ ['--list-color' as string]: l.color }}
              >
                <span className="nav-emoji">{l.emoji}</span>
                <span className="nav-label">{l.name || t.untitledList}</span>
                <span className="ring" style={{ ['--p' as string]: pct }} title={`${done}/${total}`}>
                  {left > 0 ? left : total > 0 ? '✓' : ''}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
      <button className="nav-item nav-new" onClick={onNewList}>
        <span className="nav-icon"><IconPlus /></span>
        <span className="nav-label">{t.newList}</span>
      </button>

      <div className="sidebar-foot">
        {installable && (
          <button className="btn btn-soft btn-block" onClick={onInstall}>
            ⬇ {t.install}
          </button>
        )}
        <button className="nav-item" onClick={onPalette}>
          <span className="nav-icon"><IconSearch /></span>
          <span className="nav-label">{t.search}</span>
          <kbd className="kbd hide-touch">Ctrl K</kbd>
        </button>
        <button className="nav-item" onClick={onSettings}>
          <span className="nav-icon"><IconSettings /></span>
          <span className="nav-label">{t.settings}</span>
        </button>
      </div>
    </nav>
  )
}
