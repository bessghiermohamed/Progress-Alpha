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

  // ====== Official PROGRES Home (كاميو) ======
  // بطاقة بشرائح: 0) الجامعة + رقم التسجيل 1) التخصص والمسار
  let heroSlide = 0;

  function setHeroSlide(idx) {
    heroSlide = idx === 1 ? 1 : 0;
    const hero = App.$('homeHero');
    if (hero && hero.firstElementChild) {
      hero.firstElementChild.setAttribute('data-active-slide', String(heroSlide));
    }
    document.querySelectorAll('.pg-dots .pg-dot').forEach(d => {
      const on = Number(d.dataset.slide) === heroSlide;
      d.classList.toggle('active', on);
      d.setAttribute('aria-selected', on ? 'true' : 'false');
    });
  }

  function renderHome() {
    const { $, escapeHtml } = App;
    const info = App.getStudentDisplay();
    const heroEl = $('homeHero');
    if (heroEl) {
      const etabName = info.displayEtab || T('اسم المؤسسة الجامعية');
      const matricule = info.matricule || '';
      const filiere = info.displayFiliere !== '—' ? info.displayFiliere : '';
      const domaine = info.displayDomaine !== '—' ? info.displayDomaine : '';
      const slide2Title = filiere || domaine || T('التخصص والمسار الأكاديمي');
      const slide2Sub = [info.displayNiveau, info.year].filter(Boolean).join(' · ') || T('أكمل بياناتك من تبويب حسابي');
      const etabLogo = (App.state.profile && App.isSafeImg(App.state.profile.etabLogoBase64))
        ? App.state.profile.etabLogoBase64
        : 'assets/ui/uni-logo.svg';
      heroEl.innerHTML = `
        <div class="pg-hero" data-action="open-account" data-active-slide="${heroSlide}" role="button" tabindex="0" aria-label="${escapeHtml(T('حساب الطالب'))}">
          <div class="pg-hero-copy pg-slide-0">
            <div class="pg-hero-name">${escapeHtml(etabName)}</div>
            ${matricule ? `<div class="pg-hero-reg ltr">${escapeHtml(matricule)}</div>` : ''}
          </div>
          <div class="pg-hero-copy pg-slide-1">
            <div class="pg-hero-name">${escapeHtml(slide2Title)}</div>
            <div class="pg-hero-sub">${escapeHtml(slide2Sub)}</div>
          </div>
          <div class="pg-hero-logo">
            <img src="${etabLogo}" alt="" width="88" height="88" />
          </div>
        </div>
      `;
      setHeroSlide(heroSlide);
    }
  }

  // ====== UI glue for the official home tiles ======
  // لا يغيّر أي منطق: يربط البلاطات الرسمية بالوظائف الموجودة فقط
  document.addEventListener('click', (e) => {
    // 0) نقاط المؤشر: تبديل شريحة البطاقة العلوية
    const dot = e.target.closest('.pg-dots .pg-dot');
    if (dot) {
      e.stopPropagation();
      setHeroSlide(Number(dot.dataset.slide));
      return;
    }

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

    // 3) البلاطات التي تحتاج ربطاً مركّباً (علامات، تقييم مستمر، جدول الامتحانات، الخدمات)
    const tile = e.target.closest('[data-tile]');
    if (!tile) return;
    const kind = tile.dataset.tile;

    if (kind === 'tt-exams') {
      App.switchTab('study');
      App.switchStudyTab('timetable');
      App.ui.ttMode = 'exams';
      App.renderTimetable();
      return;
    }
    if (kind === 'cc' || kind === 'exams') {
      App.ui.gradeKind = kind;
      App.switchTab('study');
      App.switchStudyTab('grades');
      App.renderGrades();
      return;
    }
    if (kind === 'webetu') {
      App.openSheet(`
        <div class="sheet-title"><span>${T('التربة الإلكترونية')}</span></div>
        <p class="sm muted" style="margin:0 0 14px;line-height:1.7">${T('منصة التربة الإلكترونية غير مدمجة بعد في هذه النسخة. يمكنك متابعة دراستك ونقاطك وجدولك من أقسام التطبيق أدناه.')}</p>
        <button type="button" class="btn btn-primary" style="width:100%" data-nav="study" data-study-sub="grades">${T('عرض النقاط')}</button>
        <button type="button" class="btn btn-soft btn-sm" style="width:100%;margin-top:8px" data-nav="study" data-study-sub="timetable">${T('الجدول الزمني')}</button>
      `);
      return;
    }
    if (kind === 'vacation') {
      App.openSheet(`
        <div class="sheet-title"><span>${T('عطلة أكاديمية')}</span></div>
        <p class="sm muted" style="margin:0 0 14px;line-height:1.7">${T('لا تتوفر بيانات عطلة أكاديمية في النسخة الحالية. ستجد الجدول الزمني للحصص والامتحانات في قسم الدراسة.')}</p>
        <button type="button" class="btn btn-primary" style="width:100%" data-nav="study" data-study-sub="timetable">${T('فتح الجدول الزمني')}</button>
      `);
      return;
    }
    if (kind === 'absence') {
      App.openSheet(`
        <div class="sheet-title"><span>${T('الغيابات والإفصاحات')}</span></div>
        <p class="sm muted" style="margin:0 0 14px;line-height:1.7">${T('بيانات الغيابات والإفصاحات غير مدمجة في هذه النسخة. يمكنك متابعة وضعيتك الدراسية والتسجيلات من قسم الوضعية.')}</p>
        <button type="button" class="btn btn-primary" style="width:100%" data-nav="study" data-study-sub="status">${T('فتح الوضعية')}</button>
      `);
      return;
    }
    if (kind === 'services-more') {
      App.openSheet(`
        <div class="sheet-title"><span>${T('خدمات أخرى')}</span></div>
        <button type="button" class="btn btn-soft" style="width:100%" data-nav="study" data-study-sub="grades">${T('النقاط والامتحانات')}</button>
        <button type="button" class="btn btn-soft" style="width:100%;margin-top:8px" data-nav="study" data-study-sub="bilan">${T('الكشف والديون')}</button>
        <button type="button" class="btn btn-soft" style="width:100%;margin-top:8px" data-nav="study" data-study-sub="status">${T('الوضعية والتسجيلات')}</button>
        <button type="button" class="btn btn-soft" style="width:100%;margin-top:8px" data-action="open-gpa-calc">${T('محاكي الاستدراك والنجاح')}</button>
      `);
      return;
    }
    if (kind === 'services-uni') {
      App.openSheet(`
        <div class="sheet-title"><span>${T('خدمات جامعية')}</span></div>
        <button type="button" class="btn btn-soft" style="width:100%" data-nav="meals">${T('الإطعام الجامعي')}</button>
        <button type="button" class="btn btn-soft" style="width:100%;margin-top:8px" data-nav="transport">${T('النقل الجامعي')}</button>
        <button type="button" class="btn btn-soft" style="width:100%;margin-top:8px" data-action="open-bourse-pdf">${T('مساعد ملف المنحة (PDF)')}</button>
        <button type="button" class="btn btn-soft" style="width:100%;margin-top:8px" data-nav="cards">${T('بطاقاتي الرسمية')}</button>
      `);
      return;
    }
  });

  Object.assign(App, { renderTopbarAvatar, renderHome });
})(window);
