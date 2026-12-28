(function (global) {
  'use strict';

  const App = global.WebetuApp;
  const T = (s, v) => (global.I18n ? global.I18n.t(s, v) : s);

  let swRegPromise = null;
  let cachedSub = null;
  let cachedPublicKey = null;
  let listenerBound = false;

  function isNativeCapacitor() {
    return Boolean(global.Capacitor && typeof global.Capacitor.isNativePlatform === 'function' && global.Capacitor.isNativePlatform());
  }

  function isIosSafariBrowser() {
    const ua = String(navigator.userAgent || '').toLowerCase();
    const isIos = /iphone|ipad|ipod/.test(ua);
    const isStandalone = (global.matchMedia && global.matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
    return isIos && !isStandalone;
  }

  function isWebPushSupported() {
    return Boolean(
      !isNativeCapacitor() &&
      typeof global.isSecureContext !== 'undefined' &&
      global.isSecureContext &&
      'serviceWorker' in navigator &&
      'PushManager' in global &&
      'Notification' in global
    );
  }

  function urlBase64ToUint8Array(base64String) {
    const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
    const rawData = global.atob(base64);
    const outputArray = new Uint8Array(rawData.length);
    for (let i = 0; i < rawData.length; i += 1) {
      outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
  }

  function getPrefs() {
    if (typeof App.getNotifPrefs === 'function') return App.getNotifPrefs();
    return { grades: true, meals: true, study: true, services: true };
  }

  function getLang() {
    return global.I18n ? global.I18n.getLang() : 'ar';
  }

  function ensureSwRegistered() {
    if (!isWebPushSupported()) return Promise.resolve(null);
    if (!swRegPromise) {
      swRegPromise = navigator.serviceWorker.register('/sw.js', { scope: '/' })
        .then(() => navigator.serviceWorker.ready)
        .catch(() => {
          swRegPromise = null;
          return null;
        });
    }
    return swRegPromise;
  }

  async function fetchPublicKey() {
    const res = await fetch('/api/push/public-key', { cache: 'no-store' });
    if (!res.ok) throw new Error(T('تعذّر الاتصال بخدمة Push Notifications'));
    const data = await res.json();
    if (!data || !data.publicKey) throw new Error(T('مفتاح Push غير متوفر'));
    cachedPublicKey = String(data.publicKey);
    return cachedPublicKey;
  }

  async function postJson(path, body, extraHeaders = {}) {
    const res = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...extraHeaders },
      body: JSON.stringify(body)
    });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, status: res.status, data };
  }

  async function getPushStatus() {
    if (isNativeCapacitor()) {
      return { status: 'native', supported: false, subscribed: false, permission: 'native', endpoint: '' };
    }
    if (isIosSafariBrowser() && !('PushManager' in global)) {
      return { status: 'ios-install', supported: false, subscribed: false, permission: 'default', endpoint: '' };
    }
    if (!isWebPushSupported()) {
      return { status: 'unsupported', supported: false, subscribed: false, permission: typeof Notification !== 'undefined' ? Notification.permission : 'unsupported', endpoint: '' };
    }
    const perm = Notification.permission || 'default';
    if (perm === 'denied') {
      cachedSub = null;
      return { status: 'denied', supported: true, subscribed: false, permission: 'denied', endpoint: '' };
    }
    try {
      const reg = await ensureSwRegistered();
      if (!reg) return { status: 'unsupported', supported: false, subscribed: false, permission: perm, endpoint: '' };
      const sub = await reg.pushManager.getSubscription();
      cachedSub = sub || null;
      return {
        status: sub ? 'subscribed' : 'prompt',
        supported: true,
        subscribed: Boolean(sub),
        permission: perm,
        endpoint: sub ? sub.endpoint : ''
      };
    } catch (_) {
      return { status: 'prompt', supported: true, subscribed: false, permission: perm, endpoint: '' };
    }
  }

  async function syncSubscriptionWithServer(sub) {
    if (!sub) return false;
    const headers = {};
    if (typeof App.getCloudIdToken === 'function') {
      const token = await App.getCloudIdToken().catch(() => '');
      if (token) headers.Authorization = `Bearer ${token}`;
    }
    const { ok } = await postJson('/api/push/subscribe', {
      subscription: sub.toJSON(),
      prefs: getPrefs(),
      lang: getLang()
    }, headers);
    return ok;
  }

  async function enablePushNotifications() {
    if (isNativeCapacitor()) {
      throw new Error(T('التنبيهات الفورية مفعّلة مباشرة عبر نظام Android داخل التطبيق المثبّت'));
    }
    if (isIosSafariBrowser() && !('PushManager' in global)) {
      throw new Error(T('على iPhone/iPad: أضف التطبيق إلى الشاشة الرئيسية أولاً لتفعيل Push Notifications'));
    }
    if (!isWebPushSupported()) {
      throw new Error(T('هذا المتصفح لا يدعم Web Push Notifications'));
    }

    const perm = Notification.permission === 'granted'
      ? 'granted'
      : await Notification.requestPermission();
    if (perm !== 'granted') {
      App.ui.pushStatus = await getPushStatus();
      throw new Error(T('تم رفض إذن الإشعارات من المتصفح — فعّله من إعدادات الموقع'));
    }

    const reg = await ensureSwRegistered();
    if (!reg) throw new Error(T('تعذّر تسجيل عامل الإشعارات (Service Worker)'));

    const publicKey = await fetchPublicKey();
    let sub = await reg.pushManager.getSubscription();

    // Re-subscribe cleanly if VAPID key changed (e.g., server restart with ephemeral keys)
    if (sub) {
      const existingKey = sub.options && sub.options.applicationServerKey;
      const desiredKey = urlBase64ToUint8Array(publicKey);
      let mismatch = false;
      if (existingKey && existingKey.byteLength === desiredKey.byteLength) {
        const curArr = new Uint8Array(existingKey);
        for (let i = 0; i < curArr.length; i += 1) {
          if (curArr[i] !== desiredKey[i]) { mismatch = true; break; }
        }
      } else if (existingKey) {
        mismatch = true;
      }
      if (mismatch) {
        await sub.unsubscribe().catch(() => {});
        sub = null;
      }
    }

    if (!sub) {
      sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey)
      });
    }

    cachedSub = sub;
    const saved = await syncSubscriptionWithServer(sub);
    if (!saved) throw new Error(T('تعذّر حفظ اشتراك Push على الخادم'));

    if (typeof App.syncPushSubToCloud === 'function') {
      try {
        await App.syncPushSubToCloud(sub.toJSON(), getPrefs());
      } catch (_) {}
    }

    App.state.localNotifEnabled = true;
    App.saveState();
    App.ui.pushStatus = await getPushStatus();
    return App.ui.pushStatus;
  }

  async function disablePushNotifications() {
    const reg = await ensureSwRegistered();
    const sub = reg ? await reg.pushManager.getSubscription() : cachedSub;
    if (sub) {
      const endpoint = sub.endpoint;
      await postJson('/api/push/unsubscribe', { endpoint }).catch(() => {});
      if (typeof App.removePushSubFromCloud === 'function') {
        App.removePushSubFromCloud(endpoint).catch(() => {});
      }
      await sub.unsubscribe().catch(() => {});
    }
    cachedSub = null;
    App.ui.pushStatus = await getPushStatus();
    return App.ui.pushStatus;
  }

  async function syncPushPrefs(prefs) {
    if (!cachedSub || !cachedSub.endpoint) return false;
    const mergedPrefs = prefs || getPrefs();
    const res = await postJson('/api/push/preferences', {
      endpoint: cachedSub.endpoint,
      prefs: mergedPrefs
    });
    if (typeof App.syncPushSubToCloud === 'function') {
      App.syncPushSubToCloud(cachedSub.toJSON(), mergedPrefs).catch(() => {});
    }
    if (res.status === 404) {
      return syncSubscriptionWithServer(cachedSub);
    }
    return res.ok;
  }

  async function sendPushNotification({ title, body, category = 'services', tone = 'info', route = null, force = false }) {
    if (!cachedSub || !cachedSub.endpoint) return false;
    try {
      const res = await postJson('/api/push/send', {
        endpoint: cachedSub.endpoint,
        title: String(title || ''),
        body: String(body || ''),
        category,
        tone,
        route,
        force
      });
      if (res.status === 404) {
        const resynced = await syncSubscriptionWithServer(cachedSub);
        if (resynced) {
          const retry = await postJson('/api/push/send', {
            endpoint: cachedSub.endpoint,
            title: String(title || ''),
            body: String(body || ''),
            category,
            tone,
            route,
            force
          });
          return retry.ok;
        }
        return false;
      }
      if (res.status === 410) {
        cachedSub = null;
        return false;
      }
      return res.ok;
    } catch (_) {
      return false;
    }
  }

  async function sendTestPushNotification() {
    const st = await getPushStatus();
    if (!st.subscribed) {
      await enablePushNotifications();
    } else if (cachedSub) {
      await syncSubscriptionWithServer(cachedSub);
    }
    if (typeof App.getCloudSyncStatus === 'function' && App.getCloudSyncStatus().signedIn && typeof App.sendPushToAccount === 'function') {
      const multi = await App.sendPushToAccount({
        title: T('إشعار Push تجريبي — Progress group 1'),
        body: T('الإشعارات الخارجية مفعّلة بنجاح عبر Firebase وستصلك على جميع أجهزتك المرتبطة.'),
        category: 'services',
        tone: 'ok',
        route: { tab: 'home' },
        force: true
      });
      if (multi && multi.ok && multi.data && multi.data.sent > 0) return multi.data;
    }
    if (!cachedSub || !cachedSub.endpoint) {
      throw new Error(T('فعّل Push Notifications أولاً'));
    }
    const res = await postJson('/api/push/test', { endpoint: cachedSub.endpoint });
    if (!res.ok) {
      throw new Error((res.data && res.data.error) || T('تعذّر إرسال إشعار Push'));
    }
    return true;
  }

  function applyRoute(route) {
    if (!route || !route.tab || !App.state || !App.state.session) return;
    const { ui } = App;
    if (typeof App.closeSheet === 'function') App.closeSheet();
    if (route.tab === 'meals') {
      ui.mealMode = route.mealMode === 'auto' ? 'auto' : 'manual';
      App.switchTab('meals');
    } else if (route.tab === 'study') {
      ui.studyStandalone = true;
      if (route.gradeKind) ui.gradeKind = route.gradeKind;
      if (route.ttMode) ui.ttMode = route.ttMode;
      App.switchTab('study');
      if (route.studySub && typeof App.switchStudyTab === 'function') App.switchStudyTab(route.studySub);
    } else if (typeof App.switchTab === 'function') {
      App.switchTab(route.tab);
    }
  }

  function consumeStartupRoute() {
    try {
      const params = new URLSearchParams(global.location.search || '');
      const tab = params.get('notifTab');
      if (!tab) return;
      const route = {
        tab,
        mealMode: params.get('notifMealMode') || undefined,
        studySub: params.get('notifStudySub') || undefined,
        gradeKind: params.get('notifGradeKind') || undefined,
        ttMode: params.get('notifTtMode') || undefined
      };
      ['notifTab', 'notifMealMode', 'notifStudySub', 'notifGradeKind', 'notifTtMode'].forEach((k) => params.delete(k));
      const nextQuery = params.toString();
      const nextUrl = global.location.pathname + (nextQuery ? `?${nextQuery}` : '') + global.location.hash;
      global.history.replaceState({}, '', nextUrl);
      applyRoute(route);
    } catch (_) {}
  }

  function bindSwMessages() {
    if (listenerBound || !('serviceWorker' in navigator)) return;
    listenerBound = true;
    navigator.serviceWorker.addEventListener('message', (event) => {
      const msg = event && event.data;
      if (!msg || typeof msg !== 'object') return;
      if (msg.type === 'NOTIFICATION_CLICK' && msg.route) {
        applyRoute(msg.route);
      } else if (msg.type === 'PUSH_SUB_CHANGED' && msg.subscription) {
        if (typeof App.syncPushSubToCloud === 'function') {
          App.syncPushSubToCloud(msg.subscription, getPrefs()).catch(() => {});
        }
        getPushStatus().then((st) => {
          App.ui.pushStatus = st;
          if (cachedSub) syncSubscriptionWithServer(cachedSub).catch(() => {});
        }).catch(() => {});
      } else if (msg.type === 'PUSH_RECEIVED' && msg.payload && App.state && App.state.session) {
        const p = msg.payload;
        // Avoid duplicating test pushes already pushed locally
        if (typeof App.pushNotif === 'function') {
          const dup = (App.state.notifs || []).some(
            (n) => n && n.title === p.title && n.body === p.body && Date.now() - (p.ts || 0) < 4000
          );
          if (!dup) {
            App.pushNotif(p.title, p.body, {
              category: p.category || 'services',
              tone: p.tone || 'info',
              route: p.route || null,
              fireOs: false
            });
            App.saveState();
          }
        }
      }
    });
  }

  async function refreshPushStatusUI() {
    const box = App.$('pushStatusBox');
    if (!box) return;
    const st = await getPushStatus();
    App.ui.pushStatus = st;
    const esc = App.escapeHtml;

    let badgeCls = 'tag-warn';
    let badgeTxt = T('غير مفعّلة');
    let hint = T('استلم إشعارات الحجز والنقاط والامتحانات مباشرة على جهازك حتى عند إغلاق الصفحة.');
    let actionHtml = `<button type="button" class="btn btn-primary btn-sm push-cta-btn" data-action="enable-push">${esc(T('تفعيل Push Notifications'))}</button>`;

    if (st.status === 'subscribed') {
      badgeCls = 'tag-ok';
      badgeTxt = T('مفعّلة');
      hint = T('الجهاز مشترك في الإشعارات الفورية حسب الأقسام المختارة أدناه.');
      actionHtml = `
        <div class="push-btn-row">
          <button type="button" class="btn btn-soft btn-sm" data-action="test-push">${esc(T('إرسال Push تجريبي'))}</button>
          <button type="button" class="btn btn-danger-soft btn-sm" data-action="disable-push">${esc(T('إيقاف'))}</button>
        </div>
      `;
    } else if (st.status === 'denied') {
      badgeCls = 'tag-danger';
      badgeTxt = T('مرفوضة');
      hint = T('إذن الإشعارات مرفوض في المتصفح. اسمح به من إعدادات الموقع بجانب شريط العنوان ثم أعد المحاولة.');
      actionHtml = `<button type="button" class="btn btn-soft btn-sm push-cta-btn" data-action="enable-push">${esc(T('إعادة المحاولة'))}</button>`;
    } else if (st.status === 'ios-install') {
      badgeCls = 'tag-warn';
      badgeTxt = T('أضف للشاشة الرئيسية');
      hint = T('على iPhone/iPad: اضغط زر المشاركة ثم «إضافة إلى الشاشة الرئيسية» لتفعيل Push Notifications.');
      actionHtml = '';
    } else if (st.status === 'native') {
      badgeCls = 'tag-ok';
      badgeTxt = T('Android');
      hint = T('داخل تطبيق Android المثبّت، تعمل التنبيهات الفورية والمجدولة مباشرة عبر نظام الجهاز.');
      actionHtml = '';
    } else if (st.status === 'unsupported') {
      badgeCls = 'tag-warn';
      badgeTxt = T('غير مدعومة');
      hint = T('المتصفح الحالي أو الاتصال غير الآمن لا يدعم Web Push Notifications.');
      actionHtml = '';
    }

    box.innerHTML = `
      <div class="push-card-head">
        <div class="push-card-copy">
          <div class="sm bold">${esc(T('الإشعارات الفورية (Push)'))}</div>
          <div class="xs muted">${esc(hint)}</div>
        </div>
        <span class="tag ${badgeCls}">${esc(badgeTxt)}</span>
      </div>
      ${actionHtml}
    `;
  }

  async function initPushClient() {
    bindSwMessages();
    if (!isWebPushSupported()) {
      App.ui.pushStatus = await getPushStatus();
      consumeStartupRoute();
      return App.ui.pushStatus;
    }
    const st = await getPushStatus();
    App.ui.pushStatus = st;
    if (st.subscribed && cachedSub) {
      // Refresh server registration seamlessly after reloads / restarts
      syncSubscriptionWithServer(cachedSub).catch(() => {});
    }
    consumeStartupRoute();
    return st;
  }

  Object.assign(App, {
    initPushClient,
    getPushStatus,
    enablePushNotifications,
    disablePushNotifications,
    syncPushPrefs,
    sendPushNotification,
    sendTestPushNotification,
    refreshPushStatusUI,
    applyNotificationRoute: applyRoute,
    isPushSubscribed: () => Boolean(cachedSub && cachedSub.endpoint)
  });
})(window);
