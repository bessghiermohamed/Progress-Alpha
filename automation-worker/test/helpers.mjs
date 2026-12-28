/**
 * Test helpers: a D1 shim over node:sqlite and a scripted fake `fetch` for MESRS / ONOU / FCM.
 */
import { DatabaseSync } from 'node:sqlite';
import { generateKeyPairSync, randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';

export const ONOU = 'https://gs-api.onou.dz/api';
export const WEBETU = 'https://api-webetu.mesrs.dz/api/infos';
export const VALID_TOKEN = 'progres-token-abcdefghijklmnop';
export const FCM_TOKEN = 'fcm-token-device-1234567890abcdef';
export const FCM_TOKEN_2 = 'fcm-token-device-9876543210abcdef';

/** Minimal D1-compatible wrapper for tests. */
export function makeDb() {
  const db = new DatabaseSync(':memory:');
  const schema = readFileSync(new URL('../migrations/0001_init.sql', import.meta.url), 'utf8');
  db.exec(schema);
  function prepare(sql) {
    const stmt = db.prepare(sql);
    const api = (args) => ({
      async first() {
        const row = stmt.get(...toArgs(args));
        return row === undefined ? null : row;
      },
      async all() {
        return { results: stmt.all(...toArgs(args)) };
      },
      async run() {
        const r = stmt.run(...toArgs(args));
        return { meta: { changes: Number(r.changes) } };
      }
    });
    const empty = api([]);
    empty.bind = (...args) => api(args);
    return empty;
  }
  return { prepare, _raw: db };
}

function toArgs(args) {
  return args.map((a) => {
    if (a && typeof a === 'object' && a.buffer instanceof ArrayBuffer) return new Uint8Array(a.buffer);
    return a;
  });
}

export function makeServiceAccount(projectId = 'test-project') {
  const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
  return JSON.stringify({
    client_email: `test@${projectId}.iam.gserviceaccount.com`,
    private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }),
    project_id: projectId
  });
}

export function makeEnv(overrides = {}) {
  return {
    DB: makeDb(),
    TOKEN_ENCRYPTION_KEY: randomBytes(32).toString('base64'),
    FCM_SERVICE_ACCOUNT: makeServiceAccount(),
    SELF_URL: 'https://auto.test',
    CHAIN_SECRET: 'chain-secret',
    ...overrides
  };
}

/** Default enrollment payload for student `uuid`. */
export function enrollPayload(uuid = '2217D1234', extra = {}) {
  return {
    token: VALID_TOKEN,
    uuid,
    diaId: '9001',
    ofId: '77',
    nivId: '31',
    wilaya: '16',
    residence: '',
    mealsEnabled: true,
    untilDate: '',
    defaultDepotId: '12',
    depotNames: { 12: 'مطعم الجامعة المركزي' },
    plan: { 3: { 2: { enabled: true, depotId: '12' } }, 4: { 2: { enabled: true, depotId: '12' }, 3: { enabled: true, depotId: '12' } }, 5: { 1: { enabled: true, depotId: '12' } } }, // 2026-12-29 is a Tuesday → +1..+3 = Wed/Thu/Fri
    notif: { grades: true, meals: true, study: true, services: true },
    watchEnabled: true,
    lang: 'ar',
    fcmToken: FCM_TOKEN,
    appVersion: '3.5.0',
    ...extra
  };
}

/**
 * Scripted fake network. Options:
 *  validTokens (Set), rejectTokenStatus, reservations (array), reservationStatus,
 *  bookStatus, bookError, busyPaths, unreachablePaths, grades (array), cc (array),
 *  chainHandler(selfUrl) to simulate chained invocations.
 */
