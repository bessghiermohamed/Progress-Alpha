/**
 * Minimal signed HTTP client for the official PROGRES (api-webetu.mesrs.dz) and ONOU APIs.
 * Mirrors the request signing used by the app (www/js/api.js) and the native worker.
 */
import { hmacSha256Hex, randomId } from './crypto.js';

export const WEBETU_BASE = 'https://api-webetu.mesrs.dz';
export const WEBETU_INFOS = `${WEBETU_BASE}/api/infos`;
export const DEFAULT_ONOU_BASE = 'https://gs-api.onou.dz/api';
const HMAC_SECRET = 'pUzHUW2WX54uCzhO8JC2eQ6g1Ol21upw';
const REQUEST_TIMEOUT_MS = 15000;
const TRUSTED_SUFFIXES = ['.mesrs.dz', '.onou.dz'];

export class UpstreamError extends Error {
  constructor(message, { status = 0, code = '' } = {}) {
    super(message);
    this.name = 'UpstreamError';
    this.status = status;
    this.code = code;
  }
}
export class AuthExpiredError extends UpstreamError {}
export class ServerBusyError extends UpstreamError {}

export function isTrustedUrl(urlStr) {
  try {
    const u = new URL(String(urlStr || ''));
    if (u.protocol !== 'https:') return false;
    if (u.username || u.password) return false;
    if (u.port && u.port !== '443') return false;
    const host = u.hostname.toLowerCase();
    if (!host) return false;
    return TRUSTED_SUFFIXES.some((s) => host === s.slice(1) || host.endsWith(s));
  } catch (_) {
    return false;
  }
}

export function isPressureStatus(status) {
  return status === 429 || status === 502 || status === 503 || status === 504;
}

export async function buildSignedHeaders(bodyStr, authHeader, sign = true) {
  const ts = Math.floor(Date.now() / 1000).toString();
  const nonce = randomId(16).match(/.{8}/g).join('-');
  const sig = await hmacSha256Hex(HMAC_SECRET, `${ts}|${nonce}|${bodyStr}`);
  const headers = {
    'Content-Type': 'application/json',
    Accept: 'application/json, text/plain, */*',
    'User-Agent': 'okhttp/4.12.0',
    'X-Timestamp': ts,
    'X-Nonce': nonce,
    'X-Signature': sig
  };
  if (!sign) {
    delete headers['X-Timestamp'];
    delete headers['X-Nonce'];
    delete headers['X-Signature'];
  }
  if (authHeader) headers.authorization = authHeader;
  return headers;
}

function parseMaybe(text) {
  const t = String(text || '').trim();
  if (!t) return null;
  try {
    return JSON.parse(t);
  } catch (_) {
    return t;
  }
}

/**
 * Low-level request. Returns { status, text, json }.
 * @param fetchImpl injectable for tests (defaults to global fetch)
 */
export async function rawRequest(method, urlStr, { headers, bodyStr = '', timeoutMs = REQUEST_TIMEOUT_MS, fetchImpl } = {}) {
  if (!isTrustedUrl(urlStr)) throw new UpstreamError('Untrusted upstream host', { code: 'UNTRUSTED_HOST' });
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await (fetchImpl || fetch)(urlStr, {
      method,
      headers,
      body: method === 'GET' || method === 'HEAD' ? undefined : bodyStr,
      redirect: 'manual',
      signal: controller.signal
    });
    const text = await res.text();
    return { status: res.status, text, json: parseMaybe(text) };
  } catch (err) {
    const aborted = err && (err.name === 'AbortError' || err.name === 'TimeoutError');
    throw new UpstreamError(aborted ? 'Upstream timed out' : 'Upstream unreachable', {
      code: aborted ? 'UPSTREAM_TIMEOUT' : 'UPSTREAM_UNREACHABLE'
    });
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Signed API request with auth/pressure handling.
 * - 401/403 → AuthExpiredError
 * - 429/502/503/504 → ServerBusyError (caller sets backoff)
 * - other non-2xx → UpstreamError with status
 * Returns parsed JSON (or null for empty bodies).
 */
export async function apiRequest(method, urlStr, { params = null, payload = null, authHeader = null, sign = true, fetchImpl } = {}) {
  let url = urlStr;
  if (params && typeof params === 'object') {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== null && v !== undefined && v !== '') qs.append(k, String(v));
    });
    const q = qs.toString();
    if (q) url += (url.includes('?') ? '&' : '?') + q;
  }
  const bodyStr = payload !== null && payload !== undefined ? JSON.stringify(payload) : '';
  const headers = await buildSignedHeaders(bodyStr, authHeader, sign);
  const res = await rawRequest(method, url, { headers, bodyStr, fetchImpl });
  if (res.status === 401 || res.status === 403) {
    throw new AuthExpiredError('Session expired or rejected', { status: res.status, code: 'AUTH_EXPIRED' });
  }
  if (isPressureStatus(res.status)) {
    throw new ServerBusyError('Upstream server busy', { status: res.status, code: 'SERVER_BUSY' });
  }
  if (res.status < 200 || res.status >= 300) {
    const detail = res.json && typeof res.json === 'object'
      ? String(res.json.message || res.json.error || res.json.msg || res.json.detail || '').trim()
      : '';
    throw new UpstreamError(detail || `Upstream HTTP ${res.status}`, { status: res.status, code: `HTTP_${res.status}` });
  }
  return res.json;
}

function safeJson(v) {
  return v && typeof v === 'object' ? v : null;
}

function firstNonEmpty(obj, keys) {
  if (!obj || typeof obj !== 'object') return '';
  for (const k of keys) {
    const v = obj[k];
    if (v !== null && v !== undefined) {
      const s = String(v).trim();
      if (s && s.toLowerCase() !== 'null') return s;
    }
  }
  return '';
}

