-- VGT Enhancement migration: VGT-01, VGT-02, VGT-03
-- Run on existing DB that already has LF410 Phase 1 schema.
-- All changes are additive (nullable columns, new tables) — zero downtime.

-- TSI: VGT-03 bottleneck tracking
ALTER TABLE tsi ADD COLUMN IF NOT EXISTS waiting_for_role TEXT;
ALTER TABLE tsi ADD COLUMN IF NOT EXISTS awaiting_approval_since TEXT;

-- TST: VGT-01 manager triage card content
ALTER TABLE tst ADD COLUMN IF NOT EXISTS manager_context TEXT;

-- VGT-02/03: System-wide key-value config store
CREATE TABLE IF NOT EXISTS lww_system_config (
    key TEXT PRIMARY KEY,
    value TEXT,
    updated_at TEXT NOT NULL
);

-- VGT-02: System-scoped event log (TSEV has NOT NULL tsi_id FK, so separate table needed)
CREATE TABLE IF NOT EXISTS system_log (
    log_id TEXT PRIMARY KEY,
    event_type TEXT NOT NULL,
    payload TEXT,
    created_at TEXT NOT NULL
);

-- Performance indexes for VGT queries
CREATE INDEX IF NOT EXISTS idx_tsev_created_at ON tsev(created_at);
CREATE INDEX IF NOT EXISTS idx_tsi_status_waiting ON tsi(status, waiting_for_role);

-- Backfill: seed default lww_system_config entries
INSERT OR IGNORE INTO lww_system_config (key, value, updated_at)
VALUES
    ('default_delegate_emp_id', 'EMP-001', datetime('now')),
    ('vacation_mode_until', NULL, datetime('now')),
    ('last_inactivity_alert_ts', NULL, datetime('now'));
