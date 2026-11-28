-- EBMS 005: Batches, staff, student groups
BEGIN;

CREATE TABLE batches (
    id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    program_id            UUID NOT NULL REFERENCES programs(id) ON DELETE RESTRICT,
    curriculum_version_id UUID NOT NULL REFERENCES curriculum_versions(id) ON DELETE RESTRICT,
    name                  VARCHAR(150) NOT NULL,
    batch_code            VARCHAR(50) NOT NULL UNIQUE,
    batch_year            INTEGER NOT NULL CHECK (batch_year >= 2000),
    start_date            DATE NOT NULL,
    end_date              DATE,
    enrollment_limit      INTEGER CHECK (enrollment_limit IS NULL OR enrollment_limit > 0),
    delivery_mode         VARCHAR(30) NOT NULL DEFAULT 'hybrid'
        CHECK (delivery_mode IN ('online','in_person','hybrid','self_paced')),
    status                VARCHAR(30) NOT NULL DEFAULT 'planned'
        CHECK (status IN ('planned','enrolling','active','completed','cancelled','archived')),
    created_by            UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (end_date IS NULL OR end_date >= start_date)
);

CREATE TABLE batch_enrollments (
    id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    batch_id              UUID NOT NULL REFERENCES batches(id) ON DELETE RESTRICT,
    user_id               UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    enrolled_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    status                VARCHAR(30) NOT NULL DEFAULT 'active'
        CHECK (status IN ('active','completed','transferred','withdrawn','removed')),
    completed_at          TIMESTAMPTZ,
    added_by              UUID REFERENCES users(id) ON DELETE SET NULL
);

-- One active enrollment per user per batch (partial unique index)
CREATE UNIQUE INDEX uq_batch_enrollment_active
    ON batch_enrollments(batch_id, user_id) WHERE status = 'active';

CREATE TABLE batch_transfers (
    id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id               UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    source_enrollment_id  UUID NOT NULL REFERENCES batch_enrollments(id) ON DELETE RESTRICT,
    destination_batch_id  UUID NOT NULL REFERENCES batches(id) ON DELETE RESTRICT,
    reason                TEXT,
    requested_by          UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    reviewed_by           UUID REFERENCES users(id) ON DELETE RESTRICT,
    status                VARCHAR(30) NOT NULL DEFAULT 'requested'
        CHECK (status IN ('requested','approved','rejected','cancelled','completed')),
    requested_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    reviewed_at           TIMESTAMPTZ,
    completed_at          TIMESTAMPTZ
);

CREATE TABLE batch_staff_assignments (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    batch_id        UUID NOT NULL REFERENCES batches(id) ON DELETE CASCADE,
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    assignment_type VARCHAR(30) NOT NULL
        CHECK (assignment_type IN ('instructor','mentor','assistant','coordinator')),
    assigned_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    ended_at        TIMESTAMPTZ,
    status          VARCHAR(30) NOT NULL DEFAULT 'active'
        CHECK (status IN ('active','ended','cancelled')),
    assigned_by     UUID REFERENCES users(id) ON DELETE SET NULL,
    CHECK (ended_at IS NULL OR ended_at >= assigned_at)
);

-- One active assignment per (batch, user, type) — partial unique index
CREATE UNIQUE INDEX uq_batch_staff_active
    ON batch_staff_assignments(batch_id, user_id, assignment_type)
    WHERE status = 'active';

CREATE TABLE student_groups (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    batch_id     UUID NOT NULL REFERENCES batches(id) ON DELETE CASCADE,
    name         VARCHAR(150) NOT NULL,
    group_code   VARCHAR(50) NOT NULL,
    description  TEXT,
    status       VARCHAR(30) NOT NULL DEFAULT 'active'
        CHECK (status IN ('active','inactive','archived')),
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (batch_id, group_code)
);

CREATE TABLE group_memberships (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    group_id        UUID NOT NULL REFERENCES student_groups(id) ON DELETE CASCADE,
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    joined_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    left_at         TIMESTAMPTZ,
    is_leader       BOOLEAN NOT NULL DEFAULT FALSE,
    CHECK (left_at IS NULL OR left_at >= joined_at)
);

-- One active membership per (group, user) — partial unique index
CREATE UNIQUE INDEX uq_group_membership_active
    ON group_memberships(group_id, user_id)
    WHERE left_at IS NULL;

-- Indexes
CREATE INDEX idx_batches_program ON batches(program_id, status);
CREATE INDEX idx_batches_year_status ON batches(batch_year, status);
CREATE INDEX idx_batches_curriculum ON batches(curriculum_version_id);
CREATE INDEX idx_batch_enrollments_batch ON batch_enrollments(batch_id, status);
CREATE INDEX idx_batch_enrollments_user ON batch_enrollments(user_id, status);
CREATE INDEX idx_batch_staff_batch ON batch_staff_assignments(batch_id, status);
CREATE INDEX idx_batch_staff_user ON batch_staff_assignments(user_id, status);
CREATE INDEX idx_groups_batch ON student_groups(batch_id);
CREATE INDEX idx_group_members_user ON group_memberships(user_id);

COMMIT;