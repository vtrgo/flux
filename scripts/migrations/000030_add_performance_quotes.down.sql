-- Migration 000030 Down: Revert Performance Feeders Saved Quotes Table

DROP TABLE IF EXISTS perf_quotes;
DROP SEQUENCE IF EXISTS perf_quote_seq;
