-- EBMS 010: Content system — checklists + supporting structures
-- learning_resources and lesson_resources already exist from 008_learning.sql
BEGIN;

-- ============ CHECKLISTS ============
CREATE TABLE IF NOT EXISTS checklists (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title          VARCHAR(200) NOT NULL,
    description    TEXT,
    checklist_type VARCHAR(30) NOT NULL DEFAULT 'lesson'
        CHECK (checklist_type IN ('lesson','session','phase','project')),
    phase_id       UUID REFERENCES curriculum_phases(id) ON DELETE CASCADE,
    lesson_id      UUID REFERENCES curriculum_lessons(id) ON DELETE CASCADE,
    status         VARCHAR(30) NOT NULL DEFAULT 'published'
        CHECK (status IN ('draft','published','archived')),
    created_by     UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    -- scope constraint: phase-scoped OR lesson-scoped, not both
    CHECK (
        (checklist_type = 'lesson' AND lesson_id IS NOT NULL AND phase_id IS NULL) OR
        (checklist_type = 'phase' AND phase_id IS NOT NULL AND lesson_id IS NULL) OR
        (checklist_type NOT IN ('lesson','phase'))
    )
);

CREATE INDEX IF NOT EXISTS idx_checklists_lesson ON checklists(lesson_id);
CREATE INDEX IF NOT EXISTS idx_checklists_phase ON checklists(phase_id);

CREATE TABLE IF NOT EXISTS checklist_items (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    checklist_id    UUID NOT NULL REFERENCES checklists(id) ON DELETE CASCADE,
    title           VARCHAR(200) NOT NULL,
    description     TEXT,
    sequence_number INTEGER NOT NULL CHECK (sequence_number > 0),
    is_required     BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (checklist_id, sequence_number)
);

CREATE INDEX IF NOT EXISTS idx_checklist_items_checklist
    ON checklist_items(checklist_id, sequence_number);

-- ============ CHECKLIST COMPLETIONS ============
CREATE TABLE IF NOT EXISTS checklist_completions (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    checklist_id     UUID NOT NULL REFERENCES checklists(id) ON DELETE CASCADE,
    checklist_item_id UUID NOT NULL REFERENCES checklist_items(id) ON DELETE CASCADE,
    batch_id         UUID NOT NULL REFERENCES batches(id) ON DELETE CASCADE,
    user_id          UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    is_completed     BOOLEAN NOT NULL DEFAULT FALSE,
    completed_at     TIMESTAMPTZ,
    updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (checklist_item_id, batch_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_completions_user_batch
    ON checklist_completions(batch_id, user_id);
CREATE INDEX IF NOT EXISTS idx_completions_checklist
    ON checklist_completions(checklist_id, batch_id, user_id);

COMMIT;