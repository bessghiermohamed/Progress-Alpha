/* Progress group 1 — Cloud Automation client
 *
 * Lets the cloud automation service (Cloudflare Worker, see automation-worker/) take over
 * meal auto-booking + grade monitoring so they keep running while the phone is off.
 * The app only ever sends the PROGRES *session token* (never the password) over HTTPS to
 * the configured service; the service stores it encrypted and deletes it on expiry/logout.
 *
 * Fallback: when the service is not configured, enrolled recently failed, or cannot reach
 * the ministry API, the on-device WorkManager worker keeps doing the job as before.
 */
(function (global) {
  'use strict';

  const App = global.WebetuApp;
  const T = (s, v) => (global.I18n ? global.I18n.t(s, v) : s);

  const CONFIG_URL = '/automation-config.json';
  const ENROLL_DEBOUNCE_MS = 2500;
  const STATUS_TTL_MS = 6 * 60 * 60 * 1000;
  const FALLBACK_AFTER_MS = 48 * 60 * 60 * 1000; // no successful contact with the service for 48h → device takes over again

  let config = null;
  let configLoaded = false;
  let enrollTimer = null;
  let enrollInFlight = null;
  let listenersBound = false;
  let fcmTokenCached = '';

  function isDemoSession(sess) {
    return Boolean(sess && sess.isDemo);
  }

  function getFcmPlugin() {
    return (global.Capacitor && global.Capacitor.Plugins && global.Capacitor.Plugins.FirebaseMessaging) || null;
  }

  function isNativeCapacitor() {
    return Boolean(global.Capacitor && typeof global.Capacitor.isNativePlatform === 'function' && global.Capacitor.isNativePlatform());
  }

  async function loadConfig() {
    if (configLoaded) return config;
    configLoaded = true;
    try {
      const res = await fetch(CONFIG_URL, { cache: 'no-store' });
      if (!res.ok) return null;
      const raw = await res.json();
      const baseUrl = String(raw && raw.baseUrl || '').trim().replace(/\/+$/, '');
      if (/^https:\/\/[^\s/]+$/i.test(baseUrl)) config = { baseUrl };
    } catch (_) {
      config = null;
    }
    return config;
  }

  function available() {
    return Boolean(config && config.baseUrl && typeof fetch === 'function');
  }

  function ensureState() {
    if (!App.state) return null;
    const cur = App.state.cloudAutomation;
    const def = { enabled: true, enrolled: false, lastOkAt: 0, lastStatusAt: 0, lastStatus: null, lastError: '', fcmToken: '' };
    if (!cur || typeof cur !== 'object') {
      App.state.cloudAutomation = def;
    } else {
      App.state.cloudAutomation = { ...def, ...cur, enabled: cur.enabled !== false };
    }
    return App.state.cloudAutomation;
  }

  function st() {
    return ensureState();
  }

  function sessionToken() {
    const sess = App.state && App.state.session;
    if (!sess || !sess.token || isDemoSession(sess)) return null;
    return sess;
  }

  function summarizeStatus(data) {
    return {
      authExpired: Boolean(data && data.authExpired),
      authExpiredAt: Number(data && data.authExpiredAt) || 0,
      lastRunAt: Number(data && data.lastRunAt) || 0,
      nextMealAt: Number(data && data.nextMealAt) || 0,
      nextGradesAt: Number(data && data.nextGradesAt) || 0,
      backoffUntil: Number(data && data.backoffUntil) || 0,
      reachable: (data && data.reachable) || null,
      slots: (data && data.slots) || null,
      fetchedAt: Date.now()
    };
  }

  /** Enrollment payload mirrors what the native worker receives (main.js syncNativeBackgroundConfig). */
  function buildEnrollPayload() {
    const sess = sessionToken();
    if (!sess || !App.state.profile) return null;
    const state = App.state;
    const ca = st();
    const prof = state.profile || {};
    const dia = prof.dia || {};
    const prefs = typeof App.getNotifPrefs === 'function' ? App.getNotifPrefs() : (state.notifPrefs || {});
    const depotNames = {};
    (state.depots || []).forEach(d => {
      const id = App.getDepotIdVal(d);
      if (id) depotNames[id] = App.formatDepotLabel(d, id).slice(0, 80);
    });
    const ofId = (dia.ouvertureOffreFormationId || dia.offreFormationId);
    const watchEnabled = Boolean(state.localNotifEnabled && ca.enabled && (prefs.grades !== false || prefs.study !== false || prefs.services !== false));
    return {
      token: String(sess.token),
      uuid: String(sess.uuid || ''),
      diaId: dia.id != null ? String(dia.id) : '',
      ofId: ofId != null ? String(ofId) : '',
      nivId: dia.niveauId != null ? String(dia.niveauId) : '',
      wilaya: prof.wilaya != null ? String(prof.wilaya) : '',
      residence: prof.residence != null ? String(prof.residence) : '',
      mealsEnabled: Boolean(state.autoMeals && state.autoMeals.enabled && ca.enabled),
      untilDate: String((state.autoMeals && state.autoMeals.untilDate) || ''),
      plan: (state.autoMeals && state.autoMeals.plan) || {},
      defaultDepotId: typeof App.getDefaultDepotId === 'function' ? String(App.getDefaultDepotId() || '') : '',
      depotNames,
      watchEnabled: Boolean(watchEnabled && dia.id != null),
      notif: {
        grades: prefs.grades !== false,
        meals: prefs.meals !== false,
        study: prefs.study !== false,
        services: prefs.services !== false
      },
      lang: global.I18n ? global.I18n.getLang() : 'ar',
      fcmToken: fcmTokenCached || ca.fcmToken || '',
      appVersion: String(App.APP_VERSION || '')
    };
  }

  async function apiFetch(path, { method = 'GET', body = null, token } = {}) {
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), 15000) : null;
    try {
      const res = await fetch(`${config.baseUrl}${path}`, {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: body !== null ? JSON.stringify(body) : undefined,
        ...(ctrl ? { signal: ctrl.signal } : {})
      });
      const data = await res.json().catch(() => ({}));
      return { ok: res.ok, status: res.status, data };
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  function noteError(err) {
    const ca = st();
    ca.lastError = (err && err.name === 'AbortError') ? 'timeout' : 'network';
    App.saveState();
  }

  /** Sends the current plan + session token to the service (idempotent). Call after login/plan changes. */
  async function enroll(reason = 'sync') {
    if (!available()) return { skipped: 'unavailable' };
    const payload = buildEnrollPayload();
    if (!payload) return { skipped: 'no-session' };
    if (!payload.mealsEnabled && !payload.watchEnabled) {
      // nothing left for the cloud to do → make sure nothing is stored there
      if (st().enrolled) await unenroll();
      return { skipped: 'nothing-to-do' };
    }
    if (enrollInFlight) return enrollInFlight;
    enrollInFlight = (async () => {
      try {
        const res = await apiFetch('/v1/enroll', { method: 'PUT', body: payload, token: payload.token });
        const ca = st();
        if (res.ok) {
          ca.enrolled = true;
          ca.lastOkAt = Date.now();
          ca.lastError = '';
          ca.fcmToken = payload.fcmToken || ca.fcmToken;
          mergeCloudLogs(res.data && res.data.logs);
        } else if (res.status === 401 || res.status === 400) {
          ca.lastError = (res.data && res.data.code) || `HTTP ${res.status}`;
        } else {
          ca.lastError = `HTTP ${res.status}`;
        }
        App.saveState();
        renderCloudCard();
        return res;
      } catch (err) {
        noteError(err);
        renderCloudCard();
        return { ok: false, status: 0, error: 'network' };
      } finally {
        enrollInFlight = null;
      }
    })();
    return enrollInFlight;
  }

  function scheduleEnroll(delay = ENROLL_DEBOUNCE_MS) {
    if (!available()) return;
    if (enrollTimer) clearTimeout(enrollTimer);
    enrollTimer = setTimeout(() => {
      enrollTimer = null;
      enroll('debounced').catch(() => {});
    }, delay);
  }

  /** Deletes the stored record on the service (logout / feature switched off). */
  async function unenroll() {
    if (!available()) return false;
    const sess = App.state && App.state.session;
    const token = sess && !isDemoSession(sess) ? String(sess.token || '') : '';
    const ca = st();
    const wasEnrolled = ca.enrolled;
    ca.enrolled = false;
    ca.lastStatus = null;
    ca.lastStatusAt = 0;
    App.saveState();
    if (!token) return false;
    try {
      await apiFetch('/v1/enroll', { method: 'DELETE', token });
    } catch (_) {
      // record will be purged by the service 30 days after the session expires
    }
    return wasEnrolled;
  }

  function mergeCloudLogs(logs) {
    const auto = App.state.autoMeals;
    if (!Array.isArray(logs) || !logs.length || !auto) return false;
    if (!Array.isArray(auto.logs)) auto.logs = [];
    const seen = new Set(auto.logs.map(l => l && l.id));
    const fresh = logs.filter(l => l && l.id && !seen.has(l.id)).map(l => ({ ...l, source: 'bg' }));
    if (!fresh.length) return false;
    auto.logs = [...fresh.reverse(), ...auto.logs].slice(0, 40);
    return true;
  }

  /** Pulls the service state: expiry flag, last run, cloud logs, upstream reachability. */
  async function refreshStatus({ force = false } = {}) {
    if (!available()) return null;
    const sess = sessionToken();
    if (!sess) return null;
    const ca = st();
    if (!force && ca.lastStatusAt && Date.now() - ca.lastStatusAt < STATUS_TTL_MS) return ca.lastStatus;
    try {
      const res = await apiFetch('/v1/status', { token: String(sess.token) });
      if (res.status === 404) {
        // server lost the record (purged) → re-register
        ca.enrolled = false;
        App.saveState();
        scheduleEnroll(500);
        return null;
      }
      if (!res.ok) {
        ca.lastError = `HTTP ${res.status}`;
        App.saveState();
        return null;
      }
      const prev = ca.lastStatus;
      const status = summarizeStatus(res.data);
      ca.lastStatus = status;
      ca.lastStatusAt = Date.now();
      ca.lastError = '';
      const changedLogs = mergeCloudLogs(res.data.logs);
      App.saveState();
      renderCloudCard();
      App.renderActiveView();
      if (status.authExpired && !(prev && prev.authExpired)) {
        handleSessionExpired();
      }
      return status;
    } catch (err) {
      noteError(err);
      return null;
    }
  }

  function handleSessionExpired() {
    if (typeof App.pushNotif === 'function') {
      App.pushNotif(
        T('انتهت جلسة PROGRES'),
        T('انتهت صلاحية جلسة PROGRES — سجّل الدخول مجددًا لاستئناف الحجز التلقائي ومراقبة العلامات من السحابة.'),
        { category: 'services', tone: 'danger', route: { tab: 'meals', mealMode: 'auto' }, force: true, fireOs: true }
      );
      App.saveState();
    }
    if (typeof App.showToast === 'function') {
      App.showToast(T('انتهت جلسة PROGRES — سجّل الدخول مجددًا لاستئناف الأتمتة السحابية'), 'danger');
    }
  }

  /** True when the cloud service is actively responsible → the on-device worker stands down. */
  function takesOver() {
    if (!available()) return false;
    const ca = App.state && App.state.cloudAutomation;
    if (!ca || !ca.enrolled || ca.enabled === false) return false;
    if (!ca.lastOkAt || Date.now() - ca.lastOkAt >= FALLBACK_AFTER_MS) return false;
    const up = ca.lastStatus && ca.lastStatus.reachable;
    if (up && up.mesrs && up.mesrs !== 'ok') return false; // service cannot reach the ministry API
    return true;
  }

  // ====== FCM (Android push channel) ======
  async function ensureFcmToken({ requestPermission = false } = {}) {
    const plug = getFcmPlugin();
    if (!plug || typeof plug.getToken !== 'function') return '';
    const ca = st();
    try {
      if (requestPermission && typeof plug.checkPermissions === 'function') {
        const p = await plug.checkPermissions();
        if (p && p.receive !== 'granted' && typeof plug.requestPermissions === 'function') {
          const r = await plug.requestPermissions();
          if (!r || r.receive !== 'granted') return ca.fcmToken || '';
        }
      }
      const res = await plug.getToken();
      fcmTokenCached = (res && res.token) || '';
      if (fcmTokenCached && fcmTokenCached !== ca.fcmToken) {
        ca.fcmToken = fcmTokenCached;
        App.saveState();
      }
    } catch (_) {
      return ca.fcmToken || '';
    }
    return fcmTokenCached;
  }

  function parseDataRoute(raw) {
    if (!raw) return null;
    try {
      const r = typeof raw === 'string' ? JSON.parse(raw) : raw;
      return r && typeof r === 'object' && r.tab ? r : null;
    } catch (_) {
      return null;
    }
  }

  function bindFcmListeners() {
    if (listenersBound) return;
    const plug = getFcmPlugin();
    if (!plug || typeof plug.addListener !== 'function') return;
    listenersBound = true;

    plug.addListener('tokenReceived', (event) => {
      const token = event && event.token;
      if (!token || token === fcmTokenCached) return;
      fcmTokenCached = token;
      st().fcmToken = token;
      App.saveState();
      scheduleEnroll();
    }).catch(() => { listenersBound = false; });

    // Foreground: FCM does not display messages itself → show through the app's notification pipeline
    plug.addListener('notificationReceived', (event) => {
      const n = event && event.notification;
      if (!n || !App.state || !App.state.session) return;
      const data = (event.notification && event.notification.data) || {};
      if (typeof App.pushNotif === 'function') {
        App.pushNotif(n.title || '', n.body || '', {
          fireOs: true,
          category: data.category || 'services',
          tone: data.tone || 'info',
          route: parseDataRoute(data.route),
          force: data.tone === 'danger'
        });
        App.saveState();
      }
      if ((data.category === 'meals') && typeof App.syncMealsData === 'function' && !isDemoSession(App.state.session)) {
        App.syncMealsData({ silent: true }).catch(() => {});
      }
      renderCloudCard();
    }).catch(() => { listenersBound = false; });

    plug.addListener('notificationActionPerformed', (event) => {
      const data = (event && event.notification && event.notification.data) || {};
      const route = parseDataRoute(data.route);
      if (route && typeof App.applyNotificationRoute === 'function') {
        setTimeout(() => App.applyNotificationRoute(route), 350);
      }
      refreshStatus({ force: true }).catch(() => {});
    }).catch(() => { listenersBound = false; });
  }

  // ====== UI ======
  function fmtTime(ms) {
    const n = Number(ms) || 0;
    if (!n || n > Date.now() + 86400000 * 400) return '';
    const d = App.getAlgeriaToday();
    // Show Algeria wall-clock for the epoch
    const dz = new Date(n + 3600000);
    const sameDay = App.formatDateISO(dz) === App.formatDateISO(d);
    const hm = `${String(dz.getUTCHours()).padStart(2, '0')}:${String(dz.getUTCMinutes()).padStart(2, '0')}`;
    return sameDay ? hm : `${App.formatDateISO(dz).slice(5)} ${hm}`;
  }

  function renderCloudCard() {
    const box = App.$('cloudAutoCard');
    if (!box) return;
    const esc = App.escapeHtml;
    if (!available()) {
      box.classList.add('hidden');
      return;
    }
    box.classList.remove('hidden');
    const ca = st();
    const status = ca.lastStatus;
    const active = Boolean(ca.enabled && ca.enrolled);
    let badgeCls = 'tag-warn';
    let badgeTxt = T('غير مفعل');
    let line = T('شغّله ليحجز ويشرف من السحابة حتى لو أُغلق هاتفك تماماً.');
    if (!ca.enabled) {
      badgeCls = 'tag-warn';
      badgeTxt = T('متوقف');
      line = T('الحجز ومراقبة العلامات يعملان من هذا الجهاز فقط عند تشغيله.');
    } else if (ca.lastError && !ca.lastOkAt) {
      badgeCls = 'tag-danger';
      badgeTxt = T('غير متصل');
      line = T('تعذّر الاتصال بخدمة الأتمتة — يعمل النظام من الجهاز كخطة بديلة.');
    } else if (ca.enrolled && status && status.reachable && status.reachable.mesrs && status.reachable.mesrs !== 'ok') {
      badgeCls = 'tag-danger';
      badgeTxt = T('الخادم محجوب');
      line = T('الخدمة السحابية لا تستطيع الوصول إلى خوادم الوزارة حالياً — يعمل النظام من الجهاز كخطة بديلة.');
    } else if (ca.enrolled && ca.lastOkAt && Date.now() - ca.lastOkAt >= FALLBACK_AFTER_MS) {
      badgeCls = 'tag-warn';
      badgeTxt = T('انقطع الاتصال');
      line = T('لم يتم التواصل مع الخدمة منذ يومين — يعمل النظام من الجهاز كخطة بديلة.');
    } else if (ca.enrolled && ca.lastOkAt) {
      badgeCls = 'tag-ok';
      badgeTxt = T('يعمل من السحابة');
      const last = fmtTime(status && status.lastRunAt);
      const next = fmtTime(ca.enabled && (status && status.nextMealAt));
      const parts = [];
      if (last) parts.push(`${T('آخر فحص')} ${last}`);
      if (next) parts.push(`${T('الحجز القادم')} ${next}`);
      line = parts.length ? parts.join(' · ') : T('مُسجّل في السحابة — سيحجز ويراقب العلامات حتى لو أُغلق هاتفك.');
    } else if (ca.enrolled) {
      badgeCls = 'tag-ok';
      badgeTxt = T('مُسجّل');
      line = T('مُسجّل في السحابة — سيحجز ويراقب العلامات حتى لو أُغلق هاتفك.');
    }
    const expired = Boolean(ca.enrolled && status && status.authExpired);
    const hasNativePush = Boolean(getFcmPlugin());
    const pushNote = active && !hasNativePush && isNativeCapacitor()
      ? ''
      : '';
    box.innerHTML = `
      <div class="auto-hero-top">
        <div class="auto-hero-lead">
          <span class="auto-hero-ico ${active ? 'is-on' : ''}" aria-hidden="true">${App.ICONS.cloud || App.ICONS.shield || ''}</span>
          <div class="auto-hero-copy">
            <div class="auto-hero-title">${esc(T('الأتمتة السحابية'))}</div>
            <div class="auto-hero-sub">${esc(line)}</div>
          </div>
        </div>
        <label class="switch" aria-label="${esc(T('تشغيل الأتمتة السحابية'))}">
          <input id="cloudAutoToggle" type="checkbox" ${ca.enabled ? 'checked' : ''} />
          <span class="switch-track"></span>
        </label>
      </div>
      ${expired ? `
        <div class="policy-banner" style="margin-top:12px">
          <span style="flex-shrink:0;margin-top:1px">${App.ICONS.lock || ''}</span>
          <div class="policy-banner-txt">
            <div class="xs bold">${esc(T('انتهت جلسة PROGRES في السحابة'))}</div>
            <div class="xs">${esc(T('اضغط «تسجيل الدخول مجددًا» — يُرسل رمز الجلسة الجديد تلقائياً وتُستأنف الأتمتة.'))}</div>
          </div>
          <button type="button" class="btn btn-primary btn-sm" data-action="cloud-relogin">${esc(T('تسجيل الدخول مجددًا'))}</button>
        </div>` : ''}
      <div class="auto-copy-row">
        <button type="button" class="auto-copy-btn" data-action="cloud-sync-now">${esc(T('مزامنة الآن'))}</button>
        <span class="tag ${badgeCls}">${esc(badgeTxt)}</span>
      </div>
      <div class="xs muted" style="margin-top:8px">${esc(T('يُحفظ رمز الجلسة فقط (وليس كلمة المرور) مشفّراً على الخادم، ويُحذف عند انتهائه أو تسجيل الخروج.'))}</div>
      ${pushNote}
    `;
  }

  async function setEnabled(on) {
    const ca = st();
    ca.enabled = Boolean(on);
    App.saveState();
    if (on) {
      if (isNativeCapacitor()) await ensureFcmToken({ requestPermission: true });
      const res = await enroll('toggle-on');
      if (res && res.ok) {
        App.showToast(T('تم تفعيل الأتمتة السحابية — سيتم الحجز ومراقبة العلامات حتى لو أُغلق هاتفك'), 'ok');
      } else if (res && res.status === 401) {
        App.showToast(T('انتهت الجلسة أو بيانات الدخول غير صحيحة'), 'danger');
      } else if (res && res.status === 502) {
        App.showToast(T('تعذّر الوصول إلى خوادم الوزارة من الخدمة السحابية حالياً'), 'danger');
      } else {
        App.showToast(T('تعذّر الاتصال بخدمة الأتمتة — سيُعاد تلقائياً لاحقاً'), '');
      }
    } else {
      await unenroll();
      App.showToast(T('تم إيقاف الأتمتة السحابية — يعمل النظام من الجهاز فقط'), '');
    }
    if (typeof App.syncNativeBackgroundConfig === 'function') App.syncNativeBackgroundConfig();
    renderCloudCard();
  }

  function requestRelogin() {
    // Ask the user to sign in again inside the app; the password never leaves the app.
    if (typeof App.showLoginScreen === 'function') {
      App.showLoginScreen(T('انتهت جلسة PROGRES — أدخل رقم التسجيل وكلمة المرور لتجديدها. برنامجك محفوظ وسيُستأنف تلقائياً.'));
    }
  }

  // ====== Boot ======
  async function init() {
    ensureState();
    await loadConfig();
    if (!available()) return null;
    bindFcmListeners();
    const sess = sessionToken();
    if (sess && st().enabled) {
      await ensureFcmToken({ requestPermission: Boolean(App.state.localNotifEnabled) && isNativeCapacitor() });
      await refreshStatus({ force: !st().lastStatusAt });
      scheduleEnroll(1500);
    }
    renderCloudCard();
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && sessionToken() && st().enabled) {
        refreshStatus().catch(() => {});
      }
    });
    return config;
  }

  Object.assign(App, {
    initCloudAutomation: init,
    cloudAutomationAvailable: available,
    cloudAutomationTakesOver: takesOver,
    enrollCloudAutomation: enroll,
    scheduleCloudEnroll: scheduleEnroll,
    unenrollCloudAutomation: unenroll,
    refreshCloudStatus: refreshStatus,
    renderCloudCard,
    setCloudAutomationEnabled: setEnabled,
    cloudRelogin: requestRelogin,
    ensureFcmToken
  });
})(window);
