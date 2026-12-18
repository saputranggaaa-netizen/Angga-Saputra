CREATE TABLE IF NOT EXISTS preview_traffic (
  date TEXT PRIMARY KEY,
  traffic INTEGER NOT NULL CHECK (traffic BETWEEN 0 AND 100000),
  notes TEXT NOT NULL,
  createdBy TEXT NOT NULL,
  updatedBy TEXT NOT NULL
) STRICT;

CREATE TABLE IF NOT EXISTS preview_engagement (
  id TEXT PRIMARY KEY,
  date TEXT NOT NULL,
  salesId TEXT NOT NULL,
  salesName TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('CX', 'New Member', 'Google Review')),
  qty INTEGER NOT NULL CHECK (qty BETWEEN 1 AND 10000),
  enteredBy TEXT NOT NULL,
  createdAt TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('Active', 'Deleted')),
  updatedAt TEXT NOT NULL DEFAULT ''
) STRICT;

CREATE TABLE IF NOT EXISTS preview_nirwana (
  id INTEGER PRIMARY KEY,
  date TEXT NOT NULL,
  salesId TEXT NOT NULL,
  salesName TEXT NOT NULL,
  features TEXT NOT NULL CHECK (json_valid(features)),
  status TEXT NOT NULL CHECK (status IN ('FULL', 'PARTIAL')),
  notes TEXT NOT NULL,
  createdAt TEXT NOT NULL,
  createdBy TEXT NOT NULL
) STRICT;

CREATE TABLE IF NOT EXISTS preview_feedback (
  id TEXT PRIMARY KEY,
  salesId TEXT NOT NULL,
  salesName TEXT NOT NULL,
  text TEXT NOT NULL CHECK (length(text) BETWEEN 5 AND 1500),
  createdAt TEXT NOT NULL,
  updatedAt TEXT NOT NULL DEFAULT ''
) STRICT;

-- Shared price-ticket templates, mirrored in the existing Production D1 database.
CREATE TABLE IF NOT EXISTS spec_card_templates (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL CHECK(length(name) BETWEEN 1 AND 160),
  pdf_base64 TEXT NOT NULL,
  page_count INTEGER NOT NULL CHECK(page_count BETWEEN 1 AND 64),
  size_bytes INTEGER NOT NULL CHECK(size_bytes BETWEEN 8 AND 2097152),
  active INTEGER NOT NULL DEFAULT 1 CHECK(active IN (0,1)),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  updated_by TEXT NOT NULL
) STRICT;
CREATE INDEX IF NOT EXISTS idx_spec_card_templates_active_updated
  ON spec_card_templates(active, updated_at DESC);
