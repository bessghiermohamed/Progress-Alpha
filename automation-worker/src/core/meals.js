/**
 * Cloud auto meal booking — faithful port of the native BackgroundSyncWorker.runAutoMealBooking:
 * 3-day rolling window (+1..+3 Algeria time), per-student staggered slot, 15-min anti-waste
 * reminder with grace period, live reservation check before booking, never duplicates/cancels.
 */
import {
  DEFAULT_ONOU_BASE,
  AuthExpiredError,
  ServerBusyError,
  loginOnou,
  fetchReservations,
  reserveMeal,
  firstNonEmpty
} from './mesrs.js';
import {
  addDaysISO,
  dzDateISO,
  dzMinuteOfDay,
  dzMsFor,
  formatMinuteOfDay,
  getAntiWasteMinuteOfDay,
  getAutoBookMinuteOfDay,
  isoWeekday
} from './time.js';
import { addLog, queuePush } from './accounts.js';
import { dayName, listSeparator, tr } from './texts.js';

export const BACKOFF_ON_PRESSURE_MS = 2 * 60 * 60 * 1000;
export const MEAL_RETRY_GAP_MS = 2 * 60 * 60 * 1000;
const MEALS = [1, 2, 3];
const BOOKING_GAP_MS = 350;

function depotNameFor(record, depotId, lang) {
  const names = record.meals.depotNames || {};
  const n = names[String(depotId)];
  if (n) return n;
  return tr(lang, `مطعم #${depotId}`, `Restaurant #${depotId}`, `Restaurant #${depotId}`);
}

function isSlotEnabled(slot) {
  return Boolean(slot && slot.enabled);
}

function listPlanTargets(record, todayISO) {
  // Returns the ISO dates (+1..+3) that have at least one enabled meal in the weekly plan
  // and are not already known as booked.
  const out = [];
  const known = new Set(record.state.knownBookedDates || []);
  for (let off = 1; off <= 3; off++) {
    const iso = addDaysISO(todayISO, off);
    if (record.meals.untilDate && iso > record.meals.untilDate) continue;
    if (known.has(iso)) continue;
    const dayPlan = record.meals.plan[String(isoWeekday(iso))];
    if (dayPlan && MEALS.some((m) => isSlotEnabled(dayPlan[String(m)]))) out.push(iso);
  }
  return out;
}

function pushSummary(queue, lang, booked, failed) {
  const title = booked > 0
    ? tr(lang, 'تم حجز الوجبات تلقائياً', 'Repas réservés automatiquement', 'Meals booked automatically')
    : tr(lang, 'تعذّر الحجز التلقائي', 'Échec de l’auto-réservation', 'Auto-booking failed');
  let body;
  let tone;
  if (booked > 0 && failed === 0) {
    body = tr(lang, `تم حجز ${booked} وجبة بنجاح في الخلفية السحابية`, `${booked} repas réservé(s) depuis le cloud`, `${booked} meal(s) booked from the cloud`);
    tone = 'ok';
  } else if (booked > 0) {
    body = tr(lang, `تم حجز ${booked} وجبة وتعذّر حجز ${failed} (راجع السجل)`, `${booked} réservé(s), ${failed} échec(s) (voir journal)`, `${booked} booked, ${failed} failed (see log)`);
    tone = 'warn';
  } else {
    body = tr(lang, `فشلت ${failed} محاولة — راجع سبب الفشل في سجل الحجز التلقائي`, `${failed} tentative(s) échouée(s) — voir le journal`, `${failed} attempt(s) failed — check the log`);
    tone = 'danger';
  }
  queuePush(queue, {
    category: 'meals', tone, title, body, route: { tab: 'meals', mealMode: 'auto' }
  });
}

function tomorrowSlot(record, now, todayISO) {
  const gapEnd = now + MEAL_RETRY_GAP_MS;
  const tomorrow = dzMsFor(addDaysISO(todayISO, 1), getAutoBookMinuteOfDay(record.uuid));
  return Math.max(gapEnd, tomorrow);
}

/**
 * @returns {Promise<void>} mutates record (state, nextMealAt, backoffUntil) and fills `queue` with pushes.
 * Throws AuthExpiredError / ServerBusyError for the scheduler.
 */
