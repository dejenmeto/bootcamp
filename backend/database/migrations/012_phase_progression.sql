-- EBMS 012: Phase progression — unlock audit trail + status refinement
BEGIN;

-- phase_completion already exists from 008_learning.sql:
-- (batch_id, user_id, phase_id, status, completion_percent, unlocked_at, completed_at)

-- Add columns for tracking progression reasons
ALTER TABLE phase_completion
    ADD COLUMN IF NOT EXISTS unlock_reason VARCHAR(50),
    ADD COLUMN IF NOT EXISTS completion_reason VARCHAR(50),
    ADD COLUMN IF NOT EXISTS unlocked_by UUID REFERENCES users(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS completed_by UUID REFERENCES users(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS notes TEXT;

-- Audit log for progression events
CREATE TABLE IF NOT EXISTS phase_progression_events (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    batch_id      UUID NOT NULL REFERENCES batches(id) ON DELETE CASCADE,
    user_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    phase_id      UUID NOT NULL REFERENCES curriculum_phases(id) ON DELETE CASCADE,
    event_type    VARCHAR(50) NOT NULL
        CHECK (event_type IN (
            'auto_unlocked','auto_completed',
            'manual_unlocked','manual_completed','manual_failed',
            'reset','blocked'
        )),
    reason        TEXT,
    performed_by  UUID REFERENCES users(id) ON DELETE SET NULL,
    metadata      JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_progression_events_batch_user
    ON phase_progression_events(batch_id, user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_progression_events_phase
    ON phase_progression_events(phase_id, created_at DESC);

COMMIT;