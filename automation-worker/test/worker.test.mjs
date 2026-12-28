/**
 * End-to-end tests of the automation Worker under Node (D1 shim + scripted fake network).
 * Run:  node --test test/
 */
import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { handleRequest, runScheduled } from '../src/core/router.js';
import { resetFcmCache } from '../src/core/fcm.js';
import { getAutoBookMinuteOfDay, dzMsFor, dzDateISO } from '../src/core/time.js';
import { VALID_TOKEN, FCM_TOKEN, makeEnv, enrollPayload, makeNetwork, makeCtx } from './helpers.mjs';

const sha256 = (s) => createHash('sha256').update(s).digest('hex');
const SLOT_MIN = getAutoBookMinuteOfDay('2217D1234');
/** epoch ms for 2026-12-29 (or +dayOffset) at `minuteOfDay` Algeria time */
const at = (minuteOfDay, dayOffset = 0) => dzMsFor('2026-12-29', minuteOfDay) + dayOffset * 86400000;

/** Freezes Date.now() for the duration of one test (re-freezable). */
function freeze(t, ms) {
  t.mock.timers.reset();
  t.mock.timers.enable({ apis: ['Date'], now: ms });
}

function useNet(t, opts) {
  const net = makeNetwork(opts);
  t.mock.method(globalThis, 'fetch', net.fetchImpl);
  return net;
}

function req(method, url, { body, token, env, ctx } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  return handleRequest(new Request(url, {
    method, headers, body: body !== undefined ? JSON.stringify(body) : undefined
  }), env, ctx);
}

const tick = (env, ctx) => runScheduled(env, ctx, { cron: '*/15 * * * *' });
const rowOf = (env, uuid = '2217D1234') => env.DB._raw.prepare('SELECT * FROM accounts WHERE uuid = ?').get(uuid);

beforeEach(() => resetFcmCache());

test('health: reachable upstream → 200 ok; blocked upstream → 503 with reason', async (t) => {
  freeze(t, at(600));
  const net = useNet(t);
  let res = await req('GET', 'https://auto.test/v1/health', { env: makeEnv(), ctx: makeCtx() });
  assert.equal(res.status, 200);
  let data = await res.json();
  assert.equal(data.ok, true);
  assert.equal(data.upstream.mesrs, 'ok');
  assert.equal(data.config.encryptionKey, true);
  assert.equal(data.config.fcm, true);

  // upstream becomes unreachable (as seen from blocked datacenter networks)
  t.mock.method(globalThis, 'fetch', async () => { throw new TypeError('fetch failed'); });
  res = await req('GET', 'https://auto.test/v1/health', { env: makeEnv(), ctx: makeCtx() });
  assert.equal(res.status, 503);
  data = await res.json();
  assert.equal(data.ok, false);
  assert.equal(data.upstream.mesrs, 'blocked');
});

