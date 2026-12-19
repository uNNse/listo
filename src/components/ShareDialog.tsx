import QRCode from 'qrcode'
import { useEffect, useMemo, useState } from 'react'
import { useI18n } from '../ctx'
import { listToMarkdown, shareUrl } from '../share'
import type { TodoList } from '../types'
import { IconCopy, IconLink, IconShare } from './Icons'
import { Modal } from './Modal'

const QR_MAX = 2000 // characters a QR code can comfortably hold

export function ShareDialog({ list, onClose }: { list: TodoList; onClose: () => void }) {
  const { t } = useI18n()
  const url = useMemo(() => shareUrl(list), [list])
  const [qr, setQr] = useState<string | null>(null)
  const [copied, setCopied] = useState<'link' | 'text' | null>(null)

  useEffect(() => {
    if (url.length > QR_MAX) return setQr(null)
    QRCode.toDataURL(url, { margin: 1, width: 440, errorCorrectionLevel: 'L', color: { dark: '#17171f', light: '#ffffff' } })
      .then(setQr)
      .catch(() => setQr(null))
  }, [url])

  const copy = async (what: 'link' | 'text') => {
    await navigator.clipboard.writeText(what === 'link' ? url : listToMarkdown(list))
    setCopied(what)
    setTimeout(() => setCopied(null), 1600)
  }

  const nativeShare = () =>
    navigator.share?.({ title: `${list.emoji} ${list.name}`, text: `${list.emoji} ${list.name}`, url }).catch(() => {})

  return (
    <Modal title={`${t.shareTitle}: ${list.emoji} ${list.name}`} onClose={onClose}>
      <p className="muted">{t.shareIntro}</p>
      <div className="share-link">
        <IconLink width={16} height={16} />
        <input readOnly value={url} onFocus={(e) => e.currentTarget.select()} />
      </div>
      {url.length > 4000 && <p className="warn small">{t.linkTooLong}</p>}
      <div className="btn-row">
        <button className="btn btn-primary" onClick={() => copy('link')}>
          <IconCopy width={16} height={16} /> {copied === 'link' ? t.copied : t.copyLink}
        </button>
        {'share' in navigator && (
          <button className="btn btn-soft" onClick={nativeShare}>
            <IconShare width={16} height={16} /> {t.shareNative}
          </button>
        )}
        <button className="btn btn-soft" onClick={() => copy('text')}>
          {copied === 'text' ? t.copied : t.copyMarkdown}
        </button>
      </div>
      {qr && (
        <figure className="qr">
          <img src={qr} alt="QR" width={220} height={220} />
          <figcaption className="muted small">{t.scanQr}</figcaption>
        </figure>
      )}
    </Modal>
  )
}
