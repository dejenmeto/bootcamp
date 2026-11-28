-- EBMS 015: Finance — fee structures, invoices, payments, refunds, ledger
BEGIN;

CREATE TABLE IF NOT EXISTS fee_structures (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    program_id      UUID NOT NULL REFERENCES programs(id) ON DELETE RESTRICT,
    name            VARCHAR(150) NOT NULL,
    description     TEXT,
    currency        CHAR(3) NOT NULL DEFAULT 'ETB',
    total_amount    NUMERIC(12,2) NOT NULL CHECK (total_amount >= 0),
    effective_from  DATE,
    effective_to    DATE,
    status          VARCHAR(30) NOT NULL DEFAULT 'active'
        CHECK (status IN ('active','inactive','archived')),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (effective_to IS NULL OR effective_from IS NULL OR effective_to >= effective_from)
);

CREATE INDEX IF NOT EXISTS idx_fee_structures_program
    ON fee_structures(program_id, status);

CREATE TABLE IF NOT EXISTS fee_structure_items (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    fee_structure_id UUID NOT NULL REFERENCES fee_structures(id) ON DELETE CASCADE,
    description      VARCHAR(255) NOT NULL,
    amount           NUMERIC(12,2) NOT NULL CHECK (amount >= 0),
    sequence_number  INTEGER NOT NULL CHECK (sequence_number > 0),
    UNIQUE (fee_structure_id, sequence_number)
);

CREATE TABLE IF NOT EXISTS invoices (
    id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_enrollment_id UUID REFERENCES student_enrollments(id) ON DELETE SET NULL,
    user_id              UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    program_id           UUID REFERENCES programs(id) ON DELETE SET NULL,
    batch_id             UUID REFERENCES batches(id) ON DELETE SET NULL,
    invoice_number       VARCHAR(60) NOT NULL UNIQUE,
    issue_date           DATE NOT NULL DEFAULT CURRENT_DATE,
    due_date             DATE,
    currency             CHAR(3) NOT NULL DEFAULT 'ETB',
    subtotal             NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (subtotal >= 0),
    discount_amount      NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (discount_amount >= 0),
    tax_amount           NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (tax_amount >= 0),
    total_amount         NUMERIC(12,2) NOT NULL CHECK (total_amount >= 0),
    amount_paid          NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (amount_paid >= 0),
    status               VARCHAR(30) NOT NULL DEFAULT 'issued'
        CHECK (status IN ('draft','issued','partially_paid','paid','overdue','voided','refunded')),
    notes                TEXT,
    created_by           UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (due_date IS NULL OR due_date >= issue_date)
);

CREATE INDEX IF NOT EXISTS idx_invoices_user_status
    ON invoices(user_id, status);
CREATE INDEX IF NOT EXISTS idx_invoices_batch
    ON invoices(batch_id);
CREATE INDEX IF NOT EXISTS idx_invoices_status_due
    ON invoices(status, due_date);

CREATE TABLE IF NOT EXISTS invoice_items (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    invoice_id        UUID NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
    description       VARCHAR(255) NOT NULL,
    quantity          NUMERIC(10,2) NOT NULL DEFAULT 1 CHECK (quantity > 0),
    unit_price        NUMERIC(12,2) NOT NULL CHECK (unit_price >= 0),
    line_total        NUMERIC(12,2) NOT NULL CHECK (line_total >= 0),
    fee_structure_item_id UUID REFERENCES fee_structure_items(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_invoice_items_invoice
    ON invoice_items(invoice_id);

CREATE TABLE IF NOT EXISTS payments (
    id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id               UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    payment_reference     VARCHAR(100) NOT NULL UNIQUE,
    amount                NUMERIC(12,2) NOT NULL CHECK (amount > 0),
    currency              CHAR(3) NOT NULL DEFAULT 'ETB',
    payment_method        VARCHAR(40) NOT NULL
        CHECK (payment_method IN ('cash','bank_transfer','mobile_money','card','other')),
    payment_date          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    received_by           UUID REFERENCES users(id) ON DELETE SET NULL,
    external_reference    VARCHAR(150),
    status                VARCHAR(30) NOT NULL DEFAULT 'confirmed'
        CHECK (status IN ('pending','confirmed','failed','reversed','refunded')),
    notes                 TEXT,
    created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_payments_user_date
    ON payments(user_id, payment_date DESC);
CREATE INDEX IF NOT EXISTS idx_payments_status
    ON payments(status);

CREATE TABLE IF NOT EXISTS payment_allocations (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    payment_id        UUID NOT NULL REFERENCES payments(id) ON DELETE CASCADE,
    invoice_id        UUID NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
    allocated_amount  NUMERIC(12,2) NOT NULL CHECK (allocated_amount > 0),
    allocated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_allocations_payment
    ON payment_allocations(payment_id);
CREATE INDEX IF NOT EXISTS idx_allocations_invoice
    ON payment_allocations(invoice_id);

CREATE TABLE IF NOT EXISTS refunds (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    payment_id      UUID NOT NULL REFERENCES payments(id) ON DELETE RESTRICT,
    refund_reference VARCHAR(100) NOT NULL UNIQUE,
    amount          NUMERIC(12,2) NOT NULL CHECK (amount > 0),
    reason          TEXT NOT NULL,
    status          VARCHAR(30) NOT NULL DEFAULT 'requested'
        CHECK (status IN ('requested','approved','rejected','processed','cancelled')),
    requested_by    UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    approved_by     UUID REFERENCES users(id) ON DELETE SET NULL,
    processed_at    TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_refunds_status
    ON refunds(status);

CREATE TABLE IF NOT EXISTS financial_transactions (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    transaction_type  VARCHAR(30) NOT NULL
        CHECK (transaction_type IN ('income','expense','refund','adjustment')),
    reference_type    VARCHAR(50),
    reference_id      UUID,
    amount            NUMERIC(12,2) NOT NULL CHECK (amount >= 0),
    currency          CHAR(3) NOT NULL DEFAULT 'ETB',
    transaction_date  DATE NOT NULL DEFAULT CURRENT_DATE,
    description       TEXT,
    recorded_by       UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_transactions_date
    ON financial_transactions(transaction_date DESC);
CREATE INDEX IF NOT EXISTS idx_transactions_type
    ON financial_transactions(transaction_type);

COMMIT;