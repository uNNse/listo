/// <reference lib="webworker" />
import { clientsClaim } from 'workbox-core'
import { cleanupOutdatedCaches, createHandlerBoundToURL, precacheAndRoute } from 'workbox-precaching'
import { NavigationRoute, registerRoute } from 'workbox-routing'

declare const self: ServiceWorkerGlobalScope

self.skipWaiting()
clientsClaim()
cleanupOutdatedCaches()
precacheAndRoute(self.__WB_MANIFEST)
registerRoute(new NavigationRoute(createHandlerBoundToURL('index.html')))

/**
 * Notification buttons ("Done", "Snooze") are handled by the app itself, because
 * all data lives in the page's localStorage. If the app is open we message it,
 * otherwise we open it with the action in the URL.
 */
self.addEventListener('notificationclick', (event) => {
  const taskId: string | undefined = event.notification.data?.taskId
  const action = event.action || 'open'
  event.notification.close()
  if (!taskId) return
  event.waitUntil(
    (async () => {
      const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
      const client = clients[0]
      if (client) {
        client.postMessage({ type: 'listo-notification', action, taskId })
        if (action === 'open') await client.focus().catch(() => {})
        return
      }
      await self.clients.openWindow(`${self.registration.scope}?notif=${encodeURIComponent(action)}&task=${encodeURIComponent(taskId)}`)
    })(),
  )
})
