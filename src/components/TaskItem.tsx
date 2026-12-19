import { memo } from 'react'
import { useI18n } from '../ctx'
import { dueInfo } from '../dates'
import type { Task, TodoList } from '../types'
import { cx } from '../util'
import { IconCalendar, IconFlag, IconGrip, IconListCheck, IconNotes } from './Icons'

interface Props {
  task: Task
  list?: TodoList // shown in smart views
  selected: boolean
  draggable: boolean
  onToggle: (id: string, el: HTMLElement) => void
  onOpen: (id: string) => void
  onDragStart?: (id: string) => void
  onDragOverItem?: (id: string) => void
  onDragEnd?: () => void
}

export const TaskItem = memo(function TaskItem({
  task, list, selected, draggable, onToggle, onOpen, onDragStart, onDragOverItem, onDragEnd,
}: Props) {
  const { t, lang } = useI18n()
  const due = task.due ? dueInfo(task.due, t, lang) : null
  const subDone = task.subtasks.filter((s) => s.done).length

  return (
    <li
      className={cx('task', task.done && 'is-done', selected && 'is-selected', `prio-${task.priority}`)}
      draggable={draggable}
      onDragStart={(e) => {
        e.dataTransfer.effectAllowed = 'move'
        onDragStart?.(task.id)
      }}
      onDragOver={(e) => {
        if (!draggable) return
        e.preventDefault()
        onDragOverItem?.(task.id)
      }}
      onDragEnd={onDragEnd}
    >
      {draggable && (
        <span className="task-grip" aria-hidden="true">
          <IconGrip width={16} height={16} />
        </span>
      )}
      <button
        className="check"
        role="checkbox"
        aria-checked={task.done}
        aria-label={task.title}
        onClick={(e) => onToggle(task.id, e.currentTarget)}
      >
        <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
          <path d="m5 12 5 5L20 7" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      <button className="task-body" onClick={() => onOpen(task.id)}>
        <span className="task-title">{task.title}</span>
        {(due || task.tags.length > 0 || task.subtasks.length > 0 || task.notes || list || task.priority > 0) && (
          <span className="task-meta">
            {list && (
              <span className="chip chip-list">
                <span className="dot" style={{ background: list.color }} />
                {list.emoji} {list.name}
              </span>
            )}
            {due && (
              <span className={cx('chip', `due-${due.tone}`)}>
                <IconCalendar width={12} height={12} /> {due.label}
              </span>
            )}
            {task.priority > 0 && (
              <span className={cx('chip', `chip-prio-${task.priority}`)}>
                <IconFlag width={12} height={12} />
                {'!'.repeat(task.priority)}
              </span>
            )}
            {task.subtasks.length > 0 && (
              <span className="chip">
                <IconListCheck width={12} height={12} /> {subDone}/{task.subtasks.length}
              </span>
            )}
            {task.notes && (
              <span className="chip chip-icon" title={t.notes}>
                <IconNotes width={12} height={12} />
              </span>
            )}
            {task.tags.map((tag) => (
              <span key={tag} className="chip chip-tag">#{tag}</span>
            ))}
          </span>
        )}
      </button>
    </li>
  )
})
