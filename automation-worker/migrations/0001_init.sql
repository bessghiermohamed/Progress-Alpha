-- Progress Alpha automation — initial schema (D1 / SQLite)
CREATE TABLE IF NOT EXISTS accounts (
  uuid                  TEXT PRIMARY KEY,                 -- student registration id (no other PII stored)
  token_enc             BLOB NOT NULL,                    -- AES-256-GCM ciphertext of the PROGRES session token; emptied on expiry
  token_hash            TEXT NOT NULL,                    -- sha256(token) for request authentication; no plaintext
  fcm_tokens            TEXT NOT NULL DEFAULT '[]',      -- JSON array of device push tokens (max 3)
  lang                  TEXT NOT NULL DEFAULT 'ar',
  wilaya                TEXT NOT NULL DEFAULT '',
  residence             TEXT NOT NULL DEFAULT '',
  dia_id                TEXT NOT NULL DEFAULT '',
  of_id                 TEXT NOT NULL DEFAULT '',
  niv_id                TEXT NOT NULL DEFAULT '',
  meals_enabled         INTEGER NOT NULL DEFAULT 0,
  meals_json            TEXT NOT NULL DEFAULT '{}',      -- { enabled, untilDate, plan, defaultDepotId, depotNames }
  notif_json            TEXT NOT NULL DEFAULT '{}',      -- { grades, meals, study, services }
  state_json            TEXT NOT NULL DEFAULT '{}',      -- fingerprints, schedule marks, ONOU session token
  watch_enabled         INTEGER NOT NULL DEFAULT 0,     -- grade / admin monitoring
  app_version           TEXT NOT NULL DEFAULT '',
  next_meal_at          INTEGER NOT NULL DEFAULT 0,
  next_grades_at        INTEGER NOT NULL DEFAULT 0,
  backoff_until         INTEGER NOT NULL DEFAULT 0,
  auth_expired          INTEGER NOT NULL DEFAULT 0,
  auth_expired_at       INTEGER NOT NULL DEFAULT 0,
  auth_expired_notified INTEGER NOT NULL DEFAULT 0,
  last_run_at           INTEGER NOT NULL DEFAULT 0,
  last_processed        INTEGER NOT NULL DEFAULT 0,
  last_error            TEXT NOT NULL DEFAULT '',
  logs_json             TEXT NOT NULL DEFAULT '[]',
  created_at            INTEGER NOT NULL,
  updated_at            INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_accounts_due
  ON accounts (auth_expired, backoff_until, next_meal_at, next_grades_at);

CREATE TABLE IF NOT EXISTS kv (
  k          TEXT PRIMARY KEY,
  value      TEXT NOT NULL,
  expires_at INTEGER NOT NULL DEFAULT 0
);
