(function (global) {
  'use strict';

  const App = (global.WebetuApp = global.WebetuApp || {});

  const ICONS = {
    starFilled: '<svg class="svg-ico sm-ico" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.5l2.9 5.88 6.5.94-4.7 4.58 1.11 6.47L12 17.32l-5.81 3.05 1.11-6.47-4.7-4.58 6.5-.94L12 2.5z"/></svg>',
    starOutline: '<svg class="svg-ico sm-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round"><path d="M12 2.5l2.9 5.88 6.5.94-4.7 4.58 1.11 6.47L12 17.32l-5.81 3.05 1.11-6.47-4.7-4.58 6.5-.94L12 2.5z"/></svg>',
    check: '<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
    plus: '<svg class="svg-ico sm-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>',
    trash: '<svg class="svg-ico sm-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/></svg>',
    qr: '<svg class="svg-ico sm-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v3h-3M14 20h6"/></svg>',
    appeal: '<svg class="svg-ico sm-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="12" y1="12" x2="12" y2="16"/><circle cx="12" cy="18.5" r="0.5" fill="currentColor"/></svg>',
    shield: '<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>',
    cloud: '<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/></svg>',
    lock: '<svg class="svg-ico sm-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>',
    info: '<svg class="svg-ico sm-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>',
    chevronLeft: '<svg class="svg-ico sm-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>'
  };

  const APP_VERSION = '3.4.5';
  const POLICY_VERSION = '2.7'; // 2.7: cloud automation disclosure (PROGRES session token stored encrypted on the automation server)
  const DAYS_AR = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  const DAYS_SHORT = ['أحد', 'إثن', 'ثلا', 'أرب', 'خمي', 'جمع', 'سبت'];
  const MEALS = [
    { id: 1, name: 'فطور الصباح', short: 'فطور' },
    { id: 2, name: 'وجبة الغداء', short: 'غداء' },
    { id: 3, name: 'وجبة العشاء', short: 'عشاء' }
  ];
  const TAB_TITLES = {
    home: 'بوابة الطالب',
    cards: 'بطاقاتي',
    study: 'الدراسة',
    meals: 'الإطعام',
    transport: 'النقل'
  };

  const api = new global.WebetuAPI();
  const { getAlgeriaToday, formatDateISO, addDays } = global.AlgeriaDateUtils;

  const QRGen = {
    toSvg(text, fgColor = '#000000', bgColor = '#FFFFFF') {
      return global.WebetuCrypto.renderQrSvg(text, fgColor, bgColor);
    }
  };

  function $(id) { return document.getElementById(id); }

  function escapeHtml(val) {
    return String(val ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function isSafeImg(uri) {
    return typeof uri === 'string' && /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=\s]+$/i.test(uri);
  }

  let toastTimer = null;
  function showToast(msg, type = '') {
    const el = $('toast');
    if (!el) return;
    el.textContent = String(msg || '');
    el.className = `toast show ${type}`;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.className = 'toast'; }, 2800);
  }

  function defaultWeeklyPlan() {
    const plan = {};
    for (let d = 0; d < 7; d++) {
      const isWork = d >= 0 && d <= 4;
      plan[d] = {
        1: { enabled: false, depotId: '' },
        2: { enabled: isWork, depotId: '' },
        3: { enabled: isWork, depotId: '' }
      };
    }
    return plan;
  }

  function defaultState() {
    return {
      theme: 'light',
      accent: 'emerald',
      uiStyleVersion: 'studyzen_green_v2',
      session: null,
      profile: null,
      study: {
        cc: [], exams: [], coefficients: [], bilans: [], bilanAnnuel: null,
        timetable: [], examSchedule: [], groups: [], debts: [],
        absences: [], exclusions: [], conges: [], quitus: null
      },
      yearArchiveCache: {},
      depots: [],
      reservations: [],
      customClasses: [],
      customBuses: [],
      apiBuses: [],
      favBusIds: [],
      notifs: [],
      gradeFingerprints: {},
      appealFingerprints: {},
      changeFingerprints: {},
      personalAbsences: {},
      localNotifEnabled: true,
      notifPrefs: { grades: true, meals: true, study: true, services: true },
      cloudAutomation: {
        enabled: true,        // user switch for the cloud automation service (hidden when unconfigured)
        enrolled: false,       // a record exists on the service for the current session
        lastOkAt: 0,          // last successful contact (enrollment) with the service
        lastStatusAt: 0,      // last successful /v1/status poll
        lastStatus: null,      // { authExpired, lastRunAt, nextMealAt, reachable, ... }
        lastError: '',
        fcmToken: ''           // FCM device token (not sensitive)
      },
      classRemindBeforeMin: 15,
      rememberSession: true,
      lastUsername: '',
      policyAcceptedVersion: '',
      forcedUpdate: null,
      dismissedUpdateVersion: '',
      syncMeta: {
        profileAt: 0,
        slowStudyAt: 0,
        depotsAt: 0,
        lastSyncAt: 0
      },
      autoMeals: {
        enabled: false,
        durationDays: 0,
        untilDate: '',
        batchDays: 3,
        renewThreshold: 0,
        lastAutoDate: '',
        logs: [],
        plan: defaultWeeklyPlan()
      }
    };
  }

  App.state = defaultState();

  function saveState() {
    return global.WebetuStorage.persistState(App.state);
  }

  const ui = {
    activeTab: 'home',
    studyTab: 'grades',
    studyStandalone: true,
    gradeKind: 'exams',
    ttMode: 'classes',
    ttDay: getAlgeriaToday().getDay(),
    mealMode: 'manual',
    manualDays: [1],
    manualCustomDepots: false,
    autoCustomDepots: false,
    autoLogFilter: 'all',
    autoBookingBusy: false,
    notifFilter: 'all',
    notifUnreadSnapshot: [],
    depotsLoading: false,
    depotsError: '',
    scheduledNotifCount: 0,
    lastNotifError: '',
    notifDiag: null,
    manualSelection: { 1: { enabled: false, depotId: '' }, 2: { enabled: true, depotId: '' }, 3: { enabled: true, depotId: '' } },
    autoEditDay: getAlgeriaToday().getDay(),
    busFilter: 'all',
    busQuery: '',
    busSearching: false,
    wilayaBusAutoTried: false,
    archiveDiaId: '',
    archiveLoading: false,
    archiveTab: 'bilans',
    cardFlipped: false,
    syncInFlight: false,
    lastSyncAt: 0,
    pendingConfirm: null,
    sheetLocked: false,
    forceUpdateActive: false,
    updateDownloadUrl: '',
    appealTarget: null,
    gpaRows: [],
    lastExportDataUrl: '',
    lastExportFileName: ''
  };

  function applyTheme() {
    document.documentElement.setAttribute('data-theme', App.state.theme || 'light');
    document.documentElement.setAttribute('data-accent', App.state.accent || 'emerald');
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', App.state.theme === 'dark' ? '#10161D' : '#F5F6F8');
  }

  function openSheet(html) {
    $('sheetContent').innerHTML = `<div class="sheet-handle"></div>${html}`;
    $('sheetBackdrop').classList.remove('hidden');
  }

  function closeSheet(force = false) {
    if (ui.sheetLocked && !force) return;
    ui.sheetLocked = false;
    $('sheetBackdrop').classList.add('hidden');
    $('sheetContent').innerHTML = '';
    // Restore active bottom-nav highlight after closing Account or other sheets
    document.querySelectorAll('.nav-item').forEach(b => {
      b.classList.toggle('active', b.dataset.nav === ui.activeTab);
    });
    if (ui.pendingConfirm) {
      const fn = ui.pendingConfirm;
      ui.pendingConfirm = null;
      fn(false);
    }
  }

  function askConfirm({ title, body, confirmLabel, danger = false }) {
    const T = global.I18n ? global.I18n.t : (s => s);
    const okLabel = confirmLabel || T('تأكيد');
    return new Promise((resolve) => {
      ui.pendingConfirm = resolve;
      openSheet(`
        <div class="sheet-title">${escapeHtml(title)}</div>
        <p class="muted sm" style="margin-bottom:16px">${escapeHtml(body)}</p>
        <div class="hero-row">
          <button type="button" class="btn btn-soft" style="flex:1" data-action="confirm-no">${escapeHtml(T('إلغاء'))}</button>
          <button type="button" class="btn ${danger ? 'btn-danger' : 'btn-primary'}" style="flex:1" data-action="confirm-yes">${escapeHtml(okLabel)}</button>
        </div>
      `);
    });
  }

  // ====== Core Data Helpers ======
  function getStudentDisplay() {
    const T = global.I18n ? global.I18n.t : (s => s);
    const pick = global.I18n ? global.I18n.pick : ((a, b) => a || b);
    const ind = (App.state.profile && App.state.profile.individu) || {};
    const dia = (App.state.profile && App.state.profile.dia) || {};
    const nomAr = ind.nomArabe || dia.individuNomArabe || '';
    const prenomAr = ind.prenomArabe || dia.individuPrenomArabe || '';
    const nomFr = ind.nomLatin || dia.individuNomLatin || '';
    const prenomFr = ind.prenomLatin || dia.individuPrenomLatin || '';
    const fullAr = `${nomAr} ${prenomAr}`.trim();
    const fullFr = `${nomFr} ${prenomFr}`.trim();
    const first = pick(prenomAr, prenomFr) || T('طالب');
    const displayFull = pick(fullAr, fullFr) || T('طالب جامعي');
    return {
      nomAr: nomAr || nomFr || '—',
      prenomAr: prenomAr || prenomFr || '—',
      nomFr,
      prenomFr,
      fullAr: fullAr || fullFr || T('طالب جامعي'),
      fullFr: fullFr || fullAr,
      displayName: displayFull,
      first,
      initial: (first.charAt(0) || 'P').toUpperCase(),
      birth: ind.dateNaissance || dia.individuDateNaissance || '—',
      birthPlace: ind.lieuNaissanceArabe || dia.individuLieuNaissanceArabe || '',
      etabAr: dia.llEtablissementArabe || 'الجامعة',
      etabFr: dia.llEtablissementLatin || '',
      displayEtab: pick(dia.llEtablissementArabe, dia.llEtablissementLatin) || T('الجامعة'),
      domaine: dia.ofLlDomaineArabe || dia.ofLlDomaine || '—',
      filiere: dia.ofLlFiliereArabe || dia.ofLlFiliere || '—',
      specialite: dia.ofLlSpecialiteArabe || dia.ofLlSpecialite || '',
      niveau: dia.niveauLibelleLongAr || dia.niveauLibelleLongLt || '',
      displayDomaine: pick(dia.ofLlDomaineArabe, dia.ofLlDomaine) || '—',
      displayFiliere: pick(dia.ofLlFiliereArabe, dia.ofLlFiliere) || '—',
      displaySpecialite: pick(dia.ofLlSpecialiteArabe, dia.ofLlSpecialite) || '',
      displayNiveau: pick(dia.niveauLibelleLongAr, dia.niveauLibelleLongLt) || '',
      year: (App.state.profile && App.state.profile.annee && App.state.profile.annee.code) || dia.anneeAcademiqueCode || '2025/2026',
      matricule: dia.numeroInscription || (App.state.session && App.state.session.username) || ''
    };
  }

  function getDepotIdVal(d) {
    if (!d || typeof d !== 'object') return '';
    const v = d.id ?? d.idDepot ?? d.depot_id ?? d.code;
    return (v !== null && v !== undefined) ? String(v) : '';
  }

  function formatDepotLabel(d, fallbackId = '') {
    const T = global.I18n ? global.I18n.t : (s => s);
    const pick = global.I18n ? global.I18n.pick : ((a, b) => a || b);
    const fb = fallbackId ? T('مطعم #{id}', { id: fallbackId }) : T('مطعم جامعي');
    if (!d || typeof d !== 'object') return fb;
    const ar = d.nameAR || d.nameAr || d.nomAr || d.depot_ar || d.libelleAr || d.designationAr || '';
    const fr = d.nameFR || d.nameFr || d.nomFr || d.depot_fr || d.nom || d.libelle || d.designation || d.name || '';
    return String(pick(ar, fr) || fb).trim();
  }

  function getDefaultDepotId() {
    return (App.state.depots && App.state.depots[0]) ? getDepotIdVal(App.state.depots[0]) : '';
  }

  function getDepotName(depotId) {
    const T = global.I18n ? global.I18n.t : (s => s);
    const idStr = String(depotId || '');
    const found = (App.state.depots || []).find(d => getDepotIdVal(d) === idStr);
    return found ? formatDepotLabel(found, idStr) : (idStr ? T('مطعم #{id}', { id: idStr }) : T('مطعم جامعي'));
  }

  function getReservationMealId(r) {
    if (!r) return 0;
    const direct = Number(r.menu_type ?? r.mealId ?? r.type_repas ?? 0);
    if (direct === 1 || direct === 2 || direct === 3) return direct;
    const lbl = `${r.mealtype_fr || ''} ${r.mealtype_ar || ''} ${r.mealLabel || ''}`.toLowerCase();
    if (lbl.includes('petit') || lbl.includes('فطور')) return 1;
    if (lbl.includes('déjeuner') || lbl.includes('dejeuner') || lbl.includes('غداء')) return 2;
    if (lbl.includes('dîner') || lbl.includes('diner') || lbl.includes('عشاء')) return 3;
    return 0;
  }

  function getReservationDepotName(r) {
    const T = global.I18n ? global.I18n.t : (s => s);
    const pick = global.I18n ? global.I18n.pick : ((a, b) => a || b);
    if (!r) return T('مطعم جامعي');
    return String(pick(r.depot_ar, r.depot_fr) || r.restoName || r.depot_name || getDepotName(r.idDepot ?? r.restoId)).trim();
  }

  function parseMinutes(hhmm) {
    if (hhmm === null || hhmm === undefined) return null;
    const str = String(hhmm).trim();
    const m = str.match(/(?:^|T|\s)(\d{1,2})\s*[:hH]\s*(\d{2})/);
    if (!m) return null;
    const h = parseInt(m[1], 10);
    const min = parseInt(m[2], 10);
    if (!Number.isFinite(h) || !Number.isFinite(min) || h < 0 || h > 23 || min < 0 || min > 59) return null;
    return h * 60 + min;
  }

  function formatMinutesHHMM(mins, fallback = '08:30') {
    if (mins === null || mins === undefined || !Number.isFinite(mins)) return fallback;
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }

  function normalizeOfficialClass(item) {
    const dayMap = {
      'dimanche': 0, 'lundi': 1, 'mardi': 2, 'mercredi': 3, 'jeudi': 4, 'vendredi': 5, 'samedi': 6,
      'sunday': 0, 'monday': 1, 'tuesday': 2, 'wednesday': 3, 'thursday': 4, 'friday': 5, 'saturday': 6,
      'الأحد': 0, 'الاحد': 0, 'أحد': 0, 'احد': 0,
      'الإثنين': 1, 'الاثنين': 1, 'إثنين': 1, 'اثنين': 1,
      'الثلاثاء': 2, 'ثلاثاء': 2,
      'الأربعاء': 3, 'الاربعاء': 3, 'أربعاء': 3, 'اربعاء': 3,
      'الخميس': 4, 'خميس': 4,
      'الجمعة': 5, 'جمعة': 5,
      'السبت': 6, 'سبت': 6
    };
    let day = NaN;
    // Prefer unambiguous Arabic/French day names first (jourId numbering varies across universities in PROGRES)
    const frKey = String(item.jourLibelleFr || item.jourFr || '').trim().toLowerCase();
    const arKey = String(item.jourLibelleAr || item.jourAr || '').trim();
    if (frKey && dayMap[frKey] !== undefined) {
      day = dayMap[frKey];
    } else if (arKey && dayMap[arKey] !== undefined) {
      day = dayMap[arKey];
    } else if (item.jourId !== null && item.jourId !== undefined && String(item.jourId).trim() !== '') {
      const jn = Number(item.jourId);
      if (jn >= 1 && jn <= 7) day = jn - 1;
      else if (jn === 0) day = 0;
    } else if (item.day !== null && item.day !== undefined && String(item.day).trim() !== '') {
      const dn = Number(item.day);
      if (dn >= 0 && dn <= 6) day = dn;
    }
    if (Number.isNaN(day) || day < 0 || day > 6) day = 0;

    const rawStart = String(item.plageHoraireHeureDebut || item.heureDebut || '08:30').trim();
    const rawEnd = String(item.plageHoraireHeureFin || item.heureFin || '10:00').trim();
    const startMins = parseMinutes(rawStart);
    const endMins = parseMinutes(rawEnd);
    const T = global.I18n ? global.I18n.t : (s => s);
    const pick = global.I18n ? global.I18n.pick : ((a, b) => a || b);
    const arTitle = item.matiereAr || item.mcLibelleAr || item.apLibelleAr || '';
    const frTitle = item.matiereFr || item.mcLibelleFr || item.matiere || item.ap || item.apCode || '';
    return {
      id: `off_${item.id || `${day}_${rawStart}`}`,
      day,
      title: pick(arTitle, frTitle) || T('حصة'),
      start: formatMinutesHHMM(startMins, rawStart.slice(0, 5)),
      end: formatMinutesHHMM(endMins, rawEnd.slice(0, 5)),
      room: item.refLieuDesignation || item.salle || item.location || '',
      type: item.ap || item.apCode || item.type || '',
      remind: false,
      isCustom: false
    };
  }

  function getAllClassesForDay(dayIdx) {
    const official = (App.state.study.timetable || []).map(normalizeOfficialClass).filter(c => c.day === dayIdx);
    const custom = (App.state.customClasses || []).filter(c => Number(c.day) === dayIdx).map(c => ({ ...c, isCustom: true }));
    return [...official, ...custom].sort((a, b) => (parseMinutes(a.start) ?? 0) - (parseMinutes(b.start) ?? 0));
  }

  function getNextClassInfo() {
    const T = global.I18n ? global.I18n.t : (s => s);
    const now = getAlgeriaToday();
    const curDay = now.getDay();
    const curMin = now.getHours() * 60 + now.getMinutes();

    for (let offset = 0; offset < 7; offset++) {
      const d = (curDay + offset) % 7;
      const list = getAllClassesForDay(d);
      for (const c of list) {
        const sm = parseMinutes(c.start);
        if (offset > 0 || (sm !== null && sm >= curMin)) {
          const dLabel = offset === 0 ? T('اليوم') : (offset === 1 ? T('غداً') : (global.I18n ? global.I18n.dayName(d) : DAYS_AR[d]));
          return { ...c, dayOffset: offset, dayLabel: dLabel };
        }
      }
    }
    return null;
  }

  function getAllBuses() {
    const merged = new Map();
    [...(App.state.customBuses || []), ...(App.state.apiBuses || [])].forEach(b => {
      if (b && b.id) merged.set(String(b.id), b);
    });
    return Array.from(merged.values());
  }

  function getNextBusDeparture(bus) {
    const now = getAlgeriaToday();
    const curMin = now.getHours() * 60 + now.getMinutes();
    const times = (bus.times || []).map(t => ({ t, m: parseMinutes(t) })).filter(x => x.m !== null).sort((a, b) => a.m - b.m);
    if (!times.length) return null;
    const upcoming = times.find(x => x.m >= curMin);
    if (upcoming) return { time: upcoming.t, diffMin: upcoming.m - curMin };
    return { time: times[0].t, diffMin: (1440 - curMin) + times[0].m, tomorrow: true };
  }

  function getNextSavedBus() {
    const favs = getAllBuses().filter(b => App.state.favBusIds.includes(String(b.id)));
    if (!favs.length) return null;
    let best = null;
    for (const b of favs) {
      const dep = getNextBusDeparture(b);
      if (!dep) continue;
      if (!best || dep.diffMin < best.dep.diffMin) best = { bus: b, dep };
    }
    return best;
  }

  function getLatestGpa() {
    const T = global.I18n ? global.I18n.t : (s => s);
    const pick = global.I18n ? global.I18n.pick : ((a, b) => a || b);
    const ann = App.state.study.bilanAnnuel;
    const bilans = App.state.study.bilans || [];
    const latest = bilans[bilans.length - 1] || ann;
    if (!latest) return null;
    const val = Number(latest.moyenne ?? latest.moyenneGenerale ?? latest.moyenneSn);
    return Number.isFinite(val) ? { val, label: pick(latest.periodeLibelleAr, latest.periodeLibelleFr) || T('المعدل') } : null;
  }

  function getAbsenceKey(c) {
    return `${String(c.title || '').trim()}__${String(c.type || '').trim()}`;
  }

  function computeUserSeed(uuid) {
    const s = String(uuid || 'student');
    let h = 2166136261 >>> 0;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h >>> 0;
  }

  function formatMinuteOfDay(mins) {
    const m = Math.max(0, Math.min(1439, Math.floor(Number(mins) || 0)));
    const hh = String(Math.floor(m / 60)).padStart(2, '0');
    const mm = String(m % 60).padStart(2, '0');
    return `${hh}:${mm}`;
  }

  function getAlgeriaNowMinutes() {
    const dz = new Date(Date.now() + 3600000);
    return dz.getUTCHours() * 60 + dz.getUTCMinutes();
  }

  function getAutoMealScheduleSlots(uuid) {
    const h = computeUserSeed(uuid);
    // Staggered per-user auto-booking window across the day: 08:30 (510) .. 21:59 (1319) Algeria time (810 distinct minutes)
    const autoBookMin = 510 + (h % 810);
    // Anti-waste warning fires EXACTLY 15 minutes before the user's personal auto-booking time
    const antiWasteMin = autoBookMin - 15;
    return {
      antiWasteMin,
      antiWasteTime: formatMinuteOfDay(antiWasteMin),
      autoBookMin,
      autoBookTime: formatMinuteOfDay(autoBookMin)
    };
  }

  const WILAYAS_DZ = {
    1: { ar: 'أدرار', fr: 'Adrar' },
    2: { ar: 'الشلف', fr: 'Chlef' },
    3: { ar: 'الأغواط', fr: 'Laghouat' },
    4: { ar: 'أم البواقي', fr: 'Oum El Bouaghi' },
    5: { ar: 'باتنة', fr: 'Batna' },
    6: { ar: 'بجاية', fr: 'Bejaia' },
    7: { ar: 'بسكرة', fr: 'Biskra' },
    8: { ar: 'بشار', fr: 'Bechar' },
    9: { ar: 'البليدة', fr: 'Blida' },
    10: { ar: 'البويرة', fr: 'Bouira' },
    11: { ar: 'تمنراست', fr: 'Tamanrasset' },
    12: { ar: 'تبسة', fr: 'Tebessa' },
    13: { ar: 'تلمسان', fr: 'Tlemcen' },
    14: { ar: 'تيارت', fr: 'Tiaret' },
    15: { ar: 'تيزي وزو', fr: 'Tizi Ouzou' },
    16: { ar: 'الجزائر', fr: 'Alger' },
    17: { ar: 'الجلفة', fr: 'Djelfa' },
    18: { ar: 'جيجل', fr: 'Jijel' },
    19: { ar: 'سطيف', fr: 'Setif' },
    20: { ar: 'سعيدة', fr: 'Saida' },
    21: { ar: 'سكيكدة', fr: 'Skikda' },
    22: { ar: 'سيدي بلعباس', fr: 'Sidi Bel Abbes' },
    23: { ar: 'عنابة', fr: 'Annaba' },
    24: { ar: 'قالمة', fr: 'Guelma' },
    25: { ar: 'قسنطينة', fr: 'Constantine' },
    26: { ar: 'المدية', fr: 'Medea' },
    27: { ar: 'مستغانم', fr: 'Mostaganem' },
    28: { ar: 'المسيلة', fr: 'Msila' },
    29: { ar: 'معسكر', fr: 'Mascara' },
    30: { ar: 'ورقلة', fr: 'Ouargla' },
    31: { ar: 'وهران', fr: 'Oran' },
    32: { ar: 'البيض', fr: 'El Bayadh' },
    33: { ar: 'إليزي', fr: 'Illizi' },
    34: { ar: 'برج بوعريريج', fr: 'Bordj Bou Arreridj' },
    35: { ar: 'بومرداس', fr: 'Boumerdes' },
    36: { ar: 'الطارف', fr: 'El Tarf' },
    37: { ar: 'تندوف', fr: 'Tindouf' },
    38: { ar: 'تيسمسيلت', fr: 'Tissemsilt' },
    39: { ar: 'الوادي', fr: 'El Oued' },
    40: { ar: 'خنشلة', fr: 'Khenchela' },
    41: { ar: 'سوق أهراس', fr: 'Souk Ahras' },
    42: { ar: 'تيبازة', fr: 'Tipaza' },
    43: { ar: 'ميلة', fr: 'Mila' },
    44: { ar: 'عين الدفلى', fr: 'Ain Defla' },
    45: { ar: 'النعامة', fr: 'Naama' },
    46: { ar: 'عين تموشنت', fr: 'Ain Temouchent' },
    47: { ar: 'غرداية', fr: 'Ghardaia' },
    48: { ar: 'غليزان', fr: 'Relizane' },
    49: { ar: 'تيميمون', fr: 'Timimoun' },
    50: { ar: 'برج باجي مختار', fr: 'Bordj Badji Mokhtar' },
    51: { ar: 'أولاد جلال', fr: 'Ouled Djellal' },
    52: { ar: 'بني عباس', fr: 'Beni Abbes' },
    53: { ar: 'عين صالح', fr: 'In Salah' },
    54: { ar: 'عين قزام', fr: 'In Guezzam' },
    55: { ar: 'تقرت', fr: 'Touggourt' },
    56: { ar: 'جانت', fr: 'Djanet' },
    57: { ar: 'المغير', fr: 'El Mghair' },
    58: { ar: 'المنيعة', fr: 'El Meniaa' }
  };

  function stripLatinAccents(str) {
    return String(str || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  }

  function getStudentWilayaInfo(profileOverride = null) {
    const prof = profileOverride || (App.state && App.state.profile) || null;
    if (!prof) return null;
    const dia = prof.dia || {};
    const heb = prof.hebergement || {};

    const candidates = [
      prof.wilaya,
      dia.wilayaId,
      dia.refCodeWilaya,
      heb.idWilaya,
      heb.wilayaId
    ];

    for (const raw of candidates) {
      if (raw == null || raw === '') continue;
      const num = Number(String(raw).trim());
      if (Number.isInteger(num) && WILAYAS_DZ[num]) {
        const w = WILAYAS_DZ[num];
        return { code: num, ar: w.ar, fr: w.fr, queries: [w.fr, w.ar] };
      }
      const str = String(raw).trim();
      const norm = stripLatinAccents(str);
      for (const [code, w] of Object.entries(WILAYAS_DZ)) {
        if (str.includes(w.ar) || norm.includes(stripLatinAccents(w.fr))) {
          return { code: Number(code), ar: w.ar, fr: w.fr, queries: [w.fr, w.ar] };
        }
      }
    }

    // Fallback: detect wilaya from university name (Arabic or Latin)
    const etabAr = String(dia.llEtablissementArabe || '');
    const etabFr = stripLatinAccents(dia.llEtablissementLatin || '');
    for (const [code, w] of Object.entries(WILAYAS_DZ)) {
      if ((etabAr && etabAr.includes(w.ar)) || (etabFr && etabFr.includes(stripLatinAccents(w.fr)))) {
        return { code: Number(code), ar: w.ar, fr: w.fr, queries: [w.fr, w.ar] };
      }
    }
    return null;
  }

  function buildDemoData() {
    const today = getAlgeriaToday();
    const tomorrowISO = formatDateISO(addDays(today, 1));
    const afterTomorrowISO = formatDateISO(addDays(today, 2));
    return {
      session: {
        isDemo: true,
        username: '00000000000000000000',
        token: 'demo-token',
        uuid: 'demo-student-0001',
        onouToken: 'demo-onou-token'
      },
      profile: {
        wilaya: 16,
        residence: 1,
        annee: { code: '2025/2026' },
        individu: {
          nomArabe: 'تجريبي',
          prenomArabe: 'طالب',
          nomLatin: 'DEMO',
          prenomLatin: 'Etudiant',
          dateNaissance: '2000-01-01',
          lieuNaissanceArabe: 'الجزائر'
        },
        dia: {
          id: 1,
          numeroInscription: '00000000000000000000',
          anneeAcademiqueCode: '2025/2026',
          llEtablissementArabe: 'جامعة نموذجية',
          llEtablissementLatin: 'Université Modèle',
          ofLlDomaineArabe: 'رياضيات وإعلام آلي',
          ofLlDomaine: 'Mathématiques et Informatique',
          ofLlFiliereArabe: 'إعلام آلي',
          ofLlFiliere: 'Informatique',
          ofLlSpecialiteArabe: 'هندسة البرمجيات',
          ofLlSpecialite: 'Génie Logiciel',
          niveauLibelleLongAr: 'ليسانس سنة ثالثة',
          niveauLibelleLongLt: 'Licence 3ème année',
          wilayaId: 16
        },
        hebergement: {
          idDou: 16,
          idResidance: 1,
          llDouArabe: 'مديرية الخدمات الجامعية (نموذجية)',
          llResidanceArabe: 'الإقامة الجامعية النموذجية',
          pavillon: 'A',
          chambre: '101',
          llAffectation: 'A / 101'
        },
        transport: {
          id: 1,
          transportPayed: true,
          llDouArabe: 'مديرية الخدمات الجامعية (نموذجية)'
        }
      },
      study: {
        exams: [
          { mcId: 101, mcLibelleAr: 'هندسة البرمجيات', mcLibelleFr: 'Génie Logiciel', noteExamen: 14.5, rattachementMcCoefficient: 3 },
          { mcId: 102, mcLibelleAr: 'أنظمة التشغيل', mcLibelleFr: "Systèmes d'exploitation", noteExamen: 12.25, rattachementMcCoefficient: 3 },
          { mcId: 103, mcLibelleAr: 'الشبكات', mcLibelleFr: 'Réseaux', noteExamen: 13.75, rattachementMcCoefficient: 2 },
          { mcId: 104, mcLibelleAr: 'قواعد البيانات', mcLibelleFr: 'Bases de données', noteExamen: 15.0, rattachementMcCoefficient: 2 }
        ],
        cc: [
          { mcId: 101, mcLibelleAr: 'هندسة البرمجيات', mcLibelleFr: 'Génie Logiciel', note: 15.0, rattachementMcCoefficient: 3 },
          { mcId: 102, mcLibelleAr: 'أنظمة التشغيل', mcLibelleFr: "Systèmes d'exploitation", note: 13.5, rattachementMcCoefficient: 3 },
          { mcId: 103, mcLibelleAr: 'الشبكات', mcLibelleFr: 'Réseaux', note: 12.0, rattachementMcCoefficient: 2 },
          { mcId: 104, mcLibelleAr: 'قواعد البيانات', mcLibelleFr: 'Bases de données', note: 16.0, rattachementMcCoefficient: 2 }
        ],
        coefficients: [
          { mcId: 101, mcLibelleAr: 'هندسة البرمجيات', mcLibelleFr: 'Génie Logiciel', coefficient: 3, coefficientExamen: 0.6, coefficientControleContinu: 0.4 },
          { mcId: 102, mcLibelleAr: 'أنظمة التشغيل', mcLibelleFr: "Systèmes d'exploitation", coefficient: 3, coefficientExamen: 0.6, coefficientControleContinu: 0.4 },
          { mcId: 103, mcLibelleAr: 'الشبكات', mcLibelleFr: 'Réseaux', coefficient: 2, coefficientExamen: 0.6, coefficientControleContinu: 0.4 },
          { mcId: 104, mcLibelleAr: 'قواعد البيانات', mcLibelleFr: 'Bases de données', coefficient: 2, coefficientExamen: 0.6, coefficientControleContinu: 0.4 }
        ],
        bilans: [
          { periodeLibelleAr: 'السداسي الأول', periodeLibelleFr: 'Semestre 1', moyenne: 14.0 }
        ],
        bilanAnnuel: { moyenne: 14.0, periodeLibelleAr: 'المعدل السنوي', periodeLibelleFr: 'Moyenne annuelle' },
        timetable: [
          { id: 1, jourLibelleAr: 'الأحد', plageHoraireHeureDebut: '08:30', plageHoraireHeureFin: '10:00', matiereAr: 'هندسة البرمجيات', ap: 'Cours', refLieuDesignation: 'مدرج A' },
          { id: 2, jourLibelleAr: 'الأحد', plageHoraireHeureDebut: '10:15', plageHoraireHeureFin: '11:45', matiereAr: 'أنظمة التشغيل', ap: 'TD', refLieuDesignation: 'قاعة 12' },
          { id: 3, jourLibelleAr: 'الإثنين', plageHoraireHeureDebut: '08:30', plageHoraireHeureFin: '10:00', matiereAr: 'الشبكات', ap: 'TP', refLieuDesignation: 'مخبر 3' },
          { id: 4, jourLibelleAr: 'الثلاثاء', plageHoraireHeureDebut: '13:30', plageHoraireHeureFin: '15:00', matiereAr: 'قواعد البيانات', ap: 'Cours', refLieuDesignation: 'مدرج B' }
        ],
        examSchedule: [
          { mcLibelleAr: 'هندسة البرمجيات', dateExamen: tomorrowISO, heureDebut: '09:00', salle: 'مدرج A' },
          { mcLibelleAr: 'أنظمة التشغيل', dateExamen: afterTomorrowISO, heureDebut: '10:30', salle: 'مدرج B' }
        ],
        groups: [
          { nomGroupePedagogique: 'الفوج 01', nomSection: 'المجموعة A' }
        ],
        debts: [],
        absences: [],
        exclusions: [],
        conges: [],
        quitus: { sit_dep: 1, sit_bf: 1, sit_bc: 1, sit_ru: 1, sit_brs: 1 }
      },
      depots: [
        { id: 101, nameAR: 'المطعم المركزي النموذجي', nameFR: 'Restaurant Central Modèle' },
        { id: 102, nameAR: 'مطعم الإقامة النموذجية', nameFR: 'Restaurant Résidence Modèle' }
      ],
      reservations: [
        { id: 'demo_r1', date_reserve: tomorrowISO, menu_type: 2, depot_ar: 'المطعم المركزي النموذجي', depot_fr: 'Restaurant Central Modèle', idDepot: 101 },
        { id: 'demo_r2', date_reserve: tomorrowISO, menu_type: 3, depot_ar: 'مطعم الإقامة النموذجية', depot_fr: 'Restaurant Résidence Modèle', idDepot: 102 }
      ],
      apiBuses: [
        { id: 'demo_b1', code: 'L01', name: 'وسط المدينة — القطب الجامعي', stops: ['المحطة المركزية', 'الحي الجامعي', 'القطب الجامعي'], times: ['07:30', '08:15', '09:00', '12:00', '16:30'] },
        { id: 'demo_b2', code: 'L02', name: 'الإقامة الجامعية — الكلية', stops: ['الإقامة النموذجية', 'المحطة المركزية', 'الكلية'], times: ['07:45', '08:30', '13:00', '17:00'] }
      ]
    };
  }

  Object.assign(App, {
    APP_VERSION,
    ICONS,
    POLICY_VERSION,
    DAYS_AR,
    DAYS_SHORT,
    MEALS,
    TAB_TITLES,
    WILAYAS_DZ,
    api,
    getAlgeriaToday,
    formatDateISO,
    addDays,
    QRGen,
    $,
    escapeHtml,
    isSafeImg,
    showToast,
    defaultWeeklyPlan,
    defaultState,
    saveState,
    ui,
    applyTheme,
    openSheet,
    closeSheet,
    askConfirm,
    getStudentDisplay,
    getStudentWilayaInfo,
    getDepotIdVal,
    formatDepotLabel,
    getDefaultDepotId,
    getDepotName,
    getReservationMealId,
    getReservationDepotName,
    parseMinutes,
    normalizeOfficialClass,
    getAllClassesForDay,
    getNextClassInfo,
    getAllBuses,
    getNextBusDeparture,
    getNextSavedBus,
    getLatestGpa,
    getAbsenceKey,
    computeUserSeed,
    formatMinuteOfDay,
    getAlgeriaNowMinutes,
    getAutoMealScheduleSlots,
    buildDemoData
  });
})(window);
