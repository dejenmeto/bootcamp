-- EBMS 002: Profile module enhancements
BEGIN;

-- Add any missing columns the profile page needs
ALTER TABLE organization_profile
    ADD COLUMN IF NOT EXISTS tagline VARCHAR(200),
    ADD COLUMN IF NOT EXISTS address_line TEXT,
    ADD COLUMN IF NOT EXISTS city VARCHAR(100);

-- Ensure id=1 row exists (idempotent — safe to re-run)
INSERT INTO organization_profile (id, name)
VALUES (1, 'My Bootcamp')
ON CONFLICT (id) DO NOTHING;

COMMIT;