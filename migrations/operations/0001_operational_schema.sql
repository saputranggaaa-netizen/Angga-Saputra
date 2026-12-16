-- QF01 operational schema v1. Existing physical table names retained for compatibility.
-- Apply separately to Preview and Production; no fixture data or sales data.
CREATE TABLE IF NOT EXISTS preview_access_log_v3 (
      id TEXT PRIMARY KEY,
      salesId TEXT NOT NULL,
      salesName TEXT,
      event TEXT NOT NULL,
      deviceId TEXT NOT NULL,
      deviceType TEXT NOT NULL,
      browser TEXT NOT NULL,
      page TEXT,
      createdAt TEXT NOT NULL
    );
CREATE TABLE IF NOT EXISTS preview_scorecard_settings (id TEXT PRIMARY KEY, settingsJson TEXT NOT NULL, updatedAt TEXT NOT NULL, updatedBy TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS preview_blackbook (id TEXT PRIMARY KEY, salesId TEXT NOT NULL, salesName TEXT NOT NULL, category TEXT NOT NULL, incidentDate TEXT NOT NULL, description TEXT NOT NULL, evidence TEXT NOT NULL DEFAULT '', clarification TEXT NOT NULL DEFAULT '', coaching TEXT NOT NULL DEFAULT '', resolutionStatus TEXT NOT NULL DEFAULT 'Open', verified INTEGER NOT NULL DEFAULT 0, penaltyPoints INTEGER NOT NULL DEFAULT 0, createdAt TEXT NOT NULL, createdBy TEXT NOT NULL, updatedAt TEXT NOT NULL, updatedBy TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS preview_blackbook_audit (id TEXT PRIMARY KEY, blackbookId TEXT NOT NULL, action TEXT NOT NULL, details TEXT NOT NULL, actorId TEXT NOT NULL, actorName TEXT NOT NULL, createdAt TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS system_issue_diagnostics (incidentId TEXT PRIMARY KEY, role TEXT, browser TEXT, device TEXT, httpStatus INTEGER);
CREATE TABLE IF NOT EXISTS system_error_events (id TEXT PRIMARY KEY, incidentId TEXT NOT NULL, module TEXT NOT NULL, code TEXT NOT NULL, severity TEXT NOT NULL, httpStatus INTEGER, actorHash TEXT NOT NULL, createdAt TEXT NOT NULL, localDay TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS system_error_events_day_module ON system_error_events(localDay,module);
CREATE INDEX IF NOT EXISTS system_error_events_incident ON system_error_events(incidentId,createdAt);
CREATE TABLE IF NOT EXISTS system_incidents (id TEXT PRIMARY KEY, module TEXT NOT NULL, code TEXT NOT NULL, severity TEXT NOT NULL, status TEXT NOT NULL, firstSeen TEXT NOT NULL, lastSeen TEXT NOT NULL, occurrenceCount INTEGER NOT NULL, lastActorHash TEXT NOT NULL, updatedAt TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS system_issue_history (id TEXT PRIMARY KEY, incidentId TEXT NOT NULL, action TEXT NOT NULL, details TEXT NOT NULL, actorId TEXT NOT NULL, actorName TEXT NOT NULL, createdAt TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS admin_notifications (id TEXT PRIMARY KEY, incidentId TEXT NOT NULL, title TEXT NOT NULL, body TEXT NOT NULL, status TEXT NOT NULL, createdAt TEXT NOT NULL, updatedAt TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS bnpl_write_lock (slot INTEGER PRIMARY KEY, owner TEXT NOT NULL, expires INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS access_v3_created ON preview_access_log_v3(createdAt);
CREATE INDEX IF NOT EXISTS access_v3_account_created ON preview_access_log_v3(salesId,createdAt);
CREATE INDEX IF NOT EXISTS access_v3_device_event ON preview_access_log_v3(deviceId,salesId,event,createdAt);
CREATE INDEX IF NOT EXISTS blackbook_staff_date ON preview_blackbook(salesId,incidentDate);
CREATE INDEX IF NOT EXISTS blackbook_audit_record ON preview_blackbook_audit(blackbookId,createdAt);
CREATE INDEX IF NOT EXISTS issue_actor_date ON system_error_events(actorHash,createdAt);
CREATE INDEX IF NOT EXISTS issue_history_incident ON system_issue_history(incidentId,createdAt);
CREATE TABLE IF NOT EXISTS operational_schema_migrations (version TEXT PRIMARY KEY, appliedAt TEXT NOT NULL);
INSERT OR IGNORE INTO operational_schema_migrations(version,appliedAt) VALUES ('0001',strftime('%Y-%m-%dT%H:%M:%fZ','now'));