test('enroll: token validated upstream, only ciphertext stored, status/delete by token', async (t) => {
  freeze(t, at(600));
  const net = useNet(t);
  const env = makeEnv();
  const ctx = makeCtx();

  let res = await req('POST', 'https://auto.test/v1/enroll', { body: enrollPayload('2217D1234'), env, ctx });
  assert.equal(res.status, 200, await res.clone().text());
  let row = rowOf(env);
  assert.ok(row, 'row stored');
  assert.ok(!String(row.token_enc).includes(VALID_TOKEN), 'token never stored in plaintext');
  assert.equal(row.token_hash, sha256(VALID_TOKEN));
  assert.equal(row.meals_enabled, 1);
  assert.equal(row.watch_enabled, 1);
  assert.deepEqual(JSON.parse(row.fcm_tokens), [FCM_TOKEN]);
  assert.ok(net.state.calls.some((c) => c.url.includes('AnneeAcademiqueEncours')), 'validated against PROGRES');

  res = await req('GET', 'https://auto.test/v1/status', { token: VALID_TOKEN, env, ctx });
  assert.equal(res.status, 200);
  const st = await res.json();
  assert.equal(st.enrolled, true);
  assert.equal(st.authExpired, false);
  assert.equal(st.mealsEnabled, true);
  assert.ok(st.slots && /^\d\d:\d\d$/.test(st.slots.autoBookTime));

  // Re-enroll with the same token → no second upstream validation call
  const before = net.state.calls.filter((c) => c.url.includes('AnneeAcademiqueEncours')).length;
  res = await req('PUT', 'https://auto.test/v1/enroll', { body: enrollPayload('2217D1234', { lang: 'fr' }), env, ctx });
  assert.equal(res.status, 200);
  assert.equal(net.state.calls.filter((c) => c.url.includes('AnneeAcademiqueEncours')).length, before);
  assert.equal(JSON.parse((await res.json()) ? rowOf(env).state_json : '{}').baselineReady, false);

  // rejected / invalid payloads
  res = await req('POST', 'https://auto.test/v1/enroll', { body: enrollPayload('9999', { token: 'bad-token-abcdefghijklmnop' }), env, ctx });
  assert.equal(res.status, 401);
  res = await req('POST', 'https://auto.test/v1/enroll', { body: enrollPayload('bad id!'), env, ctx });
  assert.equal(res.status, 400);
  res = await req('POST', 'https://auto.test/v1/enroll', { body: enrollPayload('2217D9999', { mealsEnabled: true, plan: {} }), env, ctx });
  assert.equal(res.status, 400, 'meals enabled without a plan is rejected');

  // one device → one student: same FCM token on another account detaches it from the first
  res = await req('POST', 'https://auto.test/v1/enroll', { body: enrollPayload('2217D5678'), env, ctx });
  assert.equal(res.status, 200);
  assert.deepEqual(JSON.parse(rowOf(env).fcm_tokens), []);

  // delete by token (logout from the app)
  res = await req('DELETE', 'https://auto.test/v1/enroll', { token: VALID_TOKEN, env, ctx });
  assert.equal(res.status, 200);
  assert.equal((await res.json()).deleted, true);
  assert.equal(env.DB._raw.prepare('SELECT COUNT(*) AS n FROM accounts').get().n, 1);
});

test('scheduler: books planned meals in the 3-day window, pushes FCM summary, logs results', async (t) => {
  const net = useNet(t);
  const env = makeEnv();
  const ctx = makeCtx();
  freeze(t, at(SLOT_MIN - 15));
  let res = await req('POST', 'https://auto.test/v1/enroll', { body: enrollPayload('2217D1234'), env, ctx });
  assert.equal(res.status, 200);
  await tick(env, ctx); // reminder + 15-minute grace
  await ctx.settled();
  assert.equal(net.state.fcmMessages.length, 1, 'reminder first');
  assert.ok(!net.state.calls.some((c) => c.url.endsWith('/reservemeal')), 'nothing booked during grace');

  const now = at(SLOT_MIN + 1);
  freeze(t, now);
  const result = await tick(env, ctx);
  await ctx.settled();
  assert.equal(result.processed, 1);
  const books = net.state.calls.filter((c) => c.url.endsWith('/reservemeal') && c.method === 'POST');
  assert.ok(books.length >= 1, 'booked something');
  for (const b of books) {
    const d = JSON.parse(b.body.details[0]);
    assert.ok([1, 2, 3].includes(d.menu_type));
    assert.equal(d.idDepot, 12);
    assert.ok(d.date_reserve > dzDateISO(now) && d.date_reserve <= dzDateISO(now + 3 * 86400000));
  }
  const row = rowOf(env);
  const st = JSON.parse(row.state_json);
  assert.equal(st.knownBookedDates.length, 3);
  assert.equal(books.length, 4, 'Wed lunch, Thu lunch+dinner, Fri breakfast');
  assert.ok(JSON.parse(row.logs_json).every((l) => l.status === 'ok' && l.source === 'cloud'));
  assert.equal(net.state.fcmMessages.length, 2, 'reminder + one summary push');
  const push = net.state.fcmMessages[1];
  assert.equal(push.token, FCM_TOKEN);
  assert.equal(push.data.category, 'meals');
  assert.equal(push.android.notification.channel_id, 'progress_meals_v1');
  assert.equal(push.data.route, JSON.stringify({ tab: 'meals', mealMode: 'auto' }));
  assert.equal(net.state.oauthCalls, 1);
  assert.equal(st.onouToken, `onou-2217D1234`, 'ONOU session kept for reuse');

  // everything booked → no more ONOU calls until tomorrow's slot
  const upstreamCalls = () => net.state.calls.filter((c) => !c.url.endsWith('/configuration')).length;
  const callsBefore = upstreamCalls();
  freeze(t, now + 3600000);
  const again = await tick(env, ctx);
  assert.equal(again.processed, 0, 'not due anymore');
  assert.equal(upstreamCalls(), callsBefore, 'no MESRS/ONOU calls until tomorrow (only the hourly reachability probe)');
});

