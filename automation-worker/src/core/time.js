/**
 * Algeria (Africa/Algiers) time helpers. Algeria is UTC+1 with no DST.
 * Every function works in "shifted UTC" space: (epochMs + 1h) then UTC getters.
 */
const DZ_OFFSET_MS = 60 * 60 * 1000;

export function dzDate(ms) {
  return new Date(ms + DZ_OFFSET_MS);
}

export function dzHour(ms) {
  return dzDate(ms).getUTCHours();
}

export function dzMinuteOfDay(ms) {
  const d = dzDate(ms);
  return d.getUTCHours() * 60 + d.getUTCMinutes();
}

export function dzDateISO(ms) {
  const d = dzDate(ms);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
}

export function addDaysISO(iso, n) {
  const [y, m, d] = String(iso).split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + n, 12, 0, 0));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`;
}

/** JavaScript weekday index (0 = Sunday .. 6 = Saturday) for a YYYY-MM-DD date. */
export function isoWeekday(iso) {
  const [y, m, d] = String(iso).split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12, 0, 0)).getUTCDay();
}

export function isValidISODate(iso) {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(iso || '')) && !Number.isNaN(Date.parse(`${iso}T00:00:00Z`));
}

/** Epoch ms for a given Algeria-local date at a given minute-of-day. */
export function dzMsFor(iso, minuteOfDay) {
  const [y, m, d] = String(iso).split('-').map(Number);
  return Date.UTC(y, m - 1, d, 0, 0, 0) + minuteOfDay * 60000 - DZ_OFFSET_MS;
}

export function dzTimeHHMM(ms) {
  const d = dzDate(ms);
  return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
}

export function dzDateTimeStamp(ms) {
  return `${dzDateISO(ms)} ${dzTimeHHMM(ms)}`;
}

export function formatMinuteOfDay(mins) {
  const m = Math.max(0, Math.min(1439, Math.floor(Number(mins) || 0)));
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

/** Same FNV-1a per-student seed as the app / native worker → identical staggered booking slot. */
export function computeUserSeed(uuid) {
  const s = uuid && uuid.length ? uuid : 'student';
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i) & 0xffff;
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

/** Personal daily booking slot (08:30–22:00 Algeria time) spread across users to protect ONOU. */
export function getAutoBookMinuteOfDay(uuid) {
  return 510 + (computeUserSeed(uuid) % 810);
}

export function getAntiWasteMinuteOfDay(uuid) {
  return getAutoBookMinuteOfDay(uuid) - 15;
}

export const QUIET_START_HOUR = 7; // 00:00–06:59 Algeria time = no upstream traffic
