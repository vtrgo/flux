-- Migration 000031: Add formal quotation document_fields JSONB column to perf_quotes

ALTER TABLE perf_quotes
ADD COLUMN IF NOT EXISTS document_fields JSONB NOT NULL DEFAULT '{}'::jsonb;
