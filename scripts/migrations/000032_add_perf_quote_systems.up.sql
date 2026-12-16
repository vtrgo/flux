-- Migration 000032: Support multiple systems/feeders per Performance Feeders quote

CREATE TABLE IF NOT EXISTS perf_quote_systems (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    quote_id UUID NOT NULL REFERENCES perf_quotes(id) ON DELETE CASCADE,
    sort_order INTEGER NOT NULL DEFAULT 0,
    system_name VARCHAR(255) NOT NULL DEFAULT '',
    quantity INTEGER NOT NULL DEFAULT 1,
    config JSONB NOT NULL,
    breakdown JSONB NOT NULL,
    unit_system_cost NUMERIC(12, 2) NOT NULL DEFAULT 0,
    unit_quote_price NUMERIC(12, 2) NOT NULL DEFAULT 0,
    line_total_price NUMERIC(12, 2) NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_perf_quote_systems_quote_id ON perf_quote_systems(quote_id, sort_order);

-- Backfill existing single-system quotes into perf_quote_systems
INSERT INTO perf_quote_systems (
    quote_id, sort_order, system_name, quantity, config, breakdown,
    unit_system_cost, unit_quote_price, line_total_price
)
SELECT
    pq.id,
    1,
    COALESCE(NULLIF(pq.project_name, ''), COALESCE(pq.config->>'bowl_size', 'Vibratory Bowl') || ' Feeder System'),
    1,
    pq.config,
    pq.breakdown,
    pq.total_system_cost,
    pq.quote_price,
    pq.quote_price
FROM perf_quotes pq
WHERE NOT EXISTS (
    SELECT 1 FROM perf_quote_systems pqs WHERE pqs.quote_id = pq.id
);