export function makeNetwork(opts = {}) {
  const state = {
    validTokens: new Set(opts.validTokens || [VALID_TOKEN]),
    reservations: opts.reservations || [],
    reservationStatus: opts.reservationStatus || 200,
    bookStatus: opts.bookStatus || 200,
    bookError: opts.bookError || '',
    bookResponses: opts.bookResponses || null, // array of {status, error} per booking call
    busyPaths: new Set(opts.busyPaths || []),
    unreachablePaths: new Set(opts.unreachablePaths || []),
    grades: opts.grades || [],
    cc: opts.cc || [],
    bilans: opts.bilans || [],
    bilanAnnuel: opts.bilanAnnuel || null,
    examSchedule: opts.examSchedule || [],
    absences: opts.absences || [],
    exclusions: opts.exclusions || [],
    quitus: opts.quitus || null,
    hebergements: opts.hebergements || [],
    transport: opts.transport || null,
    adminStatus: opts.adminStatus || 200,
    calls: [],
    fcmMessages: [],
    oauthCalls: 0,
    chainCalls: 0,
    chainedRun: opts.chainedRun || null,
    fcmGone: false,
    fcmFailStatus: 0,
    configStatus: opts.configStatus || 200,
    ...opts
  };

  const fetchImpl = async (url, init = {}) => {
    const u = String(url);
    const method = (init.method || 'GET').toUpperCase();
    const headers = Object.fromEntries(Object.entries(init.headers || {}).map(([k, v]) => [k.toLowerCase(), v]));
    let body = null;
    try { body = init.body ? JSON.parse(init.body) : null; } catch (_) { body = init.body; }
    state.calls.push({ url: u, method, headers, body });

    const reply = (status, obj, raw) => new Response(raw !== undefined ? raw : JSON.stringify(obj), {
      status, headers: { 'content-type': 'application/json' }
    });

    if (u.startsWith('https://auto.test/__chain')) {
      state.chainCalls += 1;
      if (state.chainedRun) return state.chainedRun(u);
      return reply(200, { ok: true });
    }
    if (u.startsWith('https://oauth2.googleapis.com/token')) {
      state.oauthCalls += 1;
      return reply(200, { access_token: `ya29.${state.oauthCalls}` });
    }
    if (u.startsWith('https://fcm.googleapis.com/')) {
      state.fcmMessages.push(body.message);
      if (state.fcmGone) return reply(404, { error: { status: 'NOT_FOUND', message: 'unregistered' } });
      if (state.fcmFailStatus) return reply(state.fcmFailStatus, { error: { status: 'INTERNAL', message: 'boom' } });
      return reply(200, { name: 'projects/test-project/messages/1' });
    }
    if (state.unreachablePaths.has(u.replace(/\?.*$/, ''))) throw new TypeError('fetch failed');
    const pathname = new URL(u).pathname;
    if (state.busyPaths.has(pathname)) return reply(503, { message: 'busy' });

    if (u.startsWith(`${WEBETU}/configuration`)) return state.configStatus === 200
      ? reply(200, { urlApiOnou: ONOU, option1: true })
      : reply(state.configStatus, {});
    if (u.startsWith(`${WEBETU}/AnneeAcademiqueEncours`)) {
      return headers.authorization && state.validTokens.has(headers.authorization) ? reply(200, { id: 5 }) : reply(401, {});
    }
    if (u.startsWith(`${WEBETU}/`)) {
      if (!(headers.authorization && state.validTokens.has(headers.authorization))) return reply(401, {});
      if (pathname.endsWith('/planningSession/dia/9001/noteExamens') || pathname.includes('/planningSession/')) return reply(200, state.grades);
      if (pathname.includes('/controleContinue/')) return reply(200, state.cc);
      if (pathname.endsWith('/periode/bilans')) return reply(200, state.bilans);
      if (pathname.endsWith('/annuel/bilan')) return state.bilanAnnuel === null ? reply(200, []) : reply(200, [state.bilanAnnuel]);
      if (pathname.includes('/Examens/')) return reply(200, state.examSchedule);
      if (pathname.endsWith('/absences')) return reply(state.adminStatus, state.absences);
      if (pathname.endsWith('/exclusions')) return reply(200, state.exclusions);
      if (pathname.endsWith('/quitus')) return reply(200, state.quitus || {});
      if (pathname.endsWith('/demandesHebregement')) return reply(200, state.hebergements);
      if (pathname.includes('/demandeTransport/')) return reply(200, state.transport || {});
      return reply(404, {});
    }
    if (u.startsWith(ONOU)) {
      if (u.endsWith('/loginpwebetu')) return body && body.token ? reply(200, { token: `onou-${body.uuid}` }) : reply(401, {});
      if (u.includes('/meal-reservations/student')) {
        if (state.reservationStatus !== 200) return reply(state.reservationStatus, { message: 'nope' });
        return reply(200, state.reservations);
      }
      if (u.endsWith('/reservemeal')) {
        if (state.bookResponses) {
          const r = state.bookResponses.shift();
          if (r) return reply(r.status, { message: r.error || 'rejected' });
        }
        if (state.bookStatus !== 200) return reply(state.bookStatus, { message: state.bookError || 'rejected' });
        state.reservations.push(...(body?.details || []).map((d) => JSON.parse(d)));
        return reply(200, { ok: true });
      }
      return reply(404, {});
    }
    throw new Error(`Unmocked URL ${u}`);
  };
  return { fetchImpl, state };
}

export function makeCtx() {
  const waits = [];
  return {
    waitUntil(p) { waits.push(p); },
    waits,
    async settled() { await Promise.allSettled(this.waits); }
  };
}

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