test('scheduler: anti-waste reminder 15 min before the slot, then booking after the grace window', async (t) => {
  freeze(t, at(SLOT_MIN - 15));
  const net = useNet(t);
  const env = makeEnv();
  const ctx = makeCtx();
  await req('POST', 'https://auto.test/v1/enroll', { body: enrollPayload('2217D1234', { watchEnabled: false }), env, ctx });
  await tick(env, ctx);
  await ctx.settled();
  const reminders = net.state.fcmMessages.filter((m) => /تنبيه قبل الحجز التلقائي/.test(m.notification.title));
  assert.equal(reminders.length, 1, 'reminder pushed');
  assert.ok(!net.state.calls.some((c) => c.url.endsWith('/reservemeal')), 'nothing booked during grace');

  freeze(t, at(SLOT_MIN));
  await tick(env, ctx);
  await ctx.settled();
  assert.ok(net.state.calls.some((c) => c.url.endsWith('/reservemeal')), 'booked once the slot arrived');
});

test('scheduler: session expiry → one forced push, ciphertext wiped, resume push after re-login', async (t) => {
  let now = at(600);
  freeze(t, now);
  const net = useNet(t);
  const env = makeEnv();
  const ctx = makeCtx();
  await req('POST', 'https://auto.test/v1/enroll', { body: enrollPayload('2217D1234', { mealsEnabled: false, plan: {} }), env, ctx });
  await tick(env, ctx); // baseline
  await ctx.settled();

  // PROGRES starts rejecting the stored token
  net.state.validTokens.delete(VALID_TOKEN);
  now += 2 * 3600000 + 60000;
  freeze(t, now);
  await tick(env, ctx);
  await ctx.settled();
  let row = rowOf(env);
  assert.equal(row.auth_expired, 1);
  assert.equal(row.auth_expired_notified, 1);
  assert.ok(!row.token_enc || String(row.token_enc).length === 0, 'ciphertext wiped');
  const expiry = () => net.state.fcmMessages.filter((m) => /انتهت جلسة PROGRES/.test(m.notification.title));
  assert.equal(expiry().length, 1, 'one expiry push');
  assert.equal(net.state.fcmMessages.at(-1).android.priority, 'HIGH');

  // status still works with the (expired) token so the app can show the banner
  const res = await req('GET', 'https://auto.test/v1/status', { token: VALID_TOKEN, env, ctx });
  assert.equal((await res.json()).authExpired, true);

  // no re-notification on later ticks
  freeze(t, now + 3600000);
  const r2 = await tick(env, ctx);
  assert.equal(r2.processed, 0);
  assert.equal(expiry().length, 1);

  // student logs in again inside the app → new token enrolled → automation resumes
  const NEW = 'progres-token-renewed-abcdefghijklmnop';
  net.state.validTokens.add(NEW);
  const renewed = await req('POST', 'https://auto.test/v1/enroll', { body: enrollPayload('2217D1234', { token: NEW, mealsEnabled: true }), env, ctx });
  assert.equal(renewed.status, 200);
  await ctx.settled();
  row = rowOf(env);
  assert.equal(row.auth_expired, 0);
  assert.equal(row.token_hash, sha256(NEW));
  assert.ok(String(row.token_enc).length > 0 && !String(row.token_enc).includes(NEW));
  assert.equal(net.state.fcmMessages.filter((m) => /تم استئناف/.test(m.notification.title)).length, 1, 'resume push');

  freeze(t, at(SLOT_MIN - 15, 1));
  await tick(env, ctx); // reminder for the new day
  freeze(t, at(SLOT_MIN + 1, 1));
  await tick(env, ctx);
  await ctx.settled();
  assert.ok(net.state.calls.some((c) => c.url.endsWith('/reservemeal')), 'booked after resume');
});

