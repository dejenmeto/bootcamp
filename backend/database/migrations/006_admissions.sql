-- EBMS 006: Admissions (public applications → student enrollment)
BEGIN;

CREATE TABLE program_registrations (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    applicant_user_id   UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    program_id          UUID NOT NULL REFERENCES programs(id) ON DELETE RESTRICT,
    application_number  VARCHAR(50) NOT NULL UNIQUE,
    motivation          TEXT,
    experience          TEXT,
    education_details   JSONB NOT NULL DEFAULT '{}'::jsonb,
    contact_phone       VARCHAR(40),
    submitted_at        TIMESTAMPTZ,
    status              VARCHAR(30) NOT NULL DEFAULT 'draft'
        CHECK (status IN ('draft','submitted','under_review','information_requested','approved','rejected','withdrawn','enrolled')),
    reviewed_by         UUID REFERENCES users(id) ON DELETE SET NULL,
    reviewed_at         TIMESTAMPTZ,
    review_notes        TEXT,
    enrolled_batch_id   UUID REFERENCES batches(id) ON DELETE SET NULL,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- One non-terminal application per user per program
CREATE UNIQUE INDEX uq_registration_active
    ON program_registrations(applicant_user_id, program_id)
    WHERE status IN ('draft','submitted','under_review','information_requested','approved');

CREATE TABLE registration_reviews (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    registration_id UUID NOT NULL REFERENCES program_registrations(id) ON DELETE CASCADE,
    reviewer_user_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    decision        VARCHAR(30) NOT NULL
        CHECK (decision IN ('approved','rejected','request_information','under_review')),
    comments        TEXT,
    decided_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_registrations_program_status ON program_registrations(program_id, status);
CREATE INDEX idx_registrations_applicant ON program_registrations(applicant_user_id);
CREATE INDEX idx_registrations_submitted ON program_registrations(submitted_at DESC);
CREATE INDEX idx_registration_reviews_reg ON registration_reviews(registration_id, decided_at DESC);

COMMIT;