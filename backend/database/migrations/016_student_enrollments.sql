-- EBMS 016: Student enrollments (formal program enrollment per student)
-- Referenced by invoices.student_enrollment_id
BEGIN;

CREATE TABLE IF NOT EXISTS student_enrollments (
    id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id            UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    program_id         UUID NOT NULL REFERENCES programs(id) ON DELETE RESTRICT,
    registration_id    UUID REFERENCES program_registrations(id) ON DELETE SET NULL,
    enrollment_number  VARCHAR(50) NOT NULL UNIQUE,
    enrolled_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    status             VARCHAR(30) NOT NULL DEFAULT 'active'
        CHECK (status IN ('active','paused','completed','withdrawn','suspended')),
    completed_at       TIMESTAMPTZ,
    created_at         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_student_enrollments_user
    ON student_enrollments(user_id, status);
CREATE INDEX IF NOT EXISTS idx_student_enrollments_program
    ON student_enrollments(program_id, status);

-- One active enrollment per user per program
CREATE UNIQUE INDEX IF NOT EXISTS uq_student_enrollment_active
    ON student_enrollments(user_id, program_id)
    WHERE status = 'active';

COMMIT;