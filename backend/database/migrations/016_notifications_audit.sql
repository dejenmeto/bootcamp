-- EBMS 018: Notifications, preferences, audit log
BEGIN;

CREATE TABLE IF NOT EXISTS notifications (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id          UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    notification_type VARCHAR(60) NOT NULL,
    title            VARCHAR(200) NOT NULL,
    body             TEXT NOT NULL,
    link_url         VARCHAR(500),
    metadata         JSONB NOT NULL DEFAULT '{}'::jsonb,
    is_read          BOOLEAN NOT NULL DEFAULT FALSE,
    read_at          TIMESTAMPTZ,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_unread
    ON notifications(user_id, is_read, created_at DESC);

CREATE TABLE IF NOT EXISTS notification_preferences (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id           UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    notification_type VARCHAR(60) NOT NULL,
    email_enabled     BOOLEAN NOT NULL DEFAULT TRUE,
    in_app_enabled    BOOLEAN NOT NULL DEFAULT TRUE,
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(user_id, notification_type)
);

CREATE TABLE IF NOT EXISTS email_deliveries (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    notification_id   UUID REFERENCES notifications(id) ON DELETE CASCADE,
    recipient_email   VARCHAR(255) NOT NULL,
    subject           VARCHAR(300) NOT NULL,
    provider          VARCHAR(50),
    external_id       VARCHAR(200),
    status            VARCHAR(30) NOT NULL DEFAULT 'queued'
        CHECK (status IN ('queued','sent','delivered','bounced','failed')),
    error             TEXT,
    sent_at           TIMESTAMPTZ,
    delivered_at      TIMESTAMPTZ,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_email_deliveries_status
    ON email_deliveries(status, created_at DESC);

CREATE TABLE IF NOT EXISTS audit_logs (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    actor_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    action        VARCHAR(80) NOT NULL,
    entity_type   VARCHAR(60) NOT NULL,
    entity_id     UUID,
    before        JSONB,
    after         JSONB,
    ip_address    INET,
    user_agent    TEXT,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_entity
    ON audit_logs(entity_type, entity_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_actor
    ON audit_logs(actor_user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_action_time
    ON audit_logs(action, created_at DESC);

COMMIT;