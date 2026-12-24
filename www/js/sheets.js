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
          ${diag.displayPerm === 'denied' ? `<button type="button" class="btn btn-soft btn-xs" data-action="open-exact-alarm">${App.escapeHtml(T('إعادة المحاولة / الإعدادات'))}</button>` : ''}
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
          <div class="policy-item-head">${ICONS.appeal}<span>${escapeHtml(T('إخلاء المسؤولية'))}</span></div>
          <div class="policy-item-body">
            ${escapeHtml(T('تبقى المعلومات والنتائج والقرارات المنشورة عبر المنصة الرسمية والمصالح الجامعية هي المرجع المعتمد وحده. استخدامك للتطبيق يعني تفهّمك وموافقتك على هذه السياسة.'))}
          </div>
        </div>
      </div>
      <button type="button" class="btn btn-primary" data-action="accept-policy">${escapeHtml(requireAccept ? T('أفهم وأوافق') : T('موافق'))}</button>
    `);
  }

  function openNotifsSheet() {
    const { escapeHtml, state, openSheet } = App;
    state.notifs.forEach(n => { n.read = true; });
    App.saveState();
    App.updateNotifDot();
    openSheet(`
      <div class="sheet-title">
        <span>${escapeHtml(T('الإشعارات'))}</span>
        ${state.notifs.length ? `<button type="button" class="btn btn-soft btn-xs" data-action="clear-notifs">${escapeHtml(T('مسح'))}</button>` : ''}
      </div>
      ${state.notifs.length ? `<div class="stack">${state.notifs.map(n => `
        <div class="row-item" style="align-items:flex-start">
          <div>
            <div class="bold sm">${escapeHtml(n.title)}</div>
            <div class="xs muted">${escapeHtml(n.body)}</div>
          </div>
          <span class="xs muted ltr">${escapeHtml(n.time)}</span>
        </div>
      `).join('')}</div>` : `<div class="empty-state">${escapeHtml(T('لا توجد إشعارات جديدة'))}</div>`}
    `);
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
    openAppealSheet,
    openAddClassSheet,
    openAddBusSheet
  });
})(window);
