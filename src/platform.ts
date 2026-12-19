/**
 * Runtime environment helpers. Listo runs as a website/PWA and as a native
 * desktop app (Tauri). In Tauri, `withGlobalTauri` exposes plugin APIs on
 * `window.__TAURI__`.
 */

export const PUBLIC_URL = 'https://unnse.github.io/listo/'

interface TauriGlobal {
  notification?: {
    isPermissionGranted: () => Promise<boolean>
    requestPermission: () => Promise<'granted' | 'denied' | 'default'>
    sendNotification: (o: { title: string; body?: string }) => void
  }
  opener?: { openUrl: (url: string) => Promise<void> }
}

declare global {
  interface Window {
    __TAURI__?: TauriGlobal
    __TAURI_INTERNALS__?: unknown
  }
}

export const isTauri = (): boolean => typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window

export const tauri = (): TauriGlobal | undefined => (isTauri() ? window.__TAURI__ : undefined)

/** Base URL used in share links. The desktop app has no public origin, so it links to the web app. */
export const shareBase = (): string => {
  if (isTauri() || !window.location.protocol.startsWith('http')) return PUBLIC_URL
  return `${window.location.origin}${window.location.pathname}`
}

/** Opens a link in the system browser (desktop app) or a new tab (web). */
export const openExternal = (url: string) => {
  const opener = tauri()?.opener
  if (opener) opener.openUrl(url).catch(() => {})
  else window.open(url, '_blank', 'noopener')
}
