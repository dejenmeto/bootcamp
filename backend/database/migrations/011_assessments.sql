-- EBMS 011: Assessments, questions, options, assignments, attempts, answers
BEGIN;

CREATE TABLE IF NOT EXISTS assessments (
    id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    curriculum_phase_id  UUID NOT NULL REFERENCES curriculum_phases(id) ON DELETE CASCADE,
    title                VARCHAR(200) NOT NULL,
    description          TEXT,
    instructions         TEXT,
    assessment_type      VARCHAR(30) NOT NULL
        CHECK (assessment_type IN ('exam','quiz','assignment','practical','project')),
    total_marks          NUMERIC(8,2) NOT NULL CHECK (total_marks > 0),
    pass_mark            NUMERIC(8,2) NOT NULL CHECK (pass_mark >= 0 AND pass_mark <= total_marks),
    duration_minutes     INTEGER CHECK (duration_minutes IS NULL OR duration_minutes > 0),
    max_attempts         INTEGER CHECK (max_attempts IS NULL OR max_attempts > 0),
    status               VARCHAR(30) NOT NULL DEFAULT 'draft'
        CHECK (status IN ('draft','published','closed','archived')),
    published_at         TIMESTAMPTZ,
    created_by           UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at           TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_assessments_phase_status
    ON assessments(curriculum_phase_id, status);

CREATE TABLE IF NOT EXISTS assessment_questions (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    assessment_id    UUID NOT NULL REFERENCES assessments(id) ON DELETE CASCADE,
    question_text    TEXT NOT NULL,
    question_type    VARCHAR(30) NOT NULL
        CHECK (question_type IN ('single_choice','multiple_choice','true_false','short_answer','essay','code')),
    marks            NUMERIC(8,2) NOT NULL CHECK (marks > 0),
    sequence_number  INTEGER NOT NULL CHECK (sequence_number > 0),
    explanation      TEXT,
    settings         JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (assessment_id, sequence_number)
);

CREATE INDEX IF NOT EXISTS idx_questions_assessment
    ON assessment_questions(assessment_id, sequence_number);

CREATE TABLE IF NOT EXISTS assessment_options (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    question_id      UUID NOT NULL REFERENCES assessment_questions(id) ON DELETE CASCADE,
    option_text      TEXT NOT NULL,
    sequence_number  INTEGER NOT NULL CHECK (sequence_number > 0),
    is_correct       BOOLEAN NOT NULL DEFAULT FALSE,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (question_id, sequence_number)
);

CREATE TABLE IF NOT EXISTS assessment_assignments (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    assessment_id     UUID NOT NULL REFERENCES assessments(id) ON DELETE CASCADE,
    batch_id          UUID NOT NULL REFERENCES batches(id) ON DELETE CASCADE,
    available_from    TIMESTAMPTZ,
    due_at            TIMESTAMPTZ,
    assigned_by       UUID REFERENCES users(id) ON DELETE SET NULL,
    assigned_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (assessment_id, batch_id)
);

CREATE INDEX IF NOT EXISTS idx_assignments_batch
    ON assessment_assignments(batch_id);

CREATE TABLE IF NOT EXISTS assessment_attempts (
    id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    assessment_id        UUID NOT NULL REFERENCES assessments(id) ON DELETE CASCADE,
    batch_id             UUID NOT NULL REFERENCES batches(id) ON DELETE CASCADE,
    user_id              UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    attempt_number       INTEGER NOT NULL CHECK (attempt_number > 0),
    started_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    submitted_at         TIMESTAMPTZ,
    graded_at            TIMESTAMPTZ,
    score                NUMERIC(8,2) CHECK (score IS NULL OR score >= 0),
    passed               BOOLEAN,
    status               VARCHAR(30) NOT NULL DEFAULT 'in_progress'
        CHECK (status IN ('in_progress','submitted','graded','expired','voided')),
    UNIQUE (assessment_id, user_id, attempt_number)
);

CREATE INDEX IF NOT EXISTS idx_attempts_assessment
    ON assessment_attempts(assessment_id, status);
CREATE INDEX IF NOT EXISTS idx_attempts_user
    ON assessment_attempts(user_id, assessment_id);

CREATE TABLE IF NOT EXISTS assessment_answers (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    attempt_id          UUID NOT NULL REFERENCES assessment_attempts(id) ON DELETE CASCADE,
    question_id         UUID NOT NULL REFERENCES assessment_questions(id) ON DELETE CASCADE,
    selected_option_ids UUID[] NOT NULL DEFAULT '{}',
    answer_text         TEXT,
    awarded_marks       NUMERIC(8,2) CHECK (awarded_marks IS NULL OR awarded_marks >= 0),
    feedback            TEXT,
    graded_by           UUID REFERENCES users(id) ON DELETE SET NULL,
    graded_at           TIMESTAMPTZ,
    UNIQUE (attempt_id, question_id)
);

CREATE INDEX IF NOT EXISTS idx_answers_attempt
    ON assessment_answers(attempt_id);

COMMIT;