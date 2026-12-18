-- Migration 000030: Add Performance Feeders Saved Quotes Table

CREATE SEQUENCE IF NOT EXISTS perf_quote_seq START 1;

CREATE TABLE IF NOT EXISTS perf_quotes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    quote_number VARCHAR(32) UNIQUE NOT NULL,
    business_unit VARCHAR(64) NOT NULL DEFAULT 'Performance Feeders',
    customer_name VARCHAR(255) NOT NULL,
    project_name VARCHAR(255) NOT NULL DEFAULT '',
    contact_name VARCHAR(255) NOT NULL DEFAULT '',
    status VARCHAR(32) NOT NULL DEFAULT 'draft',
    config JSONB NOT NULL,
    breakdown JSONB NOT NULL,
    total_system_cost NUMERIC(12, 2) NOT NULL DEFAULT 0,
    quote_price NUMERIC(12, 2) NOT NULL DEFAULT 0,
    notes TEXT NOT NULL DEFAULT '',
    created_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_perf_quotes_created_at ON perf_quotes(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_perf_quotes_status ON perf_quotes(status);