/** GET /api/infos/configuration (public) — gives live ONOU / transport base URLs. */
export async function fetchPublicConfig({ fetchImpl } = {}) {
  const url = `${WEBETU_INFOS}/configuration`;
  const headers = await buildSignedHeaders('', null, true);
  const res = await rawRequest('GET', url, { headers, fetchImpl, timeoutMs: 8000 });
  if (res.status < 200 || res.status >= 300 || !res.json || typeof res.json !== 'object') {
    throw new UpstreamError(`Configuration HTTP ${res.status}`, { status: res.status });
  }
  const cfg = res.json;
  const onou = cfg.urlApiOnou && isTrustedUrl(cfg.urlApiOnou) ? cfg.urlApiOnou.replace(/\/+$/, '') : DEFAULT_ONOU_BASE;
  return { onouBase: onou.endsWith('/api') ? onou : `${onou}/api` };
}

/** Cheap authenticated endpoint used to prove a PROGRES token is alive. */
export async function verifyProgresToken(token, { fetchImpl } = {}) {
  try {
    await apiRequest('GET', `${WEBETU_INFOS}/AnneeAcademiqueEncours`, { authHeader: token, fetchImpl });
    return true;
  } catch (err) {
    if (err instanceof AuthExpiredError) return false;
    throw err;
  }
}

export function extractReservationsList(resp) {
  if (!resp) return [];
  if (Array.isArray(resp)) return resp;
  if (Array.isArray(resp.data)) return resp.data;
  if (resp.data && Array.isArray(resp.data.reservations)) return resp.data.reservations;
  if (Array.isArray(resp.reservations)) return resp.reservations;
  return [];
}

export function extractMealId(r) {
  if (!r || typeof r !== 'object') return 0;
  const direct = Number(r.menu_type ?? r.mealId ?? r.type_repas ?? 0);
  if (direct >= 1 && direct <= 3) return direct;
  const lbl = `${r.mealtype_fr || ''} ${r.mealtype_ar || ''} ${r.mealLabel || ''}`.toLowerCase();
  if (lbl.includes('petit') || lbl.includes('فطور')) return 1;
  if (lbl.includes('déjeuner') || lbl.includes('dejeuner') || lbl.includes('غداء')) return 2;
  if (lbl.includes('dîner') || lbl.includes('diner') || lbl.includes('عشاء')) return 3;
  return 0;
}

function onouParams(uuid, wilaya, residence, progresToken) {
  const p = { uuid, token: progresToken };
  if (wilaya !== null && wilaya !== undefined && wilaya !== '') p.wilaya = wilaya;
  if (residence !== null && residence !== undefined && residence !== '') p.residence = residence;
  return p;
}

function onouPayload(uuid, wilaya, residence, progresToken) {
  return {
    uuid,
    wilaya: wilaya !== null && wilaya !== undefined && wilaya !== '' ? wilaya : null,
    residence: residence !== null && residence !== undefined && residence !== '' ? residence : null,
    token: progresToken
  };
}

export async function loginOnou(onouBase, ctx, { fetchImpl } = {}) {
  const resp = await apiRequest('POST', `${onouBase}/loginpwebetu`, {
    payload: onouPayload(ctx.uuid, ctx.wilaya, ctx.residence, ctx.token),
    fetchImpl
  });
  const tok = resp && (resp.token || (resp.data && resp.data.token));
  if (!tok) throw new UpstreamError('ONOU login returned no token', { code: 'ONOU_NO_TOKEN' });
  return String(tok);
}

/** Returns array of live reservations, or null when ONOU is unreachable/busy (caller backs off). */
export async function fetchReservations(onouBase, ctx, onouToken, { fetchImpl } = {}) {
  const params = onouParams(ctx.uuid, ctx.wilaya, ctx.residence, ctx.token);
  let lastErr = null;
  for (const tok of [ctx.token, onouToken]) {
    if (!tok) continue;
    try {
      const resp = await apiRequest('GET', `${onouBase}/meal-reservations/student`, {
        params,
        authHeader: `Bearer ${tok}`,
        fetchImpl
      });
      return extractReservationsList(resp);
    } catch (err) {
      if (err instanceof AuthExpiredError) throw err;
      if (err instanceof ServerBusyError) throw err;
      lastErr = err;
    }
  }
  if (lastErr) throw lastErr;
  return [];
}

function parseNumOrString(v) {
  const s = String(v ?? '').trim();
  if (!s) return null;
  return /^-?\d+$/.test(s) ? Number(s) : s;
}

/** Book one meal. Returns { ok, status, reason }. Throws AuthExpiredError/ServerBusyError for the caller. */
export async function reserveMeal(onouBase, ctx, onouToken, { date, mealId, depotId }, lang, { fetchImpl } = {}) {
  const detail = JSON.stringify({ date_reserve: date, menu_type: Number(mealId), idDepot: parseNumOrString(depotId) });
  try {
    await apiRequest('POST', `${onouBase}/reservemeal`, {
      payload: { ...onouPayload(ctx.uuid, ctx.wilaya, ctx.residence, ctx.token), details: [detail] },
      authHeader: `Bearer ${onouToken}`,
      fetchImpl
    });
    return { ok: true, status: 200, reason: '' };
  } catch (err) {
    if (err instanceof AuthExpiredError || err instanceof ServerBusyError) throw err;
    let reason = err.message || 'ONOU rejected booking';
    return { ok: false, status: err.status || 0, reason };
  }
}

export { firstNonEmpty, safeJson, parseNumOrString };
