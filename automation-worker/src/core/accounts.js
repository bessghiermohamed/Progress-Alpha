/**
 * Account model: enrollment payload validation, sanitisation, logs and push queue helpers.
 * A "record" is the plain object the scheduler works with; store.js maps it to/from D1 rows.
 */
import { normalizeLang } from './texts.js';
import { dzDateTimeStamp, isValidISODate } from './time.js';
import { randomId } from './crypto.js';

export const MAX_FCM_TOKENS = 3;
export const MAX_LOGS = 40;
const UUID_RE = /^[A-Za-z0-9_\-]{1,64}$/;
const DEPOT_ID_RE = /^[A-Za-z0-9_\-]{1,32}$/;
const ALLOWED_TABS = new Set(['home', 'study', 'meals', 'transport', 'cards']);

export class ValidationError extends Error {}

function cleanStr(v, max) {
  return String(v ?? '').replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, max);
}

function isValidFcmToken(v) {
  return typeof v === 'string' && /^[A-Za-z0-9_\-.:%]{20,4096}$/.test(v);
}

function normalizePlan(raw) {
  const plan = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { ok: false, error: 'plan must be an object' };
  for (const dayKey of Object.keys(raw)) {
    if (!/^[0-6]$/.test(dayKey)) continue;
    const day = raw[dayKey];
    if (!day || typeof day !== 'object') continue;
    const out = {};
    for (const mealKey of Object.keys(day)) {
      if (!['1', '2', '3'].includes(mealKey)) continue;
      const slot = day[mealKey];
      if (!slot || typeof slot !== 'object') continue;
      const depotId = cleanStr(slot.depotId, 32);
      if (depotId && !DEPOT_ID_RE.test(depotId)) continue;
      out[mealKey] = { enabled: Boolean(slot.enabled), depotId };
    }
    if (Object.keys(out).length) plan[dayKey] = out;
  }
  return { ok: true, value: plan };
}

function normalizeDepotNames(raw) {
  const out = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  for (const key of Object.keys(raw).slice(0, 12)) {
    if (!DEPOT_ID_RE.test(key)) continue;
    const name = cleanStr(raw[key], 80);
    if (name) out[key] = name;
  }
  return out;
}

function normalizeNotif(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  return {
    grades: src.grades !== false,
    meals: src.meals !== false,
    study: src.study !== false,
    services: src.services !== false
  };
}

/**
 * Validates and sanitises an enrollment body coming from the app.
 * Returns the clean partial record fields or throws ValidationError.
 */
export function validateEnrollBody(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new ValidationError('Invalid body');
  const token = cleanStr(body.token, 4096);
  const uuid = cleanStr(body.uuid, 64);
  if (!token || token.length < 16) throw new ValidationError('Missing session token');
  if (!UUID_RE.test(uuid)) throw new ValidationError('Invalid student id');
  if (body.uuidRaw != null && String(body.uuidRaw).trim() !== uuid) uuidSanity(body.uuidRaw, uuid);

  const fcmTokens = [];
  if (body.fcmToken !== undefined && body.fcmToken !== null && body.fcmToken !== '') {
    if (!isValidFcmToken(body.fcmToken)) throw new ValidationError('Invalid push token');
    fcmTokens.push(body.fcmToken);
  }

  const plan = normalizePlan(body.plan);
  if (!plan.ok) throw new ValidationError(plan.error);

  const untilDate = cleanStr(body.untilDate, 10);
  if (untilDate && !isValidISODate(untilDate)) throw new ValidationError('Invalid untilDate');

  const mealsEnabled = Boolean(body.mealsEnabled);
  if (mealsEnabled && !Object.values(plan.value).some((d) => Object.values(d).some((s) => s.enabled))) {
    throw new ValidationError('Auto-booking enabled without any meal selected');
  }
  const defaultDepotId = cleanStr(body.defaultDepotId, 32);
  if (defaultDepotId && !DEPOT_ID_RE.test(defaultDepotId)) throw new ValidationError('Invalid depot id');

  const lang = normalizeLang(body.lang);
  const diaId = cleanStr(body.diaId, 64);
  const ofId = cleanStr(body.ofId, 64);
  const nivId = cleanStr(body.nivId, 64);
  const wilaya = cleanStr(body.wilaya, 16);
  const residence = cleanStr(body.residence, 16);
  const appVersion = cleanStr(body.appVersion, 24);

  // Grade/admin monitoring only possible with a dia id; meal booking needs wilaya or residence.
  const canWatch = Boolean(diaId);
  const notif = normalizeNotif(body.notif);
  const watchEnabled = Boolean(body.watchEnabled) && canWatch;

  return {
    uuid,
    token,
    fcmTokens,
    lang,
    diaId,
    ofId,
    nivId,
    wilaya,
    residence,
    meals: {
      enabled: mealsEnabled && Boolean(wilaya || residence),
      untilDate,
      plan: plan.value,
      defaultDepotId,
      depotNames: normalizeDepotNames(body.depotNames)
    },
    notif,
    watchEnabled,
    appVersion
  };
}

