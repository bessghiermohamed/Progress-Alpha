/**
 * Router: HTTP API consumed by the app + the cron-driven scheduler.
 *
 * Auth model (no passwords anywhere):
 *   - enroll: PROGRES session token (validated against api-webetu.mesrs.dz unless unchanged)
 *   - status/delete: same session token (or its last hash after expiry) must match the stored record
 *   - chain: HMAC(tick) internal continuation of a cron tick
 */
import { createStore, rowToRecord, recordToRow } from './store.js';
import { validateEnrollBody, publicStatus, queuePush, pushAllowed, ValidationError } from './accounts.js';
import { createAesCipher, parseBase64Key, sha256Hex, hmacSha256Hex, timingSafeEqual, deriveBytes } from './crypto.js';
import {
  DEFAULT_ONOU_BASE, AuthExpiredError, ServerBusyError, isTrustedUrl,
  fetchPublicConfig, verifyProgresToken
} from './mesrs.js';
import { runMealBooking, BACKOFF_ON_PRESSURE_MS } from './meals.js';
import { runAcademicCheck, GRADES_GAP_MS } from './grades.js';
import { sendFcm, buildMessage } from './fcm.js';
import { dzHour, dzMinuteOfDay, formatMinuteOfDay, getAutoBookMinuteOfDay } from './time.js';
import { tr } from './texts.js';

export const TICK_BATCH = 4;               // accounts per invocation (Free plan: 50 subrequests, 10 ms CPU)
export const SUBREQUEST_BUDGET = 34;
export const MAX_CHAIN_HOPS = 60;
export const MAX_PUSHES_PER_RUN = 4;
export const PURGE_AFTER_MS = 30 * 24 * 60 * 60 * 1000;
export const QUIET_START_HOUR = 7;
const RETRY_ON_ERROR_MS = 30 * 60 * 1000;
const HEALTH_CACHE_MS = 60 * 60 * 1000; // probe refreshed hourly by the scheduler / on demand with ?force=1
const CONFIG_CACHE_MS = 24 * 60 * 60 * 1000;

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Authorization, Content-Type',
  'Cache-Control': 'no-store'
};

function json(data, status = 200, extra = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application; charset=utf-8', ...CORS, ...extra }
  });
}

export function extractBearer(request) {
  const auth = request.headers.get('authorization') || '';
  const m = auth.match(/^Bearer\s+(.+)$/i);
  return m ? m[1].trim() : '';
}

function isConfigured(env) {
  return Boolean(parseBase64Key(env.TOKEN_ENCRYPTION_KEY)) && env.DB;
}

let cipherCache = null;
function getCipher(env) {
  const key = String(env.TOKEN_ENCRYPTION_KEY || '');
  if (!cipherCache || cipherCache.key !== key) {
    cipherCache = { key, cipher: createAesCipher(parseBase64Key(key)) };
  }
  return cipherCache.cipher;
}

// ---- tiny best-effort in-memory rate limiter (per isolate) ----
const rateBuckets = new Map();
function rateLimited(key, max, windowMs) {
  const now = Date.now();
  const b = rateBuckets.get(key);
  if (!b || now - b.start >= windowMs) {
    rateBuckets.set(key, { start: now, count: 1 });
    return false;
  }
  if (rateBuckets.size > 5000) rateBuckets.clear();
  b.count += 1;
  if (b.count > max) return true;
  return false;
}

// ---- upstream reachability (the ministry blocks some datacenter networks) ----
export async function probeUpstream(fetchImpl) {
  const started = Date.now();
  try {
    const cfg = await fetchPublicConfig({ fetchImpl });
    return { mesrs: 'ok', onouBase: cfg.onouBase, latencyMs: Date.now() - started, checkedAt: started };
  } catch (err) {
    return {
      mesrs: err.code === 'UPSTREAM_TIMEOUT' ? 'timeout' : (err.code === 'UPSTREAM_UNREACHABLE' ? 'blocked' : `http_${err.status || 0}`),
      latencyMs: Date.now() - started,
      checkedAt: started,
      detail: String(err.message || '').slice(0, 120)
    };
  }
}

