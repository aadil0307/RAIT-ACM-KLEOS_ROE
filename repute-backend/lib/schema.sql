-- Repute Database Schema (v3)
-- Single Source of Truth: REPUTE_MASTER_PLAN.md §11

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  phone TEXT UNIQUE NOT NULL,
  name TEXT,
  platforms TEXT, -- JSON array e.g. ["SWIGGY","UBER"]
  photo_url TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS pending_users (
  phone TEXT PRIMARY KEY,
  otp_code TEXT NOT NULL,
  otp_expires_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS institutions (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL CHECK(type IN ('bank','nbfc','landlord','insurer')),
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS bank_statements (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  file_hash TEXT NOT NULL,
  bank_name TEXT,
  period_start TEXT,
  period_end TEXT,
  parse_status TEXT NOT NULL DEFAULT 'processing'
    CHECK(parse_status IN ('processing','needs_review','ready','failed')),
  parse_confidence INTEGER DEFAULT 0,
  uploaded_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS transactions (
  id TEXT PRIMARY KEY,
  statement_id TEXT NOT NULL REFERENCES bank_statements(id),
  date TEXT NOT NULL,
  description_raw TEXT NOT NULL,
  amount REAL NOT NULL,
  type TEXT NOT NULL CHECK(type IN ('credit','debit')),
  balance REAL,
  platform_detected TEXT,
  confidence INTEGER DEFAULT 0,
  is_gig_income INTEGER DEFAULT 0,
  classification_source TEXT CHECK(classification_source IN ('regex','nim','manual','unclassified'))
);

CREATE TABLE IF NOT EXISTS evidence (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  transaction_id TEXT NOT NULL REFERENCES transactions(id),
  evidence_type TEXT NOT NULL DEFAULT 'gig_income',
  platform TEXT,
  amount REAL NOT NULL,
  date TEXT NOT NULL,
  confidence INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS signals (
  user_id TEXT PRIMARY KEY REFERENCES users(id),
  tenure_months INTEGER DEFAULT 0,
  income_stability INTEGER DEFAULT 0,
  consistency_score INTEGER DEFAULT 0,
  major_gaps INTEGER DEFAULT 0,
  growth_trend TEXT DEFAULT 'flat' CHECK(growth_trend IN ('positive','flat','negative')),
  income_sources INTEGER DEFAULT 0,
  computed_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS fraud_flags (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  flag_type TEXT NOT NULL,
  severity TEXT NOT NULL DEFAULT 'medium' CHECK(severity IN ('low','medium','high')),
  details TEXT,
  penalty_points INTEGER DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS ledger_entries (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  prev_hash TEXT,
  entry_hash TEXT NOT NULL,
  payload TEXT NOT NULL, -- JSON
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS trust_scores (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  score INTEGER NOT NULL CHECK(score >= 0 AND score <= 100),
  factors_json TEXT NOT NULL, -- JSON array of factor objects
  computed_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS shares (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  institution_type TEXT NOT NULL,
  shared_fields_json TEXT, -- JSON of what was shared
  share_token TEXT UNIQUE NOT NULL,
  score_snapshot INTEGER,
  factors_snapshot TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','declined')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS institution_actions (
  id TEXT PRIMARY KEY,
  share_id TEXT NOT NULL REFERENCES shares(id),
  institution_id TEXT NOT NULL REFERENCES institutions(id),
  action TEXT NOT NULL CHECK(action IN ('approve','decline')),
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_transactions_statement ON transactions(statement_id);
CREATE INDEX IF NOT EXISTS idx_evidence_user ON evidence(user_id);
CREATE INDEX IF NOT EXISTS idx_ledger_user ON ledger_entries(user_id);
CREATE INDEX IF NOT EXISTS idx_shares_token ON shares(share_token);
CREATE INDEX IF NOT EXISTS idx_shares_user ON shares(user_id);
CREATE INDEX IF NOT EXISTS idx_fraud_flags_user ON fraud_flags(user_id);
