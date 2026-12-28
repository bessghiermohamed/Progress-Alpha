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

  function buildDepotOptionsHtml(selectedId) {
    const { escapeHtml, ui, state } = App;
    const depots = state.depots || [];
    const defDepot = App.getDefaultDepotId();
    if (!depots.length) {
      return `<option value="">${escapeHtml(ui.depotsLoading ? T('جاري تحميل المطاعم...') : T('اضغط زر التحديث لجلب المطاعم'))}</option>`;
    }
    const selStr = String(selectedId || defDepot);
    return depots.map(d => {
      const id = App.getDepotIdVal(d);
      const name = App.formatDepotLabel(d, id);
      return `<option value="${escapeHtml(id)}" ${id === selStr ? 'selected' : ''}>${escapeHtml(name)}</option>`;
    }).join('');
  }

  function renderDepotStatusBanner(el) {
    const { escapeHtml, ui, state } = App;
    if (!el) return;
    const depots = state.depots || [];
    if (ui.depotsLoading) {
      el.className = 'meal-notice';
      el.innerHTML = `<span class="xs muted">${escapeHtml(T('جاري تحديث قائمة المطاعم المتاحة...'))}</span>`;
    } else if (!depots.length) {
      el.className = 'meal-notice is-warn';
      el.innerHTML = `<span class="xs">${escapeHtml(ui.depotsError || T('لم يتم تحميل المطاعم بعد — اضغط زر التحديث أعلاه'))}</span>`;
    } else {
      el.className = 'hidden';
      el.innerHTML = '';
    }
  }

  // ====== 1. Meals View (Manual ONOU Flow + Integrated Auto Mode) ======
  function renderMeals() {
    const { $, escapeHtml, ICONS, DAYS_AR, MEALS, getAlgeriaToday, formatDateISO, addDays, ui, state } = App;
    const mode = ui.mealMode === 'auto' ? 'auto' : 'manual';
    const isAutoOn = Boolean(state.autoMeals && state.autoMeals.enabled);

    const autoDot = $('mealsAutoDot');
    if (autoDot) autoDot.classList.toggle('is-on', isAutoOn);

    document.querySelectorAll('[data-meal-mode]').forEach(btn => {
      const active = btn.dataset.mealMode === mode;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });

    const manualPane = $('mealsManualPane');
    const autoPane = $('mealsAutoPane');
    if (manualPane) manualPane.classList.toggle('hidden', mode !== 'manual');
    if (autoPane) autoPane.classList.toggle('hidden', mode !== 'auto');

    renderDepotStatusBanner($('depotsStatusBanner'));

    if (mode === 'auto') {
      renderAutoMeals();
      return;
    }

    const dayName = (d) => (global.I18n ? global.I18n.dayName(d) : DAYS_AR[d]);
    const defDepot = App.getDefaultDepotId();

    const today = getAlgeriaToday();
    const todayISO = formatDateISO(today);
    const bookedCounts = new Map();
    (state.reservations || []).forEach(r => {
      const dt = String(r.date_reserve || r.date || '').slice(0, 10);
      if (dt && dt >= todayISO) bookedCounts.set(dt, (bookedCounts.get(dt) || 0) + 1);
    });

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
              <select id="manualAllDepot" class="select">${buildDepotOptionsHtml(primaryDepot)}</select>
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
                  <select class="select" style="height:40px;flex:1" data-manual-depot="${m.id}">${buildDepotOptionsHtml(slot.depotId)}</select>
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

    // Upcoming Reservations ("حجوزاتي")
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

  // ====== 2. Independent Auto Meal Booking View ======
  function formatAlgeriaDateTimeNow() {
    const d = App.getAlgeriaToday();
    const iso = App.formatDateISO(d);
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return `${iso} ${hh}:${mm}`;
  }

  function formatWeekdayForIso(iso) {
    if (!iso || iso.length < 10) return iso;
    const parts = iso.slice(0, 10).split('-').map(Number);
    if (parts.length !== 3 || parts.some(n => !Number.isFinite(n))) return iso;
    const dt = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2], 12, 0, 0));
    const idx = dt.getUTCDay();
    return global.I18n ? global.I18n.dayName(idx) : App.DAYS_AR[idx];
  }

  function enforceAutoDurationExpiry() {
    const { state, getAlgeriaToday, formatDateISO } = App;
    if (!state.autoMeals) return false;
    const until = String(state.autoMeals.untilDate || '').trim();
    const todayISO = formatDateISO(getAlgeriaToday());
    if (state.autoMeals.enabled && until && todayISO > until) {
      state.autoMeals.enabled = false;
      pushAutoLog({
        date: todayISO,
        mealId: 0,
        depotName: '',
        status: 'fail',
        reason: T('انتهت فترة الحجز التلقائي المحددة ({d})', { d: until }),
        source: 'app'
      });
      App.saveState();
      if (typeof App.pushNotif === 'function') {
        App.pushNotif(
          T('انتهت فترة الحجز التلقائي'),
          T('تم إيقاف الحجز التلقائي بعد تاريخ {d}', { d: until }),
          { category: 'meals', tone: 'warn', route: { tab: 'meals', mealMode: 'auto' } }
        );
      }
      return true;
    }
    return false;
  }

  function pushAutoLog(entry) {
    const { state } = App;
    if (!state.autoMeals) return;
    if (!Array.isArray(state.autoMeals.logs)) state.autoMeals.logs = [];
    state.autoMeals.logs.unshift({
      id: entry.id || `alog_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      at: entry.at || formatAlgeriaDateTimeNow(),
      date: String(entry.date || ''),
      mealId: Number(entry.mealId || 0),
      depotName: String(entry.depotName || ''),
      status: entry.status === 'ok' ? 'ok' : 'fail',
      reason: String(entry.reason || ''),
      source: entry.source === 'bg' ? 'bg' : 'app'
    });
    state.autoMeals.logs = state.autoMeals.logs.slice(0, 40);
  }

  function renderAutoMeals() {
    const { $, escapeHtml, ICONS, DAYS_AR, DAYS_SHORT, MEALS, getAlgeriaToday, formatDateISO, addDays, ui, state } = App;
    if (!$('mealsAutoPane')) return;

    enforceAutoDurationExpiry();

    const dayName = (d) => (global.I18n ? global.I18n.dayName(d) : DAYS_AR[d]);
    const dayShort = (d) => (global.I18n ? global.I18n.dayShort(d) : DAYS_SHORT[d]);
    const defDepot = App.getDefaultDepotId();
    const today = getAlgeriaToday();
    const todayISO = formatDateISO(today);

    const isOn = Boolean(state.autoMeals.enabled);
    const autoDot = $('mealsAutoDot');
    if (autoDot) autoDot.classList.toggle('is-on', isOn);

    const toggleEl = $('autoMealToggle');
    if (toggleEl) toggleEl.checked = isOn;

    const heroIco = $('autoHeroIco');
    if (heroIco) heroIco.classList.toggle('is-on', isOn);

    const heroSub = $('autoHeroSub');
    if (heroSub) {
      if (isOn) {
        const hasSlots = state.session && state.session.uuid && typeof App.getAutoMealScheduleSlots === 'function';
        if (hasSlots) {
          const slots = App.getAutoMealScheduleSlots(state.session.uuid);
          heroSub.innerHTML = `<span class="is-live">${escapeHtml(T('مفعّل'))}</span> · ${escapeHtml(T('الفحص'))} <span class="ltr tabular-nums">${escapeHtml(slots.autoBookTime)}</span> · ${escapeHtml(T('تنبيه'))} <span class="ltr tabular-nums">${escapeHtml(slots.antiWasteTime)}</span>`;
        } else {
          heroSub.innerHTML = `<span class="is-live">${escapeHtml(T('مفعّل'))}</span> · ${escapeHtml(T('يحجز الأيام المطابقة تلقائياً'))}`;
        }
      } else {
        heroSub.textContent = T('متوقف · حدّد أيامك ثم فعّله');
      }
    }

    const durDays = Number(state.autoMeals.durationDays ?? 0);
    const untilDate = String(state.autoMeals.untilDate || '');

    // Live 3-day rolling preview (+1..+3 Algeria time)
    const existingKeys = new Set(
      (state.reservations || []).map(r => `${String(r.date_reserve || r.date || '').slice(0, 10)}_${App.getReservationMealId(r)}`)
    );
    let totalToQueue = 0;
    const previewCells = [1, 2, 3].map(off => {
      const d = addDays(today, off);
      const iso = formatDateISO(d);
      const dLabel = off === 1 ? T('غداً') : dayName(d.getDay());
      const outOfRange = Boolean(untilDate && iso > untilDate);
      const dp = (state.autoMeals && state.autoMeals.plan && state.autoMeals.plan[d.getDay()]) || {};
      const enabled = MEALS.filter(m => dp[m.id] && dp[m.id].enabled);
      const missing = enabled.filter(m => !existingKeys.has(`${iso}_${m.id}`));

      let cls = 'is-skip';
      let stateTxt = T('غير محدد');
      let mealsSub = '';
      if (outOfRange) {
        cls = 'is-skip';
        stateTxt = T('خارج المدة');
      } else if (!enabled.length) {
        cls = 'is-skip';
        stateTxt = T('غير محدد');
      } else if (missing.length > 0) {
        totalToQueue += missing.length;
        cls = 'is-queue';
        stateTxt = T('سيُحجز');
        mealsSub = missing.map(m => T(m.short)).join(' · ');
      } else {
        cls = 'is-booked';
        stateTxt = T('محجوز مسبقاً');
      }

      return `<div class="auto-preview-cell ${cls}">
        <span class="auto-preview-day">${escapeHtml(dLabel)}</span>
        <span class="auto-preview-date tabular-nums">${escapeHtml(iso.slice(5))}</span>
        <span class="auto-preview-state">${escapeHtml(stateTxt)}</span>
        ${mealsSub ? `<span class="auto-preview-meals">${escapeHtml(mealsSub)}</span>` : ''}
      </div>`;
    }).join('');

    const previewEl = $('autoPreviewWindow');
    if (previewEl) previewEl.innerHTML = previewCells;

    const previewMeta = $('autoPreviewMeta');
    if (previewMeta) {
      previewMeta.classList.toggle('is-accent', totalToQueue > 0);
      previewMeta.textContent = totalToQueue > 0
        ? T(totalToQueue === 1 ? 'وجبة واحدة ستُحجز' : (totalToQueue === 2 ? 'وجبتان ستُحجزان' : '{n} وجبات ستُحجز'), { n: totalToQueue })
        : T('لا توجد وجبات ناقصة');
    }

    // Duration selector (single balanced 5-column row)
    const durWrap = $('autoDurationPills');
    if (durWrap) {
      const opts = [
        { v: 0, l: T('مفتوح') },
        { v: 7, l: T('أسبوع') },
        { v: 14, l: T('أسبوعين') },
        { v: 30, l: T('شهر') },
        { v: -1, l: T('تاريخ') }
      ];
      durWrap.innerHTML = opts.map(o =>
        `<button type="button" class="auto-dur-btn ${durDays === o.v ? 'active' : ''}" data-action="set-auto-duration" data-val="${o.v}">${escapeHtml(o.l)}</button>`
      ).join('');
    }

    const untilRow = $('autoUntilDateRow');
    const untilInp = $('autoUntilDate');
    if (untilRow && untilInp) {
      untilRow.classList.toggle('hidden', durDays !== -1);
      untilInp.min = todayISO;
      untilInp.value = untilDate || todayISO;
    }

    const durSummary = $('autoDurationSummary');
    if (durSummary) {
      if (durDays === 0 || !untilDate) {
        durSummary.textContent = T('مستمر حتى الإيقاف');
      } else {
        durSummary.innerHTML = `${escapeHtml(T('حتى'))} <span class="ltr tabular-nums">${escapeHtml(untilDate)}</span>`;
      }
    }

    // Weekly stats
    let activeDaysCount = 0;
    let totalWeeklyMeals = 0;
    for (let d = 0; d < 7; d++) {
      const dp = state.autoMeals.plan[d] || {};
      const cnt = MEALS.filter(m => dp[m.id] && dp[m.id].enabled).length;
      if (cnt > 0) {
        activeDaysCount += 1;
        totalWeeklyMeals += cnt;
      }
    }
    const planStats = $('autoPlanStats');
    if (planStats) {
      planStats.textContent = activeDaysCount > 0
        ? T('{d} أيام · {m} وجبات', { d: activeDaysCount, m: totalWeeklyMeals })
        : T('لا توجد أيام محددة');
    }

    // Week strip
    $('autoWeekStrip').innerHTML = DAYS_SHORT.map((_, idx) => {
      const dp = state.autoMeals.plan[idx] || {};
      const activeMeals = MEALS.filter(m => dp[m.id] && dp[m.id].enabled);
      const dots = activeMeals.map(() => '<span class="auto-week-dot"></span>').join('');
      const hasAny = activeMeals.length > 0;
      const aria = `${dayName(idx)} — ${activeMeals.length}`;
      return `<button type="button" class="auto-week-day ${hasAny ? 'has-meals' : ''} ${ui.autoEditDay === idx ? 'active' : ''}" data-auto-day="${idx}" aria-label="${escapeHtml(aria)}">
        <span>${escapeHtml(dayShort(idx))}</span>
        <div class="auto-week-dots">${dots}</div>
      </button>`;
    }).join('');

    const curDayName = dayName(ui.autoEditDay);
    const editLbl = $('autoEditDayLabel');
    if (editLbl) editLbl.textContent = T('وجبات يوم {day}', { day: curDayName });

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
      if (!enabledDayMeals.length) {
        autoDepotBox.innerHTML = `<div class="xs muted" style="text-align:center;padding:4px 0">${escapeHtml(T('لا توجد وجبات مفعّلة يوم {day}', { day: curDayName }))}</div>`;
      } else {
        const primaryDepot = (dayPlan[enabledDayMeals[0].id] && dayPlan[enabledDayMeals[0].id].depotId) || defDepot;
        const customOpen = Boolean(ui.autoCustomDepots) && enabledDayMeals.length > 1;
        autoDepotBox.innerHTML = !customOpen ? `
          <div class="field">
            <div class="meal-step-row">
              <label for="autoAllDepot">${escapeHtml(T('مطعم يوم {day}', { day: curDayName }))}</label>
              ${enabledDayMeals.length > 1 ? `<button type="button" class="meal-link-btn" data-action="toggle-auto-custom-depots">${escapeHtml(T('تخصيص لكل وجبة'))}</button>` : ''}
            </div>
            <select id="autoAllDepot" class="select">${buildDepotOptionsHtml(primaryDepot)}</select>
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
                <select class="select" style="height:40px;flex:1" data-auto-depot="${m.id}">${buildDepotOptionsHtml(slot.depotId)}</select>
              </div>`;
            }).join('')}
          </div>
        `;
      }
    }

    // Execution Logs (flat hairline rows, explicit icon + text state)
    const allLogs = Array.isArray(state.autoMeals.logs) ? state.autoMeals.logs : [];
    const logsCountEl = $('autoLogsCount');
    if (logsCountEl) {
      logsCountEl.className = 'auto-logs-count tabular-nums';
      logsCountEl.textContent = allLogs.length ? String(allLogs.length) : '';
    }
    const clearBtn = $('btnClearAutoLogs');
    if (clearBtn) clearBtn.disabled = !allLogs.length;

    document.querySelectorAll('[data-auto-log-filter]').forEach(b => {
      b.classList.toggle('active', b.dataset.autoLogFilter === (ui.autoLogFilter || 'all'));
    });

    const filteredLogs = allLogs.filter(l => {
      if (ui.autoLogFilter === 'ok') return l.status === 'ok';
      if (ui.autoLogFilter === 'fail') return l.status === 'fail';
      return true;
    });

    const logsBox = $('autoLogsList');
    if (logsBox) {
      if (!filteredLogs.length) {
        logsBox.innerHTML = `<div class="empty-state" style="padding:18px 10px">${escapeHtml(T('لا توجد عمليات في السجل حتى الآن'))}</div>`;
      } else {
        const failIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>';
        logsBox.innerHTML = filteredLogs.map(item => {
          const meal = MEALS.find(m => m.id === Number(item.mealId));
          const mealLabel = meal ? T(meal.name) : T('فحص الحجز التلقائي');
          const dayHtml = item.date ? `${escapeHtml(formatWeekdayForIso(item.date))} <span class="ltr tabular-nums">${escapeHtml(item.date)}</span>` : '';
          const isOk = item.status === 'ok';
          const srcTxt = item.source === 'bg' ? T('في الخلفية') : T('من التطبيق');
          const metaParts = [dayHtml, item.depotName ? escapeHtml(item.depotName) : ''].filter(Boolean);
          return `<div class="auto-log-row">
            <span class="auto-log-ico ${isOk ? 'is-ok' : 'is-fail'}" aria-hidden="true">${isOk ? ICONS.check : failIcon}</span>
            <div class="auto-log-body">
              <div class="auto-log-top">
                <span class="auto-log-title">${escapeHtml(mealLabel)}</span>
                <span class="auto-log-state ${isOk ? 'is-ok' : 'is-fail'}">${escapeHtml(isOk ? T('تم الحجز') : T('فشل الحجز'))}</span>
              </div>
              ${metaParts.length ? `<div class="auto-log-meta tabular-nums">${metaParts.join(' · ')}</div>` : ''}
              ${!isOk && item.reason ? `<div class="auto-log-reason">${escapeHtml(item.reason)}</div>` : ''}
              <div class="auto-log-foot tabular-nums">${escapeHtml(srcTxt)}${item.at ? ` · <span class="ltr">${escapeHtml(item.at)}</span>` : ''}</div>
            </div>
          </div>`;
        }).join('');
      }
    }

    if (typeof App.renderCloudCard === 'function') App.renderCloudCard();

    // Quiet environment capability footnote at bottom
    const envNotice = $('autoEnvNotice');
    if (envNotice) {
      const hasNativeBg = Boolean(global.Capacitor && global.Capacitor.Plugins && global.Capacitor.Plugins.BackgroundSync);
      const cloudOn = typeof App.cloudAutomationTakesOver === 'function' && App.cloudAutomationTakesOver();
      envNotice.innerHTML = cloudOn
        ? `${ICONS.info}<span>${escapeHtml(T('الحجز ومراقبة العلامات يعملان من السحابة الآن — لا حاجة لتشغيل هاتفك، وتصلك الإشعارات عبر Firebase.'))}</span>`
        : `${ICONS.info}<span>${escapeHtml(hasNativeBg
        ? T('في تطبيق Android المثبّت يعمل الفحص والحجز في الخلفية تلقائياً دون فتح التطبيق طالما الجلسة صالحة والإنترنت متوفر.')
        : T('في المتصفح يعمل الحجز التلقائي عند فتح التطبيق أو تحديثه فقط؛ العمل في الخلفية دون فتح التطبيق يتطلب تطبيق Android (APK) لأن الخادم الحالي لا يحفظ بيانات دخولك.')
      )}</span>`;
    }
  }

  // ====== Sync & Live ONOU API ======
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

  // ====== 3. Real Auto-Booking Engine ======
  // Scans PROGRES/ONOU 3-day rolling window (+1..+3), refreshes live reservations first,
  // matches ONLY user-enabled weekday+meal pairs, never cancels or duplicates existing bookings,
  // and logs every success or failure with its exact server/network reason.
  async function runAutoBooking(silent = false) {
    const { state, ui, api, MEALS, getAlgeriaToday, formatDateISO, addDays, showToast } = App;
    if (ui.autoBookingBusy) return;
    if (!state.session || !state.profile || (state.profile.wilaya == null && state.profile.residence == null)) {
      if (!silent) showToast(T('خدمة الإطعام غير متاحة لهذا الحساب'), 'danger');
      return;
    }

    if (enforceAutoDurationExpiry()) {
      if (typeof App.syncNativeBackgroundConfig === 'function') App.syncNativeBackgroundConfig();
      if (!silent) showToast(T('انتهت فترة الحجز التلقائي المحددة'), '');
      App.renderActiveView();
      return;
    }

    const today = getAlgeriaToday();
    const todayISO = formatDateISO(today);
    const untilDate = String((state.autoMeals && state.autoMeals.untilDate) || '').trim();

    if (silent) {
      if (!state.autoMeals || !state.autoMeals.enabled) return;
      if (typeof App.getAutoMealScheduleSlots === 'function' && typeof App.getAlgeriaNowMinutes === 'function') {
        const slots = App.getAutoMealScheduleSlots(state.session.uuid);
        if (App.getAlgeriaNowMinutes() < slots.autoBookMin) return;
      }
    }

    ui.autoBookingBusy = true;
    try {
      if (state.session.isDemo) {
        const existingKeys = new Set(
          (state.reservations || []).map(r => `${String(r.date_reserve || r.date || '').slice(0, 10)}_${App.getReservationMealId(r)}`)
        );
        const defDepot = App.getDefaultDepotId();
        let added = 0;
        for (let off = 1; off <= 3; off++) {
          const d = addDays(today, off);
          const iso = formatDateISO(d);
          if (untilDate && iso > untilDate) continue;
          const dp = (state.autoMeals && state.autoMeals.plan && state.autoMeals.plan[d.getDay()]) || {};
          for (const m of MEALS) {
            const slot = dp[m.id];
            if (!slot || !slot.enabled) continue;
            if (existingKeys.has(`${iso}_${m.id}`)) continue;
            const depId = slot.depotId || defDepot;
            const depName = App.getDepotName(depId);
            state.reservations.push({
              id: `demo_auto_${Date.now()}_${m.id}_${iso}`,
              date_reserve: iso,
              menu_type: m.id,
              depot_ar: depName,
              depot_fr: depName,
              idDepot: depId
            });
            existingKeys.add(`${iso}_${m.id}`);
            pushAutoLog({ date: iso, mealId: m.id, depotName: depName, status: 'ok', source: 'app' });
            added += 1;
          }
        }
        App.saveState();
        App.renderActiveView();
        if (added > 0 && typeof App.pushNotif === 'function') {
          App.pushNotif(
            T('تم حجز الوجبات تلقائياً'),
            T('تم حجز {n} وجبة بنجاح (وضع المعاينة)', { n: added }),
            { category: 'meals', tone: 'ok', route: { tab: 'meals', mealMode: 'auto' } }
          );
          App.saveState();
        }
        if (!silent) {
          showToast(added > 0 ? T('تم حجز {n} وجبة (وضع المعاينة)', { n: added }) : T('لا توجد وجبات ناقصة مطابقة لخطتك في الأيام الـ 3 القادمة'), 'ok');
        }
        return;
      }

      if (!state.depots.length) {
        await syncMealsData({ silent: true });
      }
      const defDepot = App.getDefaultDepotId();
      if (!defDepot) {
        const msg = T('لا توجد مطاعم متاحة للحجز حالياً');
        pushAutoLog({ date: todayISO, mealId: 0, status: 'fail', reason: msg, source: 'app' });
        App.saveState();
        App.renderActiveView();
        if (!silent) showToast(msg, 'danger');
        return;
      }

      // Always verify live reservations from ONOU before booking so we never duplicate or misread availability
      let liveReservations = [];
      try {
        liveReservations = await withOnouRetry(onouToken => api.fetchReservations(
          state.session.uuid, state.profile.wilaya, state.profile.residence ?? null, state.session.token, onouToken
        ));
        state.reservations = Array.isArray(liveReservations) ? liveReservations : [];
      } catch (err) {
        const reason = (err && err.message) || T('تعذّر التحقق من الحجوزات الحالية في خادم ONOU');
        pushAutoLog({ date: todayISO, mealId: 0, status: 'fail', reason, source: 'app' });
        App.saveState();
        App.renderActiveView();
        if (!silent) showToast(reason, 'danger');
        return;
      }

      const existingKeys = new Set(
        (state.reservations || []).map(r => `${String(r.date_reserve || r.date || '').slice(0, 10)}_${App.getReservationMealId(r)}`)
      );

      // Strictly inspect the official 3-day rolling booking window (+1, +2, +3 Algeria time)
      const queue = [];
      for (let off = 1; off <= 3; off++) {
        const d = addDays(today, off);
        const iso = formatDateISO(d);
        if (untilDate && iso > untilDate) continue;
        const dayPlan = (state.autoMeals && state.autoMeals.plan && state.autoMeals.plan[d.getDay()]) || {};
        for (const m of MEALS) {
          const slot = dayPlan[m.id];
          if (!slot || !slot.enabled) continue;
          if (existingKeys.has(`${iso}_${m.id}`)) continue;
          const depId = slot.depotId || defDepot;
          if (!depId) continue;
          queue.push({
            date: iso,
            mealId: m.id,
            depotId: depId,
            depotName: App.getDepotName(depId)
          });
        }
      }

      if (!queue.length) {
        App.saveState();
        App.renderActiveView();
        if (!silent) showToast(T('لا توجد وجبات ناقصة مطابقة لخطتك في الأيام الـ 3 القادمة'), 'ok');
        return;
      }

      let bookedCount = 0;
      let failedCount = 0;
      for (let i = 0; i < queue.length; i++) {
        const item = queue[i];
        if (i > 0) await new Promise(r => setTimeout(r, 260));
        try {
          await withOnouRetry(onouToken => api.reserveMealBatch({
            onouToken,
            uuid: state.session.uuid,
            wilaya: state.profile.wilaya,
            residence: state.profile.residence ?? null,
            progresToken: state.session.token,
            dates: [item.date],
            menuType: item.mealId,
            depotId: item.depotId
          }));
          bookedCount += 1;
          pushAutoLog({
            date: item.date,
            mealId: item.mealId,
            depotName: item.depotName,
            status: 'ok',
            reason: '',
            source: 'app'
          });
        } catch (err) {
          failedCount += 1;
          pushAutoLog({
            date: item.date,
            mealId: item.mealId,
            depotName: item.depotName,
            status: 'fail',
            reason: (err && err.message) || T('رفض خادم ONOU هذا الحجز'),
            source: 'app'
          });
          if (err && (err.status === 429 || err.status === 502 || err.status === 503 || err.status === 504)) {
            for (let k = i + 1; k < queue.length; k++) {
              const rem = queue[k];
              failedCount += 1;
              pushAutoLog({
                date: rem.date,
                mealId: rem.mealId,
                depotName: rem.depotName,
                status: 'fail',
                reason: (err && err.message) || T('تأجيل مؤقت بسبب ضغط خادم ONOU'),
                source: 'app'
              });
            }
            break;
          }
        }
      }

      try {
        const refreshed = await api.fetchReservations(
          state.session.uuid, state.profile.wilaya, state.profile.residence ?? null, state.session.token, state.session.onouToken
        );
        if (Array.isArray(refreshed)) state.reservations = refreshed;
      } catch (_) {}

      if (bookedCount > 0) state.autoMeals.lastAutoDate = todayISO;
      App.saveState();
      if (typeof App.syncNativeBackgroundConfig === 'function') App.syncNativeBackgroundConfig();
      if (typeof App.scheduleLocalReminders === 'function') App.scheduleLocalReminders();
      App.renderActiveView();

      if (bookedCount > 0 && failedCount === 0) {
        App.pushNotif(T('تم حجز الوجبات تلقائياً'), T('تم حجز {n} وجبة بنجاح', { n: bookedCount }), { category: 'meals', tone: 'ok', route: { tab: 'meals', mealMode: 'auto' } });
        if (!silent) showToast(T('تم حجز {n} وجبة بنجاح', { n: bookedCount }), 'ok');
      } else if (bookedCount > 0 && failedCount > 0) {
        App.pushNotif(T('حجز الوجبات التلقائي'), T('تم حجز {ok} وجبة وتعذّر حجز {fail} (راجع السجل)', { ok: bookedCount, fail: failedCount }), { category: 'meals', tone: 'warn', route: { tab: 'meals', mealMode: 'auto' } });
        if (!silent) showToast(T('تم حجز {ok} وجبة وفشل {fail} — راجع السجل', { ok: bookedCount, fail: failedCount }), '');
      } else if (failedCount > 0) {
        App.pushNotif(T('تعذّر الحجز التلقائي'), T('فشلت {n} محاولة — راجع سبب الفشل في سجل الحجز التلقائي', { n: failedCount }), { category: 'meals', tone: 'danger', route: { tab: 'meals', mealMode: 'auto' } });
        if (!silent) showToast(T('تعذّر الحجز ({n} فشل) — راجع السجل للتفاصيل', { n: failedCount }), 'danger');
      }
    } finally {
      ui.autoBookingBusy = false;
    }
  }

  Object.assign(App, {
    renderMeals,
    renderAutoMeals,
    pushAutoLog,
    enforceAutoDurationExpiry,
    ensureOnouSession,
    withOnouRetry,
    syncMealsData,
    runAutoBooking
  });
})(window);
