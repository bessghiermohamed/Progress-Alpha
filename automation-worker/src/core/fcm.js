/**
 * FCM HTTP v1 sender. Authenticates with a Firebase service-account key (RSA-256 JWT → OAuth2).
 * Nothing is sent when the service account is not configured (the rest keeps working).
 */
import { b64ToBytes, bytesToB64, bytesToHex, sha256Hex, utf8, randomId } from './crypto.js';

const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const TOKEN_TTL_MS = 50 * 60 * 1000; // Google issues 1h tokens; refresh a bit earlier
const memoryCache = { token: '', expiresAt: 0 };

export function parseServiceAccount(jsonStr) {
  if (!jsonStr || typeof jsonStr !== 'string') return null;
  let obj = null;
  try {
    obj = JSON.parse(jsonStr);
  } catch (_) {
    return null;
  }
  const clientEmail = String(obj.client_email || '').trim();
  const privateKeyPem = String(obj.private_key || '').trim();
  const projectId = String(obj.project_id || '').trim();
  if (!clientEmail || !privateKeyPem || !projectId) return null;
  return { clientEmail, privateKeyPem, projectId };
}

function b64url(bytes) {
  return bytesToB64(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function importPkcs8(pem) {
  const body = pem.replace(/-----BEGIN PRIVATE KEY-----/, '').replace(/-----END PRIVATE KEY-----/, '').replace(/\s+/g, '');
  return crypto.subtle.importKey('pkcs8', b64ToBytes(body), { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
}

export async function signJwt({ clientEmail, privateKeyPem }, nowSec, fetchImpl) {
  const header = { alg: 'RS256', typ: 'JWT' };
  const claims = {
    iss: clientEmail,
    scope: 'https://www.googleapis.com/auth/firebase.messaging',
    aud: TOKEN_URL,
    iat: nowSec,
    exp: nowSec + 3600
  };
  const signingInput = `${b64url(utf8(JSON.stringify(header)))}.${b64url(utf8(JSON.stringify(claims)))}`;
  const key = await importPkcs8(privateKeyPem);
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, utf8(signingInput));
  return `${signingInput}.${b64url(sig)}`;
}

/** OAuth2 access token for the service account, cached in D1 (durable) + memory (fast path). */
export async function getAccessToken(store, sa, { fetchImpl } = {}) {
  const now = Date.now();
  if (memoryCache.token && now < memoryCache.expiresAt) return memoryCache.token;
  const cached = await store.kvGet('fcm_oauth_token');
  if (cached && Number(cached.expiresAt) > now) {
    memoryCache.token = cached.value;
    memoryCache.expiresAt = Number(cached.expiresAt);
    return cached.value;
  }
  const assertion = await signJwt(sa, Math.floor(now / 1000));
  const body = new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion }).toString();
  let res;
  try {
    res = await (fetchImpl || fetch)(TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body
    });
  } catch (_) {
    throw new Error('OAuth token request failed');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.access_token) throw new Error(data.error_description || `OAuth HTTP ${res.status}`);
  memoryCache.token = data.access_token;
  memoryCache.expiresAt = now + TOKEN_TTL_MS;
  await store.kvSet('fcm_oauth_token', data.access_token, now + TOKEN_TTL_MS);
  return data.access_token;
}

export function invalidateAccessToken() {
  memoryCache.token = '';
  memoryCache.expiresAt = 0;
}

/** Test hook: forget the in-memory OAuth token. */
export function resetFcmCache() {
  invalidateAccessToken();
}

/**
 * Sends one FCM v1 message. Returns { ok, gone, error }.
 * `gone: true` means the device token is no longer registered → caller removes it.
 */
export async function sendFcm(store, serviceAccountJson, deviceToken, message, { fetchImpl } = {}) {
  const sa = parseServiceAccount(serviceAccountJson);
  if (!sa) return { ok: false, skipped: true, error: 'FCM not configured' };
  if (!deviceToken || typeof deviceToken !== 'string') return { ok: false, skipped: true, error: 'No device token' };
  let accessToken;
  try {
    accessToken = await getAccessToken(store, sa, { fetchImpl });
  } catch (err) {
    return { ok: false, error: err.message || 'OAuth failed' };
  }
  const url = `https://fcm.googleapis.com/v1/projects/${encodeURIComponent(sa.projectId)}/messages:send`;
  let res;
  try {
    res = await (fetchImpl || fetch)(url, {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ message })
    });
  } catch (_) {
    return { ok: false, error: 'FCM unreachable' };
  }
  const data = await res.json().catch(() => ({}));
  if (res.ok) return { ok: true };
  const errName = data.error && data.error.status ? String(data.error.status) : '';
  const errMsg = Array.isArray(data.error && data.error.details)
    ? String((data.error.details.find((d) => d.reason) || {}).reason || '')
    : '';
  // UNREGISTERED / NOT_FOUND / SENDER_ID_MISMATCH → device token is unusable for this project
  if (res.status === 404 || errName === 'NOT_FOUND' || /UNREGISTERED|SENDER_ID_MISMATCH/.test(errMsg)) {
    return { ok: false, gone: true, error: errMsg || errName || `HTTP ${res.status}` };
  }
  if (res.status === 401) { invalidateAccessToken(); await store.kvSet('fcm_oauth_token', '', 0); }
  return { ok: false, error: errMsg || (data.error && data.error.message) || `HTTP ${res.status}` };
}

/** Builds the FCM v1 message the Android plugin displays + deep-links with data.route (JSON string). */
export function buildMessage(push, lang) {
  return {
    token: '',
    notification: { title: push.title, body: push.body },
    data: {
      title: push.title,
      body: push.body || '',
      category: push.category || 'services',
      tone: push.tone || 'info',
      route: push.route ? JSON.stringify(push.route) : '',
      lang: lang || 'ar',
      source: 'cloud'
    },
    android: {
      priority: push.tone === 'danger' || push.force ? 'HIGH' : 'NORMAL',
      notification: {
        channel_id: push.category === 'meals' ? 'progress_meals_v1' : (push.category === 'grades' || push.category === 'study' ? 'progress_grades_v1' : (push.category === 'services' ? 'progress_alerts_v2' : 'progress_alerts_v2')),
        sound: 'default',
        notification_priority: push.tone === 'danger' || push.force ? 'PRIORITY_HIGH' : 'PRIORITY_DEFAULT'
      }
    },
    apns: { payload: { aps: { sound: 'default' } } }
  };
}

export { sha256Hex, randomId, bytesToHex };
