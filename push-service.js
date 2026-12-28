'use strict';

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const express = require('express');
const webpush = require('web-push');

const MAX_SUBSCRIPTIONS = 500;
const RATE_LIMIT_WINDOW_MS = 60 * 1000;
const RATE_LIMIT_MAX_SENDS = 20;
const FIREBASE_CERTS_URL = 'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';
const ALLOWED_CATEGORIES = new Set(['grades', 'meals', 'study', 'services']);
const ALLOWED_TONES = new Set(['ok', 'info', 'warn', 'danger']);
const ALLOWED_TABS = new Set(['home', 'study', 'meals', 'transport', 'cards']);

const TRUSTED_PUSH_HOSTS = [
  'fcm.googleapis.com',
  'android.googleapis.com',
  'updates.push.services.mozilla.com',
  'push.services.mozilla.com',
  'web.push.apple.com',
  'notify.windows.com'
];

const TRUSTED_PUSH_SUFFIXES = [
  '.push.services.mozilla.com',
  '.notify.windows.com',
  '.push.apple.com'
];

const BASE64URL_RE = /^[A-Za-z0-9\-_]+={0,2}$/;

function isTrustedPushEndpoint(urlStr) {
  if (typeof urlStr !== 'string' || urlStr.length < 16 || urlStr.length > 1024) return false;
  try {
    const parsed = new URL(urlStr);
    if (parsed.protocol !== 'https:') return false;
    if (parsed.username || parsed.password) return false;
    if (parsed.port && parsed.port !== '443') return false;
    const host = parsed.hostname.toLowerCase();
    if (!host || host === 'localhost' || /^[0-9.]+$/.test(host) || host.includes(':')) return false;
    if (TRUSTED_PUSH_HOSTS.includes(host)) return true;
    return TRUSTED_PUSH_SUFFIXES.some((suffix) => host.endsWith(suffix));
  } catch (_) {
    return false;
  }
}

function validateSubscription(sub) {
  if (!sub || typeof sub !== 'object') return null;
  const endpoint = typeof sub.endpoint === 'string' ? sub.endpoint.trim() : '';
  if (!isTrustedPushEndpoint(endpoint)) return null;
  const keys = sub.keys;
  if (!keys || typeof keys !== 'object') return null;
  const p256dh = typeof keys.p256dh === 'string' ? keys.p256dh.trim() : '';
  const auth = typeof keys.auth === 'string' ? keys.auth.trim() : '';
  if (p256dh.length < 60 || p256dh.length > 140 || !BASE64URL_RE.test(p256dh)) return null;
  if (auth.length < 16 || auth.length > 48 || !BASE64URL_RE.test(auth)) return null;
  return {
    endpoint,
    keys: { p256dh, auth }
  };
}

function normalizePrefs(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  return {
    grades: src.grades !== false,
    meals: src.meals !== false,
    study: src.study !== false,
    services: src.services !== false
  };
}

function sanitizeText(val, maxLen) {
  if (typeof val !== 'string') return '';
  return val.replace(/[\u0000-\u001F\u007F]/g, ' ').trim().slice(0, maxLen);
}

function sanitizeRoute(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const tab = typeof raw.tab === 'string' ? raw.tab.trim() : '';
  if (!ALLOWED_TABS.has(tab)) return null;
  const out = { tab };
  if (raw.mealMode === 'auto' || raw.mealMode === 'manual') out.mealMode = raw.mealMode;
  if (typeof raw.studySub === 'string' && ['grades', 'bilan', 'timetable', 'status'].includes(raw.studySub)) {
    out.studySub = raw.studySub;
  }
  if (raw.gradeKind === 'exams' || raw.gradeKind === 'cc') out.gradeKind = raw.gradeKind;
  if (raw.ttMode === 'classes' || raw.ttMode === 'exams') out.ttMode = raw.ttMode;
  return out;
}

function hashEndpoint(endpoint) {
  return crypto.createHash('sha256').update(String(endpoint)).digest('hex');
}

function isSameOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return true;
  try {
    const originHost = new URL(origin).host.toLowerCase();
    const fwdHost = String(req.headers['x-forwarded-host'] || '').split(',')[0].trim().toLowerCase();
    const reqHost = String(req.headers.host || '').trim().toLowerCase();
    return Boolean(originHost && (originHost === fwdHost || originHost === reqHost));
  } catch (_) {
    return false;
  }
}

function timingSafeSecretEqual(provided, expected) {
  if (typeof provided !== 'string' || typeof expected !== 'string' || !provided || !expected) {
    return false;
  }
  const hA = crypto.createHash('sha256').update(provided).digest();
  const hB = crypto.createHash('sha256').update(expected).digest();
  return crypto.timingSafeEqual(hA, hB);
}

function loadFirebaseConfig() {
  try {
    const cfgPath = path.join(__dirname, 'firebase-applet-config.json');
    const raw = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
    if (raw && typeof raw.projectId === 'string' && typeof raw.firestoreDatabaseId === 'string') {
      return {
        projectId: raw.projectId.trim(),
        firestoreDatabaseId: raw.firestoreDatabaseId.trim()
      };
    }
    return null;
  } catch (_) {
    return null;
  }
}

function getWebhookSecret() {
  return String(process.env.PUSH_WEBHOOK_SECRET || '').trim();
}

function decodeBase64UrlJson(seg) {
  const pad = '='.repeat((4 - (seg.length % 4)) % 4);
  const b64 = (seg + pad).replace(/-/g, '+').replace(/_/g, '/');
  return JSON.parse(Buffer.from(b64, 'base64').toString('utf8'));
}

let cachedCerts = { certs: null, expiresAt: 0 };

async function getFirebasePublicCerts() {
  const now = Date.now();
  if (cachedCerts.certs && now < cachedCerts.expiresAt) {
    return cachedCerts.certs;
  }
  const res = await fetch(FIREBASE_CERTS_URL);
  if (!res.ok) throw new Error('Unable to fetch Firebase public certificates');
  const certs = await res.json();
  const cc = String(res.headers.get('cache-control') || '');
  const maxAgeMatch = cc.match(/max-age=(\d+)/i);
  const maxAgeMs = maxAgeMatch ? Math.max(60, Number(maxAgeMatch[1])) * 1000 : 3600 * 1000;
  cachedCerts = { certs, expiresAt: now + maxAgeMs };
  return certs;
}

async function verifyFirebaseIdToken(token, { projectId, certsOverride = null, nowSec = null } = {}) {
  if (!projectId || typeof token !== 'string') throw new Error('Missing token or project');
  const parts = token.trim().split('.');
  if (parts.length !== 3) throw new Error('Malformed token');
  const [headerSeg, payloadSeg, sigSeg] = parts;
  let header;
  let payload;
  try {
    header = decodeBase64UrlJson(headerSeg);
    payload = decodeBase64UrlJson(payloadSeg);
  } catch (_) {
    throw new Error('Invalid token encoding');
  }
  if (!header || header.alg !== 'RS256' || typeof header.kid !== 'string') {
    throw new Error('Invalid token header');
  }
  const certs = certsOverride || await getFirebasePublicCerts();
  const certPem = certs && certs[header.kid];
  if (!certPem || typeof certPem !== 'string') {
    throw new Error('Unknown signing key');
  }
  const verifier = crypto.createVerify('RSA-SHA256');
  verifier.update(`${headerSeg}.${payloadSeg}`);
  verifier.end();
  const sigBuf = Buffer.from(sigSeg.replace(/-/g, '+').replace(/_/g, '/'), 'base64');
  if (!verifier.verify(certPem, sigBuf)) {
    throw new Error('Invalid token signature');
  }
  const now = nowSec !== null ? nowSec : Math.floor(Date.now() / 1000);
  const expectedIss = `https://securetoken.google.com/${projectId}`;
  if (payload.aud !== projectId) throw new Error('Invalid audience');
  if (payload.iss !== expectedIss) throw new Error('Invalid issuer');
  if (typeof payload.exp !== 'number' || payload.exp <= now) throw new Error('Token expired');
  if (typeof payload.iat !== 'number' || payload.iat > now + 300) throw new Error('Invalid issued-at');
  if (typeof payload.sub !== 'string' || !/^[a-zA-Z0-9_\-]{1,128}$/.test(payload.sub)) {
    throw new Error('Invalid subject');
  }
  if (payload.email_verified !== true) throw new Error('Email not verified');
  return {
    uid: payload.sub,
    email: typeof payload.email === 'string' ? payload.email : '',
    emailVerified: true
  };
}

