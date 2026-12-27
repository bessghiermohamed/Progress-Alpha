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

  const pick = (a, b) => (global.I18n ? global.I18n.pick(a, b) : (a || b || ''));

  function openQuitusSheet() {
    const { escapeHtml, state, openSheet } = App;
    const q = state.study.quitus;
    const qItems = [
      { k: 'sit_dep', lbl: T('القسم') },
      { k: 'sit_bf', lbl: T('مكتبة الكلية') },
      { k: 'sit_bc', lbl: T('المكتبة المركزية') },
      { k: 'sit_ru', lbl: T('الإقامة الجامعية') },
      { k: 'sit_brs', lbl: T('المنحة') }
    ];
    openSheet(`
      <div class="sheet-title">
        <span>${escapeHtml(T('التبرئة الإلكترونية'))}</span>
        <span class="tag ${q ? 'tag-ok' : ''}">${q ? escapeHtml(T('محدّث')) : '—'}</span>
      </div>
      ${q ? `<div class="stack" style="margin-bottom:12px">${qItems.map(it => {
        const ok = q[it.k] === true || q[it.k] === 1 || String(q[it.k]).toLowerCase() === 'oui';
        const hasKey = q[it.k] !== undefined && q[it.k] !== null;
        return `<div class="row-item">
          <span class="sm">${escapeHtml(it.lbl)}</span>
          <span class="tag ${!hasKey ? '' : (ok ? 'tag-ok' : 'tag-warn')}">${!hasKey ? '—' : escapeHtml(ok ? T('مُبرّأ') : T('قيد التسوية'))}</span>
        </div>`;
      }).join('')}</div>` : `<div class="empty-state" style="margin-bottom:12px">${escapeHtml(T('لا توجد بيانات تبرئة ذمة'))}</div>`}
      <button type="button" class="btn btn-soft" style="width:100%" data-nav="study" data-study-sub="status">${escapeHtml(T('الوضعية الإدارية الكاملة'))}</button>
    `);
  }

  function openGroupsSheet() {
    const { escapeHtml, state, openSheet } = App;
    const groups = state.study.groups || [];
    openSheet(`
      <div class="sheet-title">
        <span>${escapeHtml(T('المجموعة والفوج'))}</span>
        <span class="tag ${groups.length ? 'tag-blue' : ''}">${groups.length}</span>
      </div>
      ${groups.length ? `<div class="stack" style="margin-bottom:12px">${groups.map(g => {
        const name = g.nomGroupePedagogique || g.groupe || T('فوج');
        const period = pick(g.periodeLibelleLongAr, g.periodeLibelleLongLt) || '';
        return `<div class="row-item">
          <div style="min-width:0;flex:1">
            <div class="bold sm">${escapeHtml(name)}</div>
            ${period ? `<div class="xs muted">${escapeHtml(period)}</div>` : ''}
          </div>
          ${g.nomSection ? `<span class="tag tag-blue">${escapeHtml(g.nomSection)}</span>` : ''}
        </div>`;
      }).join('')}</div>` : `<div class="empty-state" style="margin-bottom:12px">${escapeHtml(T('غير متوفر حالياً'))}</div>`}
      <button type="button" class="btn btn-soft" style="width:100%" data-tile="tt-classes">${escapeHtml(T('فتح الجدول الزمني'))}</button>
    `);
  }

  function openCoefficientsSheet() {
    const { escapeHtml, state, openSheet } = App;
    const coefs = Array.isArray(state.study.coefficients) ? state.study.coefficients : [];
    const rows = coefs.map(c => {
      const title = pick(c.mcLibelleAr || c.rattachementMcMcLibelleAr || c.libelleAr, c.mcLibelleFr || c.rattachementMcMcLibelleFr || c.libelleFr) || T('مقياس');
      const coef = c.coefficient ?? c.rattachementMcCoefficient;
      const rawEx = c.coefficientExamen;
      const rawCc = c.coefficientControleContinu;
      const hasEx = rawEx !== undefined && rawEx !== null && rawEx !== '' && Number.isFinite(Number(rawEx));
      const hasCc = rawCc !== undefined && rawCc !== null && rawCc !== '' && Number.isFinite(Number(rawCc));
      let pctText = '';
      if (hasEx || hasCc) {
        const wEx = hasEx ? Math.max(0, Number(rawEx)) : 0;
        const wCc = hasCc ? Math.max(0, Number(rawCc)) : 0;
        const sum = wEx + wCc;
        if (sum > 0) {
          const exPct = Math.round((wEx / sum) * 100);
          const ccPct = 100 - exPct;
          pctText = `${T('امتحان')} ${exPct}% • ${T('المراقبة CC')} ${ccPct}%`;
        }
      }
      return `<div class="row-item">
        <div style="min-width:0;flex:1">
          <div class="bold sm">${escapeHtml(title)}</div>
          ${pctText ? `<div class="xs muted">${escapeHtml(pctText)}</div>` : `<div class="xs muted">${escapeHtml(T('النسب التفصيلية غير مرسلة من الخادم'))}</div>`}
        </div>
        ${coef != null && coef !== '' ? `<span class="tag tag-blue ltr">${escapeHtml(T('معامل {c}', { c: coef }))}</span>` : ''}
      </div>`;
    }).join('');

    openSheet(`
      <div class="sheet-title">
        <span>${escapeHtml(T('النسبة المئوية للمقاييس'))}</span>
        <span class="tag ${coefs.length ? 'tag-blue' : ''}">${coefs.length}</span>
      </div>
      ${coefs.length ? `<div class="stack" style="margin-bottom:12px">${rows}</div>` : `<div class="empty-state" style="margin-bottom:12px">${escapeHtml(T('لا توجد معاملات أو نسب منشورة حالياً'))}</div>`}
      <button type="button" class="btn btn-primary" style="width:100%" data-action="open-gpa-calc">${escapeHtml(T('محاكي الاستدراك والنجاح'))}</button>
    `);
  }

  function openCongesSheet() {
    const { escapeHtml, state, openSheet } = App;
    const cng = Array.isArray(state.study.conges) ? state.study.conges : [];
    openSheet(`
      <div class="sheet-title">
        <span>${escapeHtml(T('عطلة أكاديمية'))}</span>
        <span class="tag ${cng.length ? 'tag-blue' : 'tag-ok'}">${cng.length ? cng.length : escapeHtml(T('لا توجد'))}</span>
      </div>
      ${cng.length ? `<div class="stack" style="margin-bottom:12px">${cng.map(c => {
        const title = pick(c.typeCongeLibelleAr || c.motifAr, c.typeCongeLibelleFr || c.motif) || T('عطلة أكاديمية');
        const year = c.anneeAcademiqueCode || c.anneeAcademique || '';
        const dates = [c.dateDebut ? String(c.dateDebut).slice(0, 10) : '', c.dateFin ? String(c.dateFin).slice(0, 10) : ''].filter(Boolean).join(' → ');
        const status = pick(c.decisionAr || c.etatAr, c.decision || c.etat) || '';
        return `<div class="row-item">
          <div style="min-width:0;flex:1">
            <div class="bold sm">${escapeHtml(title)}</div>
            ${dates ? `<div class="xs muted ltr">${escapeHtml(dates)}</div>` : ''}
          </div>
          <div style="display:flex;flex-direction:column;align-items:flex-end;gap:4px">
            ${year ? `<span class="tag tag-blue ltr">${escapeHtml(year)}</span>` : ''}
            ${status ? `<span class="tag">${escapeHtml(status)}</span>` : ''}
          </div>
        </div>`;
      }).join('')}</div>` : `<div class="empty-state" style="margin-bottom:12px">${escapeHtml(T('لا توجد عطلة أكاديمية مسجّلة في حسابك'))}</div>`}
      <div class="xs muted" style="text-align:center">${escapeHtml(T('للعرض فقط حسب البيانات المتاحة من خادم PROGRES'))}</div>
    `);
  }

  function openDebtsSheet() {
    const { escapeHtml, state, openSheet } = App;
    const debts = Array.isArray(state.study.debts) ? state.study.debts : [];
    openSheet(`
      <div class="sheet-title">
        <span>${escapeHtml(T('الديون'))}</span>
        <span class="tag ${debts.length ? 'tag-danger' : 'tag-ok'}">${debts.length ? debts.length : escapeHtml(T('لا توجد ديون'))}</span>
      </div>
      ${debts.length ? `<div class="stack" style="margin-bottom:12px">${debts.map(d => {
        const name = pick(d.mcLibelleAr, d.mcLibelleFr) || d.libelle || T('مقياس');
        const note = d.moyenne ?? d.note ?? '—';
        const meta = d.anneeAcademiqueCode || pick(d.periodeLibelleAr, d.periodeLibelleFr) || '';
        return `<div class="row-item">
          <div style="min-width:0;flex:1">
            <div class="bold sm">${escapeHtml(name)}</div>
            ${meta ? `<div class="xs muted">${escapeHtml(meta)}</div>` : ''}
          </div>
          <span class="grade-pill grade-fail">${escapeHtml(note)}</span>
        </div>`;
      }).join('')}</div>` : `<div class="empty-state" style="margin-bottom:12px">${escapeHtml(T('لا توجد ديون أكاديمية مسجّلة'))}</div>`}
      <button type="button" class="btn btn-soft" style="width:100%" data-nav="study" data-study-sub="bilan">${escapeHtml(T('عرض كشف النقاط'))}</button>
    `);
  }

  function openAbsencesSheet() {
    const { escapeHtml, state, openSheet } = App;
    const abs = Array.isArray(state.study.absences) ? state.study.absences : [];
    const exc = Array.isArray(state.study.exclusions) ? state.study.exclusions : [];
    const total = abs.length + exc.length;
    openSheet(`
      <div class="sheet-title">
        <span>${escapeHtml(T('الغيابات والإقصاءات'))}</span>
        <span class="tag ${total ? 'tag-warn' : 'tag-ok'}">${escapeHtml(total ? T('{n} سجل', { n: total }) : T('سجل نظيف'))}</span>
      </div>
      <div class="xs muted bold" style="margin:2px 0 6px">${escapeHtml(T('الغيابات الرسمية'))} (${abs.length})</div>
      ${abs.length ? `<div class="stack" style="margin-bottom:12px">${abs.map(a => {
        const mod = pick(a.mcLibelleAr, a.mcLibelleFr) || a.matiere || T('مقياس');
        const date = String(a.dateAbsence || a.date || '').slice(0, 10);
        const just = a.justifie === true || a.justifiee === true || a.justifie === 1;
        return `<div class="row-item">
          <div style="min-width:0;flex:1">
            <div class="bold sm">${escapeHtml(mod)}</div>
            ${date ? `<div class="xs muted ltr">${escapeHtml(date)}</div>` : ''}
          </div>
          ${a.justifie !== undefined || a.justifiee !== undefined ? `<span class="tag ${just ? 'tag-ok' : 'tag-warn'}">${escapeHtml(just ? T('مبرّر') : T('غير مبرّر'))}</span>` : ''}
        </div>`;
      }).join('')}</div>` : `<div class="xs muted" style="margin-bottom:12px">${escapeHtml(T('لا توجد غيابات مسجّلة'))}</div>`}
      <div class="xs muted bold" style="margin:2px 0 6px">${escapeHtml(T('الإقصاءات'))} (${exc.length})</div>
      ${exc.length ? `<div class="stack" style="margin-bottom:12px">${exc.map(ex => {
        const mod = pick(ex.mcLibelleAr, ex.mcLibelleFr) || ex.matiere || T('مقياس');
        const meta = ex.anneeAcademiqueCode || pick(ex.periodeLibelleAr, ex.periodeLibelleFr) || '';
        return `<div class="row-item">
          <div style="min-width:0;flex:1">
            <div class="bold sm">${escapeHtml(mod)}</div>
            ${meta ? `<div class="xs muted">${escapeHtml(meta)}</div>` : ''}
          </div>
          <span class="tag tag-danger">${escapeHtml(T('مقصى'))}</span>
        </div>`;
      }).join('')}</div>` : `<div class="xs muted" style="margin-bottom:12px">${escapeHtml(T('لا توجد إقصاءات مسجّلة'))}</div>`}
      <button type="button" class="btn btn-soft" style="width:100%" data-tile="tt-classes">${escapeHtml(T('متابعة الغيابات الشخصية في الجدول'))}</button>
    `);
  }

  function openRegistrationsSheet() {
    const { escapeHtml, state, openSheet } = App;
    const prof = state.profile || {};
    const dias = Array.isArray(prof.dias) && prof.dias.length
      ? prof.dias
      : (prof.dia ? [prof.dia] : []);
    const curDiaId = prof.dia && prof.dia.id != null ? String(prof.dia.id) : '';
    openSheet(`
      <div class="sheet-title">
        <span>${escapeHtml(T('تسجيلاتي'))}</span>
        <span class="tag ${dias.length ? 'tag-blue' : ''}">${dias.length}</span>
      </div>
      ${dias.length ? `<div class="stack" style="margin-bottom:12px">${dias.map((d, idx) => {
        const year = d.anneeAcademiqueCode || d.anneeAcademique || '';
        const level = pick(d.niveauLibelleLongAr || d.niveauLibelleCourtAr, d.niveauLibelleLongLt) || '';
        const fil = pick(d.ofLlFiliereArabe, d.ofLlFiliere) || '';
        const etab = pick(d.llEtablissementArabe, d.llEtablissementLatin) || '';
        const isCur = curDiaId ? String(d.id) === curDiaId : idx === 0;
        return `<div class="row-item">
          <div style="min-width:0;flex:1">
            <div class="bold sm">${escapeHtml(level || fil || T('تسجيل جامعي'))}</div>
            <div class="xs muted">${escapeHtml([fil, etab].filter(Boolean).join(' • '))}</div>
          </div>
          ${year ? `<span class="tag ${isCur ? 'tag-ok' : ''} ltr">${escapeHtml(year)}</span>` : ''}
        </div>`;
      }).join('')}</div>` : `<div class="empty-state" style="margin-bottom:12px">${escapeHtml(T('لا توجد تسجيلات إضافية'))}</div>`}
      <button type="button" class="btn btn-primary" style="width:100%" data-action="open-year-archive">${escapeHtml(T('أرشيف السنوات الجامعية'))}</button>
    `);
  }

  function openHebergementSheet() {
    const { escapeHtml, state, openSheet } = App;
    const prof = state.profile || {};
    const allHebs = Array.isArray(prof.hebergements) && prof.hebergements.length
      ? [...prof.hebergements].filter(Boolean).sort((a, b) => Number(b.idAnneeAcademique || b.id || 0) - Number(a.idAnneeAcademique || a.id || 0))
      : (prof.hebergement ? [prof.hebergement] : []);
    const describe = typeof App.describeHebergement === 'function' ? App.describeHebergement : null;
    const currentHeb = describe && (prof.hebergement ? describe(prof.hebergement) : (allHebs.length ? describe(allHebs[0]) : null));

    openSheet(`
      <div class="sheet-title">
        <span>${escapeHtml(T('الإيواء والإقامة الجامعية'))}</span>
        <span class="tag ${currentHeb ? currentHeb.statusCls : ''}">${currentHeb ? escapeHtml(currentHeb.statusLabel) : escapeHtml(T('غير مقيم'))}</span>
      </div>
      ${allHebs.length && describe ? `<div class="stack" style="margin-bottom:12px">${allHebs.map(h => {
        const info = describe(h);
        if (!info) return '';
        return `<div class="row-item">
          <div style="min-width:0;flex:1">
            <div class="bold sm">${escapeHtml(info.resName)}</div>
            ${info.details ? `<div class="xs muted">${escapeHtml(info.details)}</div>` : ''}
          </div>
          <span class="tag ${info.statusCls}">${escapeHtml(info.statusLabel)}</span>
        </div>`;
      }).join('')}</div>` : `<div class="empty-state" style="margin-bottom:12px">${escapeHtml(T('لا توجد طلبات إيواء مسجّلة في حسابك (طالب خارجي)'))}</div>`}
      <button type="button" class="btn btn-soft" style="width:100%" data-nav="cards">${escapeHtml(T('بطاقاتي الرسمية'))}</button>
    `);
  }

  function openTransportStatusSheet() {
    const { escapeHtml, state, openSheet } = App;
    const tr = state.profile && state.profile.transport;
    const hasTr = !!(tr && (tr.transportPayed || tr.id || tr.paye));
    const paid = !!(tr && (tr.transportPayed === true || tr.paye === true || tr.transportPayed === 1));
    const dou = tr ? (pick(tr.llDouArabe, tr.llDou) || '') : '';
    const statusLbl = !hasTr ? T('غير مسجّل') : (paid ? T('مدفوع ومفعّل') : (pick(tr.decisionAr || tr.etatAr, tr.decision || tr.statut || tr.etat) || T('مسجّل')));
    const statusCls = !hasTr ? '' : (paid ? 'tag-ok' : 'tag-blue');

    openSheet(`
      <div class="sheet-title">
        <span>${escapeHtml(T('حالة النقل الجامعي'))}</span>
        <span class="tag ${statusCls}">${escapeHtml(statusLbl)}</span>
      </div>
      ${hasTr ? `<div class="stack" style="margin-bottom:12px">
        ${dou ? `<div class="row-item"><span class="sm">${escapeHtml(T('مديرية الخدمات الجامعية'))}</span><span class="xs bold">${escapeHtml(dou)}</span></div>` : ''}
        ${tr.anneeAcademiqueCode ? `<div class="row-item"><span class="sm">${escapeHtml(T('السنة الجامعية'))}</span><span class="tag ltr">${escapeHtml(tr.anneeAcademiqueCode)}</span></div>` : ''}
        <div class="row-item"><span class="sm">${escapeHtml(T('حالة الاشتراك'))}</span><span class="tag ${statusCls}">${escapeHtml(statusLbl)}</span></div>
      </div>` : `<div class="empty-state" style="margin-bottom:12px">${escapeHtml(T('لا يوجد طلب نقل جامعي مسجّل في حسابك'))}</div>`}
      <div class="hero-row" style="gap:8px">
        <button type="button" class="btn btn-primary" style="flex:1" data-nav="transport">${escapeHtml(T('النقل الجامعي'))}</button>
        <button type="button" class="btn btn-soft" style="flex:1" data-nav="cards">${escapeHtml(T('بطاقاتي الرسمية'))}</button>
      </div>
    `);
  }

  // ====== UI glue for the official home tiles ======
  // يربط البلاطات الرسمية بالأقسام والبيانات الفعلية لـ PROGRES و ONOU دون تغيير أي API أو جلسة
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

    // 3) البلاطات الرسمية: كل بلاطة تفتح صفحتها أو نافذتها المخصّصة لبياناتها الفعلية
    const tile = e.target.closest('[data-tile]');
    if (!tile) return;
    const kind = tile.dataset.tile;

    if (kind === 'tt-classes') {
      if (typeof App.closeSheet === 'function') App.closeSheet();
      App.ui.studyStandalone = true;
      App.ui.ttMode = 'classes';
      App.switchTab('study');
      App.switchStudyTab('timetable');
      return;
    }
    if (kind === 'tt-exams') {
      if (typeof App.closeSheet === 'function') App.closeSheet();
      App.ui.studyStandalone = true;
      App.ui.ttMode = 'exams';
      App.switchTab('study');
      App.switchStudyTab('timetable');
      return;
    }
    if (kind === 'cc' || kind === 'exams') {
      if (typeof App.closeSheet === 'function') App.closeSheet();
      App.ui.studyStandalone = true;
      App.ui.gradeKind = kind;
      App.switchTab('study');
      App.switchStudyTab('grades');
      return;
    }
    if (kind === 'bilan') {
      if (typeof App.closeSheet === 'function') App.closeSheet();
      App.ui.studyStandalone = true;
      App.switchTab('study');
      App.switchStudyTab('bilan');
      return;
    }
    if (kind === 'quitus') { openQuitusSheet(); return; }
    if (kind === 'groups') { openGroupsSheet(); return; }
    if (kind === 'coefficients') { openCoefficientsSheet(); return; }
    if (kind === 'vacation') { openCongesSheet(); return; }
    if (kind === 'debts') { openDebtsSheet(); return; }
    if (kind === 'absence') { openAbsencesSheet(); return; }
    if (kind === 'registrations') { openRegistrationsSheet(); return; }
    if (kind === 'hebergement') { openHebergementSheet(); return; }
    if (kind === 'transport-status') { openTransportStatusSheet(); return; }

    if (kind === 'services-more') {
      App.openSheet(`
        <div class="sheet-title"><span>${App.escapeHtml(T('خدمات أخرى'))}</span></div>
        <button type="button" class="btn btn-soft" style="width:100%" data-tile="coefficients">${App.escapeHtml(T('النسبة المئوية للمقاييس'))}</button>
        <button type="button" class="btn btn-soft" style="width:100%;margin-top:8px" data-action="open-gpa-calc">${App.escapeHtml(T('محاكي الاستدراك والنجاح'))}</button>
        <button type="button" class="btn btn-soft" style="width:100%;margin-top:8px" data-action="open-year-archive">${App.escapeHtml(T('أرشيف السنوات الجامعية'))}</button>
        <button type="button" class="btn btn-soft" style="width:100%;margin-top:8px" data-nav="study" data-study-sub="status">${App.escapeHtml(T('الوضعية الإدارية الكاملة'))}</button>
      `);
      return;
    }
    if (kind === 'services-uni') {
      App.openSheet(`
        <div class="sheet-title"><span>${App.escapeHtml(T('خدمات جامعية'))}</span></div>
        <button type="button" class="btn btn-primary" style="width:100%" data-nav="meals">${App.escapeHtml(T('خدمة الإطعام'))}</button>
        <button type="button" class="btn btn-soft" style="width:100%;margin-top:8px" data-nav="transport">${App.escapeHtml(T('خدمة النقل'))}</button>
        <button type="button" class="btn btn-soft" style="width:100%;margin-top:8px" data-action="open-bourse-pdf">${App.escapeHtml(T('مساعد ملف المنحة (PDF)'))}</button>
      `);
      return;
    }
  });

  Object.assign(App, {
    renderTopbarAvatar,
    renderHome,
    openQuitusSheet,
    openGroupsSheet,
    openCoefficientsSheet,
    openCongesSheet,
    openDebtsSheet,
    openAbsencesSheet,
    openRegistrationsSheet,
    openHebergementSheet,
    openTransportStatusSheet
  });
})(window);
