/* Service Worker — Web Push Notifications for Progress group 1 */
'use strict';

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

function buildTargetUrl(route) {
  const url = new URL('/', self.location.origin);
  if (route && typeof route === 'object' && route.tab) {
    url.searchParams.set('notifTab', String(route.tab));
    if (route.mealMode) url.searchParams.set('notifMealMode', String(route.mealMode));
    if (route.studySub) url.searchParams.set('notifStudySub', String(route.studySub));
    if (route.gradeKind) url.searchParams.set('notifGradeKind', String(route.gradeKind));
    if (route.ttMode) url.searchParams.set('notifTtMode', String(route.ttMode));
  }
  return url.toString();
}

self.addEventListener('push', (event) => {
  let payload = {};
  if (event.data) {
    try {
      payload = event.data.json();
    } catch (_) {
      payload = { title: 'Progress group 1', body: event.data.text() };
    }
  }

  const title = String(payload.title || 'Progress group 1').slice(0, 120);
  const body = String(payload.body || '').slice(0, 280);
  const category = String(payload.category || 'services');
  const tone = String(payload.tone || 'info');
  const route = payload.route && typeof payload.route === 'object' ? payload.route : null;
  const dir = payload.lang === 'fr' || payload.lang === 'en' ? 'ltr' : 'rtl';
  const tag = String(payload.tag || `progress-${category}`);

  const options = {
    body,
    icon: '/assets/ui/app-icon.png',
    badge: '/assets/ui/app-icon.png',
    tag,
    dir,
    renotify: true,
    vibrate: tone === 'danger' ? [180, 80, 180] : [120],
    data: { title, body, category, tone, route, ts: payload.ts || Date.now() }
  };

  event.waitUntil((async () => {
    await self.registration.showNotification(title, options);
    const windowClients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    windowClients.forEach((client) => {
      client.postMessage({ type: 'PUSH_RECEIVED', payload: options.data });
    });
  })());
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const data = (event.notification && event.notification.data) || {};
  const route = data.route || null;
  const targetUrl = buildTargetUrl(route);

  event.waitUntil((async () => {
    const windowClients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const client of windowClients) {
      if (client.url.startsWith(self.location.origin) && 'focus' in client) {
        await client.focus();
        client.postMessage({ type: 'NOTIFICATION_CLICK', route });
        return;
      }
    }
    if (self.clients.openWindow) {
      await self.clients.openWindow(targetUrl);
    }
  })());
});

self.addEventListener('pushsubscriptionchange', (event) => {
  event.waitUntil((async () => {
    try {
      const oldSub = event.oldSubscription;
      const appServerKey = (oldSub && oldSub.options && oldSub.options.applicationServerKey) || null;
      let newSub = event.newSubscription || null;
      if (!newSub) {
        let keyBytes = appServerKey;
        if (!keyBytes) {
          const keyRes = await fetch('/api/push/public-key', { cache: 'no-store' });
          if (!keyRes.ok) return;
          const keyData = await keyRes.json();
          if (!keyData || !keyData.publicKey) return;
          const pad = '='.repeat((4 - (keyData.publicKey.length % 4)) % 4);
          const b64 = (keyData.publicKey + pad).replace(/-/g, '+').replace(/_/g, '/');
          const raw = atob(b64);
          keyBytes = new Uint8Array(raw.length);
          for (let i = 0; i < raw.length; i += 1) keyBytes[i] = raw.charCodeAt(i);
        }
        newSub = await self.registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: keyBytes
        });
      }
      if (newSub) {
        await fetch('/api/push/subscribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ subscription: newSub.toJSON() })
        });
        const windowClients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
        windowClients.forEach((client) => {
          client.postMessage({ type: 'PUSH_SUB_CHANGED', subscription: newSub.toJSON() });
        });
      }
    } catch (_) {}
  })());
});