function parseFirestoreSubscriptionDoc(doc) {
  if (!doc || typeof doc !== 'object' || !doc.fields || typeof doc.fields !== 'object') return null;
  const f = doc.fields;
  const strVal = (k) => (f[k] && typeof f[k].stringValue === 'string' ? f[k].stringValue.trim() : '');
  const boolVal = (k) => (f[k] && typeof f[k].booleanValue === 'boolean' ? f[k].booleanValue : true);
  const cleanSub = validateSubscription({
    endpoint: strVal('endpoint'),
    keys: {
      p256dh: strVal('p256dh'),
      auth: strVal('auth')
    }
  });
  if (!cleanSub) return null;
  const langRaw = strVal('lang').toLowerCase();
  return {
    docName: typeof doc.name === 'string' ? doc.name : '',
    ownerId: strVal('ownerId'),
    subscription: cleanSub,
    lang: ['ar', 'fr', 'en'].includes(langRaw) ? langRaw : 'ar',
    prefs: normalizePrefs({
      grades: boolVal('notifGrades'),
      meals: boolVal('notifMeals'),
      study: boolVal('notifStudy'),
      services: boolVal('notifServices')
    })
  };
}

async function fetchUserSubscriptionsFromFirestore(uid, idToken, fbCfg) {
  if (!fbCfg || !fbCfg.projectId || !fbCfg.firestoreDatabaseId) {
    throw new Error('Firebase is not configured');
  }
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(fbCfg.projectId)}/databases/${encodeURIComponent(fbCfg.firestoreDatabaseId)}/documents/users/${encodeURIComponent(uid)}:runQuery`;
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`
    },
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId: 'pushSubscriptions' }],
        where: {
          fieldFilter: {
            field: { fieldPath: 'ownerId' },
            op: 'EQUAL',
            value: { stringValue: uid }
          }
        },
        limit: 50
      }
    })
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    const err = new Error('Firestore query failed');
    err.statusCode = res.status;
    err.detail = errText.slice(0, 200);
    throw err;
  }
  const rows = await res.json();
  if (!Array.isArray(rows)) return [];
  const out = [];
  for (const row of rows) {
    if (row && row.document) {
      const parsed = parseFirestoreSubscriptionDoc(row.document);
      if (parsed && parsed.ownerId === uid) out.push(parsed);
    }
  }
  return out;
}

