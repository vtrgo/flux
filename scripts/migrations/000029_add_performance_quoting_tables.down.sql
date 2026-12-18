-- Migration 000029 Down: Revert Performance Feeders Vibratory Bowl Quoting Matrix Tables

DROP TABLE IF EXISTS perf_hopper_pricing;
DROP TABLE IF EXISTS perf_center_drive_options;
DROP TABLE IF EXISTS perf_center_drives;
DROP TABLE IF EXISTS perf_multiple_hardening;
DROP TABLE IF EXISTS perf_track_gravity;
DROP TABLE IF EXISTS perf_track_vibratory;
DROP TABLE IF EXISTS perf_std_labor_hours;
DROP TABLE IF EXISTS perf_air_jets;
DROP TABLE IF EXISTS perf_bowl_coatings;
DROP TABLE IF EXISTS perf_bowl_accessories;
DROP TABLE IF EXISTS perf_bowl_adder_hours;
DROP TABLE IF EXISTS perf_bowl_base_pricing;