export async function getHealth(env, store, { force = false, fetchImpl } = {}) {
  const now = Date.now();
  if (!force) {
    const cached = await store.kvGet('health');
    if (cached && Number(cached.expires_at) > now) {
      try { return JSON.parse(cached.value); } catch (_) { /* fall through */ }
    }
  }
  const probe = await probeUpstream(fetchImpl);
  const health = {
    ok: probe.mesrs === 'ok',
    service: 'progress-alpha-automation',
    version: 1,
    upstream: probe,
    config: {
      encryptionKey: Boolean(parseBase64Key(env.TOKEN_ENCRYPTION_KEY)),
      fcm: Boolean(env.FCM_SERVICE_ACCOUNT),
      chaining: Boolean(env.SELF_URL && (env.CHAIN_SECRET || parseBase64Key(env.TOKEN_ENCRYPTION_KEY)))
    },
    quietHours: `00:00–0${QUIET_START_HOUR - 1}:59 Africa/Algiers`
  };
  await store.kvSet('health', JSON.stringify(health), now + HEALTH_CACHE_MS);
  return health;
}

export async function getOnouBase(store, fetchImpl) {
  const now = Date.now();
  const cached = await store.kvGet('onou_base');
  if (cached && Number(cached.expires_at) > now && isTrustedUrl(cached.value)) return cached.value;
  try {
    const cfg = await fetchPublicConfig({ fetchImpl });
    if (isTrustedUrl(cfg.onouBase)) {
      await store.kvSet('onou_base', cfg.onouBase, now + CONFIG_CACHE_MS);
      return cfg.onouBase;
    }
  } catch (_) { /* keep default */ }
  return DEFAULT_ONOU_BASE;
}

// ---- enrollment / status / delete ----
async function handleEnroll(request, env, ctx) {
  const store = createStore(env.DB);
  if (!isConfigured(env)) return json({ error: 'Automation service is not configured (missing encryption key)' }, 503);
  const clientIp = request.headers.get('cf-connecting-ip') || 'unknown';
  if (rateLimited(`enroll:${clientIp}`, 10, 60 * 1000)) return json({ error: 'Too many requests' }, 429);

  let body;
  try {
    body = await request.json();
  } catch (_) {
    return json({ error: 'Invalid JSON' }, 400);
  }
  let fields;
  try {
    fields = validateEnrollBody(body);
  } catch (err) {
    return json({ error: err instanceof ValidationError ? err.message : 'Invalid payload' }, 400);
  }
  const bearer = extractBearer(request);
  if (bearer && !timingSafeEqual(bearer, fields.token)) return json({ error: 'Token mismatch' }, 401);

  const now = Date.now();
  const cipher = getCipher(env);
  const tokenHash = await sha256Hex(fields.token);
  const existingRow = await store.getAccount(fields.uuid);
  const existing = existingRow ? rowToRecord(existingRow) : null;
  const sameToken = Boolean(existing && timingSafeEqual(existing.tokenHash, tokenHash));

  if (!sameToken) {
    // New or renewed session: prove it is alive against the official API before storing anything
    let alive;
    try {
      alive = await verifyProgresToken(fields.token, {});
    } catch (err) {
      if (err instanceof ServerBusyError) return json({ error: 'Upstream busy, retry later', code: 'SERVER_BUSY' }, 503);
      return json({ error: 'Upstream unreachable from the automation service', code: err.code || 'UPSTREAM_ERROR' }, 502);
    }
    if (!alive) return json({ error: 'Session token rejected by PROGRES', code: 'TOKEN_REJECTED' }, 401);
  }

  const wasExpired = Boolean(existing && existing.authExpired);
  const rec = existing || {
    uuid: fields.uuid,
    tokenEnc: '',
    tokenHash: '',
    fcmTokens: [],
    logs: [],
    state: {},
    nextMealAt: 0,
    nextGradesAt: 0,
    backoffUntil: 0,
    authExpired: false,
    authExpiredAt: 0,
    authExpiredNotified: false,
    lastRunAt: 0,
    lastProcessed: 0,
    lastError: '',
    createdAt: now
  };
  const prevMeals = rec.meals || { enabled: false };
  rec.uuid = fields.uuid;
  rec.tokenEnc = await cipher.encryptString(fields.token);
  rec.tokenHash = tokenHash;
  rec.lang = fields.lang;
  rec.wilaya = fields.wilaya;
  rec.residence = fields.residence;
  rec.diaId = fields.diaId;
  rec.ofId = fields.ofId;
  rec.nivId = fields.nivId;
  rec.meals = { ...fields.meals };
  rec.notif = fields.notif;
  rec.watchEnabled = fields.watchEnabled;
  rec.appVersion = fields.appVersion;
  rec.authExpired = false;
  rec.authExpiredAt = 0;
  rec.authExpiredNotified = false;
  rec.backoffUntil = 0;
  rec.lastProcessed = 0;
  rec.lastError = '';
  if (!sameToken) rec.state.onouToken = '';   // new PROGRES session → new ONOU session
  if (!rec.state.baselineReady || wasExpired) {
    rec.state.baselineReady = false;           // re-arm baseline so old fingerprints never re-fire
  }

  // Newly enabled / expired-then-renewed → run on the next tick (the slot logic decides the exact time)
  if (rec.meals.enabled && (wasExpired || !rec.nextMealAt || !prevMeals.enabled)) rec.nextMealAt = now;
  if (rec.watchEnabled && (wasExpired || !rec.nextGradesAt)) rec.nextGradesAt = now;
  if (!rec.meals.enabled) rec.nextMealAt = 0;
  if (!rec.watchEnabled) rec.nextGradesAt = 0;

  const fcm = fields.fcmTokens[0];
  if (fcm) {
    rec.fcmTokens = [fcm, ...rec.fcmTokens.filter((t) => t !== fcm)].slice(0, 3);
    await store.detachFcmToken(fcm, rec.uuid); // one device → one student
  }
  rec.updatedAt = now;
  await store.upsert(recordToRow(rec));

  if (wasExpired) {
    const lang = rec.lang;
    const resumeQueue = [];
    queuePush(resumeQueue, {
      category: 'services', tone: 'ok', force: true,
      title: tr(lang, 'تم استئناف الأتمتة السحابية', 'Automatisation cloud reprise', 'Cloud automation resumed'),
      body: tr(lang,
        'تم تجديد جلسة PROGRES بنجاح — سيتولى النظام الحجز التلقائي ومراقبة العلامات حتى لو أُغلق هاتفك.',
        'Session PROGRES renouvelée — l’auto-réservation et le suivi des notes reprennent, téléphone éteint ou non.',
        'PROGRES session renewed — auto-booking and grade monitoring resumed, even with your phone off.'),
      route: { tab: 'meals', mealMode: 'auto' }
    });
    ctx.waitUntil(flushPushes(env, store, rec, resumeQueue, {}));
  }
  return json(publicStatus(rec));
}