test('scheduler: new grades are detected after the baseline and pushed once', async (t) => {
  let now = at(600);
  const net = useNet(t, { grades: [{ id: 1, mcLibelleAr: 'الرياضيات', noteExamen: '12' }] });
  const env = makeEnv();
  const ctx = makeCtx();
  await req('POST', 'https://auto.test/v1/enroll', { body: enrollPayload('2217D1234', { mealsEnabled: false, plan: {} }), env, ctx });
  await tick(env, ctx);
  await ctx.settled();
  assert.equal(net.state.fcmMessages.filter((m) => m.data.category === 'grades').length, 0, 'baseline is silent');

  net.state.grades.push({ id: 2, mcLibelleAr: 'الفيزياء', noteExamen: '9.5' });
  freeze(t, now + 2 * 3600000 + 60000);
  const r = await tick(env, ctx);
  await ctx.settled();
  assert.equal(r.processed, 1);
  const gradePushes = net.state.fcmMessages.filter((m) => m.data.category === 'grades');
  assert.equal(gradePushes.length, 1);
  assert.match(gradePushes[0].notification.body, /الفيزياء: 9\.5\/20/);
  assert.equal(gradePushes[0].android.notification.channel_id, 'progress_grades_v1');
  assert.equal(gradePushes[0].data.route, JSON.stringify({ tab: 'study', studySub: 'grades', gradeKind: 'exams' }));

  // unchanged → nothing new
  freeze(t, now + 4 * 3600000 + 120000);
  await tick(env, ctx);
  await ctx.settled();
  assert.equal(net.state.fcmMessages.filter((m) => m.data.category === 'grades').length, 1);
});

test('scheduler: ONOU pressure → 2h backoff, no push; bookings rejected → failure summary', async (t) => {
  const net = useNet(t);
  const env = makeEnv();
  const ctx = makeCtx();
  freeze(t, at(SLOT_MIN - 15));
  await req('POST', 'https://auto.test/v1/enroll', { body: enrollPayload('2217D1234', { watchEnabled: false }), env, ctx });
  await tick(env, ctx); // reminder
  await ctx.settled();
  const pushesAfterReminder = net.state.fcmMessages.length;

  // ONOU is saturated at the booking slot
  net.state.busyPaths.add('/api/meal-reservations/student');
  const now = at(SLOT_MIN + 1);
  freeze(t, now);
  await tick(env, ctx);
  await ctx.settled();
  let row = rowOf(env);
  assert.equal(row.backoff_until, now + 2 * 3600000);
  assert.equal(row.last_error, 'SERVER_BUSY');
  assert.equal(net.state.fcmMessages.length, pushesAfterReminder, 'no push on pressure');

  // after the backoff ONOU is up but rejects bookings
  net.state.busyPaths.clear();
  net.state.bookStatus = 400;
  net.state.bookError = 'quota exceeded';
  freeze(t, now + 2 * 3600000 + 60000);
  await tick(env, ctx);
  await ctx.settled();
  row = rowOf(env);
  assert.ok(JSON.parse(row.logs_json).some((l) => l.status === 'fail' && l.reason === 'quota exceeded'));
  const failPush = net.state.fcmMessages.find((m) => /تعذّر الحجز التلقائي/.test(m.notification.title));
  assert.ok(failPush, 'failure summary pushed');
  assert.equal(failPush.android.priority, 'HIGH', 'failure is high priority');
});

