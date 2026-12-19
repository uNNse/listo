import { useEffect, useRef, useState } from 'react'
import { downloadICS } from '../ics'
import { isTauri, openExternal, tauri } from '../platform'
import { notificationPermission, requestNotificationPermission } from '../reminders'
import { useI18n } from '../ctx'
import { ACCENTS } from '../store'
import type { AppState, Lang, Settings, Theme } from '../types'
import { cx } from '../util'
import { IconBell, IconDownload, IconGithub, IconUpload } from './Icons'
import { Modal } from './Modal'

export const REPO_URL = 'https://github.com/uNNse/listo'

interface Props {
  state: AppState
  onSettings: (patch: Partial<Settings>) => void
  onImport: (file: File) => void
  onImportLink: (link: string) => void
  onClose: () => void
}

export function SettingsDialog({ state, onSettings, onImport, onImportLink, onClose }: Props) {
  const { t } = useI18n()
  const fileRef = useRef<HTMLInputElement>(null)
  const [link, setLink] = useState('')
  const s = state.settings
  const [perm, setPerm] = useState<NotificationPermission | 'unsupported'>('default')
  useEffect(() => {
    notificationPermission().then(setPerm)
  }, [])

  const enable = async () => {
    const ok = await requestNotificationPermission()
    setPerm(await notificationPermission())
    onSettings({ notifications: ok })
  }

  const test = async () => {
    const native = tauri()?.notification
    if (native) return native.sendNotification({ title: t.testTitle, body: 'Listo' })
    const reg = await navigator.serviceWorker?.getRegistration()
    const opts = { body: 'Listo', icon: `${import.meta.env.BASE_URL}pwa-192x192.png` }
    if (reg) reg.showNotification(t.testTitle, opts)
    else new Notification(t.testTitle, opts)
  }

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `listo-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  const themes: [Theme, string][] = [['system', t.themeSystem], ['light', t.themeLight], ['dark', t.themeDark]]
  const langs: [Lang, string][] = [['pl', 'Polski'], ['en', 'English']]

  return (
    <Modal title={t.settings} onClose={onClose}>
      <section className="field">
        <label className="field-label">{t.theme}</label>
        <div className="segmented">
          {themes.map(([v, label]) => (
            <button key={v} className={cx('seg', s.theme === v && 'is-on')} onClick={() => onSettings({ theme: v })}>{label}</button>
          ))}
        </div>
      </section>

      <section className="field">
        <label className="field-label">{t.accent}</label>
        <div className="swatches">
          {ACCENTS.map((c) => (
            <button
              key={c}
              className={cx('swatch', s.accent === c && 'is-on')}
              style={{ background: c }}
              aria-label={c}
              onClick={() => onSettings({ accent: c })}
            />
          ))}
        </div>
      </section>

      <section className="field">
        <label className="field-label">{t.language}</label>
        <div className="segmented">
          {langs.map(([v, label]) => (
            <button key={v} className={cx('seg', s.lang === v && 'is-on')} onClick={() => onSettings({ lang: v })}>{label}</button>
          ))}
        </div>
      </section>

      <section className="field">
        <label className="field-label">{t.notifications}</label>
        {perm === 'unsupported' ? (
          <p className="muted small">{t.notificationsUnsupported}</p>
        ) : perm === 'denied' ? (
          <p className="warn small">{t.notificationsBlocked}</p>
        ) : s.notifications && perm === 'granted' ? (
          <div className="btn-row">
            <span className="status-on"><IconBell width={16} height={16} /> {t.notificationsOn}</span>
            <button className="btn btn-soft" onClick={test}>{t.testNotification}</button>
            <button className="btn btn-ghost" onClick={() => onSettings({ notifications: false })}>✕</button>
          </div>
        ) : (
          <button className="btn btn-primary" onClick={enable}><IconBell width={16} height={16} /> {t.enableNotifications}</button>
        )}
        <p className="muted small field-hint">{t.notificationsHint}</p>
        <p className="muted small field-hint">💡 {t.icsHint}</p>
      </section>

      <section className="field">
        <label className="field-label">{t.backup}</label>
        <div className="btn-row">
          <button className="btn btn-soft" onClick={exportJson}><IconDownload width={16} height={16} /> {t.exportJson}</button>
          <button className="btn btn-soft" onClick={() => fileRef.current?.click()}><IconUpload width={16} height={16} /> {t.importJson}</button>
          <button className="btn btn-soft" onClick={() => downloadICS(state.lists, 'listo.ics')}>📅 {t.exportIcsAll}</button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) onImport(f)
              e.target.value = ''
            }}
          />
        </div>
      </section>

      <section className="field">
        <label className="field-label">{t.importLink}</label>
        <form
          className="link-import"
          onSubmit={(e) => {
            e.preventDefault()
            if (link.includes('#share=')) onImportLink(link.trim())
          }}
        >
          <input className="input" placeholder={t.importLinkPlaceholder} value={link} onChange={(e) => setLink(e.target.value)} />
          <button className="btn btn-soft" disabled={!link.includes('#share=')}>OK</button>
        </form>
      </section>

      <div className="about">
        <p className="muted small">{t.about}</p>
        <p className="muted small">{t.shortcuts}</p>
        <a
          className="btn btn-ghost"
          href={REPO_URL}
          target="_blank"
          rel="noreferrer"
          onClick={(e) => {
            e.preventDefault()
            openExternal(REPO_URL)
          }}
        >
          <IconGithub width={16} height={16} /> {t.github}
        </a>
        {!isTauri() && (
          <button className="btn btn-ghost" onClick={() => openExternal(`${REPO_URL}/releases`)}>
            <IconDownload width={16} height={16} /> {t.desktopApp} (Windows · macOS · Linux)
          </button>
        )}
        <span className="muted small">v{__APP_VERSION__} · <span className="badge-wip">WIP</span></span>
      </div>
    </Modal>
  )
}