async function authByToken(request, store) {
  const bearer = extractBearer(request);
  if (!bearer || bearer.length < 16) return null;
  const row = await store.getAccountByTokenHash(await sha256Hex(bearer));
  return row ? rowToRecord(row) : null;
}

async function handleStatus(request, env) {
  const store = createStore(env.DB);
  const clientIp = request.headers.get('cf-connecting-ip') || 'unknown';
  if (rateLimited(`status:${clientIp}`, 120, 60 * 1000)) return json({ error: 'Too many requests' }, 429);
  const rec = await authByToken(request, store);
  if (!rec) return json({ enrolled: false }, 404);
  let reachability = null;
  const h = await store.kvGet('health');
  if (h && Number(h.expires_at) > Date.now()) { try { reachability = JSON.parse(h.value).upstream || null; } catch (_) {} }
  const slots = rec.meals.enabled
    ? { autoBookTime: formatMinuteOfDay(getAutoBookMinuteOfDay(rec.uuid)), antiWasteTime: formatMinuteOfDay(getAutoBookMinuteOfDay(rec.uuid) - 15) }
    : null;
  return json(publicStatus(rec, { reachable: reachability, slots }));
}

async function handleDelete(request, env) {
  const store = createStore(env.DB);
  const rec = await authByToken(request, store);
  if (!rec) return json({ ok: true, deleted: false });
  await store.deleteAccount(rec.uuid);
  return json({ ok: true, deleted: true });
}

// ---- scheduler ----
function markAuthExpired(rec, queue, now) {
  const already = rec.authExpiredNotified;
  rec.authExpired = true;
  rec.authExpiredAt = now;
  rec.authExpiredNotified = true;
  rec.tokenEnc = '';            // nothing sensitive kept at rest once the session is dead
  rec.state.onouToken = '';
  rec.nextMealAt = 0;
  rec.nextGradesAt = 0;
  rec.lastError = 'AUTH_EXPIRED';
  if (!already) {
    const lang = rec.lang;
    queuePush(queue, {
      category: 'services', tone: 'danger', force: true,
      title: tr(lang, 'انتهت جلسة PROGRES', 'Session PROGRES expirée', 'PROGRES session expired'),
      body: tr(lang,
        'افتح تطبيق Progress Alpha وسجّل الدخول مجددًا لاستئناف الحجز التلقائي ومراقبة العلامات.',
        'Ouvrez Progress Alpha et reconnectez-vous pour reprendre l’auto-réservation et le suivi des notes.',
        'Open Progress Alpha and sign in again to resume auto-booking and grade alerts.'),
      route: { tab: 'meals', mealMode: 'auto' }
    });
  }
}

