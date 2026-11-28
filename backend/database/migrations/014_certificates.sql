-- EBMS 014: Certificates, templates, verification
BEGIN;

CREATE TABLE IF NOT EXISTS certificate_templates (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name            VARCHAR(150) NOT NULL,
    description     TEXT,
    template_data   JSONB NOT NULL DEFAULT '{}'::jsonb,
    file_id         UUID REFERENCES stored_files(id) ON DELETE SET NULL,
    status          VARCHAR(30) NOT NULL DEFAULT 'active'
        CHECK (status IN ('active','inactive','archived')),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS certificates (
    id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id              UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    program_id           UUID NOT NULL REFERENCES programs(id) ON DELETE RESTRICT,
    batch_id             UUID REFERENCES batches(id) ON DELETE SET NULL,
    template_id          UUID REFERENCES certificate_templates(id) ON DELETE SET NULL,
    certificate_number   VARCHAR(80) NOT NULL UNIQUE,
    verification_code    VARCHAR(100) NOT NULL UNIQUE,
    issued_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    issued_by            UUID REFERENCES users(id) ON DELETE SET NULL,
    file_id              UUID REFERENCES stored_files(id) ON DELETE SET NULL,
    revoked_at           TIMESTAMPTZ,
    revocation_reason    TEXT,
    status               VARCHAR(30) NOT NULL DEFAULT 'issued'
        CHECK (status IN ('issued','revoked','replaced'))
);

CREATE INDEX IF NOT EXISTS idx_certificates_user
    ON certificates(user_id, status);
CREATE INDEX IF NOT EXISTS idx_certificates_program
    ON certificates(program_id, status);
CREATE INDEX IF NOT EXISTS idx_certificates_verify
    ON certificates(verification_code);

COMMIT;