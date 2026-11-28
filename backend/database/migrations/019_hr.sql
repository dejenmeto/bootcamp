-- EBMS 019: HR — departments, employees, leave requests
BEGIN;

CREATE TABLE IF NOT EXISTS departments (
    id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name                  VARCHAR(150) NOT NULL UNIQUE,
    code                  VARCHAR(50) NOT NULL UNIQUE,
    description           TEXT,
    manager_user_id       UUID REFERENCES users(id) ON DELETE SET NULL,
    status                VARCHAR(30) NOT NULL DEFAULT 'active'
        CHECK (status IN ('active', 'inactive')),
    created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS employees (
    id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id               UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE RESTRICT,
    employee_number       VARCHAR(60) NOT NULL UNIQUE,
    department_id         UUID REFERENCES departments(id) ON DELETE SET NULL,
    employment_type       VARCHAR(30) NOT NULL DEFAULT 'full_time'
        CHECK (employment_type IN ('full_time', 'part_time', 'contract', 'temporary', 'intern')),
    job_title             VARCHAR(150),
    hire_date             DATE NOT NULL,
    termination_date      DATE,
    salary_amount         NUMERIC(12,2),
    salary_currency       CHAR(3) DEFAULT 'ETB',
    employment_status     VARCHAR(30) NOT NULL DEFAULT 'active'
        CHECK (employment_status IN ('active', 'on_leave', 'terminated', 'suspended')),
    notes                 TEXT,
    created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (termination_date IS NULL OR termination_date >= hire_date)
);

CREATE INDEX IF NOT EXISTS idx_employees_department
    ON employees(department_id, employment_status);

CREATE TABLE IF NOT EXISTS leave_requests (
    id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_id           UUID NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
    leave_type            VARCHAR(50) NOT NULL
        CHECK (leave_type IN ('annual', 'sick', 'unpaid', 'maternity', 'paternity', 'bereavement', 'other')),
    start_date            DATE NOT NULL,
    end_date              DATE NOT NULL,
    reason                TEXT,
    status                VARCHAR(30) NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'approved', 'rejected', 'cancelled')),
    reviewed_by_user_id   UUID REFERENCES users(id) ON DELETE SET NULL,
    reviewed_at           TIMESTAMPTZ,
    review_notes          TEXT,
    requested_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (end_date >= start_date)
);

CREATE INDEX IF NOT EXISTS idx_leave_employee_status
    ON leave_requests(employee_id, status);

COMMIT;