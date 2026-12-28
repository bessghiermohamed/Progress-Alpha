(function (global) {
  'use strict';

  const App = global.WebetuApp;
  const AUTO_SYNC_INTERVAL_MS = 15 * 60 * 1000;      // 15 minutes in foreground (gentle on MESRS servers)
  const VISIBILITY_SYNC_MIN_GAP_MS = 5 * 60 * 1000;  // Minimum 5 minutes between resume/auto syncs
  const MANUAL_SYNC_COOLDOWN_MS = 30 * 1000;         // Minimum 30 seconds between manual refresh taps
  const PROFILE_TTL_MS = 24 * 60 * 60 * 1000;        // Academic profile & photos cached for 24h
  const SLOW_STUDY_TTL_MS = 6 * 60 * 60 * 1000;      // Timetable, groups, debts, absences cached for 6h

  const T = (s, v) => (global.I18n ? global.I18n.t(s, v) : s);

  function closeLoginLangMenu() {
    const menu = App.$('loginLangMenu');
    const btn = App.$('btnLoginLang');
    if (menu) menu.classList.add('hidden');
    if (btn) {
      btn.classList.remove('is-open');
      btn.setAttribute('aria-expanded', 'false');
    }
  }

  function syncLangChips() {
    const cur = global.I18n ? global.I18n.getLang() : 'ar';
    const codeEl = App.$('loginLangCode');
    if (codeEl) codeEl.textContent = cur.toUpperCase();
    document.querySelectorAll('.lang-opt[data-action="set-lang"]').forEach((btn) => {
      const isCur = btn.dataset.val === cur;
      btn.classList.toggle('active', isCur);
      btn.setAttribute('aria-checked', isCur ? 'true' : 'false');
    });
  }

  function getStudyTopbarTitle() {
    const { studyTab, ttMode, gradeKind } = App.ui;
    if (studyTab === 'timetable') return ttMode === 'exams' ? 'الجدول الزمني للامتحانات' : 'الجدول الزمني';
    if (studyTab === 'grades') return gradeKind === 'cc' ? 'التقييم المستمر' : 'علامات الامتحانات';
    if (studyTab === 'bilan') return 'كشف النقاط';
    if (studyTab === 'status') return 'الوضعية الإدارية الكاملة';
    return App.TAB_TITLES.study || 'الدراسة';
  }

  function applyLanguageUi() {
    if (global.I18n) global.I18n.applyDom();
    syncLangChips();
    const titleEl = App.$('topbarTitle');
    if (titleEl && App.TAB_TITLES[App.ui.activeTab]) {
      const rawTitle = App.ui.activeTab === 'study' ? getStudyTopbarTitle() : App.TAB_TITLES[App.ui.activeTab];
      titleEl.textContent = T(rawTitle);
    }
    if (App.state && App.state.session && App.state.session.token) {
      renderActiveView();
    }
  }

  function renderActiveView() {
    App.renderTopbarAvatar();
    App.updateNotifDot();
    if (App.ui.activeTab === 'home') App.renderHome();
    else if (App.ui.activeTab === 'cards') App.renderCards();
    else if (App.ui.activeTab === 'study') App.renderStudy();
    else if (App.ui.activeTab === 'meals') App.renderMeals();
    else if (App.ui.activeTab === 'transport') App.renderTransport();
  }

  function switchTab(tab) {
    if (tab === 'auto-meals') {
      App.ui.mealMode = 'auto';
      tab = 'meals';
    }
    if (!App.TAB_TITLES[tab]) return;
    App.ui.activeTab = tab;
    const rawTitle = tab === 'study' ? getStudyTopbarTitle() : App.TAB_TITLES[tab];
    App.$('topbarTitle').textContent = T(rawTitle);
    document.querySelectorAll('.view').forEach(v => v.classList.toggle('active', v.id === `view-${tab}`));
    document.querySelectorAll('.nav-item').forEach(b => b.classList.toggle('active', b.dataset.nav === tab));
    const tb = App.$('topbarTitle') && App.$('topbarTitle').closest('.topbar');
    if (tb) {
      tb.classList.toggle('home-mode', tab === 'home');
      tb.classList.toggle('is-subview', tab === 'study' || tab === 'meals' || tab === 'transport');
    }
    renderActiveView();
    if (tab === 'meals' && App.state.session && App.state.profile && !App.state.depots.length && !App.ui.depotsLoading) {
      App.syncMealsData({ silent: false });
    }
    if (tab === 'transport' && App.state.session && App.state.profile && !App.state.apiBuses.length && !App.ui.busSearching && !App.ui.wilayaBusAutoTried) {
      App.loadWilayaBuses({ silent: true });
    }
  }

  function switchStudyTab(sub) {
    App.ui.studyTab = sub;
    if (App.ui.activeTab === 'study' && App.$('topbarTitle')) {
      App.$('topbarTitle').textContent = T(getStudyTopbarTitle());
    }
    document.querySelectorAll('[data-study-tab]').forEach(b => b.classList.toggle('active', b.dataset.studyTab === sub));
    ['grades', 'bilan', 'timetable', 'status'].forEach(k => {
      App.$(`study-${k}`).classList.toggle('hidden', k !== sub);
    });
    App.renderStudy();
  }

  function setSyncSpinning(spinning) {
    const btn = App.$('btnSyncNow');
    if (btn) {
      btn.classList.toggle('is-spinning', Boolean(spinning));
      btn.disabled = Boolean(spinning);
    }
  }

  function getBackgroundSyncPlugin() {
    return (global.Capacitor && global.Capacitor.Plugins && global.Capacitor.Plugins.BackgroundSync) || null;
  }

  async function syncNativeBackgroundConfig() {
    const plug = getBackgroundSyncPlugin();
    if (!plug || typeof plug.configure !== 'function') return;
    const { state, api } = App;
    if (!state.session || !state.session.token) {
      try { await plug.clear(); } catch (_) {}
      return;
    }
    // When the cloud service is responsible for meals + grades, the on-device worker stands down
    // (it only keeps acting as fallback when the cloud is unconfigured / unreachable / stale).
    const cloudTakeover = App.state.session.isDemo ? false : (typeof App.cloudAutomationTakesOver === 'function' && App.cloudAutomationTakesOver());
    if (typeof App.scheduleCloudEnroll === 'function') App.scheduleCloudEnroll();
    const prof = state.profile || {};
    const dia = prof.dia || {};
    const todayISO = App.formatDateISO(App.getAlgeriaToday());
    const knownBookedDates = Array.from(new Set(
      (state.reservations || [])
        .map(r => String(r.date_reserve || r.date || '').slice(0, 10))
        .filter(dt => dt && dt >= todayISO)
    )).sort();
    const depotNames = {};
    (state.depots || []).forEach(d => {
      const id = App.getDepotIdVal(d);
      if (id) depotNames[id] = App.formatDepotLabel(d, id);
    });
    const autoMealsPayload = {
      durationDays: Number((state.autoMeals && state.autoMeals.durationDays) ?? 0),
      untilDate: String((state.autoMeals && state.autoMeals.untilDate) || ''),
      batchDays: 3,
      renewThreshold: 0,
      lastAutoDate: (state.autoMeals && state.autoMeals.lastAutoDate) || '',
      defaultDepotId: App.getDefaultDepotId(),
      depotNames,
      knownBookedDates,
      plan: (state.autoMeals && state.autoMeals.plan) || {}
    };
    try {
      await plug.configure({
        token: String(state.session.token || ''),
        uuid: String(state.session.uuid || ''),
        lang: global.I18n ? global.I18n.getLang() : 'ar',
        diaId: dia.id != null ? String(dia.id) : '',
        ofId: (dia.ouvertureOffreFormationId || dia.offreFormationId) != null ? String(dia.ouvertureOffreFormationId || dia.offreFormationId) : '',
        nivId: dia.niveauId != null ? String(dia.niveauId) : '',
        wilaya: prof.wilaya != null ? String(prof.wilaya) : '',
        residence: prof.residence != null ? String(prof.residence) : '',
        onouToken: String(state.session.onouToken || ''),
        onouBase: String(api.onouBase || 'https://gs-api.onou.dz/api'),
        localNotifEnabled: Boolean(state.localNotifEnabled) && !cloudTakeover,
        autoMealsEnabled: Boolean(state.autoMeals && state.autoMeals.enabled) && !cloudTakeover,
        autoMealsJson: JSON.stringify(autoMealsPayload),
        gradeFingerprintsJson: JSON.stringify(state.gradeFingerprints || {}),
        appealFingerprintsJson: JSON.stringify(state.appealFingerprints || {}),
        changeFingerprintsJson: JSON.stringify(state.changeFingerprints || {})
      });
    } catch (_) {}
  }

  async function consumeNativeBackgroundUpdates() {
    const plug = getBackgroundSyncPlugin();
    if (!plug || typeof plug.consumePendingState !== 'function') return;
    try {
      const res = await plug.consumePendingState();
      if (!res) return;
      let changed = false;

      if (res.pendingNotifsJson) {
        const list = JSON.parse(res.pendingNotifsJson);
        if (Array.isArray(list) && list.length) {
          const core = global.NotifCore;
          const dzNow = App.getAlgeriaToday();
          const fallbackDate = App.formatDateISO(dzNow);
          const normalized = list.map(item => {
            if (!item || typeof item !== 'object') return item;
            const cat = core ? core.inferCategory(item.title, item.category) : (item.category || 'services');
            return {
              ...item,
              category: cat,
              tone: core ? core.inferTone(item.title, item.tone) : (item.tone || 'info'),
              route: core ? core.inferRoute(cat, item.title, item.route) : (item.route || null),
              date: item.date || fallbackDate
            };
          });
          App.state.notifs = [...normalized.reverse(), ...(App.state.notifs || [])].slice(0, 60);
          App.updateNotifDot();
          changed = true;
        }
      }
      if (res.pendingAutoLogsJson) {
        const bgLogs = JSON.parse(res.pendingAutoLogsJson);
        if (Array.isArray(bgLogs) && bgLogs.length) {
          if (!Array.isArray(App.state.autoMeals.logs)) App.state.autoMeals.logs = [];
          const seen = new Set(App.state.autoMeals.logs.map(l => l && l.id));
          const fresh = bgLogs.filter(l => l && l.id && !seen.has(l.id));
          if (fresh.length) {
            App.state.autoMeals.logs = [...fresh.reverse(), ...App.state.autoMeals.logs].slice(0, 40);
            changed = true;
          }
        }
      }
      if (res.autoMealsJson) {
        const bgAuto = JSON.parse(res.autoMealsJson);
        if (bgAuto && bgAuto.lastAutoDate && bgAuto.lastAutoDate > String(App.state.autoMeals.lastAutoDate || '')) {
          App.state.autoMeals.lastAutoDate = bgAuto.lastAutoDate;
          changed = true;
        }
        if (bgAuto && bgAuto.expired === true && App.state.autoMeals.enabled) {
          App.state.autoMeals.enabled = false;
          changed = true;
        }
      }
      if (res.onouToken && App.state.session && !App.state.session.onouToken) {
        App.state.session.onouToken = res.onouToken;
        changed = true;
      }
      if (res.authExpired === true) {
        if (App.state && App.state.session && typeof App.showToast === 'function') {
          App.showToast(T('انتهت جلسة PROGRES في الخلفية — يرجى تسجيل الدخول مجددًا لاستئناف الحجز التلقائي ومراقبة العلامات'), 'danger');
        }
      }
      if (res.gradeFingerprintsJson) {
        const g = JSON.parse(res.gradeFingerprintsJson);
        if (g && Object.keys(g).length) {
          App.state.gradeFingerprints = { ...(App.state.gradeFingerprints || {}), ...g };
          changed = true;
        }
      }
      if (res.appealFingerprintsJson) {
        const a = JSON.parse(res.appealFingerprintsJson);
        if (a && Object.keys(a).length) {
          App.state.appealFingerprints = { ...(App.state.appealFingerprints || {}), ...a };
          changed = true;
        }
      }
      if (res.changeFingerprintsJson) {
        const c = JSON.parse(res.changeFingerprintsJson);
        if (c && Object.keys(c).length) {
          App.state.changeFingerprints = { ...(App.state.changeFingerprints || {}), ...c };
          changed = true;
        }
      }
      if (changed) App.saveState();
    } catch (_) {}
  }

  async function syncAllData({ silent = true, force = false, manual = false } = {}) {
    const { state, ui, api, showToast } = App;
    if (!state.session || ui.syncInFlight) return;
    if (state.session.isDemo) {
      if (!silent) showToast('وضع المعاينة الافتراضي — البيانات تجريبية', 'ok');
      return;
    }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      if (!silent) showToast(T('لا يوجد اتصال بالإنترنت حالياً'), 'danger');
      return;
    }
    if (!state.syncMeta) state.syncMeta = { profileAt: 0, slowStudyAt: 0, depotsAt: 0, lastSyncAt: 0 };

    const now = Date.now();
    const lastSync = Math.max(Number(ui.lastSyncAt || 0), Number(state.syncMeta.lastSyncAt || 0));

    if (manual && lastSync && (now - lastSync) < MANUAL_SYNC_COOLDOWN_MS) {
      showToast(T('البيانات محدّثة للتو — انتظر بضع ثوانٍ'), '');
      return;
    }
    if (!force && !manual && lastSync && (now - lastSync) < VISIBILITY_SYNC_MIN_GAP_MS) {
      return;
    }
    if (!manual && api.isServerCoolingDown && api.isServerCoolingDown()) {
      return;
    }

    ui.syncInFlight = true;
    setSyncSpinning(true);
    try {
      await consumeNativeBackgroundUpdates();
      await api.fetchConfig(false);

      const needProfile = manual
        || !state.profile
        || !state.profile.dia
        || !state.profile.dia.id
        || (now - Number(state.syncMeta.profileAt || 0)) >= PROFILE_TTL_MS;

      let profile = state.profile;
      if (needProfile) {
        profile = await api.fetchAcademicProfile(state.session.token, state.session.uuid, state.profile);
        state.profile = profile;
        state.syncMeta.profileAt = Date.now();
      }

      const includeSlow = manual
        || !state.study
        || (now - Number(state.syncMeta.slowStudyAt || 0)) >= SLOW_STUDY_TTL_MS;

      const study = await api.fetchStudyData(state.session.token, state.session.uuid, profile && profile.dia, {
        existingStudy: state.study,
        includeSlow
      });
      if (includeSlow) state.syncMeta.slowStudyAt = Date.now();

      App.detectNewGrades(study, profile);
      state.study = study;
      ui.lastSyncAt = Date.now();
      state.syncMeta.lastSyncAt = ui.lastSyncAt;

      App.saveState();
      renderActiveView();

      await App.syncMealsData({ silent: true, forceDepots: false });
      await App.scheduleLocalReminders();

      if (state.autoMeals.enabled) {
        await App.runAutoBooking(true);
      }
      await syncNativeBackgroundConfig();
      if (!silent) showToast(T('تم تحديث البيانات بنجاح'), 'ok');
    } catch (err) {
      if (err && (err.status === 401 || err.status === 403)) {
        clearSensitiveUserData();
        showLoginScreen();
        showToast(T('انتهت الجلسة، يرجى إعادة الدخول'), 'danger');
      } else if (!silent) {
        showToast(err.message || T('تعذّر تحديث البيانات'), 'danger');
      }
    } finally {
      ui.syncInFlight = false;
      setSyncSpinning(false);
    }
  }

  function clearSensitiveUserData() {
    const empty = App.defaultState();
    const { state, ui, $ } = App;
    // Revoke the cloud record first (needs the still-valid session token); nothing stays behind
    if (typeof App.unenrollCloudAutomation === 'function' && state.session && !state.session.isDemo) {
      try { App.unenrollCloudAutomation(); } catch (_) {}
    }
    const cloudState = state.cloudAutomation ? { ...state.cloudAutomation, enrolled: false, lastStatus: null, lastStatusAt: 0 } : state.cloudAutomation;
    state.session = null;
    state.profile = null;
    state.study = empty.study;
    state.yearArchiveCache = {};
    state.depots = [];
    state.reservations = [];
    state.notifs = [];
    state.gradeFingerprints = {};
    state.appealFingerprints = {};
    state.changeFingerprints = {};
    state.syncMeta = empty.syncMeta;
    ui.lastNotifError = '';
    ui.notifDiag = null;
    ui.lastSyncAt = 0;
    ui.wilayaBusAutoTried = false;
    ui.archiveDiaId = '';
    ui.archiveLoading = false;
    ui.mealMode = 'manual';
    ui.manualCustomDepots = false;
    ui.autoCustomDepots = false;
    ui.autoLogFilter = 'all';
    ui.autoBookingBusy = false;
    ui.notifFilter = 'all';
    ui.notifUnreadSnapshot = [];
    state.personalAbsences = {};
    ui.cardFlipped = false;
    ui.appealTarget = null;
    ui.gpaRows = [];
    ui.lastExportDataUrl = '';
    const passEl = $('loginPass');
    if (passEl) passEl.value = '';
    App.closeFullscreenCard();
    App.closeSheet(true);
    App.cancelManagedLocalNotifications();
    const bgPlug = getBackgroundSyncPlugin();
    if (bgPlug && typeof bgPlug.clear === 'function') {
      try { bgPlug.clear(); } catch (_) {}
    }
    state.cloudAutomation = cloudState;
    global.WebetuStorage.clearSessionOnly();
    App.saveState();
  }

  function showLoginScreen(notice) {
    App.closeFullscreenCard();
    App.$('appShell').classList.add('hidden');
    App.$('loginView').classList.remove('hidden');
    const remChk = App.$('loginRememberCheck');
    const rememberOn = App.state.rememberSession !== false;
    if (remChk) remChk.checked = rememberOn;
    const userEl = App.$('loginUser');
    if (userEl && rememberOn && App.state.lastUsername && !userEl.value) {
      userEl.value = String(App.state.lastUsername);
    }
    if (notice && typeof App.showToast === 'function') App.showToast(notice, 'danger');
  }

  function showAppShell() {
    App.$('loginView').classList.add('hidden');
    App.$('appShell').classList.remove('hidden');
    renderActiveView();
  }

  // ====== Event Delegation (100% CSP/XSS-Safe) ======
  document.addEventListener('click', async (e) => {
    const { $, ui, state, api, ICONS, MEALS, QRGen, escapeHtml, showToast, getAlgeriaToday, formatDateISO, addDays } = App;

    const navEl = e.target.closest('[data-nav]');
    if (navEl) {
      const target = navEl.dataset.nav;
      const sub = navEl.dataset.studySub;
      if (target === 'study' && sub) ui.studyStandalone = true;
      switchTab(target);
      if (target === 'study' && sub) switchStudyTab(sub);
      return;
    }

    const stBtn = e.target.closest('[data-study-tab]');
    if (stBtn) { switchStudyTab(stBtn.dataset.studyTab); return; }

    const gkBtn = e.target.closest('[data-grade-kind]');
    if (gkBtn) { ui.gradeKind = gkBtn.dataset.gradeKind; App.renderGrades(); return; }

    const ttmBtn = e.target.closest('[data-tt-mode]');
    if (ttmBtn) { ui.ttMode = ttmBtn.dataset.ttMode; App.renderTimetable(); return; }

    const ttdBtn = e.target.closest('[data-tt-day]');
    if (ttdBtn) { ui.ttDay = Number(ttdBtn.dataset.ttDay); App.renderTimetable(); return; }

    const mealModeBtn = e.target.closest('[data-meal-mode]');
    if (mealModeBtn) {
      ui.mealMode = mealModeBtn.dataset.mealMode === 'auto' ? 'auto' : 'manual';
      App.renderMeals();
      return;
    }

    const logFilterBtn = e.target.closest('[data-auto-log-filter]');
    if (logFilterBtn) {
      ui.autoLogFilter = logFilterBtn.dataset.autoLogFilter || 'all';
      App.renderAutoMeals();
      return;
    }

    const nfBtn = e.target.closest('[data-notif-filter]');
    if (nfBtn) {
      ui.notifFilter = nfBtn.dataset.notifFilter || 'all';
      App.openNotifsSheet({ markRead: false });
      return;
    }

    const mOffBtn = e.target.closest('[data-manual-off]');
    if (mOffBtn) {
      const off = Number(mOffBtn.dataset.manualOff);
      const cur = Array.isArray(ui.manualDays) ? [...ui.manualDays] : [1];
      const pos = cur.indexOf(off);
      if (pos >= 0) {
        if (cur.length > 1) cur.splice(pos, 1);
      } else {
        cur.push(off);
      }
      cur.sort((a, b) => a - b);
      ui.manualDays = cur.slice(0, 3);
      App.renderMeals();
      return;
    }

    const aDayBtn = e.target.closest('[data-auto-day]');
    if (aDayBtn) { ui.autoEditDay = Number(aDayBtn.dataset.autoDay); App.renderAutoMeals(); return; }

    const bfBtn = e.target.closest('[data-bus-filter]');
    if (bfBtn) { ui.busFilter = bfBtn.dataset.busFilter; App.renderTransport(); return; }

    const motifBtn = e.target.closest('[data-appeal-motif]');
    if (motifBtn && ui.appealTarget) {
      ui.appealTarget.motif = Number(motifBtn.dataset.appealMotif);
      document.querySelectorAll('[data-appeal-motif]').forEach(b => {
        const sel = Number(b.dataset.appealMotif) === ui.appealTarget.motif;
        b.classList.toggle('selected', sel);
        b.lastElementChild.innerHTML = sel ? ICONS.check : '';
      });
      return;
    }

    if (!e.target.closest('#loginLangWrap')) {
      closeLoginLangMenu();
    }

    const actEl = e.target.closest('[data-action]');
    if (!actEl) return;
    const action = actEl.dataset.action;

    if (typeof App.handleBourseAction === 'function' && App.handleBourseAction(action, actEl)) {
      return;
    }

    if (action === 'close-sheet-backdrop') {
      if (e.target === $('sheetBackdrop')) App.closeSheet();
      return;
    }

    if (action === 'confirm-yes' || action === 'confirm-no') {
      const fn = ui.pendingConfirm;
      ui.pendingConfirm = null;
      $('sheetBackdrop').classList.add('hidden');
      $('sheetContent').innerHTML = '';
      if (fn) fn(action === 'confirm-yes');
      return;
    }

    if (action === 'flip-card') {
      ui.cardFlipped = !ui.cardFlipped;
      $('officialCard3d').classList.toggle('is-flipped', ui.cardFlipped);
      return;
    }

    if (action === 'open-fs-card') {
      const vp = $('officialViewport');
      $('fsCardMount').appendChild(vp);
      $('fsCardOverlay').classList.remove('hidden');
      return;
    }

    if (action === 'close-fs-card') { App.closeFullscreenCard(); return; }
    if (action === 'close-sheet') { App.closeSheet(); return; }
    if (action === 'save-lockscreen-img') { await App.saveLockscreenImage(); return; }

    if (action === 'toggle-lang-menu') {
      const menu = $('loginLangMenu');
      const btn = $('btnLoginLang');
      if (menu && btn) {
        const willOpen = menu.classList.contains('hidden');
        menu.classList.toggle('hidden', !willOpen);
        btn.classList.toggle('is-open', willOpen);
        btn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
      }
      return;
    }

    if (action === 'set-lang') {
      const nextLang = actEl.dataset.val;
      closeLoginLangMenu();
      if (global.I18n && global.I18n.setLang(nextLang)) {
        state.lang = nextLang;
        App.saveState();
        applyLanguageUi();
        if (typeof App.syncPrefsToCloud === 'function') App.syncPrefsToCloud();
        if (state.session && state.session.token) {
          syncNativeBackgroundConfig();
          App.scheduleLocalReminders();
        }
        const sheetOpen = !$('sheetBackdrop').classList.contains('hidden');
        if (sheetOpen && actEl.closest('#sheetContent')) {
          App.openAccountSheet();
        }
        showToast(T('تم تغيير اللغة'), 'ok');
      } else {
        syncLangChips();
      }
      return;
    }

    if (action === 'toggle-theme-quick') {
      state.theme = state.theme === 'dark' ? 'light' : 'dark';
      App.saveState();
      App.applyTheme();
      if (typeof App.syncPrefsToCloud === 'function') App.syncPrefsToCloud();
      return;
    }

    if (action === 'set-theme') {
      state.theme = actEl.dataset.val;
      App.saveState();
      App.applyTheme();
      if (typeof App.syncPrefsToCloud === 'function') App.syncPrefsToCloud();
      App.openAccountSheet();
      return;
    }

    if (action === 'set-accent') {
      state.accent = actEl.dataset.val;
      App.saveState();
      App.applyTheme();
      if (typeof App.syncPrefsToCloud === 'function') App.syncPrefsToCloud();
      App.openAccountSheet();
      return;
    }

    if (action === 'clear-notifs') {
      state.notifs = [];
      ui.notifFilter = 'all';
      ui.notifUnreadSnapshot = [];
      App.saveState();
      App.updateNotifDot();
      App.openNotifsSheet({ markRead: false });
      return;
    }

    if (action === 'open-notif-prefs') {
      App.openNotifPrefsSheet();
      return;
    }

    if (action === 'open-notifs-back') {
      App.openNotifsSheet({ markRead: false });
      return;
    }

    if (action === 'send-test-notif') {
      const ok = App.pushNotif(
        T('إشعار تجريبي من Progress group 1'),
        T('الإشعارات تعمل بنجاح وستصلك تنبيهات الحجز والنقاط والامتحانات هنا.'),
        { category: 'services', tone: 'ok', fireOs: true, force: true }
      );
      App.saveState();
      if (ok) showToast(T('تم إرسال إشعار تجريبي'), 'ok');
      const sheetOpen = !$('sheetBackdrop').classList.contains('hidden');
      if (sheetOpen && actEl.closest('#sheetContent') && $('sheetContent').querySelector('.notif-filters')) {
        ui.notifFilter = 'all';
        App.openNotifsSheet({ markRead: false });
      }
      return;
    }

    if (action === 'enable-push') {
      actEl.disabled = true;
      try {
        await App.enablePushNotifications();
        showToast(T('تم تفعيل Push Notifications بنجاح'), 'ok');
      } catch (err) {
        showToast((err && err.message) || T('تعذّر تفعيل Push Notifications'), 'danger');
      } finally {
        actEl.disabled = false;
        if (typeof App.refreshPushStatusUI === 'function') App.refreshPushStatusUI();
        if (typeof App.refreshNotifDiagUI === 'function') App.refreshNotifDiagUI();
      }
      return;
    }

    if (action === 'disable-push') {
      actEl.disabled = true;
      try {
        await App.disablePushNotifications();
        showToast(T('تم إيقاف Push Notifications'), '');
      } catch (err) {
        showToast((err && err.message) || T('تعذّر إيقاف Push Notifications'), 'danger');
      } finally {
        actEl.disabled = false;
        if (typeof App.refreshPushStatusUI === 'function') App.refreshPushStatusUI();
      }
      return;
    }

    if (action === 'test-push') {
      actEl.disabled = true;
      try {
        await App.sendTestPushNotification();
        showToast(T('تم إرسال إشعار Push تجريبي'), 'ok');
      } catch (err) {
        showToast((err && err.message) || T('تعذّر إرسال إشعار Push'), 'danger');
      } finally {
        actEl.disabled = false;
        if (typeof App.refreshPushStatusUI === 'function') App.refreshPushStatusUI();
      }
      return;
    }

    if (action === 'cloud-toggle-auth-mode') {
      const mode = actEl.dataset.mode === 'signup' ? 'signup' : 'signin';
      if (typeof App.setCloudAuthMode === 'function') App.setCloudAuthMode(mode);
      return;
    }

    if (action === 'cloud-email-signin' || action === 'cloud-email-signup') {
      const form = actEl.closest('form');
      if (!form) return;
      if (e && typeof e.preventDefault === 'function') e.preventDefault();
      const emailInput = form.querySelector('input[name="email"]');
      const passInput = form.querySelector('input[name="password"]');
      const nameInput = form.querySelector('input[name="displayName"]');
      const email = emailInput ? emailInput.value.trim() : '';
      const password = passInput ? passInput.value : '';
      const displayName = nameInput ? nameInput.value.trim() : '';
      actEl.disabled = true;
      try {
        if (action === 'cloud-email-signup') {
          await App.signUpCloudEmail(email, password, displayName);
          showToast(T('تم إنشاء الحساب وإرسال رابط التفعيل إلى بريدك الإلكتروني'), 'ok');
        } else {
          const user = await App.signInCloudEmail(email, password);
          if (user && user.emailVerified) {
            showToast(T('تم تسجيل الدخول ومزامنة إعداداتك'), 'ok');
          } else {
            showToast(T('تم تسجيل الدخول. يرجى تفعيل بريدك الإلكتروني لبدء المزامنة'), '');
          }
        }
      } catch (err) {
        const code = err && err.code;
        let msg = (err && err.message) || T('تعذّر إتمام العملية');
        if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
          msg = T('البريد الإلكتروني أو كلمة المرور غير صحيحة');
        } else if (code === 'auth/email-already-in-use') {
          msg = T('هذا البريد الإلكتروني مستخدم بالفعل');
        } else if (code === 'auth/weak-password') {
          msg = T('كلمة المرور ضعيفة (6 أحرف على الأقل)');
        } else if (code === 'auth/invalid-email') {
          msg = T('صيغة البريد الإلكتروني غير صحيحة');
        }
        showToast(msg, 'danger');
      } finally {
        actEl.disabled = false;
        if (typeof App.refreshCloudSyncUI === 'function') App.refreshCloudSyncUI();
      }
      return;
    }

    if (action === 'cloud-reset-password') {
      const card = actEl.closest('.push-card');
      const emailInput = card ? card.querySelector('input[name="email"]') : null;
      const email = emailInput ? emailInput.value.trim() : '';
      actEl.disabled = true;
      try {
        await App.sendCloudPasswordReset(email);
        showToast(T('تم إرسال رابط إعادة تعيين كلمة المرور إلى بريدك الإلكتروني'), 'ok');
      } catch (err) {
        showToast((err && err.message) || T('تعذّر إرسال رابط إعادة التعيين'), 'danger');
      } finally {
        actEl.disabled = false;
      }
      return;
    }

    if (action === 'cloud-resend-verification') {
      actEl.disabled = true;
      try {
        await App.resendCloudVerificationEmail();
        showToast(T('تمت إعادة إرسال رابط التفعيل إلى بريدك الإلكتروني'), 'ok');
      } catch (err) {
        showToast((err && err.message) || T('تعذّر إرسال رابط التفعيل'), 'danger');
      } finally {
        actEl.disabled = false;
      }
      return;
    }

    if (action === 'cloud-refresh-verification') {
      actEl.disabled = true;
      try {
        const verified = await App.refreshCloudEmailVerification();
        if (verified) {
          showToast(T('تم تفعيل البريد الإلكتروني ومزامنة إعداداتك'), 'ok');
        } else {
          showToast(T('لم يتم تفعيل البريد الإلكتروني بعد. تحقق من بريدك وحاول مجدداً'), '');
        }
      } catch (err) {
        showToast((err && err.message) || T('تعذّر التحقق من التفعيل'), 'danger');
      } finally {
        actEl.disabled = false;
        if (typeof App.refreshCloudSyncUI === 'function') App.refreshCloudSyncUI();
      }
      return;
    }

    if (action === 'cloud-sign-in') {
      actEl.disabled = true;
      try {
        await App.signInCloudGoogle();
        showToast(T('تم ربط حساب Google ومزامنة إعداداتك'), 'ok');
      } catch (err) {
        const msg = (err && err.code === 'auth/popup-closed-by-user')
          ? T('تم إلغاء تسجيل الدخول بحساب Google')
          : ((err && err.message) || T('تعذّر ربط حساب Google'));
        showToast(msg, '');
      } finally {
        actEl.disabled = false;
        if (typeof App.refreshCloudSyncUI === 'function') App.refreshCloudSyncUI();
      }
      return;
    }

    if (action === 'cloud-test-push') {
      actEl.disabled = true;
      try {
        const res = await App.sendPushToAccount({
          title: T('إشعار خارجي تجريبي — Progress group 1'),
          body: T('الإشعارات الخارجية مفعّلة بنجاح عبر Firebase وستصلك على جميع أجهزتك المرتبطة.'),
          category: 'services',
          tone: 'ok',
          route: { tab: 'home' },
          force: true
        });
        if (res && res.ok && res.data && res.data.sent > 0) {
          showToast(T('تم إرسال الإشعار إلى {n} جهاز', { n: res.data.sent }), 'ok');
        } else if (res && res.status === 404) {
          showToast(T('فعّل Push Notifications أولاً على جهاز واحد على الأقل'), '');
        } else {
          showToast((res && res.data && res.data.error) || T('تعذّر إرسال إشعار Push'), 'danger');
        }
      } catch (err) {
        showToast((err && err.message) || T('تعذّر إرسال إشعار Push'), 'danger');
      } finally {
        actEl.disabled = false;
        if (typeof App.refreshCloudSyncUI === 'function') App.refreshCloudSyncUI();
      }
      return;
    }

    if (action === 'cloud-copy-uid') {
      try {
        await App.copyCloudUid();
        showToast(T('تم نسخ معرّف الحساب (UID)'), 'ok');
      } catch (err) {
        showToast((err && err.message) || T('تعذّر نسخ معرّف الحساب'), 'danger');
      }
      return;
    }

    if (action === 'cloud-sync-now') {
      actEl.disabled = true;
      try {
        await App.syncPrefsToCloud({ immediate: true });
        if (typeof App.refreshCloudDeviceCount === 'function') await App.refreshCloudDeviceCount();
        showToast(T('تمت مزامنة الإعدادات بنجاح'), 'ok');
      } catch (_) {
        showToast(T('تعذّرت المزامنة حالياً'), 'danger');
      } finally {
        actEl.disabled = false;
        if (typeof App.refreshCloudSyncUI === 'function') App.refreshCloudSyncUI();
      }
      return;
    }

    if (action === 'cloud-sign-out') {
      actEl.disabled = true;
      try {
        await App.signOutCloudGoogle();
        showToast(T('تم فصل حساب Google'), '');
      } finally {
        actEl.disabled = false;
      }
      return;
    }

    if (action === 'open-notif-item') {
      const nid = actEl.dataset.notifId;
      const item = (state.notifs || []).find(n => n && String(n.id) === String(nid));
      if (!item) return;
      const core = global.NotifCore;
      const cat = core ? core.inferCategory(item.title, item.category) : (item.category || 'services');
      const route = core ? core.inferRoute(cat, item.title, item.route) : item.route;
      if (!route || !route.tab) return;
      App.closeSheet();
      if (route.tab === 'meals') {
        ui.mealMode = route.mealMode === 'auto' ? 'auto' : 'manual';
        switchTab('meals');
      } else if (route.tab === 'study') {
        ui.studyStandalone = true;
        if (route.gradeKind) ui.gradeKind = route.gradeKind;
        if (route.ttMode) ui.ttMode = route.ttMode;
        switchTab('study');
        if (route.studySub) switchStudyTab(route.studySub);
      } else {
        switchTab(route.tab);
      }
      return;
    }

    if (action === 'open-policy') {
      e.preventDefault();
      App.openPolicySheet(false);
      return;
    }

    if (action === 'accept-policy') {
      state.policyAcceptedVersion = App.POLICY_VERSION;
      App.saveState();
      const chk = $('loginPolicyCheck');
      if (chk) chk.checked = true;
      App.closeSheet(true);
      if (state.session && state.localNotifEnabled) {
        App.ensureNotifPermission().then(ok => { if (ok) App.scheduleLocalReminders(); });
      }
      return;
    }

    if (action === 'logout') {
      const ok = await App.askConfirm({ title: T('تسجيل الخروج'), body: T('هل تريد تسجيل الخروج ومسح بيانات الجلسة من الجهاز؟'), confirmLabel: T('خروج'), danger: true });
      if (!ok) return;
      clearSensitiveUserData();
      showLoginScreen();
      return;
    }

    if (action === 'open-appeal') {
      App.openAppealSheet(actEl.dataset.kind, actEl.dataset.mcId, actEl.dataset.title);
      return;
    }

    if (action === 'submit-appeal' && ui.appealTarget) {
      const target = { ...ui.appealTarget };
      const ok = await App.askConfirm({
        title: T('تأكيد إرسال الطعن'),
        body: T('هل أنت متأكد من إرسال طعن رسمي بخصوص «{t}»؟', { t: target.title }),
        confirmLabel: T('إرسال الطعن')
      });
      if (!ok) {
        App.openAppealSheet(target.kind, target.mcId, target.title, target.motif);
        return;
      }
      const btn = $('btnSubmitAppeal');
      if (btn) btn.disabled = true;
      try {
        const diaId = state.profile && state.profile.dia && state.profile.dia.id;
        if (!diaId) throw new Error(T('بيانات التسجيل غير مكتملة'));
        if (state.session && state.session.isDemo) {
          const list = target.kind === 'cc' ? state.study.cc : state.study.exams;
          const item = list.find(g => String(g.mcId ?? g.rattachementMcId ?? g.id) === String(target.mcId));
          if (item) item.recoursDemande = true;
          App.pushNotif(T('تم إرسال الطعن'), target.title, {
            category: 'grades',
            tone: 'info',
            route: { tab: 'study', studySub: 'grades', gradeKind: target.kind }
          });
          App.saveState();
          App.closeSheet();
          App.renderGrades();
          showToast(T('تم إرسال الطعن بنجاح'), 'ok');
          return;
        }
        await api.submitGradeAppeal(state.session.token, {
          kind: target.kind,
          diaId,
          mcId: target.mcId,
          motif: target.motif
        });
        const list = target.kind === 'cc' ? state.study.cc : state.study.exams;
        const item = list.find(g => String(g.mcId ?? g.rattachementMcId ?? g.id) === String(target.mcId));
        if (item) item.recoursDemande = true;
        App.pushNotif(T('تم إرسال الطعن'), target.title, {
          category: 'grades',
          tone: 'info',
          route: { tab: 'study', studySub: 'grades', gradeKind: target.kind }
        });
        App.saveState();
        App.closeSheet();
        App.renderGrades();
        showToast(T('تم إرسال الطعن بنجاح'), 'ok');
      } catch (err) {
        showToast(err.message || T('تعذّر إرسال الطعن'), 'danger');
        if (btn) btn.disabled = false;
      }
      return;
    }

    if (action === 'open-gpa-calc') { App.openGpaCalcSheet(); return; }
    if (action === 'open-year-archive') { await App.openYearArchiveSheet(); return; }
    if (action === 'select-archive-year') { await App.selectArchiveYear(actEl.dataset.diaId); return; }
    if (action === 'load-all-archive-years') { await App.loadAllArchiveYears(); return; }
    if (action === 'archive-tab') {
      ui.archiveTab = actEl.dataset.tab === 'grades' ? 'grades' : 'bilans';
      await App.selectArchiveYear(ui.archiveDiaId, { needGrades: ui.archiveTab === 'grades' });
      return;
    }

    if (action === 'calc-add-row') {
      ui.gpaRows.push({ name: T('مقياس {n}', { n: ui.gpaRows.length + 1 }), coef: 2, exam: 10, cc: 10, wEx: 0.6, wCc: 0.4, missing: false });
      App.renderGpaCalcSheet();
      return;
    }

    if (action === 'calc-del-row') {
      const idx = Number(actEl.dataset.calcIdx);
      if (ui.gpaRows.length > 1 && idx >= 0 && idx < ui.gpaRows.length) {
        ui.gpaRows.splice(idx, 1);
        App.renderGpaCalcSheet();
      }
      return;
    }

    if (action === 'calc-cycle-weight') {
      const idx = Number(actEl.dataset.calcIdx);
      const r = ui.gpaRows[idx];
      if (r) {
        const presets = [[0.6, 0.4], [0.5, 0.5], [1, 0], [0, 1]];
        const cur = presets.findIndex(([e, c]) => Math.abs(r.wEx - e) < 0.05 && Math.abs(r.wCc - c) < 0.05);
        const [ne, nc] = presets[(cur + 1) % presets.length];
        r.wEx = ne;
        r.wCc = nc;
        App.renderGpaCalcSheet();
      }
      return;
    }

    if (action === 'cycle-absence') {
      const key = actEl.dataset.absKey;
      if (!state.personalAbsences) state.personalAbsences = {};
      const cur = Number(state.personalAbsences[key] || 0);
      const next = (cur + 1) % 4;
      state.personalAbsences[key] = next;
      App.saveState();
      App.renderTimetable();
      if (next === 2) showToast(T('تنبيه: تبقّى لك غياب واحد فقط قبل الإقصاء'), '');
      else if (next === 3) showToast(T('تحذير: بلغت 3 غيابات في هذا المقياس'), 'danger');
      return;
    }

    if (action === 'export-lockscreen') { App.exportTimetableLockscreen(); return; }
    if (action === 'open-add-class') { App.openAddClassSheet(); return; }

    if (action === 'del-class') {
      state.customClasses = (state.customClasses || []).filter(c => String(c.id) !== String(actEl.dataset.id));
      App.saveState();
      App.scheduleLocalReminders();
      App.renderTimetable();
      return;
    }

    if (action === 'refresh-meals') { await App.syncMealsData({ silent: false, forceDepots: true }); return; }

    if (action === 'open-account') { App.openAccountSheet(); return; }

    if (action === 'set-class-remind') {
      const mins = Math.max(5, Math.min(120, Number(actEl.dataset.val) || 15));
      state.classRemindBeforeMin = mins;
      App.saveState();
      if (typeof App.syncPrefsToCloud === 'function') App.syncPrefsToCloud();
      App.openAccountSheet();
      await App.scheduleLocalReminders();
      showToast(mins === 60 ? T('سيصلك التذكير قبل ساعة من الحصة') : T('سيصلك التذكير قبل {n} دقيقة من الحصة', { n: mins }), 'ok');
      return;
    }

    if (action === 'contact-support') {
      const subject = encodeURIComponent(T('Progress group 1 — تبليغ عن مشكلة أو اقتراح'));
      const body = encodeURIComponent(T('مرحباً،\n\nأود مشاركة الملاحظة أو الاقتراح التالي حول تطبيق Progress group 1:\n'));
      window.location.href = `mailto:bamyn.187@gmail.com?subject=${subject}&body=${body}`;
      return;
    }

    if (action === 'copy-support-email') {
      const email = 'bamyn.187@gmail.com';
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(email);
          showToast(T('تم نسخ البريد: {email}', { email }), 'ok');
          return;
        }
      } catch (_) {}
      showToast(T('البريد: {email}', { email }), '');
      return;
    }

    if (action === 'check-app-update') {
      showToast(T('جاري التحقق من التحديثات...'), '');
      await App.checkForAppUpdates({ manual: true });
      return;
    }

    if (action === 'recheck-app-update') {
      await App.checkForAppUpdates({ manual: true });
      return;
    }

    if (action === 'download-app-update') {
      App.openExternalDownload(ui.updateDownloadUrl);
      return;
    }

    if (action === 'dismiss-optional-update') {
      state.dismissedUpdateVersion = String(actEl.dataset.ver || '');
      App.saveState();
      App.closeSheet();
      return;
    }

    if (action === 'open-exact-alarm') {
      const plug = App.getLocalNotifPlugin();
      if (plug && typeof plug.changeExactNotificationSetting === 'function') {
        try {
          await plug.changeExactNotificationSetting();
          setTimeout(App.refreshNotifDiagUI, 800);
        } catch (err) {
          showToast(App.errToStr(err) || T('افتح إعدادات التطبيق ← المنبهات والتذكيرات'), '');
        }
      } else {
        showToast(T('افتح إعدادات الهاتف ← التطبيقات ← Progress group 1 ← المنبهات والتذكيرات'), '');
      }
      return;
    }

    if (action === 'toggle-manual-meal') {
      const mId = Number(actEl.dataset.mealId);
      const cur = ui.manualSelection[mId] || { enabled: false, depotId: App.getDefaultDepotId() };
      const unifiedEl = $('manualAllDepot');
      const inheritedDepot = (!ui.manualCustomDepots && unifiedEl && unifiedEl.value) ? unifiedEl.value : (cur.depotId || App.getDefaultDepotId());
      const nextOn = !cur.enabled;
      ui.manualSelection[mId] = { enabled: nextOn, depotId: nextOn ? inheritedDepot : (cur.depotId || App.getDefaultDepotId()) };
      App.renderMeals();
      return;
    }

    if (action === 'toggle-manual-custom-depots') {
      ui.manualCustomDepots = !ui.manualCustomDepots;
      if (!ui.manualCustomDepots) {
        const firstOn = MEALS.find(m => ui.manualSelection[m.id] && ui.manualSelection[m.id].enabled);
        const primary = (firstOn && ui.manualSelection[firstOn.id].depotId) || App.getDefaultDepotId();
        MEALS.forEach(m => {
          if (ui.manualSelection[m.id]) ui.manualSelection[m.id].depotId = primary;
        });
      }
      App.renderMeals();
      return;
    }

    if (action === 'toggle-auto-meal') {
      const mId = Number(actEl.dataset.mealId);
      if (!state.autoMeals.plan[ui.autoEditDay]) state.autoMeals.plan[ui.autoEditDay] = {};
      const cur = state.autoMeals.plan[ui.autoEditDay][mId] || { enabled: false, depotId: App.getDefaultDepotId() };
      const unifiedEl = $('autoAllDepot');
      const inheritedDepot = (!ui.autoCustomDepots && unifiedEl && unifiedEl.value) ? unifiedEl.value : (cur.depotId || App.getDefaultDepotId());
      const nextOn = !cur.enabled;
      state.autoMeals.plan[ui.autoEditDay][mId] = { enabled: nextOn, depotId: nextOn ? inheritedDepot : (cur.depotId || App.getDefaultDepotId()) };
      App.saveState();
      syncNativeBackgroundConfig();
      App.scheduleLocalReminders();
      App.renderAutoMeals();
      return;
    }

    if (action === 'toggle-auto-custom-depots') {
      ui.autoCustomDepots = !ui.autoCustomDepots;
      if (!ui.autoCustomDepots) {
        const dp = state.autoMeals.plan[ui.autoEditDay] || {};
        const firstOn = MEALS.find(m => dp[m.id] && dp[m.id].enabled);
        const primary = (firstOn && dp[firstOn.id].depotId) || App.getDefaultDepotId();
        MEALS.forEach(m => {
          if (dp[m.id]) dp[m.id].depotId = primary;
        });
        App.saveState();
        syncNativeBackgroundConfig();
      }
      App.renderAutoMeals();
      return;
    }

    if (action === 'set-auto-duration') {
      const val = Number(actEl.dataset.val);
      state.autoMeals.durationDays = Number.isFinite(val) ? val : 0;
      const today = getAlgeriaToday();
      if (state.autoMeals.durationDays > 0) {
        state.autoMeals.untilDate = formatDateISO(addDays(today, state.autoMeals.durationDays));
      } else if (state.autoMeals.durationDays === 0) {
        state.autoMeals.untilDate = '';
      } else if (!state.autoMeals.untilDate || state.autoMeals.untilDate < formatDateISO(today)) {
        state.autoMeals.untilDate = formatDateISO(addDays(today, 7));
      }
      App.saveState();
      syncNativeBackgroundConfig();
      App.scheduleLocalReminders();
      App.renderAutoMeals();
      return;
    }

    if (action === 'cloud-sync-now') {
      actEl.disabled = true;
      try {
        if (typeof App.ensureFcmToken === 'function' && state.session && !state.session.isDemo) await App.ensureFcmToken();
        const res = await App.enrollCloudAutomation('manual');
        if (res && res.ok) {
          await App.refreshCloudStatus({ force: true });
          if (typeof App.syncNativeBackgroundConfig === 'function') await App.syncNativeBackgroundConfig();
          const st = App.state.cloudAutomation.lastStatus;
          if (st && st.authExpired) showToast(T('تم التحديث — لكن جلسة PROGRES منتهية، سجّل الدخول مجددًا'), '');
          else showToast(T('تمت مزامنة برنامج الحجز مع السحابة'), 'ok');
        } else if (res && res.status === 401) {
          showToast(T('انتهت الجلسة أو بيانات الدخول غير صحيحة'), 'danger');
        } else if (res && res.status === 502) {
          showToast(T('تعذّر الوصول إلى خوادم الوزارة من الخدمة السحابية حالياً'), 'danger');
        } else if (!res || res.skipped) {
          showToast(T('لا يوجد ما يُرسل — فعّل الحجز التلقائي أو الإشعارات أولاً'), '');
        } else {
          showToast(T('تعذّر الاتصال بخدمة الأتمتة — سيُعاد تلقائياً لاحقاً'), 'danger');
        }
      } finally {
        actEl.disabled = false;
        if (typeof App.renderCloudCard === 'function') App.renderCloudCard();
      }
      return;
    }

    if (action === 'cloud-relogin') {
      App.cloudRelogin();
      return;
    }

    if (action === 'clear-auto-logs') {
      state.autoMeals.logs = [];
      App.saveState();
      App.renderAutoMeals();
      return;
    }

    if (action === 'book-manual') {
      if (!state.profile || (state.profile.wilaya == null && state.profile.residence == null)) {
        showToast(T('خدمة الإطعام غير متاحة لهذا الحساب'), 'danger');
        return;
      }
      const btn = $('btnConfirmManualMeal');
      const offs = (Array.isArray(ui.manualDays) && ui.manualDays.length ? ui.manualDays : [1]).slice(0, 3);
      const today = getAlgeriaToday();
      const targetDates = offs.map(off => formatDateISO(addDays(today, off)));
      const defDepot = App.getDefaultDepotId();
      const selected = MEALS.filter(m => ui.manualSelection[m.id] && ui.manualSelection[m.id].enabled);
      if (!selected.length) { showToast(T('اختر وجبة واحدة على الأقل'), 'danger'); return; }
      btn.disabled = true;
      try {
        if (state.session && state.session.isDemo) {
          for (const m of selected) {
            const depotId = ui.manualSelection[m.id].depotId || defDepot;
            const depotName = App.getDepotName(depotId);
            targetDates.forEach((dt) => {
              state.reservations.push({
                id: `demo_${Date.now()}_${m.id}_${dt}`,
                date_reserve: dt,
                menu_type: m.id,
                depot_ar: depotName,
                depot_fr: depotName,
                idDepot: depotId
              });
            });
          }
          const mealNames = selected.map(m => T(m.short)).join(' · ');
          App.pushNotif(
            T('تم تأكيد حجز الوجبات'),
            `${mealNames} · ${targetDates.join('، ')}`,
            { category: 'meals', tone: 'ok', route: { tab: 'meals', mealMode: 'manual' } }
          );
          App.saveState();
          App.renderMeals();
          showToast(T(targetDates.length === 1 ? 'تم تأكيد الحجز ({n} يوم)' : 'تم تأكيد الحجز ({n} أيام)', { n: targetDates.length }), 'ok');
          return;
        }
        for (const m of selected) {
          const depotId = ui.manualSelection[m.id].depotId || defDepot;
          if (!depotId) throw new Error(T('اختر المطعم أولاً أو اضغط على تحديث المطاعم'));
          await App.withOnouRetry(onouToken => api.reserveMealBatch({
            onouToken,
            uuid: state.session.uuid,
            wilaya: state.profile.wilaya,
            residence: state.profile.residence ?? null,
            progresToken: state.session.token,
            dates: targetDates,
            menuType: m.id,
            depotId
          }));
        }
        state.reservations = await api.fetchReservations(
          state.session.uuid, state.profile.wilaya, state.profile.residence ?? null, state.session.token, state.session.onouToken
        );
        const mealNamesLive = selected.map(m => T(m.short)).join(' · ');
        App.pushNotif(
          T('تم تأكيد حجز الوجبات'),
          `${mealNamesLive} · ${targetDates.join('، ')}`,
          { category: 'meals', tone: 'ok', route: { tab: 'meals', mealMode: 'manual' } }
        );
        App.saveState();
        syncNativeBackgroundConfig();
        App.scheduleLocalReminders();
        App.renderMeals();
        showToast(T(targetDates.length === 1 ? 'تم تأكيد الحجز ({n} يوم)' : 'تم تأكيد الحجز ({n} أيام)', { n: targetDates.length }), 'ok');
      } catch (err) {
        const msg = (err && err.message) || T('فشل الحجز');
        App.pushNotif(T('تعذّر حجز الوجبات'), msg, {
          category: 'meals',
          tone: 'danger',
          route: { tab: 'meals', mealMode: 'manual' }
        });
        App.saveState();
        showToast(msg, 'danger');
      } finally {
        btn.disabled = false;
      }
      return;
    }

    if (action === 'copy-day-work' || action === 'copy-day-all') {
      const body = action === 'copy-day-work'
        ? T('سيتم استبدال برنامج أيام الأحد–الخميس بالبرنامج الحالي. متابعة؟')
        : T('سيتم استبدال برنامج جميع أيام الأسبوع بالبرنامج الحالي. متابعة؟');
      const ok = await App.askConfirm({ title: T('نسخ البرنامج الأسبوعي'), body, confirmLabel: T('تأكيد') });
      if (!ok) return;
      const src = JSON.parse(JSON.stringify(state.autoMeals.plan[ui.autoEditDay] || {}));
      const targets = action === 'copy-day-work' ? [0, 1, 2, 3, 4] : [0, 1, 2, 3, 4, 5, 6];
      targets.forEach(d => { state.autoMeals.plan[d] = JSON.parse(JSON.stringify(src)); });
      App.saveState();
      syncNativeBackgroundConfig();
      App.scheduleLocalReminders();
      App.renderAutoMeals();
      showToast(T('تم نسخ البرنامج'), 'ok');
      return;
    }

    if (action === 'run-auto-now') {
      const btn = $('btnRunAutoNow');
      const lbl = $('btnRunAutoNowLabel');
      if (btn) btn.disabled = true;
      if (lbl) lbl.textContent = T('جاري الفحص والحجز...');
      try {
        await App.runAutoBooking(false);
      } finally {
        if (btn) btn.disabled = false;
        if (lbl) lbl.textContent = T('فحص وحجز الأيام المتاحة الآن');
      }
      return;
    }

    if (action === 'show-meal-qr') {
      const code = `MEAL:${actEl.dataset.id}:${(state.session && state.session.uuid) || ''}`;
      const depotName = actEl.dataset.depot || '';
      App.openSheet(`
        <div class="sheet-title">${escapeHtml(actEl.dataset.label || T('تذكرة الوجبة'))}</div>
        <div class="qr-modal-box">${QRGen.toSvg(code)}</div>
        ${depotName ? `<div class="xs muted qr-modal-meta">${escapeHtml(depotName)}</div>` : ''}
        <button type="button" class="btn btn-soft" style="width:100%;margin-top:14px" data-action="close-sheet">${escapeHtml(T('إغلاق'))}</button>
      `);
      return;
    }

    if (action === 'cancel-meal') {
      const id = actEl.dataset.id;
      const ok = await App.askConfirm({ title: T('إلغاء الحجز'), body: T('هل تريد إلغاء حجز هذه الوجبة؟'), confirmLabel: T('إلغاء الحجز'), danger: true });
      if (!ok) return;
      try {
        if (!state.session.isDemo) {
          await App.withOnouRetry(onouToken => api.deleteReservation({
            id,
            onouToken,
            uuid: state.session.uuid,
            wilaya: state.profile.wilaya,
            residence: state.profile.residence,
            progresToken: state.session.token
          }));
        }
        const removed = (state.reservations || []).find(r => String(r.id) === String(id));
        const remMealId = removed ? App.getReservationMealId(removed) : 0;
        const remMeal = MEALS.find(m => m.id === remMealId);
        const remDate = removed ? String(removed.date_reserve || removed.date || '').slice(0, 10) : '';
        state.reservations = (state.reservations || []).filter(r => String(r.id) !== String(id));
        App.pushNotif(
          T('تم إلغاء حجز الوجبة'),
          [remMeal ? T(remMeal.name) : '', remDate].filter(Boolean).join(' · '),
          { category: 'meals', tone: 'warn', route: { tab: 'meals', mealMode: 'manual' } }
        );
        App.saveState();
        if (!state.session.isDemo) {
          syncNativeBackgroundConfig();
          App.scheduleLocalReminders();
        }
        App.renderMeals();
        showToast(T('تم إلغاء الحجز'), 'ok');
      } catch (err) {
        const msg = (err && err.message) || T('تعذّر إلغاء الحجز');
        App.pushNotif(T('تعذّر إلغاء حجز الوجبة'), msg, {
          category: 'meals',
          tone: 'danger',
          route: { tab: 'meals', mealMode: 'manual' }
        });
        App.saveState();
        showToast(msg, 'danger');
      }
      return;
    }

    if (action === 'search-bus') { await App.searchAndLoadBuses(); return; }
    if (action === 'load-wilaya-buses') { await App.loadWilayaBuses({ silent: false }); return; }
    if (action === 'open-add-bus') { App.openAddBusSheet(); return; }

    if (action === 'toggle-fav-bus') {
      const id = String(actEl.dataset.id);
      const idx = state.favBusIds.indexOf(id);
      if (idx >= 0) state.favBusIds.splice(idx, 1);
      else {
        state.favBusIds.push(id);
      }
      App.saveState();
      App.scheduleLocalReminders();
      App.renderTransport();
      return;
    }

    if (action === 'del-bus') {
      const id = String(actEl.dataset.id);
      state.customBuses = (state.customBuses || []).filter(b => String(b.id) !== id);
      state.favBusIds = state.favBusIds.filter(f => f !== id);
      App.saveState();
      App.scheduleLocalReminders();
      App.renderTransport();
      return;
    }
  });

  // Form submissions
  document.addEventListener('submit', async (e) => {
    const { $, ui, state, api, showToast } = App;

    if (e.target && e.target.dataset && e.target.dataset.cloudAuthForm) {
      e.preventDefault();
      const submitBtn = e.target.querySelector('button[type="submit"]');
      if (submitBtn && !submitBtn.disabled) submitBtn.click();
      return;
    }

    if (e.target.id === 'loginForm') {
      e.preventDefault();
      const user = $('loginUser').value.trim();
      const pass = $('loginPass').value;
      if (!user || !pass) { showToast(T('أدخل رقم التسجيل وكلمة المرور'), 'danger'); return; }
      const policyChk = $('loginPolicyCheck');
      if (policyChk && !policyChk.checked) {
        showToast(T('يرجى الموافقة على سياسة التطبيق أولاً'), 'danger');
        return;
      }
      state.policyAcceptedVersion = App.POLICY_VERSION;
      const remChk = $('loginRememberCheck');
      const rememberOn = remChk ? Boolean(remChk.checked) : true;
      state.rememberSession = rememberOn;
      state.lastUsername = rememberOn ? user : '';
      const btn = $('loginBtn');
      btn.disabled = true;
      btn.textContent = T('جاري الدخول...');
      try {
        if (user === '1' && pass === '1' && typeof App.buildDemoData === 'function') {
          const demo = App.buildDemoData();
          $('loginPass').value = '';
          state.session = demo.session;
          state.profile = demo.profile;
          state.study = demo.study;
          state.depots = demo.depots;
          state.reservations = demo.reservations;
          state.apiBuses = demo.apiBuses;
          state.syncMeta = { profileAt: Date.now(), slowStudyAt: Date.now(), depotsAt: Date.now(), lastSyncAt: Date.now() };
          App.saveState();
          showAppShell();
          showToast('تم الدخول بالحساب الافتراضي للمعاينة', 'ok');
          return;
        }
        const sess = await api.login(user, pass);
        $('loginPass').value = '';
        state.session = sess;
        App.saveState();
        showAppShell();
        await syncAllData({ silent: true, force: true });
      } catch (err) {
        showToast(err.message || T('فشل تسجيل الدخول'), 'danger');
      } finally {
        btn.disabled = false;
        btn.textContent = T('تسجيل الدخول');
      }
      return;
    }

    if (e.target.id === 'addClassForm') {
      e.preventDefault();
      const title = $('clsTitle').value.trim();
      if (!title) return;
      state.customClasses.push({
        id: `cls_${Date.now()}`,
        title,
        day: Number($('clsDay').value),
        type: $('clsType').value,
        start: $('clsStart').value || '08:30',
        room: $('clsRoom').value.trim()
      });
      ui.ttDay = Number($('clsDay').value);
      App.saveState();
      App.scheduleLocalReminders();
      App.closeSheet();
      App.renderTimetable();
      showToast(T('تمت إضافة الحصة'), 'ok');
      return;
    }

    if (e.target.id === 'addBusForm') {
      e.preventDefault();
      const code = $('busCode').value.trim();
      const name = $('busName').value.trim();
      if (!code || !name) return;
      const stops = $('busStops').value.split(/[،,]/).map(s => s.trim()).filter(Boolean);
      const times = $('busTimes').value.split(/[،,\s]+/).map(s => s.trim()).filter(t => /^([01]?\d|2[0-3]):[0-5]\d$/.test(t));
      const newBus = { id: `cbus_${Date.now()}`, code, name, stops, times, isCustom: true };
      state.customBuses.unshift(newBus);
      state.favBusIds.push(newBus.id);
      App.saveState();
      App.scheduleLocalReminders();
      App.closeSheet();
      App.renderTransport();
      showToast(T('تمت إضافة الخط'), 'ok');
    }
  });

  document.addEventListener('change', (e) => {
    const { ui, state, showToast } = App;
    const t = e.target;
    if (t.id === 'manualAllDepot') {
      const val = t.value;
      App.MEALS.forEach(m => {
        if (!ui.manualSelection[m.id]) ui.manualSelection[m.id] = { enabled: false, depotId: val };
        else ui.manualSelection[m.id].depotId = val;
      });
      return;
    }
    if (t.id === 'autoAllDepot') {
      const val = t.value;
      if (!state.autoMeals.plan[ui.autoEditDay]) state.autoMeals.plan[ui.autoEditDay] = {};
      App.MEALS.forEach(m => {
        const cur = state.autoMeals.plan[ui.autoEditDay][m.id];
        state.autoMeals.plan[ui.autoEditDay][m.id] = { enabled: Boolean(cur && cur.enabled), depotId: val };
      });
      App.saveState();
      syncNativeBackgroundConfig();
      return;
    }
    if (t.dataset.manualDepot) {
      const mId = Number(t.dataset.manualDepot);
      ui.manualSelection[mId] = { enabled: true, depotId: t.value };
      return;
    }
    if (t.id === 'localNotifToggle') {
      state.localNotifEnabled = t.checked;
      App.saveState();
      syncNativeBackgroundConfig();
      if (typeof App.syncPrefsToCloud === 'function') App.syncPrefsToCloud();
      const remindRow = App.$('classRemindRow');
      if (remindRow) {
        remindRow.classList.toggle('is-dimmed', !t.checked);
        remindRow.querySelectorAll('.remind-pill').forEach(b => { b.disabled = !t.checked; });
      }
      if (t.checked) {
        App.ensureNotifPermission().then(ok => {
          App.scheduleLocalReminders().then(App.refreshNotifDiagUI);
          showToast(ok ? T('تم تفعيل تنبيهات الهاتف') : T('يرجى السماح بالإشعارات من إعدادات الهاتف'), ok ? 'ok' : '');
        });
      } else {
        App.scheduleLocalReminders().then(App.refreshNotifDiagUI);
        showToast(T('تم إيقاف تنبيهات الهاتف'), '');
      }
      return;
    }
    if (t.id === 'cloudAutoToggle') {
      if (typeof App.setCloudAutomationEnabled === 'function') App.setCloudAutomationEnabled(t.checked);
      return;
    }
    if (t.id === 'rememberSessionToggle') {
      state.rememberSession = Boolean(t.checked);
      if (!state.rememberSession) {
        state.lastUsername = '';
      } else if (state.session && state.session.uuid && !state.lastUsername) {
        state.lastUsername = String(state.session.uuid);
      }
      App.saveState();
      if (!state.rememberSession && global.WebetuStorage && typeof global.WebetuStorage.clearSessionOnly === 'function') {
        global.WebetuStorage.clearSessionOnly();
      }
      App.openAccountSheet();
      showToast(
        state.rememberSession
          ? T('تم تفعيل حفظ الجلسة المشفّرة على هذا الجهاز')
          : T('تم إيقاف حفظ الجلسة — ستنتهي الجلسة عند إغلاق التطبيق'),
        state.rememberSession ? 'ok' : ''
      );
      return;
    }
    if (t.id === 'autoMealToggle') {
      state.autoMeals.enabled = t.checked;
      if (t.checked && state.autoMeals.untilDate && state.autoMeals.untilDate < App.formatDateISO(App.getAlgeriaToday())) {
        state.autoMeals.durationDays = 0;
        state.autoMeals.untilDate = '';
      }
      App.saveState();
      syncNativeBackgroundConfig();
      App.scheduleLocalReminders();
      App.renderAutoMeals();
      if (t.checked && state.session && state.session.uuid && typeof App.getAutoMealScheduleSlots === 'function') {
        const slots = App.getAutoMealScheduleSlots(state.session.uuid);
        showToast(T('تم التفعيل • موعد الفحص اليومي {book} (تنبيه قبله بـ 15 د الساعة {warn})', { book: slots.autoBookTime, warn: slots.antiWasteTime }), 'ok');
        App.runAutoBooking(false);
      }
      return;
    }
    if (t.id === 'autoUntilDate') {
      const val = String(t.value || '').trim();
      const todayISO = App.formatDateISO(App.getAlgeriaToday());
      state.autoMeals.durationDays = -1;
      state.autoMeals.untilDate = (val && val >= todayISO) ? val : todayISO;
      App.saveState();
      syncNativeBackgroundConfig();
      App.scheduleLocalReminders();
      App.renderAutoMeals();
      return;
    }
    if (t.dataset.autoDepot) {
      const mId = Number(t.dataset.autoDepot);
      if (!state.autoMeals.plan[ui.autoEditDay]) state.autoMeals.plan[ui.autoEditDay] = {};
      state.autoMeals.plan[ui.autoEditDay][mId] = { enabled: true, depotId: t.value };
      App.saveState();
      syncNativeBackgroundConfig();
      return;
    }
    if (t.dataset.notifPref) {
      const cat = t.dataset.notifPref;
      if (!state.notifPrefs || typeof state.notifPrefs !== 'object') {
        state.notifPrefs = { grades: true, meals: true, study: true, services: true };
      }
      state.notifPrefs[cat] = Boolean(t.checked);
      App.saveState();
      syncNativeBackgroundConfig();
      if (typeof App.syncPushPrefs === 'function') App.syncPushPrefs(state.notifPrefs);
      if (typeof App.syncPrefsToCloud === 'function') App.syncPrefsToCloud();
      App.scheduleLocalReminders();
      showToast(t.checked ? T('تم تفعيل هذا النوع من الإشعارات') : T('تم إيقاف هذا النوع من الإشعارات'), '');
      return;
    }
  });

  document.addEventListener('input', (e) => {
    const { ui } = App;
    const t = e.target;
    if (t.id === 'busSearchInput') {
      ui.busQuery = t.value;
      App.renderTransport();
      return;
    }
    if (t.dataset.calcIdx != null) {
      const idx = Number(t.dataset.calcIdx);
      const fld = t.dataset.calcField;
      if (ui.gpaRows[idx]) {
        if (fld === 'name') {
          ui.gpaRows[idx].name = t.value;
        } else {
          ui.gpaRows[idx][fld] = Number(t.value);
          App.updateCalcResult();
        }
      }
    }
  });

  App.$('btnSyncNow').addEventListener('click', () => { syncAllData({ silent: false, force: true, manual: true }); });
  App.$('btnAccount').addEventListener('click', App.openAccountSheet);
  App.$('btnNotifs').addEventListener('click', App.openNotifsSheet);
  App.$('busSearchInput').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      App.searchAndLoadBuses();
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !App.ui.forceUpdateActive) {
      closeLoginLangMenu();
      App.closeFullscreenCard();
      App.closeSheet();
    }
  });

  Object.assign(App, {
    applyLanguageUi,
    renderActiveView,
    switchTab,
    switchStudyTab,
    syncAllData,
    syncNativeBackgroundConfig,
    showLoginScreen,
    clearSensitiveUserData
  });

  // ====== Async Boot (Encrypted Storage + Update Check + Native Background Sync) ======
  async function init() {
    App.state = await global.WebetuStorage.loadPersistedState(App.defaultState);
    if (global.I18n) {
      if (App.state.lang && global.I18n.SUPPORTED.includes(App.state.lang) && !localStorage.getItem('pp_lang')) {
        global.I18n.setLang(App.state.lang);
      } else {
        App.state.lang = global.I18n.getLang();
      }
    }
    App.applyTheme();
    applyLanguageUi();

    if (App.state.session && App.state.session.token) {
      if (App.state.session.isDemo && typeof App.buildDemoData === 'function') {
        const demo = App.buildDemoData();
        App.state.session = demo.session;
        App.state.profile = demo.profile;
        App.state.study = demo.study;
        App.state.depots = demo.depots;
        App.state.reservations = demo.reservations;
        App.state.apiBuses = demo.apiBuses;
        App.saveState();
      }
      await consumeNativeBackgroundUpdates();
      showAppShell();
      applyLanguageUi();
      syncNativeBackgroundConfig();
      syncAllData({ silent: true, force: false });
      if (App.state.policyAcceptedVersion !== App.POLICY_VERSION) {
        App.openPolicySheet(true);
      } else {
        if (App.state.localNotifEnabled) {
          App.ensureNotifPermission().then(ok => { if (ok) App.scheduleLocalReminders(); });
        }
      }
    } else {
      showLoginScreen();
      applyLanguageUi();
      const chk = App.$('loginPolicyCheck');
      if (chk && App.state.policyAcceptedVersion === App.POLICY_VERSION) chk.checked = true;
    }

    // Check for forced or optional app updates
    if (typeof App.checkForAppUpdates === 'function') {
      App.checkForAppUpdates({ manual: false });
    }

    // Initialize Web Push Notifications client & handle notification deep links
    if (typeof App.initPushClient === 'function') {
      App.initPushClient();
    }

    // Cloud automation (meal booking + grade monitoring while the phone is off) & FCM push channel
    if (typeof App.initCloudAutomation === 'function') {
      App.initCloudAutomation().catch(() => {});
    }

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        if (App.state.session) syncAllData({ silent: true, force: false });
        if (typeof App.checkForAppUpdates === 'function') App.checkForAppUpdates({ manual: false });
      }
    });

    setInterval(() => {
      if (document.visibilityState === 'visible' && App.state.session) {
        syncAllData({ silent: true, force: false });
      }
    }, AUTO_SYNC_INTERVAL_MS);
  }

  init();
})(window);
