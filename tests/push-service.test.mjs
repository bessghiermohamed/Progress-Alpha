import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const {
  isTrustedPushEndpoint,
  validateSubscription,
  normalizePrefs,
  sanitizeText,
  sanitizeRoute,
  timingSafeSecretEqual,
  parseFirestoreSubscriptionDoc,
  verifyFirebaseIdToken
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

test('timingSafeSecretEqual compares secrets safely without matching empty or different values', () => {
  assert.equal(timingSafeSecretEqual('super-secret-value-123', 'super-secret-value-123'), true);
  assert.equal(timingSafeSecretEqual('super-secret-value-123', 'super-secret-value-124'), false);
  assert.equal(timingSafeSecretEqual('short', 'much-longer-secret'), false);
  assert.equal(timingSafeSecretEqual('', ''), false);
  assert.equal(timingSafeSecretEqual(null, 'abc'), false);
});

test('parseFirestoreSubscriptionDoc parses valid docs and rejects untrusted endpoints', () => {
  const validKey = 'B'.repeat(87);
  const validAuth = 'A'.repeat(22);
  const parsed = parseFirestoreSubscriptionDoc({
    name: 'projects/demo/databases/db/documents/users/uid123/pushSubscriptions/sub1',
    fields: {
      ownerId: { stringValue: 'uid123' },
      endpoint: { stringValue: 'https://fcm.googleapis.com/fcm/send/token-987654321' },
      p256dh: { stringValue: validKey },
      auth: { stringValue: validAuth },
      lang: { stringValue: 'fr' },
      notifGrades: { booleanValue: true },
      notifMeals: { booleanValue: false },
      notifStudy: { booleanValue: true },
      notifServices: { booleanValue: false }
    }
  });
  assert.ok(parsed);
  assert.equal(parsed.ownerId, 'uid123');
  assert.equal(parsed.lang, 'fr');
  assert.deepEqual(parsed.prefs, {
    grades: true,
    meals: false,
    study: true,
    services: false
  });

  const rejected = parseFirestoreSubscriptionDoc({
    fields: {
      ownerId: { stringValue: 'uid123' },
      endpoint: { stringValue: 'https://127.0.0.1/evil' },
      p256dh: { stringValue: validKey },
      auth: { stringValue: validAuth }
    }
  });
  assert.equal(rejected, null);
});

test('verifyFirebaseIdToken accepts valid RS256 token and rejects tampered/invalid claims', async () => {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
  const pubPem = publicKey.export({ type: 'spki', format: 'pem' }).toString();
  const projectId = 'test-proj-123';
  const nowSec = 1700000000;

  const b64u = (obj) => Buffer.from(JSON.stringify(obj)).toString('base64url');
  const signJwt = (header, payload) => {
    const body = `${b64u(header)}.${b64u(payload)}`;
    const signer = crypto.createSign('RSA-SHA256');
    signer.update(body);
    signer.end();
    const sig = signer.sign(privateKey).toString('base64url');
    return `${body}.${sig}`;
  };

  const baseHeader = { alg: 'RS256', kid: 'kid-1' };
  const basePayload = {
    aud: projectId,
    iss: `https://securetoken.google.com/${projectId}`,
    sub: 'student_uid_42',
    email: 'student@example.com',
    email_verified: true,
    iat: nowSec - 60,
    exp: nowSec + 3600
  };
  const certs = { 'kid-1': pubPem };

  const valid = await verifyFirebaseIdToken(signJwt(baseHeader, basePayload), {
    projectId,
    certsOverride: certs,
    nowSec
  });
  assert.equal(valid.uid, 'student_uid_42');
  assert.equal(valid.emailVerified, true);

  // Wrong audience
  await assert.rejects(() => verifyFirebaseIdToken(signJwt(baseHeader, { ...basePayload, aud: 'wrong-proj' }), {
    projectId,
    certsOverride: certs,
    nowSec
  }));

  // Expired
  await assert.rejects(() => verifyFirebaseIdToken(signJwt(baseHeader, { ...basePayload, exp: nowSec - 1 }), {
    projectId,
    certsOverride: certs,
    nowSec
  }));

  // Unverified email
  await assert.rejects(() => verifyFirebaseIdToken(signJwt(baseHeader, { ...basePayload, email_verified: false }), {
    projectId,
    certsOverride: certs,
    nowSec
  }));

  // Tampered payload
  const parts = signJwt(baseHeader, basePayload).split('.');
  const forged = `${parts[0]}.${b64u({ ...basePayload, sub: 'victim_uid' })}.${parts[2]}`;
  await assert.rejects(() => verifyFirebaseIdToken(forged, {
    projectId,
    certsOverride: certs,
    nowSec
  }));
});
