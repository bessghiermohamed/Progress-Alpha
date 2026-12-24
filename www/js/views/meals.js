(function (global) {
  'use strict';

  const App = global.WebetuApp;

  const MEAL_VISUALS = {
    1: {
      cls: 'meal-ic-morning',
      svg: '<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M17 8h1a4 4 0 1 1 0 8h-1"/><path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z"/><line x1="6" y1="2" x2="6" y2="4"/><line x1="10" y1="2" x2="10" y2="4"/><line x1="14" y1="2" x2="14" y2="4"/></svg>'
    },
    2: {
      cls: 'meal-ic-lunch',
      svg: '<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>'
    },
    3: {
      cls: 'meal-ic-dinner',
      svg: '<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>'
    }
  };

  const T = (s, v) => (global.I18n ? global.I18n.t(s, v) : s);
  const pick = (a, b) => (global.I18n ? global.I18n.pick(a, b) : (a || b || ''));

  function renderMeals() {
    const { $, escapeHtml, ICONS, DAYS_AR, DAYS_SHORT, MEALS, getAlgeriaToday, formatDateISO, addDays, ui, state } = App;
    const dayName = (d) => (global.I18n ? global.I18n.dayName(d) : DAYS_AR[d]);
    const dayShort = (d) => (global.I18n ? global.I18n.dayShort(d) : DAYS_SHORT[d]);

    document.querySelectorAll('[data-meal-mode]').forEach(b => b.classList.toggle('active', b.dataset.mealMode === ui.mealMode));
    $('meals-manual').classList.toggle('hidden', ui.mealMode !== 'manual');
    $('meals-auto').classList.toggle('hidden', ui.mealMode !== 'auto');

    const depots = state.depots || [];
    const defDepot = App.getDefaultDepotId();
    const depotOptions = (selectedId) => {
      if (!depots.length) return `<option value="">${escapeHtml(ui.depotsLoading ? T('جاري تحميل المطاعم...') : T('اضغط زر التحديث لجلب المطاعم'))}</option>`;
      const selStr = String(selectedId || defDepot);
      return depots.map(d => {
        const id = App.getDepotIdVal(d);
        const name = App.formatDepotLabel(d, id);
        return `<option value="${escapeHtml(id)}" ${id === selStr ? 'selected' : ''}>${escapeHtml(name)}</option>`;
      }).join('');
    };

    const banner = $('depotsStatusBanner');
    if (banner) {
      if (ui.depotsLoading) {
        banner.className = 'meal-notice';
        banner.innerHTML = `<span class="xs muted">${escapeHtml(T('جاري تحديث قائمة المطاعم المتاحة...'))}</span>`;
      } else if (!depots.length) {
        banner.className = 'meal-notice is-warn';
        banner.innerHTML = `<span class="xs">${escapeHtml(ui.depotsError || T('لم يتم تحميل المطاعم بعد — اضغط زر التحديث أعلاه'))}</span>`;
      } else {
        banner.className = 'hidden';
        banner.innerHTML = '';
      }
    }

    const today = getAlgeriaToday();
    const todayISO = formatDateISO(today);
    const bookedCounts = new Map();
    (state.reservations || []).forEach(r => {
      const dt = String(r.date_reserve || r.date || '').slice(0, 10);
      if (dt && dt >= todayISO) bookedCounts.set(dt, (bookedCounts.get(dt) || 0) + 1);
    });

    if (ui.mealMode === 'manual') {
      const selectedDays = Array.isArray(ui.manualDays) && ui.manualDays.length ? ui.manualDays : [1];
      $('manualDayPills').innerHTML = [1, 2, 3].map(off => {
        const d = addDays(today, off);
        const iso = formatDateISO(d);
        const isSel = selectedDays.includes(off);
        const count = bookedCounts.get(iso) || 0;
        return `<button type="button" class="day-pill ${isSel ? 'active' : ''}" data-manual-off="${off}">
          <span class="dp-day">${escapeHtml(off === 1 ? T('غداً') : dayName(d.getDay()))}</span>
          <span class="dp-date">${iso.slice(5)}${count > 0 ? ` ✓${count}` : ''}</span>
        </button>`;
      }).join('');

      const enabledMeals = MEALS.filter(m => ui.manualSelection[m.id] && ui.manualSelection[m.id].enabled);
      $('manualSlots').innerHTML = `<div class="meal-chips-grid">${MEALS.map(m => {
        const slot = ui.manualSelection[m.id] || { enabled: false, depotId: defDepot };
        const vis = MEAL_VISUALS[m.id] || MEAL_VISUALS[2];
        return `<button type="button" class="meal-chip-card ${slot.enabled ? 'is-on' : ''}" data-action="toggle-manual-meal" data-meal-id="${m.id}">
          <span class="meal-chip-check">${slot.enabled ? ICONS.check : ''}</span>
          <span class="meal-chip-ico ${vis.cls}">${vis.svg}</span>
          <span class="meal-chip-name">${escapeHtml(T(m.short))}</span>
        </button>`;
      }).join('')}</div>`;

      const depotBox = $('manualDepotBox');
      if (depotBox) {
        if (!enabledMeals.length) {
          depotBox.innerHTML = `<div class="xs muted" style="text-align:center;padding:4px 0">${escapeHtml(T('اختر وجبة واحدة على الأقل للمتابعة'))}</div>`;
        } else {
          const primaryDepot = (enabledMeals[0] && ui.manualSelection[enabledMeals[0].id] && ui.manualSelection[enabledMeals[0].id].depotId) || defDepot;
          const customOpen = Boolean(ui.manualCustomDepots) && enabledMeals.length > 1;
          depotBox.innerHTML = `
            ${!customOpen ? `
              <div class="field">
                <div class="meal-step-row">
                  <label for="manualAllDepot">${escapeHtml(T('المطعم'))}</label>
                  ${enabledMeals.length > 1 ? `<button type="button" class="meal-link-btn" data-action="toggle-manual-custom-depots">${escapeHtml(T('تخصيص لكل وجبة'))}</button>` : ''}
                </div>
                <select id="manualAllDepot" class="select">${depotOptions(primaryDepot)}</select>
              </div>
            ` : `
              <div class="stack" style="gap:8px">
                <div class="meal-step-row">
                  <span class="meal-step-lbl">${escapeHtml(T('مطعم كل وجبة'))}</span>
                  <button type="button" class="meal-link-btn" data-action="toggle-manual-custom-depots">${escapeHtml(T('مطعم موحّد'))}</button>
                </div>
                ${enabledMeals.map(m => {
                  const slot = ui.manualSelection[m.id] || { enabled: true, depotId: defDepot };
                  return `<div class="meal-custom-dep-row">
                    <span class="xs bold" style="min-width:56px">${escapeHtml(T(m.short))}</span>
                    <select class="select" style="height:40px;flex:1" data-manual-depot="${m.id}">${depotOptions(slot.depotId)}</select>
                  </div>`;
                }).join('')}
              </div>
            `}
          `;
        }
      }

      const confirmBtn = $('btnConfirmManualMeal');
      if (confirmBtn) {
        const totalMeals = enabledMeals.length * selectedDays.length;
        confirmBtn.textContent = totalMeals > 0
          ? T(totalMeals === 1 ? 'تأكيد الحجز ({n} وجبة)' : (totalMeals === 2 ? 'تأكيد الحجز ({n} وجبتين)' : 'تأكيد الحجز ({n} وجبات)'), { n: totalMeals })
          : T('تأكيد الحجز');
      }
    } else {
      const safeBatch = Math.min(3, Math.max(1, Number(state.autoMeals.batchDays || 3)));
      const safeThresh = Math.min(2, Math.max(0, Number(state.autoMeals.renewThreshold ?? 0)));
      state.autoMeals.batchDays = safeBatch;
      state.autoMeals.renewThreshold = safeThresh;

      const isOn = Boolean(state.autoMeals.enabled);
      $('autoMealToggle').checked = isOn;
      const stTag = $('autoMealStatusTag');
      if (stTag) {
        stTag.className = `tag ${isOn ? 'tag-ok' : ''}`;
        stTag.textContent = isOn ? T('مفعّل') : T('متوقف');
      }

      const schedBox = $('autoScheduleInfo');
      if (schedBox) {
        if (isOn && state.session && state.session.uuid && typeof App.getAutoMealScheduleSlots === 'function') {
          const slots = App.getAutoMealScheduleSlots(state.session.uuid);
          schedBox.className = 'meal-auto-pill';
          schedBox.innerHTML = `
            <span class="xs bold">${escapeHtml(T('موعد حجزك:'))} <span class="ltr">${escapeHtml(slots.autoBookTime)}</span></span>
            <span class="xs muted">${escapeHtml(T('• تنبيه منع التبذير قبل 15 د'))} (<span class="ltr">${escapeHtml(slots.antiWasteTime)}</span>)</span>
          `;
        } else {
          schedBox.className = 'hidden';
          schedBox.innerHTML = '';
        }
      }

      const batchWrap = $('autoBatchPills');
      if (batchWrap) {
        const opts = [{ v: 1, l: T('يوم') }, { v: 2, l: T('يومان') }, { v: 3, l: T('3 أيام') }];
        batchWrap.innerHTML = opts.map(o => `<button type="button" class="auto-mini-pill ${safeBatch === o.v ? 'active' : ''}" data-action="set-auto-batch" data-val="${o.v}">${escapeHtml(o.l)}</button>`).join('');
      }

      const threshWrap = $('autoThreshPills');
      if (threshWrap) {
        const opts = [{ v: 0, l: T('اليوم الأخير') }, { v: 1, l: T('قبل يوم') }, { v: 2, l: T('قبل يومين') }];
        threshWrap.innerHTML = opts.map(o => `<button type="button" class="auto-mini-pill ${safeThresh === o.v ? 'active' : ''}" data-action="set-auto-thresh" data-val="${o.v}">${escapeHtml(o.l)}</button>`).join('');
      }

      $('autoWeekStrip').innerHTML = DAYS_SHORT.map((_, idx) => {
        const dp = state.autoMeals.plan[idx] || {};
        const dots = MEALS.filter(m => dp[m.id] && dp[m.id].enabled).map(() => '<span class="week-dot"></span>').join('');
        return `<button type="button" class="week-day ${ui.autoEditDay === idx ? 'active' : ''}" data-auto-day="${idx}">
          <span>${escapeHtml(dayShort(idx))}</span>
          <div class="week-dots">${dots}</div>
        </button>`;
      }).join('');

      const dayPlan = state.autoMeals.plan[ui.autoEditDay] || {};
      const enabledDayMeals = MEALS.filter(m => dayPlan[m.id] && dayPlan[m.id].enabled);
      $('autoDaySlots').innerHTML = `<div class="meal-chips-grid">${MEALS.map(m => {
        const slot = dayPlan[m.id] || { enabled: false, depotId: defDepot };
        const vis = MEAL_VISUALS[m.id] || MEAL_VISUALS[2];
        return `<button type="button" class="meal-chip-card ${slot.enabled ? 'is-on' : ''}" data-action="toggle-auto-meal" data-meal-id="${m.id}">
          <span class="meal-chip-check">${slot.enabled ? ICONS.check : ''}</span>
          <span class="meal-chip-ico ${vis.cls}">${vis.svg}</span>
          <span class="meal-chip-name">${escapeHtml(T(m.short))}</span>
        </button>`;
      }).join('')}</div>`;

      const autoDepotBox = $('autoDepotBox');
      if (autoDepotBox) {
        const curDayName = dayName(ui.autoEditDay);
        if (!enabledDayMeals.length) {
          autoDepotBox.innerHTML = `<div class="xs muted" style="text-align:center;padding:2px 0">${escapeHtml(T('لا توجد وجبات مفعّلة يوم {day}', { day: curDayName }))}</div>`;
        } else {
          const primaryDepot = (dayPlan[enabledDayMeals[0].id] && dayPlan[enabledDayMeals[0].id].depotId) || defDepot;
          const customOpen = Boolean(ui.autoCustomDepots) && enabledDayMeals.length > 1;
          autoDepotBox.innerHTML = !customOpen ? `
            <div class="field">
              <div class="meal-step-row">
                <label for="autoAllDepot">${escapeHtml(T('مطعم يوم {day}', { day: curDayName }))}</label>
                ${enabledDayMeals.length > 1 ? `<button type="button" class="meal-link-btn" data-action="toggle-auto-custom-depots">${escapeHtml(T('تخصيص لكل وجبة'))}</button>` : ''}
              </div>
              <select id="autoAllDepot" class="select">${depotOptions(primaryDepot)}</select>
            </div>
          ` : `
            <div class="stack" style="gap:8px">
              <div class="meal-step-row">
                <span class="meal-step-lbl">${escapeHtml(T('مطاعم يوم {day}', { day: curDayName }))}</span>
                <button type="button" class="meal-link-btn" data-action="toggle-auto-custom-depots">${escapeHtml(T('مطعم موحّد'))}</button>
              </div>
              ${enabledDayMeals.map(m => {
                const slot = dayPlan[m.id] || { enabled: true, depotId: defDepot };
                return `<div class="meal-custom-dep-row">
                  <span class="xs bold" style="min-width:56px">${escapeHtml(T(m.short))}</span>
                  <select class="select" style="height:40px;flex:1" data-auto-depot="${m.id}">${depotOptions(slot.depotId)}</select>
                </div>`;
              }).join('')}
            </div>
          `;
        }
      }
    }

    // Clean Grouped Ticket List ("حجوزاتي")
    const upcoming = (state.reservations || [])
      .filter(r => String(r.date_reserve || r.date || '').slice(0, 10) >= todayISO)
      .sort((a, b) => String(a.date_reserve || a.date || '').localeCompare(String(b.date_reserve || b.date || '')) || App.getReservationMealId(a) - App.getReservationMealId(b));

    $('reservationsCount').textContent = String(upcoming.length);
    if (!upcoming.length) {
      $('reservationsList').innerHTML = `<div class="empty-state" style="padding:18px 10px">${escapeHtml(T('لا توجد حجوزات قادمة حالياً'))}</div>`;
      return;
    }

    const byDate = {};
    upcoming.forEach(r => {
      const dt = String(r.date_reserve || r.date || '').slice(0, 10);
      if (!byDate[dt]) byDate[dt] = [];
      byDate[dt].push(r);
    });

    const tomISO = formatDateISO(addDays(today, 1));
    $('reservationsList').innerHTML = Object.entries(byDate).map(([dt, list]) => {
      const dayTag = dt === todayISO ? T('اليوم') : (dt === tomISO ? T('غداً') : dt);
      return `<div class="meal-ticket-group">
        <div class="meal-ticket-date">
          <span class="bold xs">${escapeHtml(dayTag)}</span>
          ${dayTag !== dt ? `<span class="xs muted ltr">${escapeHtml(dt)}</span>` : ''}
        </div>
        ${list.map(r => {
          const mId = App.getReservationMealId(r);
          const meal = MEALS.find(m => m.id === mId);
          const mealName = meal ? T(meal.name) : (pick(r.mealtype_ar, r.mealtype_fr) || T('وجبة'));
          const mealShort = meal ? T(meal.short) : mealName;
          const depot = App.getReservationDepotName(r);
          const canDel = r.candelete !== false;
          const vis = MEAL_VISUALS[mId] || MEAL_VISUALS[2];
          return `<div class="meal-ticket-row">
            <span class="meal-ticket-ico ${vis.cls}">${vis.svg}</span>
            <div style="min-width:0;flex:1">
              <div class="bold sm">${escapeHtml(mealName)}</div>
              <div class="xs muted" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(depot)}</div>
            </div>
            <div class="meal-ticket-acts">
              <button type="button" class="btn btn-soft btn-xs" data-action="show-meal-qr" data-id="${escapeHtml(r.id)}" data-label="${escapeHtml(mealShort + ' • ' + dt)}" data-depot="${escapeHtml(depot)}" aria-label="${escapeHtml(T('عرض التذكرة'))}">${ICONS.qr}</button>
              ${canDel ? `<button type="button" class="btn btn-danger-soft btn-xs" data-action="cancel-meal" data-id="${escapeHtml(r.id)}">${escapeHtml(T('إلغاء'))}</button>` : ''}
            </div>
          </div>`;
        }).join('')}
      </div>`;
    }).join('');
  }

  async function ensureOnouSession(forceRefresh = false) {
    const { state, api } = App;
    if (!state.session || !state.profile) throw new Error(T('يرجى تسجيل الدخول'));
    if (!forceRefresh && state.session.onouToken) return state.session.onouToken;
    const tok = await api.loginOnou(state.session.uuid, state.profile.wilaya, state.profile.residence, state.session.token);
    state.session.onouToken = tok;
    App.saveState();
    return tok;
  }

  async function withOnouRetry(taskFn) {
    let tok = await ensureOnouSession(false);
    try {
      return await taskFn(tok);
    } catch (err) {
      if (err && (err.status === 401 || err.status === 403) && App.state.session) {
        App.state.session.onouToken = null;
        tok = await ensureOnouSession(true);
        return await taskFn(tok);
      }
      throw err;
    }
  }

  const DEPOTS_TTL_MS = 24 * 60 * 60 * 1000;
  const MEALS_MANUAL_COOLDOWN_MS = 20 * 1000;
  let lastMealsSyncAt = 0;

  async function syncMealsData({ silent = true, forceDepots = false } = {}) {
    const { state, ui, api, showToast } = App;
    if (!state.session || !state.profile) return;
    if (state.session.isDemo) {
      if (!silent) showToast('تم تحديث المطاعم التجريبية', 'ok');
      if (ui.activeTab === 'meals') renderMeals();
      return;
    }
    if (ui.depotsLoading) return;
    if (!silent && lastMealsSyncAt && (Date.now() - lastMealsSyncAt) < MEALS_MANUAL_COOLDOWN_MS) {
      showToast(T('تم تحديث المطاعم للتو، انتظر بضع ثوانٍ'), '');
      return;
    }
    if (silent && api.isServerCoolingDown && api.isServerCoolingDown()) return;

    const wilaya = state.profile.wilaya;
    const residence = state.profile.residence ?? null;
    if (wilaya == null && residence == null) {
      ui.depotsError = T('تعذّر تحديد ولاية التسجيل لجلب المطاعم');
      if (!silent) showToast(ui.depotsError, 'danger');
      if (ui.activeTab === 'meals') renderMeals();
      return;
    }

    if (!state.syncMeta) state.syncMeta = { profileAt: 0, slowStudyAt: 0, depotsAt: 0, lastSyncAt: 0 };
    const needDepots = forceDepots
      || !Array.isArray(state.depots)
      || !state.depots.length
      || (Date.now() - Number(state.syncMeta.depotsAt || 0)) >= DEPOTS_TTL_MS;

    ui.depotsLoading = true;
    ui.depotsError = '';
    if (ui.activeTab === 'meals') renderMeals();

    try {
      let onouToken = state.session.onouToken || null;
      try {
        onouToken = await ensureOnouSession(false);
      } catch (_) {}

      const tasks = [
        needDepots
          ? api.fetchDepots(state.session.uuid, wilaya, residence, state.session.token, onouToken)
          : Promise.resolve(state.depots),
        api.fetchReservations(state.session.uuid, wilaya, residence, state.session.token, onouToken)
      ];
      const [depRes, resRes] = await Promise.allSettled(tasks);

      if (needDepots) {
        if (depRes.status === 'fulfilled' && Array.isArray(depRes.value)) {
          state.depots = depRes.value;
          if (depRes.value.length) state.syncMeta.depotsAt = Date.now();
          else ui.depotsError = T('لم ترجع خدمة ONOU مطاعم متاحة حالياً لولايتك');
        } else if (depRes.status === 'rejected') {
          ui.depotsError = (depRes.reason && depRes.reason.message) || T('تعذّر جلب قائمة المطاعم من خادم ONOU');
          if (!silent) showToast(ui.depotsError, 'danger');
        }
      }

      if (resRes.status === 'fulfilled' && Array.isArray(resRes.value)) {
        state.reservations = resRes.value;
      }

      lastMealsSyncAt = Date.now();
      App.saveState();
      if (!silent && state.depots.length) {
        showToast(T('تم تحديث الإطعام ({n} مطعم)', { n: state.depots.length }), 'ok');
      }
    } finally {
      ui.depotsLoading = false;
      App.renderActiveView();
    }
  }

  async function runAutoBooking(silent = false) {
    const { state, api, MEALS, getAlgeriaToday, formatDateISO, addDays, showToast } = App;
    if (!state.session || !state.profile || (state.profile.wilaya == null && state.profile.residence == null)) {
      if (!silent) showToast(T('خدمة الإطعام غير متاحة لهذا الحساب'), 'danger');
      return;
    }
    if (state.session.isDemo) {
      if (!silent) showToast('تم تنفيذ المعاينة الافتراضية للحجز التلقائي', 'ok');
      return;
    }
    if (!state.depots.length) {
      await syncMealsData({ silent: true });
    }
    const defDepot = App.getDefaultDepotId();
    if (!defDepot) {
      if (!silent) showToast(T('لا توجد مطاعم متاحة للحجز حالياً'), 'danger');
      return;
    }

    const today = getAlgeriaToday();
    const todayISO = formatDateISO(today);
    const existingKeys = new Set(
      (state.reservations || []).map(r => `${String(r.date_reserve || r.date || '').slice(0, 10)}_${App.getReservationMealId(r)}`)
    );

    if (silent) {
      const futureDays = new Set(
        (state.reservations || [])
          .map(r => String(r.date_reserve || r.date || '').slice(0, 10))
          .filter(d => d > todayISO)
      ).size;
      if (futureDays > Number(state.autoMeals.renewThreshold ?? 0)) return;
      if (state.autoMeals.lastAutoDate === todayISO) return;

      if (typeof App.getAutoMealScheduleSlots === 'function' && typeof App.getAlgeriaNowMinutes === 'function') {
        const slots = App.getAutoMealScheduleSlots(state.session.uuid);
        if (App.getAlgeriaNowMinutes() < slots.autoBookMin) return;
      }
    }

    const batchDays = Math.min(3, Math.max(1, Number(state.autoMeals.batchDays || 3)));
    const groups = new Map();

    for (let off = 1; off <= batchDays; off++) {
      const d = addDays(today, off);
      const iso = formatDateISO(d);
      const dayPlan = state.autoMeals.plan[d.getDay()] || {};
      for (const m of MEALS) {
        const slot = dayPlan[m.id];
        if (!slot || !slot.enabled) continue;
        if (existingKeys.has(`${iso}_${m.id}`)) continue;
        const dep = slot.depotId || defDepot;
        if (!dep) continue;
        const gk = `${m.id}_${dep}`;
        if (!groups.has(gk)) groups.set(gk, { menuType: m.id, depotId: dep, dates: [] });
        groups.get(gk).dates.push(iso);
      }
    }

    if (!groups.size) {
      if (!silent) {
        const key = batchDays === 1
          ? 'جميع الوجبات لليوم القادم محجوزة مسبقاً'
          : (batchDays === 2 ? 'جميع الوجبات لليومين القادمين محجوزة مسبقاً' : 'جميع الوجبات للأيام الـ 3 القادمة محجوزة مسبقاً');
        showToast(T(key), 'ok');
      }
      return;
    }

    try {
      let bookedCount = 0;
      for (const grp of groups.values()) {
        await withOnouRetry(onouToken => api.reserveMealBatch({
          onouToken,
          uuid: state.session.uuid,
          wilaya: state.profile.wilaya,
          residence: state.profile.residence ?? null,
          progresToken: state.session.token,
          dates: grp.dates.slice(0, 3),
          menuType: grp.menuType,
          depotId: grp.depotId
        }));
        bookedCount += Math.min(3, grp.dates.length);
      }
      state.autoMeals.lastAutoDate = todayISO;
      const resList = await api.fetchReservations(
        state.session.uuid, state.profile.wilaya, state.profile.residence ?? null, state.session.token, state.session.onouToken
      );
      state.reservations = resList;
      App.saveState();
      if (typeof App.syncNativeBackgroundConfig === 'function') App.syncNativeBackgroundConfig();
      if (typeof App.scheduleLocalReminders === 'function') App.scheduleLocalReminders();
      App.renderActiveView();
      if (bookedCount > 0) {
        App.pushNotif(T('حجز الوجبات التلقائي'), T('تم حجز {n} وجبة بنجاح', { n: bookedCount }));
        if (!silent) showToast(T('تم حجز {n} وجبة', { n: bookedCount }), 'ok');
      }
    } catch (err) {
      if (!silent) showToast(err.message || T('تعذّر حجز الوجبات'), 'danger');
    }
  }

  Object.assign(App, {
    renderMeals,
    ensureOnouSession,
    withOnouRetry,
    syncMealsData,
    runAutoBooking
  });
})(window);
