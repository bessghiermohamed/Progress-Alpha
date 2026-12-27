import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const {
  isTrustedPushEndpoint,
  validateSubscription,
  normalizePrefs,
  sanitizeText,
  sanitizeRoute
} = require('../push-service.js');

test('isTrustedPushEndpoint accepts official browser push services and rejects untrusted/SSRF URLs', () => {
  assert.equal(isTrustedPushEndpoint('https://fcm.googleapis.com/fcm/send/abc123456'), true);
  assert.equal(isTrustedPushEndpoint('https://updates.push.services.mozilla.com/wpush/v2/abc123456'), true);
  assert.equal(isTrustedPushEndpoint('https://web.push.apple.com/QABCD1234567890'), true);
  assert.equal(isTrustedPushEndpoint('https://wns2-par02p.notify.windows.com/w/?token=abc'), true);

  assert.equal(isTrustedPushEndpoint('http://fcm.googleapis.com/fcm/send/abc123456'), false);
  assert.equal(isTrustedPushEndpoint('https://127.0.0.1/push'), false);
  assert.equal(isTrustedPushEndpoint('https://localhost:3000/api'), false);
  assert.equal(isTrustedPushEndpoint('https://169.254.169.254/latest/meta-data'), false);
  assert.equal(isTrustedPushEndpoint('https://evil.example.com/fcm.googleapis.com'), false);
  assert.equal(isTrustedPushEndpoint('https://user:pass@fcm.googleapis.com/abc'), false);
});

test('validateSubscription verifies endpoint and base64url push keys', () => {
  const validKey = 'B'.repeat(87);
  const validAuth = 'A'.repeat(22);
  const ok = validateSubscription({
    endpoint: 'https://fcm.googleapis.com/fcm/send/token-1234567890',
    keys: { p256dh: validKey, auth: validAuth }
  });
  assert.ok(ok);
  assert.equal(ok.keys.p256dh, validKey);

  assert.equal(validateSubscription({ endpoint: 'https://evil.com/x', keys: { p256dh: validKey, auth: validAuth } }), null);
  assert.equal(validateSubscription({ endpoint: 'https://fcm.googleapis.com/fcm/send/ok', keys: { p256dh: 'short', auth: validAuth } }), null);
  assert.equal(validateSubscription({ endpoint: 'https://fcm.googleapis.com/fcm/send/ok', keys: { p256dh: validKey, auth: 'bad!!auth!!' } }), null);
});

test('normalizePrefs, sanitizeText, and sanitizeRoute strip invalid values cleanly', () => {
  assert.deepEqual(normalizePrefs({ meals: false }), {
    grades: true,
    meals: false,
    study: true,
    services: true
  });
  assert.equal(sanitizeText('  hello\n\tworld  ', 20), 'hello  world');
  assert.equal(sanitizeText('a'.repeat(50), 10).length, 10);
  assert.deepEqual(sanitizeRoute({ tab: 'meals', mealMode: 'auto', bad: 'x' }), { tab: 'meals', mealMode: 'auto' });
  assert.deepEqual(sanitizeRoute({ tab: 'study', studySub: 'grades', gradeKind: 'cc' }), { tab: 'study', studySub: 'grades', gradeKind: 'cc' });
  assert.equal(sanitizeRoute({ tab: 'javascript:alert(1)' }), null);
});
