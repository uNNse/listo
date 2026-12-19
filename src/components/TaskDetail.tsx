import { useEffect, useRef, useState } from 'react'
import { useI18n } from '../ctx'
import { REMIND_OPTIONS } from '../reminders'
import type { Priority, Repeat, Task, TodoList } from '../types'
import { addDays, cx, today, uid } from '../util'
import { IconBell, IconClock, IconCopy, IconRepeat, IconTrash, IconX } from './Icons'

interface Props {
  task: Task
  lists: TodoList[]
  listId: string
  onChange: (fn: (t: Task) => Task) => void
  onMove: (toListId: string) => void
  onDelete: () => void
  onDuplicate: () => void
  onClose: () => void
  notificationsOn: boolean
  onEnableNotifications: () => void
}

export function TaskDetail({ task, lists, listId, onChange, onMove, onDelete, onDuplicate, onClose, notificationsOn, onEnableNotifications }: Props) {
  const { t } = useI18n()
  const [tagDraft, setTagDraft] = useState('')
  const [subDraft, setSubDraft] = useState('')
  const titleRef = useRef<HTMLTextAreaElement>(null)

  // auto-grow title textarea (re-measured when the panel resizes, e.g. during its open animation)
  useEffect(() => {
    const el = titleRef.current
    if (!el) return
    const fit = () => {
      el.style.height = 'auto'
      el.style.height = `${el.scrollHeight}px`
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(el.parentElement!)
    return () => ro.disconnect()
  }, [task.title])

  const prios: [Priority, string][] = [[0, t.pNone], [1, t.pLow], [2, t.pMed], [3, t.pHigh]]
  const d = today()

  const addTag = () => {
    const tag = tagDraft.trim().replace(/^#/, '').toLowerCase()
    if (tag && !task.tags.includes(tag)) onChange((x) => ({ ...x, tags: [...x.tags, tag] }))
    setTagDraft('')
  }

  const addSub = () => {
    const title = subDraft.trim()
    if (title) onChange((x) => ({ ...x, subtasks: [...x.subtasks, { id: uid(), title, done: false }] }))
    setSubDraft('')
  }

  return (
    <aside className="detail" aria-label={task.title}>
      <div className="detail-head">
        <select className="select-pill" value={listId} onChange={(e) => onMove(e.target.value)} aria-label={t.lists}>
          {lists.map((l) => (
            <option key={l.id} value={l.id}>{l.emoji} {l.name}</option>
          ))}
        </select>
        <button className="icon-btn" onClick={onClose} aria-label={t.close}>
          <IconX />
        </button>
      </div>

      <div className="detail-scroll">
        <div className="detail-title-row">
          <button
            className={cx('check', 'check-lg', `prio-${task.priority}`)}
            role="checkbox"
            aria-checked={task.done}
            onClick={() => onChange((x) => ({ ...x, done: !x.done, completedAt: x.done ? undefined : Date.now() }))}
          >
            <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
              <path d="m5 12 5 5L20 7" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <textarea
            ref={titleRef}
            className={cx('detail-title', task.done && 'is-done')}
            value={task.title}
            rows={1}
            onChange={(e) => onChange((x) => ({ ...x, title: e.target.value.replace(/\n/g, ' ') }))}
          />
        </div>

        <section className="field">
          <label className="field-label">{t.dueDate}</label>
          <div className="pill-row">
            <button className={cx('pill', task.due === d && 'is-on')} onClick={() => onChange((x) => ({ ...x, due: d }))}>{t.today}</button>
            <button className={cx('pill', task.due === addDays(d, 1) && 'is-on')} onClick={() => onChange((x) => ({ ...x, due: addDays(d, 1) }))}>{t.tomorrow}</button>
            <input
              type="date"
              className="pill pill-date"
              value={task.due ?? ''}
              onChange={(e) => onChange((x) => ({ ...x, due: e.target.value || undefined }))}
            />
            {task.due && (
              <button className="pill" onClick={() => onChange((x) => ({ ...x, due: undefined, time: undefined, remind: undefined, repeat: undefined }))}>{t.noDate}</button>
            )}
          </div>
        </section>

        <section className="field field-grid">
          <label className="mini-field">
            <span className="field-label"><IconClock width={12} height={12} /> {t.time}</span>
            <input
              type="time"
              className="pill pill-date"
              value={task.time ?? ''}
              onChange={(e) => onChange((x) => ({ ...x, time: e.target.value || undefined, due: x.due ?? today() }))}
            />
          </label>
          <label className="mini-field">
            <span className="field-label"><IconBell width={12} height={12} /> {t.reminder}</span>
            <select
              className="pill pill-select"
              value={task.remind ?? ''}
              onChange={(e) => {
                const v = e.target.value
                onChange((x) => ({ ...x, remind: v === '' ? undefined : Number(v), due: v === '' ? x.due : x.due ?? today() }))
                if (v !== '' && !notificationsOn) onEnableNotifications()
              }}
            >
              <option value="">{t.noReminder}</option>
              {REMIND_OPTIONS.map((m) => (
                <option key={m} value={m}>{m === 0 ? t.remindAt : t.remindBefore(m)}</option>
              ))}
            </select>
          </label>
          <label className="mini-field">
            <span className="field-label"><IconRepeat width={12} height={12} /> {t.repeat}</span>
            <select
              className="pill pill-select"
              value={task.repeat ?? ''}
              onChange={(e) => {
                const v = (e.target.value || undefined) as Repeat | undefined
                onChange((x) => ({ ...x, repeat: v, due: v ? x.due ?? today() : x.due }))
              }}
            >
              <option value="">{t.repeatNone}</option>
              {(['daily', 'weekdays', 'weekly', 'monthly', 'yearly'] as Repeat[]).map((r) => (
                <option key={r} value={r}>{t[r]}</option>
              ))}
            </select>
          </label>
        </section>
        {task.remind !== undefined && !notificationsOn && (
          <button className="hint-btn" onClick={onEnableNotifications}>
            <IconBell width={14} height={14} /> {t.needNotifications}
          </button>
        )}

        <section className="field">
          <label className="field-label">{t.priority}</label>
          <div className="segmented">
            {prios.map(([p, label]) => (
              <button
                key={p}
                className={cx('seg', `seg-prio-${p}`, task.priority === p && 'is-on')}
                onClick={() => onChange((x) => ({ ...x, priority: p }))}
              >
                {label}
              </button>
            ))}
          </div>
        </section>

        <section className="field">
          <label className="field-label">{t.subtasks}</label>
          <ul className="subtasks">
            {task.subtasks.map((s) => (
              <li key={s.id} className={cx('subtask', s.done && 'is-done')}>
                <button
                  className="check check-sm"
                  role="checkbox"
                  aria-checked={s.done}
                  onClick={() => onChange((x) => ({ ...x, subtasks: x.subtasks.map((y) => (y.id === s.id ? { ...y, done: !y.done } : y)) }))}
                >
                  <svg viewBox="0 0 24 24" width="11" height="11" aria-hidden="true">
                    <path d="m5 12 5 5L20 7" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
                <input
                  className="subtask-input"
                  value={s.title}
                  onChange={(e) => onChange((x) => ({ ...x, subtasks: x.subtasks.map((y) => (y.id === s.id ? { ...y, title: e.target.value } : y)) }))}
                />
                <button
                  className="icon-btn icon-btn-sm"
                  aria-label={t.delete}
                  onClick={() => onChange((x) => ({ ...x, subtasks: x.subtasks.filter((y) => y.id !== s.id) }))}
                >
                  <IconX width={14} height={14} />
                </button>
              </li>
            ))}
          </ul>
          <input
            className="input"
            placeholder={`+ ${t.addSubtask}`}
            value={subDraft}
            onChange={(e) => setSubDraft(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && addSub()}
            onBlur={addSub}
          />
        </section>

        <section className="field">
          <label className="field-label">{t.tags}</label>
          <div className="pill-row">
            {task.tags.map((tag) => (
              <button
                key={tag}
                className="pill pill-tag"
                onClick={() => onChange((x) => ({ ...x, tags: x.tags.filter((y) => y !== tag) }))}
                title={t.delete}
              >
                #{tag} <IconX width={12} height={12} />
              </button>
            ))}
            <input
              className="pill pill-input"
              placeholder={t.tagsPlaceholder}
              value={tagDraft}
              onChange={(e) => setTagDraft(e.target.value)}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ',') && (e.preventDefault(), addTag())}
              onBlur={addTag}
            />
          </div>
        </section>

        <section className="field">
          <label className="field-label">{t.notes}</label>
          <textarea
            className="input notes"
            placeholder={t.notesPlaceholder}
            value={task.notes}
            rows={5}
            onChange={(e) => onChange((x) => ({ ...x, notes: e.target.value }))}
          />
        </section>
      </div>

      <div className="detail-foot">
        <span className="muted small">
          {new Date(task.createdAt).toLocaleDateString()}
        </span>
        <span className="foot-actions">
          <button className="icon-btn" onClick={onDuplicate} title={t.duplicate} aria-label={t.duplicate}>
            <IconCopy width={16} height={16} />
          </button>
        <button className="btn btn-danger-ghost" onClick={onDelete}>
          <IconTrash width={16} height={16} /> {t.deleteTask}
        </button>
        </span>
      </div>
    </aside>
  )
}
