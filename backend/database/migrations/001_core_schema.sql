-- EBMS 001: Core schema (single-tenant)
BEGIN;

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ============================================================
-- PLATFORM PROFILE (singleton, id must be 1)
-- ============================================================
CREATE TABLE organization_profile (
    id               SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
    name             VARCHAR(200) NOT NULL,
    legal_name       VARCHAR(250),
    description      TEXT,
    logo_file_id     UUID,
    website_url      TEXT,
    contact_email    VARCHAR(255),
    contact_phone    VARCHAR(40),
    country_code     CHAR(2) NOT NULL DEFAULT 'ET',
    timezone         VARCHAR(80) NOT NULL DEFAULT 'Africa/Addis_Ababa',
    default_currency CHAR(3) NOT NULL DEFAULT 'ETB',
    branding         JSONB NOT NULL DEFAULT '{}'::jsonb,
    settings         JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO organization_profile (name) VALUES ('My Bootcamp');

CREATE TABLE platform_settings (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    setting_key   VARCHAR(150) NOT NULL UNIQUE,
    setting_value JSONB NOT NULL DEFAULT '{}'::jsonb,
    description   TEXT,
    is_public     BOOLEAN NOT NULL DEFAULT FALSE,
    updated_by    UUID,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- USERS
-- ============================================================
CREATE TABLE users (
    id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email                VARCHAR(255) NOT NULL,
    password_hash        TEXT,
    email_verified_at    TIMESTAMPTZ,
    phone                VARCHAR(40),
    phone_verified_at    TIMESTAMPTZ,
    account_status       VARCHAR(30) NOT NULL DEFAULT 'active'
        CHECK (account_status IN ('pending','active','locked','suspended','disabled')),
    last_login_at        TIMESTAMPTZ,
    password_changed_at  TIMESTAMPTZ,
    must_change_password BOOLEAN NOT NULL DEFAULT FALSE,
    created_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at           TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX uq_users_email_lower ON users (LOWER(email));

CREATE TABLE user_profiles (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id           UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    first_name        VARCHAR(100) NOT NULL,
    middle_name       VARCHAR(100),
    last_name         VARCHAR(100) NOT NULL,
    display_name      VARCHAR(200),
    date_of_birth     DATE,
    gender            VARCHAR(30),
    avatar_file_id    UUID,
    address_line      TEXT,
    city              VARCHAR(100),
    region            VARCHAR(100),
    country_code      CHAR(2),
    bio               TEXT,
    emergency_contact JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- RBAC (global roles)
-- ============================================================
CREATE TABLE roles (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    role_code      VARCHAR(80) NOT NULL UNIQUE,
    name           VARCHAR(120) NOT NULL,
    description    TEXT,
    is_system_role BOOLEAN NOT NULL DEFAULT FALSE,
    status         VARCHAR(20) NOT NULL DEFAULT 'active'
        CHECK (status IN ('active','inactive')),
    created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE permissions (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    permission_code VARCHAR(150) NOT NULL UNIQUE,
    module          VARCHAR(80) NOT NULL,
    action          VARCHAR(80) NOT NULL,
    description     TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE role_permissions (
    role_id       UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    permission_id UUID NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
    granted_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (role_id, permission_id)
);

CREATE TABLE user_roles (
    user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role_id     UUID NOT NULL REFERENCES roles(id) ON DELETE RESTRICT,
    assigned_by UUID REFERENCES users(id) ON DELETE SET NULL,
    assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (user_id, role_id)
);

CREATE INDEX idx_user_roles_role ON user_roles(role_id);

-- ============================================================
-- AUTH
-- ============================================================
CREATE TABLE refresh_tokens (
    id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id              UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash           TEXT NOT NULL UNIQUE,
    family_id            UUID NOT NULL,
    device_info          JSONB NOT NULL DEFAULT '{}'::jsonb,
    ip_address           INET,
    expires_at           TIMESTAMPTZ NOT NULL,
    revoked_at           TIMESTAMPTZ,
    replaced_by_token_id UUID REFERENCES refresh_tokens(id) ON DELETE SET NULL,
    created_at           TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_refresh_tokens_user_expiry ON refresh_tokens(user_id, expires_at);

CREATE TABLE login_attempts (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID REFERENCES users(id) ON DELETE SET NULL,
    email_attempted VARCHAR(255),
    ip_address      INET,
    succeeded       BOOLEAN NOT NULL DEFAULT FALSE,
    failure_reason  VARCHAR(150),
    attempted_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_login_attempts_email_time
    ON login_attempts(LOWER(email_attempted), attempted_at DESC);

CREATE TABLE password_reset_tokens (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ NOT NULL,
    used_at    TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- FILES
-- ============================================================
CREATE TABLE stored_files (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    uploaded_by      UUID REFERENCES users(id) ON DELETE SET NULL,
    original_name    VARCHAR(255) NOT NULL,
    storage_provider VARCHAR(50) NOT NULL,
    storage_key      TEXT NOT NULL,
    mime_type        VARCHAR(150) NOT NULL,
    file_size        BIGINT NOT NULL CHECK (file_size >= 0),
    checksum         VARCHAR(128),
    visibility       VARCHAR(30) NOT NULL DEFAULT 'private'
        CHECK (visibility IN ('private','internal','public','restricted')),
    status           VARCHAR(30) NOT NULL DEFAULT 'active'
        CHECK (status IN ('active','quarantined','deleted','archived')),
    created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_stored_files_status ON stored_files(status);

ALTER TABLE organization_profile
    ADD CONSTRAINT fk_org_logo
    FOREIGN KEY (logo_file_id) REFERENCES stored_files(id) ON DELETE SET NULL;

ALTER TABLE user_profiles
    ADD CONSTRAINT fk_profile_avatar
    FOREIGN KEY (avatar_file_id) REFERENCES stored_files(id) ON DELETE SET NULL;

-- ============================================================
-- SEED: system roles
-- ============================================================
INSERT INTO roles (role_code, name, description, is_system_role) VALUES
    ('super_admin', 'Super Administrator', 'Full platform access', TRUE),
    ('instructor',  'Instructor',          'Teaches batches, grades assessments', TRUE),
    ('mentor',      'Mentor',              'Supports students, reviews projects', TRUE),
    ('student',     'Student',             'Enrolled learner', TRUE),
    ('accountant',  'Accountant',          'Manages fees, invoices, payments', TRUE),
    ('hr',          'HR Personnel',        'Manages employees, departments, leave', TRUE);

COMMIT;