async function deleteFirestoreSubscription(docName, idToken) {
  if (!docName || typeof docName !== 'string' || !docName.startsWith('projects/')) return false;
  try {
    const url = `https://firestore.googleapis.com/v1/${docName}`;
    const res = await fetch(url, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${idToken}` }
    });
    return res.ok;
  } catch (_) {
    return false;
  }
}

function extractBearerToken(req) {
  const auth = String(req.headers.authorization || '');
  const match = auth.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : '';
}

function resolveVapidConfig() {
  const envPub = String(process.env.VAPID_PUBLIC_KEY || '').trim();
  const envPriv = String(process.env.VAPID_PRIVATE_KEY || '').trim();
  const envSubj = String(process.env.VAPID_SUBJECT || '').trim();
  if (envPub && envPriv) {
    return {
      publicKey: envPub,
      privateKey: envPriv,
      subject: envSubj || 'mailto:alerts@progress-group.local',
      ephemeral: false
    };
  }
  const generated = webpush.generateVAPIDKeys();
  return {
    publicKey: generated.publicKey,
    privateKey: generated.privateKey,
    subject: envSubj || 'mailto:alerts@progress-group.local',
    ephemeral: true
  };
}

function createPushRouter() {
  const router = express.Router();
  const vapid = resolveVapidConfig();
  const fbCfg = loadFirebaseConfig();
  webpush.setVapidDetails(vapid.subject, vapid.publicKey, vapid.privateKey);

  // In-memory store keyed by SHA-256 hash of subscription endpoint
  const subscriptions = new Map();
  const rateBuckets = new Map();

  function isRateLimited(subId) {
    const now = Date.now();
    const entry = rateBuckets.get(subId);
    if (!entry || now - entry.windowStart >= RATE_LIMIT_WINDOW_MS) {
      rateBuckets.set(subId, { windowStart: now, count: 1 });
      return false;
    }
    if (entry.count >= RATE_LIMIT_MAX_SENDS) return true;
    entry.count += 1;
    return false;
  }

  function evictOldestIfNeeded() {
    if (subscriptions.size < MAX_SUBSCRIPTIONS) return;
    let oldestKey = null;
    let oldestTime = Infinity;
    for (const [k, v] of subscriptions.entries()) {
      if (v.updatedAt < oldestTime) {
        oldestTime = v.updatedAt;
        oldestKey = k;
      }
    }
    if (oldestKey) subscriptions.delete(oldestKey);
  }

  async function deliverNotification(subId, record, payloadObj) {
    const payload = JSON.stringify(payloadObj);
    try {
      await webpush.sendNotification(record.subscription, payload, {
        TTL: 60 * 60 * 6,
        urgency: payloadObj.tone === 'danger' ? 'high' : 'normal'
      });
      return { ok: true, delivered: true };
    } catch (err) {
      const code = Number((err && err.statusCode) || 0);
      if (code === 404 || code === 410) {
        subscriptions.delete(subId);
        return { ok: false, gone: true, statusCode: code, error: 'Subscription expired' };
      }
      return {
        ok: false,
        gone: false,
        statusCode: code || 502,
        error: 'Push delivery failed'
      };
    }
  }

  // Same-origin check for browser-originated push routes.
  // /external is authenticated strictly via server-side PUSH_WEBHOOK_SECRET header.
  router.use((req, res, next) => {
    if (req.path === '/external') return next();
    if (req.method !== 'GET' && !isSameOrigin(req)) {
      return res.status(403).json({ error: 'Cross-origin request rejected' });
    }
    return next();
  });

  router.get('/public-key', (_req, res) => {
    res.set('Cache-Control', 'no-store');
    res.json({
      enabled: true,
      publicKey: vapid.publicKey,
      ephemeralKeys: vapid.ephemeral
    });
  });

  router.get('/config-status', (_req, res) => {
    res.set('Cache-Control', 'no-store');
    res.json({
      ok: true,
      persistentVapid: !vapid.ephemeral,
      firebaseConfigured: Boolean(fbCfg),
      externalWebhookConfigured: Boolean(getWebhookSecret())
    });
  });

  router.post('/subscribe', async (req, res) => {
    const cleanSub = validateSubscription(req.body && req.body.subscription);
    if (!cleanSub) {
      return res.status(400).json({ error: 'Invalid push subscription' });
    }
    const subId = hashEndpoint(cleanSub.endpoint);
    if (!subscriptions.has(subId)) evictOldestIfNeeded();
    const prefs = normalizePrefs(req.body && req.body.prefs);
    const langRaw = String((req.body && req.body.lang) || 'ar').toLowerCase();
    const lang = ['ar', 'fr', 'en'].includes(langRaw) ? langRaw : 'ar';

    let ownerId = null;
    const bearer = extractBearerToken(req);
    if (bearer && fbCfg) {
      try {
        const claims = await verifyFirebaseIdToken(bearer, { projectId: fbCfg.projectId });
        ownerId = claims.uid;
      } catch (_) {
        ownerId = null;
      }
    }
    const prev = subscriptions.get(subId);
    subscriptions.set(subId, {
      subscription: cleanSub,
      prefs,
      lang,
      ownerId: ownerId || (prev && prev.ownerId) || null,
      updatedAt: Date.now()
    });
    return res.json({ ok: true, subscribed: true, prefs, linkedToAccount: Boolean(ownerId || (prev && prev.ownerId)) });
  });

  router.post('/preferences', (req, res) => {
    const endpoint = typeof (req.body && req.body.endpoint) === 'string' ? req.body.endpoint.trim() : '';
    if (!isTrustedPushEndpoint(endpoint)) {
      return res.status(400).json({ error: 'Invalid endpoint' });
    }
    const subId = hashEndpoint(endpoint);
    const record = subscriptions.get(subId);
    if (!record) {
      return res.status(404).json({ error: 'Subscription not found' });
    }
    record.prefs = normalizePrefs(req.body && req.body.prefs);
    record.updatedAt = Date.now();
    return res.json({ ok: true, prefs: record.prefs });
  });

  router.post('/unsubscribe', (req, res) => {
    const endpoint = typeof (req.body && req.body.endpoint) === 'string' ? req.body.endpoint.trim() : '';
    if (!endpoint) {
      return res.status(400).json({ error: 'Missing endpoint' });
    }
    const subId = hashEndpoint(endpoint);
    const removed = subscriptions.delete(subId);
    rateBuckets.delete(subId);
    return res.json({ ok: true, removed });
  });

  router.post('/send', async (req, res) => {
    const endpoint = typeof (req.body && req.body.endpoint) === 'string' ? req.body.endpoint.trim() : '';
    if (!isTrustedPushEndpoint(endpoint)) {
      return res.status(400).json({ error: 'Invalid endpoint' });
    }
    const subId = hashEndpoint(endpoint);
    const record = subscriptions.get(subId);
    if (!record) {
      return res.status(404).json({ error: 'Subscription not found' });
    }
    if (isRateLimited(subId)) {
      return res.status(429).json({ error: 'Rate limit exceeded' });
    }

    const catRaw = String((req.body && req.body.category) || 'services');
    const category = ALLOWED_CATEGORIES.has(catRaw) ? catRaw : 'services';
    const force = Boolean(req.body && req.body.force);
    if (!force && record.prefs[category] === false) {
      return res.json({ ok: true, skipped: true, reason: 'category_muted' });
    }

    const title = sanitizeText(req.body && req.body.title, 120);
    const body = sanitizeText(req.body && req.body.body, 280);
    if (!title) {
      return res.status(400).json({ error: 'Notification title required' });
    }
    const toneRaw = String((req.body && req.body.tone) || 'info');
    const tone = ALLOWED_TONES.has(toneRaw) ? toneRaw : 'info';
    const route = sanitizeRoute(req.body && req.body.route);

    const payload = {
      title,
      body,
      category,
      tone,
      route,
      lang: record.lang,
      tag: `progress-${category}-${Date.now()}`,
      ts: Date.now()
    };

    const result = await deliverNotification(subId, record, payload);
    if (!result.ok) {
      return res.status(result.gone ? 410 : result.statusCode).json(result);
    }
    return res.json(result);
  });

  router.post('/test', async (req, res) => {
    const endpoint = typeof (req.body && req.body.endpoint) === 'string' ? req.body.endpoint.trim() : '';
    if (!isTrustedPushEndpoint(endpoint)) {
      return res.status(400).json({ error: 'Invalid endpoint' });
    }
    const subId = hashEndpoint(endpoint);
    const record = subscriptions.get(subId);
    if (!record) {
      return res.status(404).json({ error: 'Subscription not found' });
    }
    if (isRateLimited(subId)) {
      return res.status(429).json({ error: 'Rate limit exceeded' });
    }

    const copyByLang = {
      ar: {
        title: 'إشعار Push تجريبي — Progress group 1',
        body: 'الإشعارات الفورية مفعّلة بنجاح وستصلك تنبيهات الحجز والنقاط حتى خارج التطبيق.'
      },
      fr: {
        title: 'Notification Push test — Progress group 1',
        body: 'Les notifications push sont actives : réservations et notes arriveront en temps réel.'
      },
      en: {
        title: 'Test Push Notification — Progress group 1',
        body: 'Push notifications are active — booking and grade alerts will arrive directly on your device.'
      }
    };
    const lang = record.lang in copyByLang ? record.lang : 'ar';
    const copy = copyByLang[lang];

    const payload = {
      title: copy.title,
      body: copy.body,
      category: 'services',
      tone: 'ok',
      route: { tab: 'home' },
      lang,
      tag: 'progress-push-test',
      ts: Date.now()
    };

    const result = await deliverNotification(subId, record, payload);
    if (!result.ok) {
      return res.status(result.gone ? 410 : result.statusCode).json(result);
    }
    return res.json(result);
  });

  // Deliver a push notification to ALL devices synced under the caller's Firebase account
  router.post('/send-account', async (req, res) => {
    if (!fbCfg) {
      return res.status(503).json({ error: 'Firebase is not configured' });
    }
    const idToken = extractBearerToken(req);
    if (!idToken) {
      return res.status(401).json({ error: 'Firebase authentication required' });
    }
    let claims;
    try {
      claims = await verifyFirebaseIdToken(idToken, { projectId: fbCfg.projectId });
    } catch (_) {
      return res.status(401).json({ error: 'Invalid or expired authentication token' });
    }
    if (isRateLimited(`acct:${claims.uid}`)) {
      return res.status(429).json({ error: 'Rate limit exceeded' });
    }

    const title = sanitizeText(req.body && req.body.title, 120);
    const body = sanitizeText(req.body && req.body.body, 280);
    if (!title) {
      return res.status(400).json({ error: 'Notification title required' });
    }
    const catRaw = String((req.body && req.body.category) || 'services');
    const category = ALLOWED_CATEGORIES.has(catRaw) ? catRaw : 'services';
    const toneRaw = String((req.body && req.body.tone) || 'info');
    const tone = ALLOWED_TONES.has(toneRaw) ? toneRaw : 'info';
    const route = sanitizeRoute(req.body && req.body.route);
    const force = Boolean(req.body && req.body.force);

    let cloudDocs = [];
    try {
      cloudDocs = await fetchUserSubscriptionsFromFirestore(claims.uid, idToken, fbCfg);
    } catch (err) {
      if (err && (err.statusCode === 401 || err.statusCode === 403)) {
        return res.status(403).json({ error: 'Firestore denied access to push subscriptions' });
      }
      cloudDocs = [];
    }

    // Merge Firestore subscriptions with any in-memory subscriptions owned by this user
    const targetMap = new Map();
    for (const d of cloudDocs) {
      const id = hashEndpoint(d.subscription.endpoint);
      targetMap.set(id, d);
      if (!subscriptions.has(id)) evictOldestIfNeeded();
      subscriptions.set(id, {
        subscription: d.subscription,
        prefs: d.prefs,
        lang: d.lang,
        ownerId: claims.uid,
        updatedAt: Date.now()
      });
    }
    for (const [id, rec] of subscriptions.entries()) {
      if (rec.ownerId === claims.uid && !targetMap.has(id)) {
        targetMap.set(id, {
          docName: '',
          ownerId: claims.uid,
          subscription: rec.subscription,
          prefs: rec.prefs,
          lang: rec.lang
        });
      }
    }

    if (targetMap.size === 0) {
      return res.status(404).json({ error: 'No push-subscribed devices found for this account' });
    }

    let sent = 0;
    let skipped = 0;
    let expired = 0;
    let failed = 0;

    for (const [subId, target] of targetMap.entries()) {
      if (!force && target.prefs && target.prefs[category] === false) {
        skipped += 1;
        continue;
      }
      const payload = {
        title,
        body,
        category,
        tone,
        route,
        lang: target.lang || 'ar',
        tag: `progress-${category}-${Date.now()}`,
        ts: Date.now()
      };
      const result = await deliverNotification(subId, target, payload);
      if (result.ok) {
        sent += 1;
      } else if (result.gone) {
        expired += 1;
        if (target.docName) await deleteFirestoreSubscription(target.docName, idToken);
      } else {
        failed += 1;
      }
    }

    return res.json({
      ok: true,
      total: targetMap.size,
      sent,
      skipped,
      expired,
      failed
    });
  });

  // External webhook trigger (GitHub Actions, cron, or backend automation)
  // Protected strictly by server-side PUSH_WEBHOOK_SECRET.
  router.post('/external', async (req, res) => {
    const secret = getWebhookSecret();
    if (!secret) {
      return res.status(503).json({
        error: 'External push webhook is not configured. Set PUSH_WEBHOOK_SECRET in server Secrets.'
      });
    }
    const provided = extractBearerToken(req) || String(req.headers['x-push-secret'] || '').trim();
    if (!timingSafeSecretEqual(provided, secret)) {
      return res.status(401).json({ error: 'Unauthorized external push request' });
    }
    if (isRateLimited('external-webhook')) {
      return res.status(429).json({ error: 'Rate limit exceeded' });
    }

    const title = sanitizeText(req.body && req.body.title, 120);
    const body = sanitizeText(req.body && req.body.body, 280);
    if (!title) {
      return res.status(400).json({ error: 'Notification title required' });
    }
    const catRaw = String((req.body && req.body.category) || 'services');
    const category = ALLOWED_CATEGORIES.has(catRaw) ? catRaw : 'services';
    const toneRaw = String((req.body && req.body.tone) || 'info');
    const tone = ALLOWED_TONES.has(toneRaw) ? toneRaw : 'info';
    const route = sanitizeRoute(req.body && req.body.route);
    const force = Boolean(req.body && req.body.force);
    const targetUserId = typeof (req.body && req.body.userId) === 'string'
      ? req.body.userId.trim()
      : '';
    if (targetUserId && !/^[a-zA-Z0-9_\-]{1,128}$/.test(targetUserId)) {
      return res.status(400).json({ error: 'Invalid userId' });
    }

    const targets = [];
    for (const [subId, rec] of subscriptions.entries()) {
      if (targetUserId && rec.ownerId !== targetUserId) continue;
      targets.push([subId, rec]);
    }
    if (!targets.length) {
      return res.status(404).json({ error: 'No matching active push subscriptions' });
    }

    let sent = 0;
    let skipped = 0;
    let expired = 0;
    let failed = 0;
    for (const [subId, rec] of targets) {
      if (!force && rec.prefs && rec.prefs[category] === false) {
        skipped += 1;
        continue;
      }
      const payload = {
        title,
        body,
        category,
        tone,
        route,
        lang: rec.lang || 'ar',
        tag: `progress-ext-${category}-${Date.now()}`,
        ts: Date.now()
      };
      const result = await deliverNotification(subId, rec, payload);
      if (result.ok) sent += 1;
      else if (result.gone) expired += 1;
      else failed += 1;
    }

    return res.json({
      ok: true,
      total: targets.length,
      sent,
      skipped,
      expired,
      failed
    });
  });

  return router;
}

module.exports = {
  createPushRouter,
  isTrustedPushEndpoint,
  validateSubscription,
  normalizePrefs,
  sanitizeText,
  sanitizeRoute,
  timingSafeSecretEqual,
  parseFirestoreSubscriptionDoc,
  verifyFirebaseIdToken
};
