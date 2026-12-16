-- Migration 000031 Down: Remove document_fields from perf_quotes

ALTER TABLE perf_quotes
DROP COLUMN IF EXISTS document_fields;
