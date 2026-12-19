import { describe, expect, it } from 'vitest'
import { packList, readShareFromHash, unpackList } from './share'
import type { TodoList } from './types'

const list: TodoList = {
  id: 'a',
  name: 'Zakupy 🛒',
  emoji: '🛒',
  color: '#22c55e',
  createdAt: 0,
  tasks: [
    {
      id: '1', title: 'Mleko', notes: 'bez laktozy', done: false, priority: 2, due: '2026-12-24', time: '18:00', remind: 15, repeat: 'weekly',
      tags: ['dom'], subtasks: [{ id: 's', title: '2 litry', done: true }], createdAt: 0,
    },
    { id: '2', title: 'Chleb', notes: '', done: true, priority: 0, tags: [], subtasks: [], createdAt: 0 },
  ],
}

describe('share', () => {
  it('round-trips a list through the URL payload', () => {
    const out = unpackList(packList(list))!
    expect(out.name).toBe(list.name)
    expect(out.color).toBe(list.color)
    expect(out.tasks.map((t) => [t.title, t.done, t.priority, t.due, t.tags, t.notes])).toEqual([
      ['Mleko', false, 2, '2026-12-24', ['dom'], 'bez laktozy'],
      ['Chleb', true, 0, undefined, [], ''],
    ])
    expect(out.tasks[0]).toMatchObject({ time: '18:00', remind: 15, repeat: 'weekly' })
    expect(out.tasks[1].time).toBeUndefined()
    expect(out.tasks[0].subtasks[0]).toMatchObject({ title: '2 litry', done: true })
  })

  it('rejects garbage', () => {
    expect(unpackList('not-valid')).toBeNull()
  })

  it('reads the payload from the hash', () => {
    expect(readShareFromHash('#share=abc')).toBe('abc')
    expect(readShareFromHash('#other')).toBeNull()
  })
})