function uuidSanity(raw, cleaned) {
  if (/[^\w\-]/.test(String(raw))) throw new ValidationError('Invalid student id');
}

export function normalizeRoute(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const tab = cleanStr(raw.tab, 16);
  if (!ALLOWED_TABS.has(tab)) return null;
  const out = { tab };
  if (raw.mealMode === 'auto' || raw.mealMode === 'manual') out.mealMode = raw.mealMode;
  if (['grades', 'bilan', 'timetable', 'status'].includes(raw.studySub)) out.studySub = raw.studySub;
  if (raw.gradeKind === 'exams' || raw.gradeKind === 'cc') out.gradeKind = raw.gradeKind;
  if (raw.ttMode === 'classes' || raw.ttMode === 'exams') out.ttMode = raw.ttMode;
  return out;
}

export function createEmptyState() {
  return {
    onouToken: '',
    knownBookedDates: [],
    lastAutoDate: '',
    antiWasteDate: '',
    deferUntil: 0,
    baselineReady: false,
    fpGrades: {},
    fpAppeals: {},
    fpChanges: {},
    lastBilansAt: 0,
    lastExamSchedAt: 0,
    lastAdminAt: 0,
    lastMealCheckAt: 0
  };
}

export function addLog(record, { date = '', mealId = 0, depotName = '', status = 'fail', reason = '' }) {
  if (!Array.isArray(record.logs)) record.logs = [];
  record.logs.push({
    id: `cloud_${Date.now()}_${randomId(4)}_${mealId}`,
    at: dzDateTimeStamp(Date.now()),
    date: String(date || ''),
    mealId: Number(mealId) || 0,
    depotName: String(depotName || ''),
    status: status === 'ok' ? 'ok' : 'fail',
    reason: String(reason || '').slice(0, 200),
    source: 'cloud'
  });
  if (record.logs.length > MAX_LOGS) record.logs.splice(0, record.logs.length - MAX_LOGS);
}

export function queuePush(queue, { category = 'services', tone = 'info', title, body, route = null, force = false }) {
  if (!title) return;
  queue.push({ category, tone, title: String(title).slice(0, 120), body: String(body || '').slice(0, 280), route, force });
}

export function pushAllowed(record, push) {
  if (push.force) return true;
  return record.notif[push.category] !== false;
}

export function publicStatus(record, extra = {}) {
  return {
    enrolled: true,
    uuid: record.uuid,
    lang: record.lang,
    authExpired: Boolean(record.authExpired),
    authExpiredAt: record.authExpiredAt || 0,
    lastRunAt: record.lastRunAt || 0,
    lastMealAt: record.state?.lastMealCheckAt || 0,
    nextMealAt: record.nextMealAt || 0,
    nextGradesAt: record.nextGradesAt || 0,
    mealsEnabled: Boolean(record.meals?.enabled),
    watchEnabled: Boolean(record.watchEnabled),
    untilDate: record.meals?.untilDate || '',
    backoffUntil: record.backoffUntil || 0,
    logs: Array.isArray(record.logs) ? record.logs.slice(-40).reverse() : [],
    ...extra
  };
}
