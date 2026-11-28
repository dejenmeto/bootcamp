-- EBMS 009: Live sessions and attendance
BEGIN;

CREATE TABLE IF NOT EXISTS live_sessions (
    id                     UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    batch_id               UUID NOT NULL REFERENCES batches(id) ON DELETE CASCADE,
    curriculum_session_id  UUID REFERENCES curriculum_sessions(id) ON DELETE SET NULL,
    title                  VARCHAR(200) NOT NULL,
    description            TEXT,
    meeting_provider       VARCHAR(50),
    meeting_url            TEXT,
    recording_url          TEXT,
    starts_at              TIMESTAMPTZ NOT NULL,
    ends_at                TIMESTAMPTZ NOT NULL,
    status                 VARCHAR(30) NOT NULL DEFAULT 'scheduled'
        CHECK (status IN ('scheduled','live','completed','cancelled')),
    created_by             UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (ends_at > starts_at)
);

CREATE INDEX IF NOT EXISTS idx_live_sessions_batch_start
    ON live_sessions(batch_id, starts_at);
CREATE INDEX IF NOT EXISTS idx_live_sessions_status_start
    ON live_sessions(status, starts_at);

CREATE TABLE IF NOT EXISTS live_session_attendance (
    id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    live_session_id       UUID NOT NULL REFERENCES live_sessions(id) ON DELETE CASCADE,
    user_id               UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    attendance_status     VARCHAR(30) NOT NULL DEFAULT 'absent'
        CHECK (attendance_status IN ('present','absent','late','excused','left_early')),
    joined_at             TIMESTAMPTZ,
    left_at               TIMESTAMPTZ,
    remarks               TEXT,
    recorded_by           UUID REFERENCES users(id) ON DELETE SET NULL,
    recorded_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (live_session_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_attendance_session
    ON live_session_attendance(live_session_id);
CREATE INDEX IF NOT EXISTS idx_attendance_user
    ON live_session_attendance(user_id, attendance_status);

COMMIT;