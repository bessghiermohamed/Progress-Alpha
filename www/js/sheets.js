(function (global) {
  'use strict';

  const App = global.WebetuApp;

  const CLASS_REMIND_OPTIONS = [
    { val: 5, label: '5 د' },
    { val: 10, label: '10 د' },
    { val: 15, label: '15 د' },
    { val: 30, label: '30 د' },
    { val: 60, label: 'ساعة' }
  ];

  const SHEET_ICONS = {
    update: '<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>',
    logout: '<svg class="svg-ico sm-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>'
  };

  const T = (s, v) => (global.I18n ? global.I18n.t(s, v) : s);

  async function refreshNotifDiagUI() {
    const diag = await App.collectNotifDiagnostics();
    const box = App.$('notifDiagBox');
    if (!box) return;
    const permCls = diag.displayPerm === 'granted' ? 'tag-ok' : (diag.displayPerm === 'denied' ? 'tag-danger' : 'tag-warn');
    const permTxt = diag.displayPerm === 'granted' ? T('مسموح') : (diag.displayPerm === 'denied' ? T('مرفوض') : (diag.isNative ? T('غير محدد') : T('متصفح')));
    box.innerHTML = `
      <div class="settings-row">
        <span class="xs muted">${App.escapeHtml(T('إذن الإشعارات'))}</span>
        <div style="display:flex;align-items:center;gap:6px">
          ${diag.isNative && diag.displayPerm === 'denied' ? `<button type="button" class="btn btn-soft btn-xs" data-action="open-exact-alarm">${App.escapeHtml(T('إعادة المحاولة / الإعدادات'))}</button>` : ''}
          <span class="tag ${permCls}">${App.escapeHtml(permTxt)}</span>
        </div>
      </div>
    `;
  }

  function openAccountSheet() {
    const { escapeHtml, isSafeImg, ICONS, state, openSheet } = App;
    const info = App.getStudentDisplay();
    const photo = state.profile && state.profile.photoBase64;
    const avatarHtml = isSafeImg(photo)
      ? `<img src="${photo}" alt="" />`
      : `<span>${escapeHtml(info.initial)}</span>`;

    const accents = [
      { id: 'emerald', hex: '#009577' },
      { id: 'sky', hex: '#0284C7' },
      { id: 'violet', hex: '#6D28D9' },
      { id: 'amber', hex: '#D97706' },
      { id: 'rose', hex: '#E11D48' }
    ];
    const remindMin = Number(state.classRemindBeforeMin || 15);
    const notifOn = Boolean(state.localNotifEnabled);
    const rememberOn = state.rememberSession !== false;
    const curLang = global.I18n ? global.I18n.getLang() : 'ar';

    openSheet(`
      <div class="settings-profile">
        <div class="settings-avatar">${avatarHtml}</div>
        <div class="settings-profile-info">
          <div class="settings-name">${escapeHtml(info.displayName || info.fullAr)}</div>
          <div class="settings-etab">${escapeHtml(info.displayEtab || info.etabAr)}</div>
          ${info.matricule ? `<span class="settings-matricule ltr">${escapeHtml(info.matricule)}</span>` : ''}
        </div>
      </div>

      <div class="settings-section">
        <div class="settings-sec-title">${escapeHtml(T('المظهر'))}</div>
        <div class="settings-group">
          <div class="settings-row">
            <span class="sm bold">${escapeHtml(T('اللغة'))}</span>
            <div class="seg seg-subtle lang-seg">
              <button type="button" class="seg-btn ${curLang === 'ar' ? 'active' : ''}" data-action="set-lang" data-val="ar">العربية</button>
              <button type="button" class="seg-btn ${curLang === 'fr' ? 'active' : ''}" data-action="set-lang" data-val="fr">FR</button>
              <button type="button" class="seg-btn ${curLang === 'en' ? 'active' : ''}" data-action="set-lang" data-val="en">EN</button>
            </div>
          </div>
          <div class="settings-divider"></div>
          <div class="settings-row">
            <span class="sm bold">${escapeHtml(T('الوضع'))}</span>
            <div class="seg seg-subtle" style="width:142px">
              <button type="button" class="seg-btn ${state.theme === 'dark' ? 'active' : ''}" data-action="set-theme" data-val="dark">${escapeHtml(T('داكن'))}</button>
              <button type="button" class="seg-btn ${state.theme === 'light' ? 'active' : ''}" data-action="set-theme" data-val="light">${escapeHtml(T('فاتح'))}</button>
            </div>
          </div>
          <div class="settings-divider"></div>
          <div class="settings-row">
            <span class="sm bold">${escapeHtml(T('اللون الرئيسي'))}</span>
            <div class="swatches">
              ${accents.map(a => `<button type="button" class="swatch ${state.accent === a.id ? 'active' : ''}" style="background:${a.hex}" data-action="set-accent" data-val="${a.id}" aria-label="${a.id}"></button>`).join('')}
            </div>
          </div>
        </div>
      </div>

      <div class="settings-section">
        <div class="settings-sec-title">${escapeHtml(T('الإشعارات'))}</div>
        <div class="settings-group">
          <div class="settings-row">
            <div>
              <div class="sm bold">${escapeHtml(T('تنبيهات الهاتف'))}</div>
              <div class="xs muted">${escapeHtml(T('تعمل في الخلفية للنقاط، الامتحانات، الحصص والإطعام'))}</div>
            </div>
            <label class="switch">
              <input id="localNotifToggle" type="checkbox" ${notifOn ? 'checked' : ''} />
              <span class="switch-track"></span>
            </label>
          </div>
          <div class="settings-divider"></div>
          <div id="classRemindRow" class="settings-col ${notifOn ? '' : 'is-dimmed'}">
            <div class="settings-row-tight">
              <span class="sm bold">${escapeHtml(T('تذكير قبل بداية الحصة'))}</span>
              <span class="xs muted">${escapeHtml(remindMin === 60 ? T('قبل ساعة') : T('قبل {n} دقيقة', { n: remindMin }))}</span>
            </div>
            <div class="remind-pills">
              ${CLASS_REMIND_OPTIONS.map(o => `
                <button type="button" class="remind-pill ${remindMin === o.val ? 'active' : ''}" data-action="set-class-remind" data-val="${o.val}" ${notifOn ? '' : 'disabled'}>${escapeHtml(T(o.label))}</button>
              `).join('')}
            </div>
          </div>
          <div class="settings-divider"></div>
          <div id="notifDiagBox">
            <div class="settings-row"><span class="xs muted">${escapeHtml(T('إذن الإشعارات'))}</span><span class="tag">${escapeHtml(T('جاري الفحص...'))}</span></div>
          </div>
          <div class="settings-divider"></div>
          <button type="button" class="settings-row settings-row-btn" data-action="open-notif-prefs">
            <span class="settings-row-copy">
              <span class="sm bold">${escapeHtml(T('تخصيص أنواع الإشعارات'))}</span>
              <span class="xs muted">${escapeHtml(T('اختيار تنبيهات النقاط، الإطعام، الدراسة والخدمات'))}</span>
            </span>
            <span class="muted dir-chev">${ICONS.chevronLeft}</span>
          </button>
        </div>
      </div>

      <div class="settings-section">
        <div class="settings-sec-title">${escapeHtml(T('الجلسة والأمان'))}</div>
        <div class="settings-group">
          <div class="settings-row">
            <div>
              <div class="sm bold">${escapeHtml(T('حفظ الجلسة تلقائياً'))}</div>
              <div class="xs muted">${escapeHtml(rememberOn ? T('مشفّرة محلياً على هذا الجهاز فقط — لا تُرفع للسحابة') : T('جلسة مؤقتة: يتم تسجيل الخروج عند إغلاق المتصفح'))}</div>
            </div>
            <label class="switch">
              <input id="rememberSessionToggle" type="checkbox" ${rememberOn ? 'checked' : ''} />
              <span class="switch-track"></span>
            </label>
          </div>
          <div class="settings-divider"></div>
          <div class="settings-row">
            <span class="xs muted">${escapeHtml(T('حالة الجلسة'))}</span>
            <span id="sessionStateBadge" class="tag ${rememberOn ? 'tag-ok' : 'tag-warn'}">${escapeHtml(rememberOn ? T('محفوظة ومشفّرة') : T('مؤقتة'))}</span>
          </div>
        </div>
      </div>

      <div class="settings-section">
        <div class="settings-sec-title">${escapeHtml(T('المزامنة السحابية'))}</div>
        <div class="settings-group">
          <div id="cloudSyncBox">
            <div class="settings-row">
              <span class="xs muted">${escapeHtml(T('المزامنة السحابية (Google)'))}</span>
              <span class="tag">${escapeHtml(T('جاري الفحص...'))}</span>
            </div>
          </div>
        </div>
      </div>

      <div class="settings-section">
        <div class="settings-sec-title">${escapeHtml(T('أدوات الطالب'))}</div>
        <div class="settings-group">
          <button type="button" class="settings-row settings-row-btn" data-action="open-bourse-pdf">
            <span class="settings-ico-wrap settings-ico-accent">
              <svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="9" y1="15" x2="15" y2="15"/><line x1="9" y1="11" x2="13" y2="11"/></svg>
            </span>
            <span class="settings-row-copy">
              <span class="sm bold">${escapeHtml(T('مساعد ملف المنحة (PDF)'))}</span>
              <span class="xs muted">${escapeHtml(T('جمع وضغط صور الوثائق في ملف PDF واحد'))}</span>
            </span>
            <span class="muted dir-chev">${ICONS.chevronLeft}</span>
          </button>
        </div>
      </div>

      <div class="settings-section">
        <div class="settings-sec-title">${escapeHtml(T('الدعم والمعلومات'))}</div>
        <div class="settings-group">
          <button type="button" class="settings-row settings-row-btn" data-action="check-app-update">
            <span class="settings-ico-wrap settings-ico-blue">${SHEET_ICONS.update}</span>
            <span class="settings-row-copy">
              <span class="sm bold">${escapeHtml(T('التحقق من التحديثات'))}</span>
              <span class="xs muted ltr">${escapeHtml(T('الإصدار الحالي v{v}', { v: App.APP_VERSION }))}</span>
            </span>
            <span class="muted dir-chev">${ICONS.chevronLeft}</span>
          </button>
          <div class="settings-divider"></div>
          <button type="button" class="settings-row settings-row-btn" data-action="open-policy">
            <span class="settings-ico-wrap settings-ico-amber">${ICONS.shield}</span>
            <span class="settings-row-copy">
              <span class="sm bold">${escapeHtml(T('سياسة التطبيق وإخلاء المسؤولية'))}</span>
              <span class="xs muted">${escapeHtml(T('تطبيق مستقل (طرف ثالث)'))}</span>
            </span>
            <span class="muted dir-chev">${ICONS.chevronLeft}</span>
          </button>
        </div>
      </div>

      <button type="button" class="btn btn-danger-soft settings-logout-btn" data-action="logout">
        ${SHEET_ICONS.logout}<span>${escapeHtml(T('تسجيل الخروج'))}</span>
      </button>
      <div class="settings-version ltr">Progress group 1 v${escapeHtml(App.APP_VERSION)}</div>
    `);
    refreshNotifDiagUI();
    if (typeof App.refreshCloudSyncUI === 'function') App.refreshCloudSyncUI();
  }

  function openPolicySheet(requireAccept = false) {
    const { escapeHtml, ICONS, openSheet, ui } = App;
    ui.sheetLocked = Boolean(requireAccept);
    openSheet(`
      <div class="sheet-title">
        <span>${escapeHtml(T('سياسة التطبيق وإخلاء المسؤولية'))}</span>
        <span class="tag tag-warn">${escapeHtml(T('طرف ثالث'))}</span>
      </div>
      <div class="policy-banner">
        <span style="flex-shrink:0;margin-top:1px">${ICONS.shield}</span>
        <div class="policy-banner-txt">
          ${escapeHtml(T('تطبيق Progress group 1 مطوّر بشكل مستقل من قبل طرف ثالث، وليس تطبيقاً رسمياً ولا يتبع بأي شكل لوزارة التعليم العالي والبحث العلمي (MESRS) أو الديوان الوطني للخدمات الجامعية (ONOU).'))}
        </div>
      </div>
      <div class="stack" style="margin-bottom:16px">
        <div class="policy-item">
          <div class="policy-item-head">${ICONS.info}<span>${escapeHtml(T('طبيعة التطبيق'))}</span></div>
          <div class="policy-item-body">
            ${escapeHtml(T('يُعد هذا التطبيق واجهة بديلة مساعدة لتسهيل وصول الطالب إلى خدماته الجامعية اليومية، ولا يمثّل أي جهة حكومية أو رسمية.'))}
          </div>
        </div>
        <div class="policy-item">
          <div class="policy-item-head">${ICONS.lock}<span>${escapeHtml(T('الخصوصية وأمان البيانات'))}</span></div>
          <div class="policy-item-body">
            ${escapeHtml(T('يتصل التطبيق مباشرة وعبر اتصال مشفّر (HTTPS) بالخوادم الرسمية المعتمدة فقط (*.mesrs.dz و *.onou.dz). لا يتم إرسال أو جمع كلمة المرور أو بياناتك الشخصية على أي خادم خارجي، وتُحفظ الجلسة مشفّرة محلياً على جهازك فقط.'))}
          </div>
        </div>
        <div class="policy-item">
          <div class="policy-item-head">${ICONS.cloud || ICONS.shield}<span>${escapeHtml(T('الأتمتة السحابية (اختيارية)'))}</span></div>
          <div class="policy-item-body">
            ${escapeHtml(T('إذا فعّلت الأتمتة السحابية، يُرسل التطبيق رمز جلسة PROGRES فقط (وليس كلمة المرور) عبر اتصال مشفّر إلى خدمة أتمتة مستقلة تحفظه مشفّراً على خادمها لتقوم بالحجز التلقائي ومراقبة العلامات نيابةً عنك. يُحذف الرمز تلقائياً عند انتهائه أو عند تسجيل خروجك من التطبيق، ويُحذف السجل نهائياً بعد 30 يوماً من انتهاء الجلسة دون تجديد. يمكنك إيقاف هذه الميزة في أي وقت.'))}
          </div>
        </div>
        <div class="policy-item">
          <div class="policy-item-head">${ICONS.appeal}<span>${escapeHtml(T('إخلاء المسؤولية'))}</span></div>
          <div class="policy-item-body">
            ${escapeHtml(T('تبقى المعلومات والنتائج والقرارات المنشورة عبر المنصة الرسمية والمصالح الجامعية هي المرجع المعتمد وحده. استخدامك للتطبيق يعني تفهّمك وموافقتك على هذه السياسة.'))}
          </div>
        </div>
      </div>
      <button type="button" class="btn btn-primary" data-action="accept-policy">${escapeHtml(requireAccept ? T('أفهم وأوافق') : T('موافق'))}</button>
    `);
  }

  const NOTIF_CAT_META = {
    grades: {
      label: 'النقاط',
      desc: 'صب نقاط الامتحان والمراقبة المستمرة والكشوف والطعون',
      full: 'النقاط والطعون والكشوف',
      svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>'
    },
    meals: {
      label: 'الإطعام',
      desc: 'نجاح وفشل وإلغاء الحجز اليدوي والتلقائي والتذكير قبله',
      full: 'الإطعام والحجوزات',
      svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2v0a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/></svg>'
    },
    study: {
      label: 'الدراسة',
      desc: 'تحديث الجدول الزمني، الامتحانات، الغيابات والإقصاء والديون',
      full: 'الدراسة والجدول والغيابات',
      svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>'
    },
    services: {
      label: 'الخدمات',
      desc: 'الإيواء والنقل الجامعي وتبرئة الذمة وتحديثات التطبيق',
      full: 'الخدمات والتحديثات',
      svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>'
    }
  };

  function getNotifCategoryIcon(cat, tone) {
    if (tone === 'danger') {
      return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>';
    }
    const meta = NOTIF_CAT_META[cat] || NOTIF_CAT_META.services;
    return meta.svg;
  }

  function renderNotifsSheetContent({ markRead = false } = {}) {
    const { escapeHtml, ICONS, state, ui } = App;
    const core = global.NotifCore;
    if (!Array.isArray(state.notifs)) state.notifs = [];

    if (markRead) {
      ui.notifUnreadSnapshot = state.notifs.filter(n => n && !n.read).map(n => n.id);
      if (ui.notifUnreadSnapshot.length) {
        state.notifs.forEach(n => { if (n) n.read = true; });
        App.saveState();
      }
      App.updateNotifDot();
    }

    const unreadSet = new Set(Array.isArray(ui.notifUnreadSnapshot) ? ui.notifUnreadSnapshot : []);
    const activeFilter = ui.notifFilter || 'all';
    const filtered = core ? core.filterNotifications(state.notifs, activeFilter) : state.notifs;

    const filterTabs = [
      { id: 'all', label: T('الكل') },
      { id: 'grades', label: T('النقاط') },
      { id: 'meals', label: T('الإطعام') },
      { id: 'study', label: T('الدراسة') },
      { id: 'services', label: T('الخدمات') }
    ];

    const gearIcon = '<svg class="svg-ico sm-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.604.852.997 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"/></svg>';

    return `
      <div class="sheet-title">
        <div class="notif-sheet-head">
          <span>${escapeHtml(T('الإشعارات'))}</span>
          ${state.notifs.length ? `<span class="auto-logs-count tabular-nums">${state.notifs.length}</span>` : ''}
        </div>
        <div class="notif-sheet-acts">
          <button type="button" class="icon-btn notif-hdr-btn" data-action="open-notif-prefs" aria-label="${escapeHtml(T('إعدادات الإشعارات'))}" title="${escapeHtml(T('إعدادات الإشعارات'))}">${gearIcon}</button>
          ${state.notifs.length ? `<button type="button" class="meal-link-btn auto-clear-btn" data-action="clear-notifs">${escapeHtml(T('مسح'))}</button>` : ''}
        </div>
      </div>
      <div class="notif-filters" role="tablist" aria-label="${escapeHtml(T('تصفية الإشعارات'))}">
        ${filterTabs.map(f => {
          const cnt = core ? core.filterNotifications(state.notifs, f.id).length : state.notifs.length;
          return `<button type="button" class="notif-filter-chip ${activeFilter === f.id ? 'active' : ''}" role="tab" aria-selected="${activeFilter === f.id ? 'true' : 'false'}" data-notif-filter="${f.id}">
            <span>${escapeHtml(f.label)}</span>${f.id !== 'all' && cnt > 0 ? `<span class="notif-chip-cnt tabular-nums">${cnt}</span>` : ''}
          </button>`;
        }).join('')}
      </div>
      ${filtered.length ? `<div class="notif-list">${filtered.map(n => {
        const cat = core ? core.inferCategory(n.title, n.category) : (n.category || 'services');
        const tone = core ? core.inferTone(n.title, n.tone) : (n.tone || 'info');
        const route = core ? core.inferRoute(cat, n.title, n.route) : n.route;
        const meta = NOTIF_CAT_META[cat] || NOTIF_CAT_META.services;
        const isFresh = unreadSet.has(n.id) || n.read === false;
        const icoCls = tone === 'danger' ? 'is-danger' : (tone === 'warn' ? 'is-warn' : `cat-${cat}`);
        const hasRoute = Boolean(route && route.tab);
        const timeBits = [
          escapeHtml(T(meta.label)),
          n.date ? `<span class="ltr tabular-nums">${escapeHtml(n.date)}</span>` : '',
          n.time ? `<span class="ltr tabular-nums">${escapeHtml(n.time)}</span>` : ''
        ].filter(Boolean).join(' · ');

        return `<button type="button" class="notif-item ${isFresh ? 'is-unread' : ''} ${hasRoute ? 'is-link' : ''}" ${hasRoute ? `data-action="open-notif-item" data-notif-id="${escapeHtml(n.id)}"` : 'disabled'}>
          <span class="notif-item-ico ${icoCls}" aria-hidden="true">${getNotifCategoryIcon(cat, tone)}</span>
          <span class="notif-item-body">
            <span class="notif-item-top">
              <span class="notif-item-title">${escapeHtml(n.title)}</span>
              ${isFresh ? '<span class="notif-fresh-dot" aria-label="جديد"></span>' : ''}
            </span>
            ${n.body ? `<span class="notif-item-txt">${escapeHtml(n.body)}</span>` : ''}
            <span class="notif-item-meta">${timeBits}</span>
          </span>
          ${hasRoute ? `<span class="notif-item-chev dir-chev" aria-hidden="true">${ICONS.chevronLeft}</span>` : ''}
        </button>`;
      }).join('')}</div>` : `
        <div class="notif-empty">
          <div class="empty-state" style="padding:20px 10px 12px">${escapeHtml(activeFilter === 'all' ? T('لا توجد إشعارات جديدة') : T('لا توجد إشعارات في هذا القسم'))}</div>
          ${activeFilter !== 'all'
            ? `<button type="button" class="btn btn-soft btn-sm" data-notif-filter="all">${escapeHtml(T('عرض كل الإشعارات'))}</button>`
            : `<button type="button" class="btn btn-soft btn-sm" data-action="send-test-notif">${escapeHtml(T('إرسال إشعار تجريبي'))}</button>`}
        </div>
      `}
    `;
  }

  function openNotifsSheet(options = {}) {
    const markRead = options.markRead !== false;
    App.openSheet(renderNotifsSheetContent({ markRead }));
  }

  function openNotifPrefsSheet() {
    const { escapeHtml, state, openSheet } = App;
    const notifOn = Boolean(state.localNotifEnabled);
    const prefs = typeof App.getNotifPrefs === 'function'
      ? App.getNotifPrefs()
      : (global.NotifCore ? global.NotifCore.normalizePrefs(state.notifPrefs) : { grades: true, meals: true, study: true, services: true });
    const cats = ['grades', 'meals', 'study', 'services'];

    openSheet(`
      <div class="sheet-title">
        <div class="notif-sheet-head">
          <button type="button" class="icon-btn notif-hdr-btn" data-action="open-notifs-back" aria-label="${escapeHtml(T('رجوع'))}">
            <svg class="dir-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
          </button>
          <span>${escapeHtml(T('إعدادات الإشعارات'))}</span>
        </div>
      </div>

      <div class="settings-section" style="margin-top:4px">
        <div class="settings-group">
          <div id="pushStatusBox" class="push-card">
            <div class="push-card-head">
              <div class="push-card-copy">
                <div class="sm bold">${escapeHtml(T('الإشعارات الفورية (Push)'))}</div>
                <div class="xs muted">${escapeHtml(T('جاري الفحص...'))}</div>
              </div>
              <span class="tag">${escapeHtml(T('جاري الفحص...'))}</span>
            </div>
          </div>
          <div class="settings-divider"></div>
          <div id="firebaseNotifBox"></div>
        </div>
      </div>

      <div class="settings-section">
        <div class="settings-group">
          <div class="settings-row">
            <div>
              <div class="sm bold">${escapeHtml(T('تنبيهات الهاتف'))}</div>
              <div class="xs muted">${escapeHtml(T('تفعيل أو إيقاف الإشعارات الفورية على الجهاز'))}</div>
            </div>
            <label class="switch">
              <input id="localNotifToggle" type="checkbox" ${notifOn ? 'checked' : ''} />
              <span class="switch-track"></span>
            </label>
          </div>
          <div class="settings-divider"></div>
          <div id="notifDiagBox">
            <div class="settings-row"><span class="xs muted">${escapeHtml(T('إذن الإشعارات'))}</span><span class="tag">${escapeHtml(T('جاري الفحص...'))}</span></div>
          </div>
        </div>
      </div>

      <div class="settings-section">
        <div class="settings-sec-title">${escapeHtml(T('تخصيص الإشعارات حسب النوع'))}</div>
        <div class="settings-group">
          ${cats.map((cat, idx) => {
            const meta = NOTIF_CAT_META[cat];
            const isOn = Boolean(prefs[cat]);
            return `
              ${idx > 0 ? '<div class="settings-divider"></div>' : ''}
              <div class="settings-row">
                <div class="notif-pref-lead">
                  <span class="notif-item-ico cat-${cat}" aria-hidden="true">${meta.svg}</span>
                  <div class="notif-pref-copy">
                    <div class="sm bold">${escapeHtml(T(meta.full))}</div>
                    <div class="xs muted">${escapeHtml(T(meta.desc))}</div>
                  </div>
                </div>
                <label class="switch" aria-label="${escapeHtml(T(meta.full))}">
                  <input type="checkbox" data-notif-pref="${cat}" ${isOn ? 'checked' : ''} />
                  <span class="switch-track"></span>
                </label>
              </div>
            `;
          }).join('')}
        </div>
      </div>

      <button type="button" class="btn btn-soft notif-test-btn" data-action="send-test-notif">${escapeHtml(T('إرسال إشعار تجريبي'))}</button>
    `);
    refreshNotifDiagUI();
    if (typeof App.refreshPushStatusUI === 'function') App.refreshPushStatusUI();
    if (typeof App.refreshCloudSyncUI === 'function') App.refreshCloudSyncUI();
  }

  function openAppealSheet(kind, mcId, title, initialMotif = 1) {
    const { escapeHtml, ICONS, openSheet, ui } = App;
    const motif = initialMotif === 2 ? 2 : 1;
    ui.appealTarget = { kind, mcId, title, motif };
    openSheet(`
      <div class="sheet-title">${escapeHtml(T('تقديم طعن'))}</div>
      <div class="row-item" style="margin-bottom:12px">
        <span class="bold sm">${escapeHtml(title)}</span>
        <span class="tag">${escapeHtml(kind === 'cc' ? T('مراقبة مستمرة') : T('امتحان'))}</span>
      </div>
      <div class="stack" style="margin-bottom:16px">
        <button type="button" class="motif-option ${motif === 1 ? 'selected' : ''}" data-appeal-motif="1"><span>${escapeHtml(T('خطأ في رصد النقطة'))}</span><span>${motif === 1 ? ICONS.check : ''}</span></button>
        <button type="button" class="motif-option ${motif === 2 ? 'selected' : ''}" data-appeal-motif="2"><span>${escapeHtml(T('غياب النقطة'))}</span><span>${motif === 2 ? ICONS.check : ''}</span></button>
      </div>
      <button id="btnSubmitAppeal" type="button" class="btn btn-primary" data-action="submit-appeal">${escapeHtml(T('إرسال الطعن'))}</button>
    `);
  }

  function openAddClassSheet() {
    const { escapeHtml, DAYS_AR, openSheet, ui } = App;
    const dayLbl = (i) => (global.I18n ? global.I18n.dayName(i) : DAYS_AR[i]);
    openSheet(`
      <div class="sheet-title">${escapeHtml(T('إضافة حصة'))}</div>
      <form id="addClassForm" class="stack">
        <div class="field"><label>${escapeHtml(T('اسم المقياس'))}</label><input id="clsTitle" class="input" required /></div>
        <div class="bento-2">
          <div class="field">
            <label>${escapeHtml(T('اليوم'))}</label>
            <select id="clsDay" class="select">${DAYS_AR.map((_, i) => `<option value="${i}" ${i === ui.ttDay ? 'selected' : ''}>${escapeHtml(dayLbl(i))}</option>`).join('')}</select>
          </div>
          <div class="field">
            <label>${escapeHtml(T('النوع'))}</label>
            <select id="clsType" class="select"><option value="محاضرة">${escapeHtml(T('محاضرة'))}</option><option value="TD">TD</option><option value="TP">TP</option></select>
          </div>
        </div>
        <div class="bento-2">
          <div class="field"><label>${escapeHtml(T('البداية'))}</label><input id="clsStart" class="input ltr" type="time" value="08:30" required /></div>
          <div class="field"><label>${escapeHtml(T('القاعة'))}</label><input id="clsRoom" class="input" /></div>
        </div>
        <button type="submit" class="btn btn-primary">${escapeHtml(T('حفظ'))}</button>
      </form>
    `);
  }

  function openAddBusSheet() {
    const { escapeHtml } = App;
    App.openSheet(`
      <div class="sheet-title">${escapeHtml(T('إضافة خط نقل'))}</div>
      <form id="addBusForm" class="stack">
        <div class="bento-2">
          <div class="field"><label>${escapeHtml(T('الرمز'))}</label><input id="busCode" class="input ltr" required /></div>
          <div class="field"><label>${escapeHtml(T('اسم الخط'))}</label><input id="busName" class="input" required /></div>
        </div>
        <div class="field"><label>${escapeHtml(T('المحطات (مفصولة بفاصلة)'))}</label><input id="busStops" class="input" /></div>
        <div class="field"><label>${escapeHtml(T('الأوقات (مثال: 07:30, 08:15)'))}</label><input id="busTimes" class="input ltr" required /></div>
        <button type="submit" class="btn btn-primary">${escapeHtml(T('حفظ'))}</button>
      </form>
    `);
  }

  Object.assign(App, {
    refreshNotifDiagUI,
    openAccountSheet,
    openPolicySheet,
    openNotifsSheet,
    openNotifPrefsSheet,
    openAppealSheet,
    openAddClassSheet,
    openAddBusSheet
  });
})(window);
