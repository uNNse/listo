import { describe, expect, it } from 'vitest'
import { newList, newTask, toggleInState } from './store'
import type { AppState } from './types'

const mk = (tasks: ReturnType<typeof newTask>[]): AppState => ({
  version: 1,
  lists: [newList('L', { tasks })],
  settings: { theme: 'system', accent: '#000', lang: 'en', sort: 'manual', showCompleted: true, notifications: false },
})

describe('toggleInState', () => {
  it('completes and un-completes a plain task', () => {
    const t = newTask('a')
    const s1 = toggleInState(mk([t]), t.id)
    expect(s1.lists[0].tasks).toHaveLength(1)
    expect(s1.lists[0].tasks[0].done).toBe(true)
    expect(toggleInState(s1, t.id).lists[0].tasks[0].done).toBe(false)
  })

  it('spawns the next occurrence of a repeating task once', () => {
    const t = newTask('gym', { due: '2026-12-18', repeat: 'weekly', subtasks: [{ id: 's', title: 'x', done: true }] })
    const s1 = toggleInState(mk([t]), t.id)
    const [done, next] = s1.lists[0].tasks
    expect(done.done).toBe(true)
    expect(next).toMatchObject({ title: 'gym', done: false, due: '2026-12-25', repeat: 'weekly' })
    expect(next.subtasks[0].done).toBe(false)
    // un-complete + complete again must not create a duplicate
    const s3 = toggleInState(toggleInState(s1, t.id), t.id)
    expect(s3.lists[0].tasks.filter((x) => !x.done)).toHaveLength(1)
  })
})
