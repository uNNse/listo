import { useI18n } from '../ctx'
import type { TodoList } from '../types'
import { Modal } from './Modal'

export function ImportDialog({ list, onAdd, onClose }: { list: TodoList | null; onAdd: () => void; onClose: () => void }) {
  const { t } = useI18n()
  return (
    <Modal title={t.importTitle} onClose={onClose}>
      {!list ? (
        <p className="warn">{t.importInvalid}</p>
      ) : (
        <>
          <p className="muted">{t.importBody}</p>
          <div className="import-preview" style={{ ['--list-color' as string]: list.color }}>
            <div className="import-name">{list.emoji} {list.name}</div>
            <ul>
              {list.tasks.slice(0, 8).map((x) => (
                <li key={x.id} className={x.done ? 'is-done' : ''}>{x.done ? '☑' : '☐'} {x.title}</li>
              ))}
              {list.tasks.length > 8 && <li className="muted">+ {list.tasks.length - 8}…</li>}
            </ul>
          </div>
          <div className="btn-row">
            <button className="btn btn-primary" onClick={onAdd}>{t.importAdd}</button>
            <button className="btn btn-soft" onClick={onClose}>{t.importIgnore}</button>
          </div>
        </>
      )}
    </Modal>
  )
}
