/**
 * D1 persistence: accounts table (+ tiny kv table for shared caches).
 * Row ↔ record mapping lives here so the scheduler only sees plain objects.
 */
import { createEmptyState } from './accounts.js';

const COLUMNS = `uuid, token_enc, token_hash, fcm_tokens, lang, wilaya, residence, dia_id, of_id, niv_id,
  meals_enabled, meals_json, notif_json, state_json, watch_enabled, app_version,
  next_meal_at, next_grades_at, backoff_until, auth_expired, auth_expired_at, auth_expired_notified,
  last_run_at, last_processed, last_error, logs_json, created_at, updated_at`;

export function createStore(db) {
  if (!db || typeof db.prepare !== 'function') throw new Error('D1 binding "DB" is missing');
  return {
    async getAccount(uuid) {
      return db.prepare(`SELECT ${COLUMNS} FROM accounts WHERE uuid = ?1`).bind(String(uuid)).first();
    },
    async getAccountByTokenHash(hash) {
      if (!hash) return null;
      return db.prepare(`SELECT ${COLUMNS} FROM accounts WHERE token_hash = ?1`).bind(String(hash)).first();
    },
    async getAccountsByFcmToken(token) {
      if (!token) return [];
      const res = await db.prepare(`SELECT uuid, fcm_tokens FROM accounts WHERE fcm_tokens LIKE ?1`)
        .bind(`%${String(token).replace(/[%_]/g, '\\$&')}%`)
        .all();
      return (res.results || []).filter((r) => {
        try { return JSON.parse(r.fcm_tokens || '[]').includes(token); } catch (_) { return false; }
      });
    },
    async listDue(now, tickStart, limit) {
      const res = await db.prepare(
        `SELECT ${COLUMNS} FROM accounts
         WHERE auth_expired = 0
           AND backoff_until <= ?1
           AND ((meals_enabled = 1 AND next_meal_at > 0 AND next_meal_at <= ?1)
                OR (watch_enabled = 1 AND next_grades_at > 0 AND next_grades_at <= ?1))
           AND COALESCE(last_processed, 0) < ?2
         ORDER BY MIN(next_meal_at, next_grades_at), uuid
         LIMIT ?3`
      ).bind(now, tickStart, limit).all();
      return res.results || [];
    },
    async countDue(now, tickStart) {
      const res = await db.prepare(
        `SELECT COUNT(*) AS n FROM accounts
         WHERE auth_expired = 0 AND backoff_until <= ?1
           AND ((meals_enabled = 1 AND next_meal_at > 0 AND next_meal_at <= ?1)
                OR (watch_enabled = 1 AND next_grades_at > 0 AND next_grades_at <= ?1))
           AND COALESCE(last_processed, 0) < ?2`
      ).bind(now, tickStart).first();
      return Number((res && res.n) || 0);
    },
    async upsert(row) {
      await db.prepare(
        `INSERT INTO accounts (${COLUMNS}) VALUES (
          ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16,
          ?17, ?18, ?19, ?20, ?21, ?22, ?23, ?24, ?25, ?26, ?27, ?28)
        ON CONFLICT(uuid) DO UPDATE SET
          token_enc = excluded.token_enc, token_hash = excluded.token_hash, fcm_tokens = excluded.fcm_tokens,
          lang = excluded.lang, wilaya = excluded.wilaya, residence = excluded.residence,
          dia_id = excluded.dia_id, of_id = excluded.of_id, niv_id = excluded.niv_id,
          meals_enabled = excluded.meals_enabled, meals_json = excluded.meals_json, notif_json = excluded.notif_json,
          state_json = excluded.state_json, watch_enabled = excluded.watch_enabled, app_version = excluded.app_version,
          next_meal_at = excluded.next_meal_at, next_grades_at = excluded.next_grades_at, backoff_until = excluded.backoff_until,
          auth_expired = excluded.auth_expired, auth_expired_at = excluded.auth_expired_at,
          auth_expired_notified = excluded.auth_expired_notified, last_run_at = excluded.last_run_at,
          last_processed = excluded.last_processed, last_error = excluded.last_error, logs_json = excluded.logs_json,
          updated_at = excluded.updated_at`
      ).bind(
        row.uuid, row.token_enc, row.token_hash, row.fcm_tokens, row.lang, row.wilaya, row.residence, row.dia_id, row.of_id, row.niv_id,
        row.meals_enabled, row.meals_json, row.notif_json, row.state_json, row.watch_enabled, row.app_version,
        row.next_meal_at, row.next_grades_at, row.backoff_until, row.auth_expired, row.auth_expired_at, row.auth_expired_notified,
        row.last_run_at, row.last_processed, row.last_error, row.logs_json, row.created_at, row.updated_at
      ).run();
    },
    async deleteAccount(uuid) {
      await db.prepare('DELETE FROM accounts WHERE uuid = ?1').bind(String(uuid)).run();
    },
    async detachFcmToken(token, keepUuid) {
      if (!token) return;
      const rows = await this.getAccountsByFcmToken(token);
      for (const r of rows) {
        if (r.uuid === keepUuid) continue;
        const tokens = JSON.parse(r.fcm_tokens || '[]').filter((t) => t !== token);
        await db.prepare('UPDATE accounts SET fcm_tokens = ?2, updated_at = ?3 WHERE uuid = ?1')
          .bind(r.uuid, JSON.stringify(tokens), Date.now()).run();
      }
    },
    async purgeExpired(beforeMs) {
      const res = await db.prepare('DELETE FROM accounts WHERE auth_expired = 1 AND auth_expired_at > 0 AND auth_expired_at < ?1')
        .bind(beforeMs).run();
      return Number((res && res.meta && res.meta.changes) || 0);
    },
    async countAccounts() {
      const res = await db.prepare('SELECT COUNT(*) AS n FROM accounts').first();
      return Number((res && res.n) || 0);
    },
    async kvGet(key) {
      return db.prepare('SELECT value, expires_at FROM kv WHERE k = ?1').bind(key).first();
    },
    async kvSet(key, value, expiresAt) {
      await db.prepare(
        `INSERT INTO kv (k, value, expires_at) VALUES (?1, ?2, ?3)
         ON CONFLICT(k) DO UPDATE SET value = excluded.value, expires_at = excluded.expires_at`
      ).bind(key, String(value), Number(expiresAt) || 0).run();
    }
  };
}