test('scheduler: quiet hours are skipped; chaining continues a tick with a signed self-call', async (t) => {
  freeze(t, at(300)); // 05:00 Algeria
  const net = useNet(t);
  const env = makeEnv();
  const ctx = makeCtx();
  assert.equal((await tick(env, ctx)).skipped, 'quiet-hours');

  const now = at(SLOT_MIN - 15);
  freeze(t, now);
  for (let i = 0; i < 6; i++) {
    const res = await req('POST', 'https://auto.test/v1/enroll', {
      body: enrollPayload(`3000D${i}`, { watchEnabled: false, fcmToken: `${FCM_TOKEN}-${i}` }), env, ctx
    });
    assert.equal(res.status, 200);
  }
  const r = await tick(env, ctx);
  await ctx.settled();
  assert.equal(r.processed, 2, 'two meal-due accounts fit the subrequest budget');
  assert.equal(r.remaining, 4);
  assert.equal(r.chained, true);
  const chainCall = net.state.calls.find((c) => c.url.startsWith('https://auto.test/__chain'));
  assert.ok(chainCall, 'chain request issued');
  assert.match(chainCall.url, /sig=[0-9a-f]{64}/);

  // bad/stale signatures are refused
  let res = await req('GET', `https://auto.test/__chain?ts=${Date.now()}&hop=1&sig=deadbeef`, { env, ctx });
  assert.equal(res.status, 401);
  res = await req('GET', `https://auto.test/__chain?ts=${Date.now() - 10 * 60000}&hop=1&sig=${sha256('x')}`, { env, ctx });
  assert.equal(res.status, 401);

  // a valid chain call processes the remaining accounts
  const { createHmac } = await import('node:crypto');
  const ts = Date.now();
  const sig = createHmac('sha256', 'chain-secret').update(`chain:${ts}`).digest('hex');
  res = await req('GET', `https://auto.test/__chain?ts=${ts}&hop=1&tick=${ts + 1000}&sig=${sig}`, { env, ctx });
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.processed, 2, 'chained call continues with the next batch');
});

test('unusable device push tokens are dropped; FCM outage never breaks automation', async (t) => {
  const net = useNet(t);
  net.state.fcmGone = true;
  const env = makeEnv();
  const ctx = makeCtx();
  freeze(t, at(SLOT_MIN - 15));
  await req('POST', 'https://auto.test/v1/enroll', { body: enrollPayload('2217D1234', { watchEnabled: false }), env, ctx });
  await tick(env, ctx);
  await ctx.settled();
  freeze(t, at(SLOT_MIN + 1));
  await tick(env, ctx);
  await ctx.settled();
  assert.deepEqual(JSON.parse(rowOf(env).fcm_tokens), [], 'token removed');
  assert.ok(net.state.calls.some((c) => c.url.endsWith('/reservemeal')), 'bookings still happened');
});

test('records that expired long ago are purged, and nothing sensitive remains at rest', async (t) => {
  const now = at(600);
  freeze(t, now);
  const net = useNet(t);
  const env = makeEnv();
  const ctx = makeCtx();
  await req('POST', 'https://auto.test/v1/enroll', { body: enrollPayload('2217D1234', { mealsEnabled: false, plan: {} }), env, ctx });
  env.DB._raw.prepare('UPDATE accounts SET auth_expired = 1, auth_expired_at = ? WHERE uuid = ?').run(now - 31 * 86400000, '2217D1234');
  await tick(env, ctx);
  assert.equal(env.DB._raw.prepare('SELECT COUNT(*) AS n FROM accounts').get().n, 0);
  const dump = JSON.stringify(env.DB._raw.prepare("SELECT name, sql FROM sqlite_master").all());
  assert.ok(!dump.includes(VALID_TOKEN));
});
