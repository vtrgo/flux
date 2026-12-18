-- Migration 000033 Down: Revert Performance Feeders Extended Quoting Tables

DROP TABLE IF EXISTS perf_catalog_items;
DROP TABLE IF EXISTS perf_common_base_plates;
DROP TABLE IF EXISTS perf_sound_enclosures;
DROP TABLE IF EXISTS perf_controllers;
DROP TABLE IF EXISTS perf_spring_separators;
DROP TABLE IF EXISTS perf_vertical_elevators;
DROP TABLE IF EXISTS perf_hoppmann_prefeeders;
