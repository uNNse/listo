import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useI18n } from '../ctx'
import type { Task, TodoList } from '../types'
import { cx } from '../util'
import { IconSearch } from './Icons'

export interface PaletteAction {
  id: string
  label: string
  icon: ReactNode
  hint?: string
  run: () => void
}

interface Props {
  actions: PaletteAction[]
  lists: TodoList[]
  rows: { task: Task; list: TodoList }[]
  onList: (id: string) => void
  onImportLink: (link: string) => void
  onTask: (listId: string, taskId: string) => void
  onClose: () => void
}

type Item = { key: string; group: string; label: string; icon: ReactNode; hint?: string; done?: boolean; run: () => void }

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')

export function CommandPalette({ actions, lists, rows, onList, onImportLink, onTask, onClose }: Props) {
  const { t } = useI18n()
  const [q, setQ] = useState('')
  const [active, setActive] = useState(0)
  const listRef = useRef<HTMLDivElement>(null)

  const items: Item[] = useMemo(() => {
    const nq = norm(q.trim())
    const match = (s: string) => !nq || norm(s).includes(nq)
    const out: Item[] = []
    if (q.includes('#share=')) {
      out.push({ key: 'import', group: t.paletteActions, label: t.importLink, icon: '🔗', run: () => onImportLink(q.trim()) })
      return out
    }
    for (const a of actions) if (match(a.label)) out.push({ key: `a:${a.id}`, group: t.paletteActions, ...a })
    for (const l of lists)
      if (match(l.name)) out.push({ key: `l:${l.id}`, group: t.paletteLists, label: l.name, icon: l.emoji, run: () => onList(l.id) })
    if (nq) {
      const tasks = rows.filter((r) => match(r.task.title) || r.task.tags.some((x) => match(x)))
        .sort((a, b) => Number(a.task.done) - Number(b.task.done))
        .slice(0, 30)
      for (const r of tasks)
        out.push({
          key: `t:${r.task.id}`,
          group: t.paletteTasks,
          label: r.task.title,
          icon: r.task.done ? '☑' : '☐',
          hint: `${r.list.emoji} ${r.list.name}`,
          done: r.task.done,
          run: () => onTask(r.list.id, r.task.id),
        })
    }
    return out
  }, [q, actions, lists, rows, onList, onTask, onImportLink, t])

  useEffect(() => setActive(0), [q])
  useEffect(() => {
    listRef.current?.querySelector('.is-active')?.scrollIntoView({ block: 'nearest' })
  }, [active])

  const run = (i: Item) => {
    onClose()
    i.run()
  }

  let lastGroup = ''
  return (
    <div className="overlay overlay-top" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="palette" role="dialog" aria-modal="true" aria-label={t.palette}>
        <div className="palette-input">
          <IconSearch width={18} height={18} />
          <input
            autoFocus
            placeholder={t.palette}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault()
                setActive((a) => Math.min(a + 1, items.length - 1))
              } else if (e.key === 'ArrowUp') {
                e.preventDefault()
                setActive((a) => Math.max(a - 1, 0))
              } else if (e.key === 'Enter' && items[active]) {
                e.preventDefault()
                run(items[active])
              } else if (e.key === 'Escape') {
                e.preventDefault()
                onClose()
              }
            }}
          />
          <kbd>Esc</kbd>
        </div>
        <div className="palette-list" ref={listRef}>
          {items.length === 0 && <div className="palette-empty muted">{t.noResults}</div>}
          {items.map((it, i) => {
            const header = it.group !== lastGroup ? (lastGroup = it.group) : null
            return (
              <div key={it.key}>
                {header && <div className="palette-group">{header}</div>}
                <button
                  className={cx('palette-item', i === active && 'is-active', it.done && 'is-done')}
                  onMouseMove={() => setActive(i)}
                  onClick={() => run(it)}
                >
                  <span className="palette-icon">{it.icon}</span>
                  <span className="palette-label">{it.label}</span>
                  {it.hint && <span className="palette-hint">{it.hint}</span>}
                </button>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
