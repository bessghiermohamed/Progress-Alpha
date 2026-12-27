'use strict';

const crypto = require('crypto');
const express = require('express');
const webpush = require('web-push');

const MAX_SUBSCRIPTIONS = 500;
const RATE_LIMIT_WINDOW_MS = 60 * 1000;
const RATE_LIMIT_MAX_SENDS = 20;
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

  // Same-origin check for state-changing push routes
  router.use((req, res, next) => {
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

  router.post('/subscribe', (req, res) => {
    const cleanSub = validateSubscription(req.body && req.body.subscription);
    if (!cleanSub) {
      return res.status(400).json({ error: 'Invalid push subscription' });
    }
    const subId = hashEndpoint(cleanSub.endpoint);
    if (!subscriptions.has(subId)) evictOldestIfNeeded();
    const prefs = normalizePrefs(req.body && req.body.prefs);
    const langRaw = String((req.body && req.body.lang) || 'ar').toLowerCase();
    const lang = ['ar', 'fr', 'en'].includes(langRaw) ? langRaw : 'ar';

    subscriptions.set(subId, {
      subscription: cleanSub,
      prefs,
      lang,
      updatedAt: Date.now()
    });
    return res.json({ ok: true, subscribed: true, prefs });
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

  return router;
}

module.exports = {
  createPushRouter,
  isTrustedPushEndpoint,
  validateSubscription,
  normalizePrefs,
  sanitizeText,
  sanitizeRoute
};
