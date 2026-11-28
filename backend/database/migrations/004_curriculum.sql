-- EBMS 004: Curriculum hierarchy (versions → phases → weeks → sessions → lessons)
BEGIN;

CREATE TABLE curriculum_versions (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    program_id      UUID NOT NULL REFERENCES programs(id) ON DELETE CASCADE,
    version_number  INTEGER NOT NULL CHECK (version_number > 0),
    title           VARCHAR(200) NOT NULL,
    description     TEXT,
    status          VARCHAR(30) NOT NULL DEFAULT 'draft'
        CHECK (status IN ('draft','published','archived')),
    effective_from  DATE,
    published_at    TIMESTAMPTZ,
    created_by      UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (program_id, version_number)
);

CREATE TABLE curriculum_phases (
    id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    curriculum_version_id UUID NOT NULL REFERENCES curriculum_versions(id) ON DELETE CASCADE,
    title                 VARCHAR(200) NOT NULL,
    description           TEXT,
    sequence_number       INTEGER NOT NULL CHECK (sequence_number > 0),
    completion_rules      JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (curriculum_version_id, sequence_number)
);

CREATE TABLE curriculum_weeks (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    phase_id        UUID NOT NULL REFERENCES curriculum_phases(id) ON DELETE CASCADE,
    title           VARCHAR(200) NOT NULL,
    description     TEXT,
    sequence_number INTEGER NOT NULL CHECK (sequence_number > 0),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (phase_id, sequence_number)
);

CREATE TABLE curriculum_sessions (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    week_id           UUID NOT NULL REFERENCES curriculum_weeks(id) ON DELETE CASCADE,
    title             VARCHAR(200) NOT NULL,
    description       TEXT,
    sequence_number   INTEGER NOT NULL CHECK (sequence_number > 0),
    estimated_minutes INTEGER CHECK (estimated_minutes IS NULL OR estimated_minutes > 0),
    delivery_type     VARCHAR(30) NOT NULL DEFAULT 'self_paced'
        CHECK (delivery_type IN ('self_paced','instructor_led','live','hybrid')),
    created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (week_id, sequence_number)
);

CREATE TABLE curriculum_lessons (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id        UUID NOT NULL REFERENCES curriculum_sessions(id) ON DELETE CASCADE,
    title             VARCHAR(200) NOT NULL,
    description       TEXT,
    content           TEXT,
    sequence_number   INTEGER NOT NULL CHECK (sequence_number > 0),
    estimated_minutes INTEGER CHECK (estimated_minutes IS NULL OR estimated_minutes > 0),
    is_required       BOOLEAN NOT NULL DEFAULT TRUE,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (session_id, sequence_number)
);

CREATE INDEX idx_curriculum_versions_program ON curriculum_versions(program_id, status);
CREATE INDEX idx_curriculum_phases_version ON curriculum_phases(curriculum_version_id, sequence_number);
CREATE INDEX idx_curriculum_weeks_phase ON curriculum_weeks(phase_id, sequence_number);
CREATE INDEX idx_curriculum_sessions_week ON curriculum_sessions(week_id, sequence_number);
CREATE INDEX idx_curriculum_lessons_session ON curriculum_lessons(session_id, sequence_number);

COMMIT;