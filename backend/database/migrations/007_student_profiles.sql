-- EBMS 007: Student profiles (missing from 001_core_schema)
-- Required by admissions (Module 5) and any enrollment flow.
BEGIN;

CREATE TABLE IF NOT EXISTS student_profiles (
    id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id            UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE RESTRICT,
    student_number     VARCHAR(50) NOT NULL UNIQUE,
    admission_date     DATE,
    education_level    VARCHAR(100),
    education_details  JSONB NOT NULL DEFAULT '{}'::jsonb,
    guardian_name      VARCHAR(200),
    guardian_phone     VARCHAR(40),
    emergency_contact  JSONB NOT NULL DEFAULT '{}'::jsonb,
    status             VARCHAR(30) NOT NULL DEFAULT 'active'
        CHECK (status IN ('active','inactive','graduated','suspended','withdrawn')),
    created_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_student_profiles_user
    ON student_profiles(user_id);

CREATE INDEX IF NOT EXISTS idx_student_profiles_status
    ON student_profiles(status);

COMMIT;