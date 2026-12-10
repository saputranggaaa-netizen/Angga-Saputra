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
