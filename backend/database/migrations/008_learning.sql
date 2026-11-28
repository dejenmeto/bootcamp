-- EBMS 008: Learning progress, resources, phase gating
BEGIN;

-- ============ LEARNING RESOURCES ============
CREATE TABLE IF NOT EXISTS learning_resources (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title            VARCHAR(200) NOT NULL,
    description      TEXT,
    resource_type    VARCHAR(40) NOT NULL
        CHECK (resource_type IN (
            'video','pdf','document','text','code',
            'project_file','design_file','external_link',
            'checklist','assignment','question'
        )),
    file_id          UUID REFERENCES stored_files(id) ON DELETE SET NULL,
    external_url     TEXT,
    content_text     TEXT,
    provider         VARCHAR(50),
    duration_seconds INTEGER CHECK (duration_seconds IS NULL OR duration_seconds >= 0),
    status           VARCHAR(30) NOT NULL DEFAULT 'draft'
        CHECK (status IN ('draft','published','archived')),
    created_by       UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (file_id IS NOT NULL OR external_url IS NOT NULL OR content_text IS NOT NULL)
);

CREATE INDEX IF NOT EXISTS idx_resources_status ON learning_resources(status);

-- Link resources to lessons (many-to-many, ordered)
CREATE TABLE IF NOT EXISTS lesson_resources (
    lesson_id        UUID NOT NULL REFERENCES curriculum_lessons(id) ON DELETE CASCADE,
    resource_id      UUID NOT NULL REFERENCES learning_resources(id) ON DELETE RESTRICT,
    sequence_number  INTEGER NOT NULL CHECK (sequence_number > 0),
    is_required      BOOLEAN NOT NULL DEFAULT FALSE,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (lesson_id, resource_id),
    UNIQUE (lesson_id, sequence_number)
);

-- ============ LESSON PROGRESS ============
CREATE TABLE IF NOT EXISTS lesson_progress (
    id                     UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    batch_id               UUID NOT NULL REFERENCES batches(id) ON DELETE CASCADE,
    user_id                UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    lesson_id              UUID NOT NULL REFERENCES curriculum_lessons(id) ON DELETE CASCADE,
    status                 VARCHAR(30) NOT NULL DEFAULT 'not_started'
        CHECK (status IN ('not_started','in_progress','completed','blocked')),
    started_at             TIMESTAMPTZ,
    completed_at           TIMESTAMPTZ,
    last_accessed_at       TIMESTAMPTZ,
    progress_percent       NUMERIC(5,2) NOT NULL DEFAULT 0
        CHECK (progress_percent BETWEEN 0 AND 100),
    updated_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (batch_id, user_id, lesson_id)
);

CREATE INDEX IF NOT EXISTS idx_progress_user_batch
    ON lesson_progress(user_id, batch_id, status);
CREATE INDEX IF NOT EXISTS idx_progress_lesson
    ON lesson_progress(lesson_id);

-- ============ PHASE COMPLETION (gating) ============
CREATE TABLE IF NOT EXISTS phase_completion (
    id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    batch_id              UUID NOT NULL REFERENCES batches(id) ON DELETE CASCADE,
    user_id               UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    phase_id              UUID NOT NULL REFERENCES curriculum_phases(id) ON DELETE CASCADE,
    status                VARCHAR(30) NOT NULL DEFAULT 'in_progress'
        CHECK (status IN ('locked','in_progress','pending_review','completed','failed')),
    completion_percent    NUMERIC(5,2) NOT NULL DEFAULT 0
        CHECK (completion_percent BETWEEN 0 AND 100),
    unlocked_at           TIMESTAMPTZ,
    completed_at          TIMESTAMPTZ,
    updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (batch_id, user_id, phase_id)
);

CREATE INDEX IF NOT EXISTS idx_phase_completion_user
    ON phase_completion(user_id, batch_id, status);

-- ============ LEARNING ACTIVITY LOG ============
CREATE TABLE IF NOT EXISTS learning_activity (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    batch_id     UUID NOT NULL REFERENCES batches(id) ON DELETE CASCADE,
    user_id      UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    action       VARCHAR(50) NOT NULL
        CHECK (action IN (
            'viewed_lesson','started_lesson','completed_lesson',
            'viewed_resource','downloaded_resource',
            'phase_completed','phase_unlocked'
        )),
    entity_type  VARCHAR(50),
    entity_id    UUID,
    metadata     JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_activity_user_time
    ON learning_activity(user_id, created_at DESC);

COMMIT;