export async function runMealBooking(record, queue, { now = Date.now(), onouBase = DEFAULT_ONOU_BASE, fetchImpl, wait } = {}) {
  const lang = record.lang;
  const pause = typeof wait === 'function' ? wait : () => new Promise((r) => setTimeout(r, BOOKING_GAP_MS));
  const todayISO = dzDateISO(now);
  const dzNowMin = dzMinuteOfDay(now);

  // 1. Configured duration expired?
  if (record.meals.untilDate && todayISO > record.meals.untilDate) {
    record.meals.enabled = false;
    const reason = tr(lang,
      `انتهت فترة الحجز التلقائي المحددة (${record.meals.untilDate})`,
      `Période d’auto-réservation expirée (${record.meals.untilDate})`,
      `Auto-booking duration expired (${record.meals.untilDate})`);
    addLog(record, { date: todayISO, status: 'fail', reason });
    queuePush(queue, {
      category: 'meals', tone: 'warn',
      title: tr(lang, 'حجز الوجبات التلقائي', 'Auto-réservation repas', 'Auto meal booking'),
      body: reason,
      route: { tab: 'meals', mealMode: 'auto' }
    });
    record.nextMealAt = 0;
    return;
  }

  // 2. Anti-waste reminder 15 min before the personal slot (grants a 15-min grace window)
  const antiWasteMin = getAntiWasteMinuteOfDay(record.uuid);
  if (record.state.antiWasteDate !== todayISO && dzNowMin >= antiWasteMin) {
    const targets = listPlanTargets(record, todayISO);
    if (targets.length) {
      let weekend = false;
      const names = targets.map((iso) => {
        const wd = isoWeekday(iso);
        if (wd === 5 || wd === 6) weekend = true;
        return dayName(lang, wd);
      });
      const cnt = names.length;
      const batchText = cnt === 1
        ? tr(lang, 'يوم واحد', '1 jour', '1 day')
        : (cnt === 2 ? tr(lang, 'يومين', '2 jours', '2 days') : tr(lang, '3 أيام', '3 jours', '3 days'));
      const slotStr = formatMinuteOfDay(getAutoBookMinuteOfDay(record.uuid));
      queuePush(queue, {
        category: 'meals', tone: 'warn',
        title: weekend
          ? tr(lang, 'تنبيه قبل الحجز التلقائي (بعد 15 دقيقة) • الويكند', 'Rappel avant auto-réservation (dans 15 min) • Week-end', 'Auto-booking reminder (in 15 min) • Weekend')
          : tr(lang, 'تنبيه قبل الحجز التلقائي (بعد 15 دقيقة)', 'Rappel avant auto-réservation (dans 15 min)', 'Auto-booking reminder (in 15 min)'),
        body: tr(lang,
          `سيتم فحص وحجز ${batchText} (${names.join(listSeparator(lang))}) الساعة ${slotStr} — من السحابة حتى لو كان هاتفك مغلقًا. أوقف الحجز التلقائي إذا لن تستفيد من الوجبات 😁`,
          `Vérification et réservation auto de ${batchText} (${names.join(listSeparator(lang))}) à ${slotStr} — depuis le cloud, téléphone éteint ou non. Désactivez-la si vous ne prendrez pas ces repas 😁`,
          `Auto-booking will check and reserve ${batchText} (${names.join(listSeparator(lang))}) at ${slotStr} — from the cloud even if your phone is off. Pause it if you won't use these meals 😁`),
        route: { tab: 'meals', mealMode: 'auto' }
      });
      record.state.antiWasteDate = todayISO;
      record.state.deferUntil = now + 15 * 60 * 1000;
      record.nextMealAt = record.state.deferUntil;
      return;
    }
  }

  // 3. Personal staggered slot (08:30–22:00) + grace period
  const bookMin = getAutoBookMinuteOfDay(record.uuid);
  if (dzNowMin < bookMin) {
    record.nextMealAt = dzMsFor(todayISO, bookMin);
    return;
  }
  if (now < record.state.deferUntil) {
    record.nextMealAt = record.state.deferUntil;
    return;
  }
  // 4. Throttle ONOU checks
  if (now - record.state.lastMealCheckAt < MEAL_RETRY_GAP_MS) {
    record.nextMealAt = tomorrowSlot(record, record.state.lastMealCheckAt, todayISO);
    return;
  }
  record.state.lastMealCheckAt = now;
  record.nextMealAt = tomorrowSlot(record, now, todayISO); // default: everything fine → tomorrow

  let onouToken = record.state.onouToken || '';
  if (!onouToken) {
    try {
      onouToken = await loginOnou(onouBase, record, { fetchImpl });
      if (onouToken) record.state.onouToken = onouToken;
    } catch (err) {
      if (err instanceof AuthExpiredError || err instanceof ServerBusyError) throw err;
      onouToken = '';
    }
  }

  // 5. Always inspect live reservations first
  let existingRes;
  try {
    existingRes = await fetchReservations(onouBase, record, onouToken, { fetchImpl });
  } catch (err) {
    if (err instanceof AuthExpiredError || err instanceof ServerBusyError) throw err;
    existingRes = null;
  }
  if (existingRes === null || existingRes === undefined) {
    const errMsg = tr(lang, 'تعذّر فحص الحجوزات الحالية من خادم ONOU', 'Impossible de vérifier les réservations sur ONOU', 'Could not verify current reservations from ONOU');
    addLog(record, { date: todayISO, status: 'fail', reason: errMsg });
    queuePush(queue, {
      category: 'meals', tone: 'danger',
      title: tr(lang, 'تعذّر الحجز التلقائي', 'Échec auto-réservation', 'Auto-booking failed'),
      body: errMsg, route: { tab: 'meals', mealMode: 'auto' }
    });
    record.nextMealAt = now + MEAL_RETRY_GAP_MS;
    return;
  }

  const futureDays = new Set();
  const existingKeys = new Set();
  for (const r of existingRes) {
    if (!r || typeof r !== 'object') continue;
    const rawDt = firstNonEmpty(r, ['date_reserve', 'date']);
    const dt = rawDt.length >= 10 ? rawDt.slice(0, 10) : rawDt;
    if (dt > todayISO) futureDays.add(dt);
    const mealId = Number(r.menu_type ?? r.mealId ?? r.type_repas ?? 0);
    if (dt && mealId >= 1 && mealId <= 3) existingKeys.add(`${dt}_${mealId}`);
  }

  const queueItems = [];
  const defaultDepot = record.meals.defaultDepotId || '';
  for (let off = 1; off <= 3; off++) {
    const iso = addDaysISO(todayISO, off);
    if (record.meals.untilDate && iso > record.meals.untilDate) continue;
    const dayPlan = record.meals.plan[String(isoWeekday(iso))] || {};
    for (const mId of MEALS) {
      const slot = dayPlan[String(mId)];
      if (!isSlotEnabled(slot)) continue;
      if (existingKeys.has(`${iso}_${mId}`)) continue;
      const dep = slot.depotId || defaultDepot;
      if (!dep) continue;
      queueItems.push({ iso, mId, dep, depName: depotNameFor(record, dep, lang) });
    }
  }

  if (!queueItems.length) {
    record.state.knownBookedDates = Array.from(futureDays).sort();
    return;
  }

  if (!onouToken) {
    try {
      onouToken = await loginOnou(onouBase, record, { fetchImpl });
      if (onouToken) record.state.onouToken = onouToken;
    } catch (err) {
      if (err instanceof AuthExpiredError || err instanceof ServerBusyError) throw err;
      onouToken = '';
    }
    if (!onouToken) {
      const errMsg = tr(lang, 'تعذّر تسجيل الدخول إلى خدمة الإطعام ONOU', 'Échec de connexion au service ONOU', 'Failed to sign in to ONOU service');
      addLog(record, { date: todayISO, status: 'fail', reason: errMsg });
      queuePush(queue, {
        category: 'meals', tone: 'danger',
        title: tr(lang, 'تعذّر الحجز التلقائي', 'Échec auto-réservation', 'Auto-booking failed'),
        body: errMsg, route: { tab: 'meals', mealMode: 'auto' }
      });
      record.nextMealAt = now + MEAL_RETRY_GAP_MS;
      return;
    }
  }

  let booked = 0;
  let failed = 0;
  const newlyBooked = new Set(futureDays);
  let pressure = false;

  for (const item of queueItems) {
    await pause();
    let resp;
    try {
      resp = await reserveMeal(onouBase, record, onouToken, { date: item.iso, mealId: item.mId, depotId: item.dep }, lang, { fetchImpl });
    } catch (err) {
      if (err instanceof AuthExpiredError) {
        // ONOU bearer expired → fresh ONOU login once, then retry
        record.state.onouToken = '';
        const fresh = await loginOnou(onouBase, record, { fetchImpl }).catch(() => '');
        if (!fresh) throw err;
        record.state.onouToken = onouToken = fresh;
        try {
          resp = await reserveMeal(onouBase, record, onouToken, { date: item.iso, mealId: item.mId, depotId: item.dep }, lang, { fetchImpl });
        } catch (err2) {
          if (err2 instanceof ServerBusyError) { pressure = true; break; }
          throw err2;
        }
      } else if (err instanceof ServerBusyError) {
        pressure = true;
        break;
      } else {
        throw err;
      }
    }
    if (resp && resp.ok) {
      booked += 1;
      newlyBooked.add(item.iso);
      addLog(record, { date: item.iso, mealId: item.mId, depotName: item.depName, status: 'ok' });
    } else {
      failed += 1;
      addLog(record, { date: item.iso, mealId: item.mId, depotName: item.depName, status: 'fail', reason: resp?.reason || '' });
    }
  }

  if (pressure) {
    record.backoffUntil = now + BACKOFF_ON_PRESSURE_MS;
    record.nextMealAt = record.backoffUntil;
    return;
  }

  if (booked > 0) record.state.lastAutoDate = todayISO;
  record.state.knownBookedDates = Array.from(newlyBooked).sort();
  if (booked > 0 || failed > 0) pushSummary(queue, lang, booked, failed);
  if (failed > 0) record.nextMealAt = tomorrowSlot(record, now, todayISO);
};
