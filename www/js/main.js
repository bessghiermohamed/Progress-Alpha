(function (global) {
  'use strict';

  const App = global.WebetuApp;
  const AUTO_SYNC_INTERVAL_MS = 15 * 60 * 1000;      // 15 minutes in foreground (gentle on MESRS servers)
  const VISIBILITY_SYNC_MIN_GAP_MS = 5 * 60 * 1000;  // Minimum 5 minutes between resume/auto syncs
  const MANUAL_SYNC_COOLDOWN_MS = 30 * 1000;         // Minimum 30 seconds between manual refresh taps
  const PROFILE_TTL_MS = 24 * 60 * 60 * 1000;        // Academic profile & photos cached for 24h
  const SLOW_STUDY_TTL_MS = 6 * 60 * 60 * 1000;      // Timetable, groups, debts, absences cached for 6h

  function spawnSparkleBurst(anchorEl) {
    if (!anchorEl || typeof document === 'undefined') return;
    if (global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const rect = anchorEl.getBoundingClientRect ? anchorEl.getBoundingClientRect() : null;
    if (!rect || (!rect.width && !rect.height)) return;
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const colors = ['#10B981', '#34D399', '#38BDF8', '#F59E0B', '#6EE7B7', '#BAE6FD'];
    const wrap = document.createElement('div');
    wrap.className = 'sparkle-burst';
    wrap.style.left = `${cx}px`;
    wrap.style.top = `${cy}px`;
    for (let i = 0; i < 8; i++) {
      const dot = document.createElement('span');
      dot.className = 'sparkle-dot';
      const angle = (Math.PI * 2 * i) / 8 + (Math.random() * 0.35 - 0.175);
      const dist = 24 + Math.random() * 18;
      dot.style.setProperty('--dx', `${Math.round(Math.cos(angle) * dist)}px`);
      dot.style.setProperty('--dy', `${Math.round(Math.sin(angle) * dist)}px`);
      dot.style.background = colors[i % colors.length];
      wrap.appendChild(dot);
    }
    document.body.appendChild(wrap);
    setTimeout(() => { wrap.remove(); }, 580);
  }
  App.spawnSparkleBurst = spawnSparkleBurst;

  function initSnowLayer() {
    const layer = App.$('snowLayer');
    if (!layer || layer.childElementCount > 0) return;
    if (global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const count = 22;
    const frag = document.createDocumentFragment();
    for (let i = 0; i < count; i++) {
      const flake = document.createElement('span');
      const isCrystal = (i % 5 === 0);
      flake.className = isCrystal ? 'snowflake is-crystal' : 'snowflake';
      const size = isCrystal ? (10 + (i % 4) * 2) : (4 + (i % 5) * 1.4);
      const leftPct = ((i * 37 + 11) % 96) + 2;
      const durSec = 10 + (i % 7) * 2.1;
      const delaySec = -((i * 1.9) % durSec);
      const swayPx = (i % 2 === 0 ? 1 : -1) * (12 + (i % 4) * 7);
      const opacity = isCrystal ? 0.52 : (0.45 + (i % 4) * 0.12);

      flake.style.left = `${leftPct}%`;
      flake.style.setProperty('--sz', `${size.toFixed(1)}px`);
      flake.style.setProperty('--dur', `${durSec.toFixed(1)}s`);
      flake.style.setProperty('--delay', `${delaySec.toFixed(1)}s`);
      flake.style.setProperty('--sway', `${swayPx}px`);
      flake.style.setProperty('--op', opacity.toFixed(2));
      if (isCrystal) flake.textContent = '❄';
      frag.appendChild(flake);
    }
    layer.appendChild(frag);
  }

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

  function applyLanguageUi() {
    if (global.I18n) global.I18n.applyDom();
    syncLangChips();
    const titleEl = App.$('topbarTitle');
    if (titleEl && App.TAB_TITLES[App.ui.activeTab]) {
      titleEl.textContent = T(App.TAB_TITLES[App.ui.activeTab]);
    }
    if (App.state && App.state.session && App.state.session.token) {
      renderActiveView();
    }
    const tgOv = App.$('telegramOverlay');
    if (tgOv && !tgOv.classList.contains('hidden') && typeof App.openTelegramPopup === 'function') {
      App.openTelegramPopup();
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
    if (!App.TAB_TITLES[tab]) return;
    App.ui.activeTab = tab;
    App.$('topbarTitle').textContent = T(App.TAB_TITLES[tab]);
    document.querySelectorAll('.view').forEach(v => v.classList.toggle('active', v.id === `view-${tab}`));
    document.querySelectorAll('.nav-item').forEach(b => b.classList.toggle('active', b.dataset.nav === tab));
    const tb = App.$('topbarTitle') && App.$('topbarTitle').closest('.topbar');
    if (tb) tb.classList.toggle('home-mode', tab === 'home');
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
    const prof = state.profile || {};
    const dia = prof.dia || {};
    const todayISO = App.formatDateISO(App.getAlgeriaToday());
    const knownBookedDates = Array.from(new Set(
      (state.reservations || [])
        .map(r => String(r.date_reserve || r.date || '').slice(0, 10))
        .filter(dt => dt && dt >= todayISO)
    )).sort();
    const autoMealsPayload = {
      batchDays: Math.min(3, Math.max(1, Number((state.autoMeals && state.autoMeals.batchDays) || 3))),
      renewThreshold: Math.min(2, Math.max(0, Number((state.autoMeals && state.autoMeals.renewThreshold) ?? 0))),
      lastAutoDate: (state.autoMeals && state.autoMeals.lastAutoDate) || '',
      defaultDepotId: App.getDefaultDepotId(),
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
        localNotifEnabled: Boolean(state.localNotifEnabled),
        autoMealsEnabled: Boolean(state.autoMeals && state.autoMeals.enabled),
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
          App.state.notifs = [...list.reverse(), ...(App.state.notifs || [])].slice(0, 40);
          App.updateNotifDot();
          changed = true;
        }
      }
      if (res.autoMealsJson) {
        const bgAuto = JSON.parse(res.autoMealsJson);
        if (bgAuto && bgAuto.lastAutoDate && bgAuto.lastAutoDate > String(App.state.autoMeals.lastAutoDate || '')) {
          App.state.autoMeals.lastAutoDate = bgAuto.lastAutoDate;
          changed = true;
        }
      }
      if (res.onouToken && App.state.session && !App.state.session.onouToken) {
        App.state.session.onouToken = res.onouToken;
        changed = true;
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
    ui.manualCustomDepots = false;
    ui.autoCustomDepots = false;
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
    global.WebetuStorage.clearSessionOnly();
    App.saveState();
  }

  function showLoginScreen() {
    App.closeFullscreenCard();
    App.$('appShell').classList.add('hidden');
    App.$('loginView').classList.remove('hidden');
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

    const mmBtn = e.target.closest('[data-meal-mode]');
    if (mmBtn) { ui.mealMode = mmBtn.dataset.mealMode; App.renderMeals(); return; }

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
    if (aDayBtn) { ui.autoEditDay = Number(aDayBtn.dataset.autoDay); App.renderMeals(); return; }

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
      const fromLoginGlobe = Boolean(actEl.closest('#loginLangWrap'));
      closeLoginLangMenu();
      if (global.I18n && global.I18n.setLang(nextLang)) {
        state.lang = nextLang;
        App.saveState();
        applyLanguageUi();
        if (fromLoginGlobe) spawnSparkleBurst($('btnLoginLang'));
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
      return;
    }

    if (action === 'set-theme') {
      state.theme = actEl.dataset.val;
      App.saveState();
      App.applyTheme();
      App.openAccountSheet();
      return;
    }

    if (action === 'set-accent') {
      state.accent = actEl.dataset.val;
      spawnSparkleBurst(actEl);
      App.saveState();
      App.applyTheme();
      App.openAccountSheet();
      return;
    }

    if (action === 'clear-notifs') {
      state.notifs = [];
      App.saveState();
      App.updateNotifDot();
      App.openNotifsSheet();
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
      if (state.session && typeof App.maybeShowTelegramPopup === 'function') {
        App.maybeShowTelegramPopup({ delayMs: 900 });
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
      const btn = $('btnSubmitAppeal');
      if (btn) btn.disabled = true;
      try {
        const diaId = state.profile && state.profile.dia && state.profile.dia.id;
        if (!diaId) throw new Error(T('بيانات التسجيل غير مكتملة'));
        await api.submitGradeAppeal(state.session.token, {
          kind: ui.appealTarget.kind,
          diaId,
          mcId: ui.appealTarget.mcId,
          motif: ui.appealTarget.motif
        });
        const list = ui.appealTarget.kind === 'cc' ? state.study.cc : state.study.exams;
        const item = list.find(g => String(g.mcId ?? g.rattachementMcId ?? g.id) === String(ui.appealTarget.mcId));
        if (item) item.recoursDemande = true;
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
      ui.gpaRows.push({ name: T('مقياس {n}', { n: ui.gpaRows.length + 1 }), coef: 2, exam: 10, cc: 10, wEx: 0.6, wCc: 0.4 });
      const wrap = $('calcRowsWrap');
      if (wrap) {
        const i = ui.gpaRows.length - 1;
        const r = ui.gpaRows[i];
        const row = document.createElement('div');
        row.className = 'sim-mod';
        row.innerHTML = `
          <div class="hero-row">
            <span class="bold sm" style="flex:1">${escapeHtml(r.name)}</span>
            <span class="tag ltr">60/40</span>
            <span id="simMod_${i}" class="grade-pill grade-pass" style="min-width:44px;padding:2px 6px;font-size:11.5px">10.00</span>
          </div>
          <div class="sim-inputs">
            <div><span class="sim-mini-lbl">${escapeHtml(T('الامتحان'))}</span><input class="sim-mini-inp ltr" type="number" step="0.25" min="0" max="20" value="10" data-calc-idx="${i}" data-calc-field="exam" /></div>
            <div><span class="sim-mini-lbl">${escapeHtml(T('المراقبة CC'))}</span><input class="sim-mini-inp ltr" type="number" step="0.25" min="0" max="20" value="10" data-calc-idx="${i}" data-calc-field="cc" /></div>
            <div><span class="sim-mini-lbl">${escapeHtml(T('المعامل'))}</span><input class="sim-mini-inp ltr" type="number" step="0.5" min="1" max="10" value="2" data-calc-idx="${i}" data-calc-field="coef" /></div>
          </div>`;
        wrap.appendChild(row);
        App.updateCalcResult();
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
      App.openAccountSheet();
      await App.scheduleLocalReminders();
      showToast(mins === 60 ? T('سيصلك التذكير قبل ساعة من الحصة') : T('سيصلك التذكير قبل {n} دقيقة من الحصة', { n: mins }), 'ok');
      return;
    }

    if (action === 'contact-support') {
      const subject = encodeURIComponent(T('Progress Plus — تبليغ عن مشكلة أو اقتراح'));
      const body = encodeURIComponent(T('مرحباً،\n\nأود مشاركة الملاحظة أو الاقتراح التالي حول تطبيق Progress Plus:\n'));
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

    if (action === 'open-telegram-popup') {
      App.closeSheet();
      App.openTelegramPopup();
      return;
    }

    if (action === 'join-telegram-channel') {
      spawnSparkleBurst(actEl);
      state.telegramJoined = true;
      state.telegramSnoozeUntil = 0;
      App.saveState();
      App.closeTelegramPopup();
      App.openTelegramChannel();
      showToast(T('شكراً لانضمامك إلى قناة Progress Plus'), 'ok');
      return;
    }

    if (action === 'snooze-telegram-popup') {
      state.telegramSnoozeUntil = Date.now() + (App.TELEGRAM_SNOOZE_MS || 3 * 24 * 60 * 60 * 1000);
      App.saveState();
      App.closeTelegramPopup();
      return;
    }

    if (action === 'dismiss-telegram-popup') {
      state.telegramDismissed = true;
      App.saveState();
      App.closeTelegramPopup();
      return;
    }

    if (action === 'close-tg-backdrop') {
      if (e.target === $('telegramOverlay')) {
        state.telegramSnoozeUntil = Date.now() + (App.TELEGRAM_SNOOZE_MS || 3 * 24 * 60 * 60 * 1000);
        App.saveState();
        App.closeTelegramPopup();
      }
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
        showToast(T('افتح إعدادات الهاتف ← التطبيقات ← Progress Plus ← المنبهات والتذكيرات'), '');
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
      if (nextOn) spawnSparkleBurst(actEl);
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
      if (nextOn) spawnSparkleBurst(actEl);
      App.saveState();
      syncNativeBackgroundConfig();
      App.scheduleLocalReminders();
      App.renderMeals();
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
      App.renderMeals();
      return;
    }

    if (action === 'set-auto-batch') {
      state.autoMeals.batchDays = Math.min(3, Math.max(1, Number(actEl.dataset.val) || 3));
      App.saveState();
      syncNativeBackgroundConfig();
      App.scheduleLocalReminders();
      App.renderMeals();
      return;
    }

    if (action === 'set-auto-thresh') {
      state.autoMeals.renewThreshold = Math.min(2, Math.max(0, Number(actEl.dataset.val) || 0));
      App.saveState();
      syncNativeBackgroundConfig();
      App.scheduleLocalReminders();
      App.renderMeals();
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
        App.saveState();
        syncNativeBackgroundConfig();
        App.scheduleLocalReminders();
        App.renderMeals();
        spawnSparkleBurst(btn);
        showToast(T(targetDates.length === 1 ? 'تم تأكيد الحجز ({n} يوم)' : 'تم تأكيد الحجز ({n} أيام)', { n: targetDates.length }), 'ok');
      } catch (err) {
        showToast(err.message || T('فشل الحجز'), 'danger');
      } finally {
        btn.disabled = false;
      }
      return;
    }

    if (action === 'copy-day-work' || action === 'copy-day-all') {
      const src = JSON.parse(JSON.stringify(state.autoMeals.plan[ui.autoEditDay] || {}));
      const targets = action === 'copy-day-work' ? [0, 1, 2, 3, 4] : [0, 1, 2, 3, 4, 5, 6];
      targets.forEach(d => { state.autoMeals.plan[d] = JSON.parse(JSON.stringify(src)); });
      App.saveState();
      syncNativeBackgroundConfig();
      App.scheduleLocalReminders();
      App.renderMeals();
      showToast(T('تم نسخ البرنامج'), 'ok');
      return;
    }

    if (action === 'run-auto-now') {
      const btn = $('btnRunAutoNow');
      btn.disabled = true;
      await App.runAutoBooking(false);
      btn.disabled = false;
      return;
    }

    if (action === 'show-meal-qr') {
      const code = `MEAL:${actEl.dataset.id}:${(state.session && state.session.uuid) || ''}`;
      App.openSheet(`
        <div class="sheet-title">${escapeHtml(actEl.dataset.label || T('تذكرة الوجبة'))}</div>
        <div class="qr-modal-box">${QRGen.toSvg(code)}</div>
      `);
      return;
    }

    if (action === 'cancel-meal') {
      const id = actEl.dataset.id;
      const ok = await App.askConfirm({ title: T('إلغاء الحجز'), body: T('هل تريد إلغاء حجز هذه الوجبة؟'), confirmLabel: T('إلغاء الحجز'), danger: true });
      if (!ok) return;
      try {
        await App.withOnouRetry(onouToken => api.deleteReservation({
          id,
          onouToken,
          uuid: state.session.uuid,
          wilaya: state.profile.wilaya,
          residence: state.profile.residence,
          progresToken: state.session.token
        }));
        state.reservations = (state.reservations || []).filter(r => String(r.id) !== String(id));
        App.saveState();
        syncNativeBackgroundConfig();
        App.scheduleLocalReminders();
        App.renderMeals();
        showToast(T('تم إلغاء الحجز'), 'ok');
      } catch (err) {
        showToast(err.message || T('تعذّر إلغاء الحجز'), 'danger');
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
        spawnSparkleBurst(actEl);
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
      const btn = $('loginBtn');
      btn.disabled = true;
      btn.textContent = T('جاري الدخول...');
      try {
        const sess = await api.login(user, pass);
        $('loginPass').value = '';
        state.session = sess;
        App.saveState();
        showAppShell();
        await syncAllData({ silent: true, force: true });
        if (typeof App.maybeShowTelegramPopup === 'function') {
          App.maybeShowTelegramPopup({ delayMs: 1200 });
        }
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
    if (t.id === 'autoMealToggle') {
      state.autoMeals.enabled = t.checked;
      App.saveState();
      syncNativeBackgroundConfig();
      App.scheduleLocalReminders();
      App.renderMeals();
      if (t.checked && state.session && state.session.uuid && typeof App.getAutoMealScheduleSlots === 'function') {
        const slots = App.getAutoMealScheduleSlots(state.session.uuid);
        showToast(T('تم التفعيل • موعد حجزك {book} (تنبيه قبله بـ 15 د الساعة {warn})', { book: slots.autoBookTime, warn: slots.antiWasteTime }), 'ok');
        App.runAutoBooking(true);
      }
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
        ui.gpaRows[idx][fld] = Number(t.value);
        App.updateCalcResult();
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
      const tgOv = App.$('telegramOverlay');
      if (tgOv && !tgOv.classList.contains('hidden')) {
        App.state.telegramSnoozeUntil = Date.now() + (App.TELEGRAM_SNOOZE_MS || 3 * 24 * 60 * 60 * 1000);
        App.saveState();
        App.closeTelegramPopup();
      }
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
    syncNativeBackgroundConfig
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
    initSnowLayer();

    if (App.state.session && App.state.session.token) {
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
        if (typeof App.maybeShowTelegramPopup === 'function') {
          App.maybeShowTelegramPopup({ delayMs: 1600 });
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

    document.addEventListener('visibilitychange', () => {
      const snow = App.$('snowLayer');
      if (snow) snow.classList.toggle('snow-paused', document.hidden);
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