/** Backoff: pause everything until `until`, keeping the earliest due time after the pause. */
function postpone(rec, now, until, error) {
  rec.backoffUntil = until;
  rec.lastError = error;
  if (rec.meals.enabled && rec.nextMealAt > 0) rec.nextMealAt = Math.min(rec.nextMealAt, until);
  if (rec.watchEnabled && rec.nextGradesAt > 0) rec.nextGradesAt = Math.min(rec.nextGradesAt, until);
  rec.lastProcessed = now;
}

export async function flushPushes(env, store, rec, queue, { fetchImpl } = {}) {
  if (!queue || !queue.length) return { sent: 0 };
  if (!Array.isArray(rec.fcmTokens) || !rec.fcmTokens.length) return { sent: 0 };
  const pushes = queue.filter((p) => pushAllowed(rec, p)).slice(0, MAX_PUSHES_PER_RUN);
  if (!pushes.length) return { sent: 0 };
  let sent = 0;
  let changed = false;
  for (const push of pushes) {
    for (const token of [...rec.fcmTokens]) {
      const res = await sendFcm(store, env.FCM_SERVICE_ACCOUNT, token, { ...buildMessage(push, rec.lang), token }, { fetchImpl });
      if (res.ok) sent += 1;
      else if (res.gone) {
        rec.fcmTokens = rec.fcmTokens.filter((t) => t !== token);
        changed = true;
      } else if (res.skipped) {
        return { sent, skipped: true };
      }
    }
  }
  if (changed) {
    rec.updatedAt = Date.now();
    await store.upsert(recordToRow(rec));
  }
  return { sent, changed };
}

async function processAccount(env, store, row, now, { fetchImpl, onouBase }) {
  const cipher = getCipher(env);
  const rec = rowToRecord(row);
  const queue = [];
  const mealsDue = rec.meals.enabled && rec.nextMealAt > 0 && now >= rec.nextMealAt;
  const gradesDue = rec.watchEnabled && rec.diaId && rec.nextGradesAt > 0 && now >= rec.nextGradesAt;

  let token = '';
  if (rec.tokenEnc) {
    try { token = await cipher.decryptString(rec.tokenEnc); } catch (_) { token = ''; }
  }
  if (!token) {
    markAuthExpired(rec, queue, now);
  } else {
    rec.token = token;
    try {
      if (mealsDue) await runMealBooking(rec, queue, { now, onouBase, fetchImpl });
      if (gradesDue) {
        await runAcademicCheck(rec, queue, { now, fetchImpl });
        rec.nextGradesAt = now + GRADES_GAP_MS;
      }
      rec.lastError = '';
    } catch (err) {
      if (err instanceof AuthExpiredError) {
        markAuthExpired(rec, queue, now);
      } else if (err instanceof ServerBusyError) {
        // 2h pause: protect MESRS/ONOU — re-check right after the pause
        postpone(rec, now, now + BACKOFF_ON_PRESSURE_MS, 'SERVER_BUSY');
      } else {
        postpone(rec, now, now + RETRY_ON_ERROR_MS, String((err && err.message) || err).slice(0, 200));
      }
    }
    delete rec.token;
  }
  rec.lastRunAt = now;
  rec.lastProcessed = now;
  rec.updatedAt = now;
  await store.upsert(recordToRow(rec));

  await flushPushes(env, store, rec, queue, { fetchImpl });
  return { mealsDue, gradesDue };
}

