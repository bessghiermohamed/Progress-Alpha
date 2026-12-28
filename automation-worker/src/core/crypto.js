/**
 * Small WebCrypto helpers shared by the Worker (no Node APIs: runs in workerd & Node tests).
 */
const TE = new TextEncoder();
const TD = new TextDecoder();

export function bytesToB64(bytes) {
  let bin = '';
  const arr = new Uint8Array(bytes);
  const CHUNK = 0x8000;
  for (let i = 0; i < arr.length; i += CHUNK) {
    bin += String.fromCharCode.apply(null, arr.subarray(i, i + CHUNK));
  }
  return btoa(bin);
}

export function b64ToBytes(b64) {
  const bin = atob(String(b64 || ''));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export function bytesToHex(bytes) {
  const arr = new Uint8Array(bytes);
  let s = '';
  for (let i = 0; i < arr.length; i++) s += arr[i].toString(16).padStart(2, '0');
  return s;
}

export function utf8(str) {
  return TE.encode(String(str));
}

export async function sha256Hex(str) {
  return bytesToHex(await crypto.subtle.digest('SHA-256', utf8(str)));
}

export async function hmacSha256Hex(secretStr, message) {
  const key = await crypto.subtle.importKey('raw', utf8(secretStr), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return bytesToHex(await crypto.subtle.sign('HMAC', key, utf8(message)));
}

export function timingSafeEqual(a, b) {
  const A = String(a || '');
  const B = String(b || '');
  if (A.length !== B.length || !A.length) return false;
  let diff = 0;
  for (let i = 0; i < A.length; i++) diff |= A.charCodeAt(i) ^ B.charCodeAt(i);
  return diff === 0;
}

export function randomId(bytes = 8) {
  const buf = new Uint8Array(bytes);
  crypto.getRandomValues(buf);
  return bytesToHex(buf);
}

/** Derives up to 64 independent bytes from a secret via HKDF-SHA256 (info string distinguishes uses). */
export async function deriveBytes(secretStr, info, length = 32) {
  const key = await crypto.subtle.importKey('raw', utf8(secretStr), 'HKDF', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: utf8('progress-alpha-automation-v1'), info: utf8(info) }, key, length * 8);
  return new Uint8Array(bits);
}

/**
 * AES-256-GCM string cipher. Key material: 32 raw bytes.
 * Ciphertext format: base64(iv(12)) + "." + base64(ct+tag)
 */
export function createAesCipher(keyBytes) {
  let keyPromise = null;
  const getKey = () => (keyPromise ||= crypto.subtle.importKey('raw', keyBytes, 'AES-GCM', false, ['encrypt', 'decrypt']));

  return {
    async encryptString(plain) {
      const key = await getKey();
      const iv = new Uint8Array(12);
      crypto.getRandomValues(iv);
      const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, utf8(plain));
      return `${bytesToB64(iv)}.${bytesToB64(ct)}`;
    },
    async decryptString(payload) {
      const [ivB64, ctB64] = String(payload || '').split('.');
      if (!ivB64 || !ctB64) return '';
      const key = await getKey();
      const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64ToBytes(ivB64) }, key, b64ToBytes(ctB64));
      return TD.decode(pt);
    }
  };
}

export function parseBase64Key(str) {
  const cleaned = String(str || '').trim();
  if (!cleaned) return null;
  let bytes = null;
  try {
    bytes = b64ToBytes(cleaned);
  } catch (_) {
    return null;
  }
  if (bytes.length === 32) return bytes;
  // Accept raw 32-char strings for convenience (still 32 bytes when ASCII).
  if (cleaned.length === 32) return utf8(cleaned);
  if (bytes.length >= 16) return bytes.slice(0, 32);
  return null;
}
