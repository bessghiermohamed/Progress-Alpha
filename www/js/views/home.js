(function (global) {
  'use strict';

  const App = global.WebetuApp;
  const T = (s, v) => (global.I18n ? global.I18n.t(s, v) : s);

  // صورة الطالب في الزاوية العلوية (نفس الوظيفة السابقة دون تغيير)
  function renderTopbarAvatar() {
    const btn = App.$('btnAccount');
    const photo = App.state.profile && App.state.profile.photoBase64;
    if (App.isSafeImg(photo)) {
      btn.innerHTML = `<img src="${photo}" alt="" />`;
    } else {
      btn.textContent = App.getStudentDisplay().initial;
    }
  }

  // ====== Official PROGRES Home ======
  function renderHome() {
    const { $, escapeHtml } = App;
    const info = App.getStudentDisplay();
    const heroEl = $('homeHero');
    if (heroEl) {
      const etabName = info.displayEtab || T('اسم المؤسسة الجامعية');
      const matricule = info.matricule || '';
      const etabLogo = (App.state.profile && App.isSafeImg(App.state.profile.etabLogoBase64))
        ? App.state.profile.etabLogoBase64
        : (App.state.session && App.state.session.isDemo ? 'assets/ui/demo-uni-logo.svg' : 'assets/ui/uni-logo.svg');
      heroEl.innerHTML = `
        <div class="pg-hero" data-action="open-account" role="button" tabindex="0" aria-label="${escapeHtml(T('حساب الطالب'))}">
          <div class="pg-hero-copy">
            <div class="pg-hero-name">${escapeHtml(etabName)}</div>
            ${matricule ? `<div class="pg-hero-reg ltr">${escapeHtml(matricule)}</div>` : ''}
          </div>
          <div class="pg-hero-logo">
            <img src="${etabLogo}" alt="" width="88" height="88" />
          </div>
        </div>
      `;
    }
  }

  function scrollToSection(id) {
    requestAnimationFrame(() => {
      const el = App.$(id);
      if (el && typeof el.scrollIntoView === 'function') {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  }

  // ====== UI glue for the official home tiles ======
  // يربط البلاطات الرسمية بالأقسام والبطاقات الفعلية دون تغيير أي API أو جلسة
  document.addEventListener('click', (e) => {
    // 1) إغلاق الورقة السفلية عند اختيار وجهة من داخلها
    if (e.target.closest('#sheetContent [data-nav]') && typeof App.closeSheet === 'function') {
      App.closeSheet();
      return;
    }

    // 2) بند «حسابي» في شريط التنقل السفلي: تفعيل بصري + فتح ورقة الحساب
    const acc = e.target.closest('.nav-item[data-nav="account"]');
    if (acc) {
      document.querySelectorAll('.nav-item').forEach(b => b.classList.toggle('active', b === acc));
      App.openAccountSheet();
      return;
    }

    // 3) البلاطات التي تفتح تبويباً فرعياً محدداً أو تمرّر لبطاقة معيّنة
    const tile = e.target.closest('[data-tile]');
    if (!tile) return;
    const kind = tile.dataset.tile;

    if (kind === 'tt-exams') {
      App.ui.ttMode = 'exams';
      App.switchTab('study');
      App.switchStudyTab('timetable');
      return;
    }
    if (kind === 'cc' || kind === 'exams') {
      App.ui.gradeKind = kind;
      App.switchTab('study');
      App.switchStudyTab('grades');
      return;
    }
    if (kind === 'debts') {
      App.switchTab('study');
      App.switchStudyTab('bilan');
      scrollToSection('debtsCard');
      return;
    }
    if (kind === 'quitus') {
      App.switchTab('study');
      App.switchStudyTab('status');
      scrollToSection('statusQuitusCard');
      return;
    }
    if (kind === 'groups') {
      App.switchTab('study');
      App.switchStudyTab('status');
      scrollToSection('statusGroupsCard');
      return;
    }
    if (kind === 'registrations') {
      App.switchTab('study');
      App.switchStudyTab('status');
      scrollToSection('statusRegistrationsCard');
      return;
    }
    if (kind === 'vacation' || kind === 'absence') {
      App.switchTab('study');
      App.switchStudyTab('status');
      scrollToSection('statusAdminCard');
      return;
    }
    if (kind === 'services-more') {
      App.openSheet(`
        <div class="sheet-title"><span>${App.escapeHtml(T('خدمات أخرى'))}</span></div>
        <button type="button" class="btn btn-soft" style="width:100%" data-nav="study" data-study-sub="grades">${App.escapeHtml(T('النقاط والامتحانات'))}</button>
        <button type="button" class="btn btn-soft" style="width:100%;margin-top:8px" data-nav="study" data-study-sub="bilan">${App.escapeHtml(T('الكشف والديون'))}</button>
        <button type="button" class="btn btn-soft" style="width:100%;margin-top:8px" data-nav="study" data-study-sub="status">${App.escapeHtml(T('الوضعية والتسجيلات'))}</button>
        <button type="button" class="btn btn-soft" style="width:100%;margin-top:8px" data-action="open-gpa-calc">${App.escapeHtml(T('محاكي الاستدراك والنجاح'))}</button>
      `);
      return;
    }
    if (kind === 'services-uni') {
      App.openSheet(`
        <div class="sheet-title"><span>${App.escapeHtml(T('خدمات جامعية'))}</span></div>
        <button type="button" class="btn btn-primary" style="width:100%" data-nav="meals">${App.escapeHtml(T('الإطعام الجامعي'))}</button>
        <button type="button" class="btn btn-primary" style="width:100%;margin-top:8px" data-nav="transport">${App.escapeHtml(T('النقل الجامعي'))}</button>
        <button type="button" class="btn btn-soft" style="width:100%;margin-top:8px" data-action="open-bourse-pdf">${App.escapeHtml(T('مساعد ملف المنحة (PDF)'))}</button>
        <button type="button" class="btn btn-soft" style="width:100%;margin-top:8px" data-nav="cards">${App.escapeHtml(T('بطاقاتي الرسمية'))}</button>
      `);
      return;
    }
  });

  Object.assign(App, { renderTopbarAvatar, renderHome });
})(window);
