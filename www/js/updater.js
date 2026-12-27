(function (global) {
  'use strict';

  const App = global.WebetuApp;
  const VERSION_MANIFEST_URL = 'https://raw.githubusercontent.com/bessghiermohamed/Progress-Alpha/main/version.json';
  const FALLBACK_APK_URL = 'https://github.com/bessghiermohamed/Progress-Alpha/releases/latest/download/Progress-Plus.apk';

  function parseSemver(v) {
    const raw = String(v || '0.0.0').trim().replace(/^v/i, '').split('+')[0];
    const dashIdx = raw.indexOf('-');
    const coreStr = dashIdx >= 0 ? raw.slice(0, dashIdx) : raw;
    const preStr = dashIdx >= 0 ? raw.slice(dashIdx + 1) : '';
    const parts = coreStr.split('.').map(n => parseInt(n, 10));
    const pre = preStr ? preStr.split('.').filter(Boolean) : [];
    return {
      core: [parts[0] || 0, parts[1] || 0, parts[2] || 0],
      pre
    };
  }

  function compareVersions(a, b) {
    const pa = parseSemver(a);
    const pb = parseSemver(b);
    for (let i = 0; i < 3; i++) {
      if (pa.core[i] !== pb.core[i]) return pa.core[i] > pb.core[i] ? 1 : -1;
    }
    // SemVer: a pre-release (e.g. 3.4.3-beta.14) has lower precedence than the stable release (3.4.3)
    const aHasPre = pa.pre.length > 0;
    const bHasPre = pb.pre.length > 0;
    if (!aHasPre && !bHasPre) return 0;
    if (aHasPre && !bHasPre) return -1;
    if (!aHasPre && bHasPre) return 1;
    const len = Math.max(pa.pre.length, pb.pre.length);
    for (let i = 0; i < len; i++) {
      if (i >= pa.pre.length) return -1;
      if (i >= pb.pre.length) return 1;
      const sa = pa.pre[i];
      const sb = pb.pre[i];
      const na = /^\d+$/.test(sa);
      const nb = /^\d+$/.test(sb);
      if (na && nb) {
        const diff = parseInt(sa, 10) - parseInt(sb, 10);
        if (diff !== 0) return diff > 0 ? 1 : -1;
      } else if (na !== nb) {
        return na ? -1 : 1;
      } else if (sa !== sb) {
        return sa > sb ? 1 : -1;
      }
    }
    return 0;
  }

  function isSafeUpdateUrl(urlStr) {
    try {
      const u = new URL(String(urlStr || ''));
      if (u.protocol !== 'https:') return false;
      if (u.username || u.password) return false;
      if (u.port && u.port !== '443') return false;
      const host = u.hostname.toLowerCase();
      const pathLower = u.pathname.toLowerCase();
      if (host === 'github.com' || host === 'raw.githubusercontent.com') {
        return pathLower.startsWith('/bessghiermohamed/progress-alpha/');
      }
      if (host === 'objects.githubusercontent.com') {
        return pathLower.length > 1;
      }
      return false;
    } catch (_) {
      return false;
    }
  }

  async function fetchRemoteVersionManifest() {
    const url = `${VERSION_MANIFEST_URL}?t=${Date.now()}`;
    const nativeHttp = (global.Capacitor && global.Capacitor.Plugins && global.Capacitor.Plugins.CapacitorHttp) || null;
    if (nativeHttp && typeof nativeHttp.request === 'function') {
      const res = await nativeHttp.request({
        url,
        method: 'GET',
        headers: { 'Accept': 'application/json', 'Cache-Control': 'no-cache' },
        connectTimeout: 10000,
        readTimeout: 10000
      });
      if (Number(res.status || 0) < 200 || Number(res.status || 0) >= 300) {
        throw new Error(`HTTP ${res.status}`);
      }
      return typeof res.data === 'string' ? JSON.parse(res.data) : res.data;
    }

    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), 10000) : null;
    try {
      const res = await fetch(url, { cache: 'no-store', ...(ctrl ? { signal: ctrl.signal } : {}) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  function openExternalDownload(url) {
    const safeUrl = isSafeUpdateUrl(url) ? url : FALLBACK_APK_URL;
    try {
      const win = global.open(safeUrl, '_blank', 'noopener,noreferrer');
      if (!win) global.location.href = safeUrl;
    } catch (_) {
      global.location.href = safeUrl;
    }
  }

  function showForceUpdateOverlay(info) {
    const T = global.I18n ? global.I18n.t : (s => s);
    const { $, escapeHtml, APP_VERSION } = App;
    const ov = $('updateOverlay');
    if (!ov) return;
    const apkUrl = isSafeUpdateUrl(info.apkUrl) ? info.apkUrl : FALLBACK_APK_URL;
    const targetVer = info.latestVersion || info.minRequiredVersion || APP_VERSION;
    const notes = info.notes || T('يتوفر إصدار جديد يتضمن إصلاحات وتحسينات ضرورية لاستمرار عمل التطبيق.');

    App.ui.forceUpdateActive = true;
    App.ui.updateDownloadUrl = apkUrl;

    ov.innerHTML = `
      <div class="update-card" role="alertdialog" aria-modal="true" aria-labelledby="forceUpdTitle">
        <div class="update-icon">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
            <polyline points="7 10 12 15 17 10"/>
            <line x1="12" y1="15" x2="12" y2="3"/>
          </svg>
        </div>
        <h2 id="forceUpdTitle" class="update-title">${escapeHtml(T('تحديث إجباري مطلوب'))}</h2>
        <div class="update-ver-row ltr">
          <span class="tag">v${escapeHtml(APP_VERSION)}</span>
          <span class="muted">→</span>
          <span class="tag tag-ok">v${escapeHtml(targetVer)}</span>
        </div>
        <p class="update-notes">${escapeHtml(notes)}</p>
        <button type="button" class="btn btn-primary" data-action="download-app-update">${escapeHtml(T('تحديث التطبيق الآن'))}</button>
        <button type="button" class="btn btn-soft btn-sm" style="width:100%" data-action="recheck-app-update">${escapeHtml(T('إعادة التحقق'))}</button>
      </div>
    `;
    ov.classList.remove('hidden');
  }

  function hideForceUpdateOverlay() {
    App.ui.forceUpdateActive = false;
    const ov = App.$('updateOverlay');
    if (ov) {
      ov.classList.add('hidden');
      ov.innerHTML = '';
    }
  }

  function showOptionalUpdateSheet(info) {
    const T = global.I18n ? global.I18n.t : (s => s);
    const { escapeHtml, openSheet, APP_VERSION } = App;
    const apkUrl = isSafeUpdateUrl(info.apkUrl) ? info.apkUrl : FALLBACK_APK_URL;
    const targetVer = info.latestVersion || APP_VERSION;
    const notes = info.notes || T('يتوفر إصدار جديد من Progress group 1 مع تحسينات في الأداء والتجربة.');

    App.ui.updateDownloadUrl = apkUrl;
    openSheet(`
      <div class="sheet-title">
        <span>${escapeHtml(T('تحديث جديد متوفر'))}</span>
        <span class="tag tag-ok ltr">v${escapeHtml(targetVer)}</span>
      </div>
      <div class="update-ver-row ltr" style="justify-content:flex-start;margin-bottom:10px">
        <span class="xs muted">${escapeHtml(T('الإصدار الحالي: v{v}', { v: APP_VERSION }))}</span>
      </div>
      <p class="sm muted" style="margin-bottom:16px;line-height:1.65;white-space:pre-line">${escapeHtml(notes)}</p>
      <div class="hero-row">
        <button type="button" class="btn btn-soft" style="flex:1" data-action="dismiss-optional-update" data-ver="${escapeHtml(targetVer)}">${escapeHtml(T('لاحقاً'))}</button>
        <button type="button" class="btn btn-primary" style="flex:1.4" data-action="download-app-update">${escapeHtml(T('تحميل التحديث'))}</button>
      </div>
    `);
  }

  function applyUpdateManifest(manifest, { manual = false } = {}) {
    const T = global.I18n ? global.I18n.t : (s => s);
    if (!manifest || typeof manifest !== 'object') return false;
    const current = App.APP_VERSION;
    const minReq = String(manifest.minRequiredVersion || '').trim();
    const latest = String(manifest.latestVersion || '').trim();
    const apkUrl = isSafeUpdateUrl(manifest.apkUrl) ? manifest.apkUrl : FALLBACK_APK_URL;
    const notes = String(manifest.notes || '').trim();

    if (minReq && compareVersions(current, minReq) < 0) {
      const payload = { minRequiredVersion: minReq, latestVersion: latest || minReq, apkUrl, notes };
      App.state.forcedUpdate = payload;
      App.saveState();
      showForceUpdateOverlay(payload);
      return true;
    }

    // Clear stale forced update once user has updated
    if (App.state.forcedUpdate) {
      App.state.forcedUpdate = null;
      App.saveState();
      hideForceUpdateOverlay();
    }

    if (latest && compareVersions(current, latest) < 0) {
      if (App.state.session && typeof App.pushNotif === 'function') {
        const upTitle = T('تحديث التطبيق متوفر');
        const upBody = T('الإصدار v{v} متاح الآن للتحميل', { v: latest });
        const already = (App.state.notifs || []).some(n => n && n.title === upTitle && n.body === upBody);
        if (!already) {
          App.pushNotif(upTitle, upBody, { category: 'services', tone: 'info' });
          App.saveState();
        }
      }
      if (manual || App.state.dismissedUpdateVersion !== latest) {
        showOptionalUpdateSheet({ latestVersion: latest, apkUrl, notes });
      }
      return true;
    }

    if (manual) {
      App.showToast(T('أنت تستخدم أحدث إصدار (v{v})', { v: current }), 'ok');
    }
    return false;
  }

  async function checkForAppUpdates({ manual = false } = {}) {
    const T = global.I18n ? global.I18n.t : (s => s);
    // Enforce cached forced update immediately even when offline
    if (App.state.forcedUpdate && App.state.forcedUpdate.minRequiredVersion) {
      if (compareVersions(App.APP_VERSION, App.state.forcedUpdate.minRequiredVersion) < 0) {
        showForceUpdateOverlay(App.state.forcedUpdate);
      } else {
        App.state.forcedUpdate = null;
        App.saveState();
        hideForceUpdateOverlay();
      }
    }

    try {
      const manifest = await fetchRemoteVersionManifest();
      return applyUpdateManifest(manifest, { manual });
    } catch (_) {
      if (manual) {
        App.showToast(T('تعذّر التحقق من التحديثات — تأكد من الاتصال بالإنترنت'), 'danger');
      }
      return false;
    }
  }

  Object.assign(App, {
    compareVersions,
    isSafeUpdateUrl,
    openExternalDownload,
    showForceUpdateOverlay,
    hideForceUpdateOverlay,
    checkForAppUpdates
  });
})(window);