/** One scheduler pass. Called by the cron trigger and by chained `/__chain` requests. */
export async function runTick(env, ctx, { tickStart = Date.now(), hop = 0, fetchImpl } = {}) {
  const now = Date.now();
  if (dzHour(now) < QUIET_START_HOUR) return { skipped: 'quiet-hours' };
  const store = createStore(env.DB);
  if (!isConfigured(env)) return { skipped: 'not-configured' };

  // Housekeeping: purge records that expired > 30 days ago (user never came back) — once per day
  const lastPurge = await store.kvGet('last_purge');
  if (!lastPurge || now - Number(lastPurge.value) > CONFIG_CACHE_MS) {
    await store.purgeExpired(now - PURGE_AFTER_MS);
    await store.kvSet('last_purge', String(now), now + 2 * CONFIG_CACHE_MS);
  }

  // Hourly upstream reachability probe (also feeds /v1/status → app falls back to device when blocked)
  const health = await store.kvGet('health');
  if (!health || Number(health.expires_at) <= now) await getHealth(env, store, { force: true, fetchImpl });
  const onouBase = await getOnouBase(store, fetchImpl);
  const rows = await store.listDue(now, tickStart, TICK_BATCH);
  let budget = 0;
  let processed = 0;
  for (const row of rows) {
    const rec = rowToRecord(row);
    const est = (rec.meals.enabled && now >= rec.nextMealAt ? 14 : 0) + (rec.watchEnabled && now >= rec.nextGradesAt ? 10 : 0) + 2;
    if (processed > 0 && budget + est > SUBREQUEST_BUDGET) break;
    await processAccount(env, store, row, now, { fetchImpl, onouBase });
    budget += est;
    processed += 1;
  }

  const remaining = processed ? await store.countDue(now, tickStart) : 0;
  let chained = false;
  if (remaining > 0 && env.SELF_URL && hop < MAX_CHAIN_HOPS) {
    chained = true;
    const ts = Date.now();
    const sig = await chainSignature(env, ts);
    ctx.waitUntil(fetch(`${env.SELF_URL}/__chain?ts=${ts}&hop=${hop + 1}&tick=${tickStart}&sig=${sig}`, {
      signal: AbortSignal.timeout(60000)
    }).catch(() => {}));
  }
  return { processed, remaining, chained, hop, minuteOfDay: dzMinuteOfDay(now) };
}

async function chainSignature(env, ts) {
  const secret = env.CHAIN_SECRET || env.TOKEN_ENCRYPTION_KEY;
  return hmacSha256Hex(secret, `chain:${ts}`);
}

async function handleChain(request, env, ctx) {
  const url = new URL(request.url);
  const ts = Number(url.searchParams.get('ts'));
  const sig = url.searchParams.get('sig') || '';
  const hop = Number(url.searchParams.get('hop')) || 1;
  const tick = Number(url.searchParams.get('tick')) || Date.now();
  if (!env.SELF_URL || !(env.CHAIN_SECRET || parseBase64Key(env.TOKEN_ENCRYPTION_KEY))) return json({ error: 'Chaining disabled' }, 404);
  if (!Number.isFinite(ts) || Math.abs(Date.now() - ts) > 3 * 60 * 1000) return json({ error: 'Stale chain' }, 401);
  if (!(await timingSafeEqual(await chainSignature(env, ts), sig))) return json({ error: 'Unauthorized' }, 401);
  if (hop > MAX_CHAIN_HOPS) return json({ error: 'Too many hops' }, 429);
  const result = await runTick(env, ctx, { tickStart: tick, hop });
  return json({ ok: true, ...result });
}

// ---- entry points ----
export async function handleRequest(request, env, ctx) {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, '') || '/';
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });

  try {
    if (path === '/' && request.method === 'GET') {
      return json({ service: 'progress-alpha-automation', endpoints: ['/v1/health', '/v1/enroll', '/v1/status'] });
    }
    if (!env.DB) return json({ error: 'Service is not configured (missing D1 binding)' }, 503);
    const store = createStore(env.DB);
    if (path === '/v1/health' && request.method === 'GET') {
      if (rateLimited(`health:${request.headers.get('cf-connecting-ip') || 'unknown'}`, 30, 60 * 1000)) return json({ error: 'Too many requests' }, 429);
      const force = url.searchParams.get('force') === '1' && Boolean(env.HEALTH_SECRET) && timingSafeEqual(env.HEALTH_SECRET, url.searchParams.get('key') || '');
      const health = await getHealth(env, store, { force });
      return json({ ...health, accounts: await store.countAccounts() }, health.ok ? 200 : 503);
    }
    if (path === '/v1/enroll' && (request.method === 'POST' || request.method === 'PUT')) return await handleEnroll(request, env, ctx);
    if (path === '/v1/status' && request.method === 'GET') return await handleStatus(request, env);
    if (path === '/v1/enroll' && request.method === 'DELETE') return await handleDelete(request, env);
    if (path === '/__chain' && request.method === 'GET') return await handleChain(request, env, ctx);
    return json({ error: 'Not found' }, 404);
  } catch (err) {
    const msg = String((err && err.message) || err).slice(0, 200);
    return json({ error: 'Internal error', detail: /D1|SQL|no such table/i.test(msg) ? 'storage' : 'runtime' }, 500);
  }
}

export async function runScheduled(env, ctx, controller) {
  const cron = controller && controller.cron ? String(controller.cron) : '';
  const result = await runTick(env, ctx, { tickStart: Date.now() });
  console.log(JSON.stringify({ cron, ...result }));
  return result;
}
