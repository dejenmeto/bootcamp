-- EBMS 013: Projects, milestones, submissions, reviews, revisions
BEGIN;

CREATE TABLE IF NOT EXISTS projects (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    program_id    UUID NOT NULL REFERENCES programs(id) ON DELETE CASCADE,
    phase_id      UUID REFERENCES curriculum_phases(id) ON DELETE SET NULL,
    title         VARCHAR(200) NOT NULL,
    description   TEXT,
    instructions  TEXT,
    project_type  VARCHAR(30) NOT NULL DEFAULT 'individual'
        CHECK (project_type IN ('individual','group')),
    max_score     NUMERIC(8,2) CHECK (max_score IS NULL OR max_score > 0),
    status        VARCHAR(30) NOT NULL DEFAULT 'draft'
        CHECK (status IN ('draft','published','closed','archived')),
    created_by    UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_projects_program_status
    ON projects(program_id, status);

CREATE TABLE IF NOT EXISTS project_milestones (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id      UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    title           VARCHAR(200) NOT NULL,
    description     TEXT,
    sequence_number INTEGER NOT NULL CHECK (sequence_number > 0),
    due_at          TIMESTAMPTZ,
    is_required     BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (project_id, sequence_number)
);

CREATE TABLE IF NOT EXISTS project_resources (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id   UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    title        VARCHAR(200) NOT NULL,
    description  TEXT,
    file_id      UUID REFERENCES stored_files(id) ON DELETE SET NULL,
    external_url TEXT,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS project_batch_assignments (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id    UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    batch_id      UUID NOT NULL REFERENCES batches(id) ON DELETE CASCADE,
    assigned_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    due_at        TIMESTAMPTZ,
    assigned_by   UUID REFERENCES users(id) ON DELETE SET NULL,
    UNIQUE (project_id, batch_id)
);

CREATE INDEX IF NOT EXISTS idx_proj_assignments_batch
    ON project_batch_assignments(batch_id);

CREATE TABLE IF NOT EXISTS project_submissions (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id          UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    batch_id            UUID NOT NULL REFERENCES batches(id) ON DELETE CASCADE,
    user_id             UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    submission_number   INTEGER NOT NULL CHECK (submission_number > 0),
    repository_url      TEXT,
    deployment_url      TEXT,
    description         TEXT,
    technologies        TEXT[],
    status              VARCHAR(30) NOT NULL DEFAULT 'submitted'
        CHECK (status IN ('draft','submitted','under_review','revision_requested','accepted','rejected')),
    submitted_at        TIMESTAMPTZ,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (project_id, user_id, submission_number)
);

CREATE INDEX IF NOT EXISTS idx_submissions_project
    ON project_submissions(project_id, status);
CREATE INDEX IF NOT EXISTS idx_submissions_user
    ON project_submissions(user_id, project_id);

CREATE TABLE IF NOT EXISTS project_submission_files (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    submission_id UUID NOT NULL REFERENCES project_submissions(id) ON DELETE CASCADE,
    file_id       UUID NOT NULL REFERENCES stored_files(id) ON DELETE RESTRICT,
    description   TEXT,
    uploaded_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (submission_id, file_id)
);

CREATE TABLE IF NOT EXISTS project_reviews (
    id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    submission_id        UUID NOT NULL REFERENCES project_submissions(id) ON DELETE CASCADE,
    reviewer_user_id     UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    score                NUMERIC(8,2),
    decision             VARCHAR(30) NOT NULL
        CHECK (decision IN ('accepted','revision_requested','rejected','pending')),
    strengths            TEXT,
    improvement_areas    TEXT,
    feedback             TEXT,
    reviewed_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_reviews_submission
    ON project_reviews(submission_id, reviewed_at DESC);

CREATE TABLE IF NOT EXISTS project_revision_requests (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    submission_id UUID NOT NULL REFERENCES project_submissions(id) ON DELETE CASCADE,
    review_id     UUID NOT NULL REFERENCES project_reviews(id) ON DELETE CASCADE,
    requested_by  UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    instructions  TEXT NOT NULL,
    due_at        TIMESTAMPTZ,
    resolved_at   TIMESTAMPTZ,
    status        VARCHAR(30) NOT NULL DEFAULT 'open'
        CHECK (status IN ('open','resolved','cancelled')),
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMIT;