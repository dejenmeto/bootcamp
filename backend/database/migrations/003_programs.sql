-- EBMS 003: Programs and categories (single-tenant)
BEGIN;

CREATE TABLE program_categories (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name         VARCHAR(120) NOT NULL,
    code         VARCHAR(50) NOT NULL UNIQUE,
    description  TEXT,
    status       VARCHAR(30) NOT NULL DEFAULT 'active'
        CHECK (status IN ('active','inactive','archived')),
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE programs (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name             VARCHAR(200) NOT NULL,
    code             VARCHAR(50) NOT NULL UNIQUE,
    description      TEXT,
    objectives       TEXT,
    duration_weeks   INTEGER CHECK (duration_weeks IS NULL OR duration_weeks > 0),
    delivery_mode    VARCHAR(30) NOT NULL DEFAULT 'hybrid'
        CHECK (delivery_mode IN ('online','in_person','hybrid','self_paced')),
    cover_file_id    UUID REFERENCES stored_files(id) ON DELETE SET NULL,
    status           VARCHAR(30) NOT NULL DEFAULT 'draft'
        CHECK (status IN ('draft','published','paused','archived')),
    published_at     TIMESTAMPTZ,
    created_by       UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE program_category_assignments (
    program_id   UUID NOT NULL REFERENCES programs(id) ON DELETE CASCADE,
    category_id  UUID NOT NULL REFERENCES program_categories(id) ON DELETE CASCADE,
    PRIMARY KEY (program_id, category_id)
);

CREATE INDEX idx_programs_status ON programs(status);
CREATE INDEX idx_programs_category ON program_category_assignments(category_id);
CREATE INDEX idx_programs_created_at ON programs(created_at DESC);

COMMIT;