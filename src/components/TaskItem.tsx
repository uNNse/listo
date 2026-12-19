import { memo, useRef, useState, type PointerEvent as RPointerEvent } from 'react'
import { useI18n } from '../ctx'
import { dueInfo } from '../dates'
import type { Task, TodoList } from '../types'
import { cx } from '../util'
import { IconBell, IconCalendar, IconCheck, IconFlag, IconGrip, IconListCheck, IconNotes, IconRepeat, IconTrash } from './Icons'

interface Props {
  task: Task
  list?: TodoList // shown in smart views
  selected: boolean
  draggable: boolean
  onToggle: (id: string, el: HTMLElement) => void
  onOpen: (id: string) => void
  onDelete: (id: string) => void
  onDragStart?: (id: string) => void
  onDragOverItem?: (id: string) => void
  onDragEnd?: () => void
}

const SWIPE_THRESHOLD = 90

export const TaskItem = memo(function TaskItem({
  task, list, selected, draggable, onToggle, onOpen, onDelete, onDragStart, onDragOverItem, onDragEnd,
}: Props) {
  const { t, lang } = useI18n()
  const due = task.due ? dueInfo(task.due, t, lang, task.time) : null
  const subDone = task.subtasks.filter((s) => s.done).length

  // ---- swipe (touch only): right = complete, left = delete ----------------
  const [dx, setDx] = useState(0)
  const [dragging, setDragging] = useState(false)
  const swipe = useRef<{ x: number; y: number; active: boolean; buzzed: boolean } | null>(null)
  const suppressClick = useRef(false)
  const rowRef = useRef<HTMLLIElement>(null)

  const onPointerDown = (e: RPointerEvent) => {
    if (e.pointerType !== 'touch') return
    if ((e.target as HTMLElement).closest('.check, .task-grip')) return
    swipe.current = { x: e.clientX, y: e.clientY, active: false, buzzed: false }
  }
  const onPointerMove = (e: RPointerEvent) => {
    const s = swipe.current
    if (!s) return
    const ddx = e.clientX - s.x
    const ddy = e.clientY - s.y
    if (!s.active) {
      if (Math.abs(ddy) > 12) return (swipe.current = null)
      if (Math.abs(ddx) < 12) return
      s.active = true
    }
    const past = Math.abs(ddx) > SWIPE_THRESHOLD
    if (past && !s.buzzed) navigator.vibrate?.(8)
    s.buzzed = past
    setDx(ddx)
  }
  const onPointerEnd = () => {
    const s = swipe.current
    swipe.current = null
    if (!s?.active) return setDx(0)
    suppressClick.current = true
    setTimeout(() => (suppressClick.current = false), 50)
    if (dx > SWIPE_THRESHOLD && rowRef.current) onToggle(task.id, rowRef.current)
    if (dx < -SWIPE_THRESHOLD) {
      setDx(-window.innerWidth)
      setTimeout(() => onDelete(task.id), 160)
      return
    }
    setDx(0)
  }

  // ---- reorder via the grip (mouse + touch) --------------------------------
  // Window listeners (not pointer capture): React may move this DOM node while
  // reordering, which would drop a capture.
  const onGripDown = (e: RPointerEvent<HTMLSpanElement>) => {
    e.preventDefault()
    setDragging(true)
    onDragStart?.(task.id)
    const move = (ev: PointerEvent) => {
      // probe at the list's horizontal center so sideways drift does not matter
      const box = rowRef.current?.getBoundingClientRect()
      const x = box ? box.left + box.width / 2 : ev.clientX
      const el = document.elementFromPoint(x, ev.clientY)?.closest<HTMLElement>('[data-task-id]')
      const over = el?.dataset.taskId
      if (over && over !== task.id) onDragOverItem?.(over)
    }
    const up = () => {
      setDragging(false)
      onDragEnd?.()
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
  }

  const swiping = dx !== 0

  return (
    <li
      ref={rowRef}
      data-task-id={task.id}
      className={cx('task-row', dragging && 'is-dragging')}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerEnd}
      onPointerCancel={onPointerEnd}
    >
      {swiping && (
        <div className={cx('swipe-bg', dx > 0 ? 'swipe-done' : 'swipe-delete', Math.abs(dx) > SWIPE_THRESHOLD && 'is-armed')}>
          {dx > 0 ? <IconCheck /> : <IconTrash />}
        </div>
      )}
      <div
        className={cx('task', task.done && 'is-done', selected && 'is-selected', `prio-${task.priority}`, swiping && 'is-swiping')}
        style={swiping ? { transform: `translateX(${dx}px)` } : undefined}
      >
        {draggable && (
          <span
            className="task-grip"
            aria-hidden="true"
            onPointerDown={onGripDown}
          >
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
        <button className="task-body" onClick={() => !suppressClick.current && onOpen(task.id)}>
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
                  {task.remind !== undefined && <IconBell width={11} height={11} />}
                  {task.repeat && <IconRepeat width={11} height={11} />}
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
      </div>
    </li>
  )
})