export function rowToRecord(row) {
  const parse = (s, fb) => {
    try { return JSON.parse(s); } catch (_) { return fb; }
  };
  return {
    uuid: row.uuid,
    tokenEnc: row.token_enc || '',
    tokenHash: row.token_hash || '',
    token: '',
    fcmTokens: parse(row.fcm_tokens, []),
    lang: row.lang || 'ar',
    wilaya: row.wilaya || '',
    residence: row.residence || '',
    diaId: row.dia_id || '',
    ofId: row.of_id || '',
    nivId: row.niv_id || '',
    meals: parse(row.meals_json, { enabled: false }),
    notif: parse(row.notif_json, { grades: true, meals: true, study: true, services: true }),
    state: { ...createEmptyState(), ...(parse(row.state_json, {}) || {}) },
    watchEnabled: row.watch_enabled === 1,
    appVersion: row.app_version || '',
    nextMealAt: row.next_meal_at || 0,
    nextGradesAt: row.next_grades_at || 0,
    backoffUntil: row.backoff_until || 0,
    authExpired: row.auth_expired === 1,
    authExpiredAt: row.auth_expired_at || 0,
    authExpiredNotified: row.auth_expired_notified === 1,
    lastRunAt: row.last_run_at || 0,
    lastProcessed: row.last_processed || 0,
    lastError: row.last_error || '',
    logs: parse(row.logs_json, []),
    createdAt: row.created_at || 0,
    updatedAt: row.updated_at || 0
  };
}

export function recordToRow(rec) {
  return {
    uuid: rec.uuid,
    token_enc: rec.tokenEnc || '',
    token_hash: rec.tokenHash || '',
    fcm_tokens: JSON.stringify(Array.isArray(rec.fcmTokens) ? rec.fcmTokens.slice(0, 3) : []),
    lang: rec.lang || 'ar',
    wilaya: rec.wilaya || '',
    residence: rec.residence || '',
    dia_id: rec.diaId || '',
    of_id: rec.ofId || '',
    niv_id: rec.nivId || '',
    meals_enabled: rec.meals && rec.meals.enabled ? 1 : 0,
    meals_json: JSON.stringify({ ...(rec.meals || {}), enabled: Boolean(rec.meals && rec.meals.enabled) }),
    notif_json: JSON.stringify(rec.notif || {}),
    state_json: JSON.stringify(rec.state || {}),
    watch_enabled: rec.watchEnabled ? 1 : 0,
    app_version: rec.appVersion || '',
    next_meal_at: rec.nextMealAt || 0,
    next_grades_at: rec.nextGradesAt || 0,
    backoff_until: rec.backoffUntil || 0,
    auth_expired: rec.authExpired ? 1 : 0,
    auth_expired_at: rec.authExpiredAt || 0,
    auth_expired_notified: rec.authExpiredNotified ? 1 : 0,
    last_run_at: rec.lastRunAt || 0,
    last_processed: rec.lastProcessed || 0,
    last_error: String(rec.lastError || '').slice(0, 200),
    logs_json: JSON.stringify(Array.isArray(rec.logs) ? rec.logs.slice(-40) : []),
    created_at: rec.createdAt || Date.now(),
    updated_at: rec.updatedAt || Date.now()
  };
}
