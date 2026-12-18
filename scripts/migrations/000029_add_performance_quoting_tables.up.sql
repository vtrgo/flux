-- Migration 000029: Add Performance Feeders Vibratory Bowl Quoting Matrix Tables
-- Seeded directly from performance-quotes.xlsx (Data_Matrix)

CREATE TABLE IF NOT EXISTS perf_bowl_base_pricing (
    bowl_size VARCHAR(32) PRIMARY KEY,
    base_price NUMERIC(10, 2) NOT NULL DEFAULT 0,
    standard_basic_hrs NUMERIC(6, 2) NOT NULL DEFAULT 0,
    med4_3_basic_hrs NUMERIC(6, 2) NOT NULL DEFAULT 0,
    med1_2_basic_hrs NUMERIC(6, 2) NOT NULL DEFAULT 0,
    tab_mount_cost NUMERIC(10, 2) NOT NULL DEFAULT 0,
    round_drive_unit_cost NUMERIC(10, 2) NOT NULL DEFAULT 0,
    round_drive_basic_cost NUMERIC(10, 2) NOT NULL DEFAULT 0,
    round_shrouds_cost NUMERIC(10, 2) NOT NULL DEFAULT 0,
    sort_order INTEGER NOT NULL DEFAULT 0
);

INSERT INTO perf_bowl_base_pricing (bowl_size, base_price, standard_basic_hrs, med4_3_basic_hrs, med1_2_basic_hrs, tab_mount_cost, round_drive_unit_cost, round_drive_basic_cost, round_shrouds_cost, sort_order) VALUES
    ('6"', 700, 9, 12, 20, 700, 550, 700, 2175, 1),
    ('8"', 850, 9, 12, 21, 700, 650, 700, 2175, 2),
    ('10"', 900, 9, 13, 22, 700, 750, 700, 2175, 3),
    ('12"', 1150, 10, 14, 24, 800, 900, 700, 2475, 4),
    ('15"', 1350, 11, 15, 25, 1000, 1100, 725, 2475, 5),
    ('18"', 1800, 12, 17, 27, 1125, 1250, 725, 2675, 6),
    ('21"', 2350, 13, 19, 31, 1250, 1400, 850, 2675, 7),
    ('24"', 2700, 15, 23, 35, 1375, 1600, 850, 2800, 8),
    ('27"', 3150, 17, 27, 42, 1500, 1850, 975, 2800, 9),
    ('30"', 4000, 18, 33, 46, 1850, 2000, 1150, 2900, 10),
    ('36"', 4700, 20, 38, 51, 2000, 2300, 1150, 3000, 11),
    ('20" conical', 3650, 25, 31, 45, 0, 0, 0, 2675, 12),
    ('12" conical', 1700, 20, 25, 30, 775, 900, 675, 2475, 13)
ON CONFLICT (bowl_size) DO NOTHING;

CREATE TABLE IF NOT EXISTS perf_bowl_adder_hours (
    bowl_size VARCHAR(32) PRIMARY KEY,
    coatings_hrs NUMERIC(6, 2) NOT NULL DEFAULT 0,
    cascade_hrs NUMERIC(6, 2) NOT NULL DEFAULT 0,
    double_bottom_hrs NUMERIC(6, 2) NOT NULL DEFAULT 0,
    skirt_1_turn_hrs NUMERIC(6, 2) NOT NULL DEFAULT 0,
    skirt_full_track_hrs NUMERIC(6, 2) NOT NULL DEFAULT 0,
    perforated_bottom_hrs NUMERIC(6, 2) NOT NULL DEFAULT 0,
    perforated_track_hrs NUMERIC(6, 2) NOT NULL DEFAULT 0,
    tab_mount_hrs NUMERIC(6, 2) NOT NULL DEFAULT 0,
    top_weld_basic_hrs NUMERIC(6, 2) NOT NULL DEFAULT 0
);

INSERT INTO perf_bowl_adder_hours (bowl_size, coatings_hrs, cascade_hrs, double_bottom_hrs, skirt_1_turn_hrs, skirt_full_track_hrs, perforated_bottom_hrs, perforated_track_hrs, tab_mount_hrs, top_weld_basic_hrs) VALUES
    ('6"', 3, 4, 5, 0, 0, 1, 1, 6, 4),
    ('8"', 3, 4, 5, 0, 0, 1, 1, 6, 4),
    ('10"', 3, 4, 5, 3, 4, 1, 1, 6, 4),
    ('12"', 3, 4, 5, 3, 4, 1, 2, 6, 4),
    ('15"', 4, 5, 5, 3, 4, 1, 2, 6, 5),
    ('18"', 4, 5, 5, 3, 4, 1, 2, 6, 5),
    ('21"', 4, 0, 7, 4, 6, 0, 0, 9, 5),
    ('24"', 5, 0, 7, 5, 8, 0, 0, 9, 6),
    ('27"', 5, 0, 7, 5, 8, 0, 0, 9, 6),
    ('30"', 5, 0, 8, 5, 8, 0, 0, 10, 6),
    ('36"', 5, 0, 8, 5, 8, 0, 0, 10, 6)
ON CONFLICT (bowl_size) DO NOTHING;

CREATE TABLE IF NOT EXISTS perf_bowl_accessories (
    bowl_size VARCHAR(32) PRIMARY KEY,
    electro_polish NUMERIC(10, 2) NOT NULL DEFAULT 0,
    standard_teflon_local NUMERIC(10, 2) NOT NULL DEFAULT 0,
    polished_double_bottom_filled NUMERIC(10, 2) NOT NULL DEFAULT 0,
    double_bowl_bottom_filled NUMERIC(10, 2) NOT NULL DEFAULT 0,
    perforated_bottom_vacuum_port NUMERIC(10, 2) NOT NULL DEFAULT 0,
    coil_shroud NUMERIC(10, 2) NOT NULL DEFAULT 0,
    purge_gate NUMERIC(10, 2) NOT NULL DEFAULT 0,
    medical_purge_gate NUMERIC(10, 2) NOT NULL DEFAULT 0
);

INSERT INTO perf_bowl_accessories (bowl_size, electro_polish, standard_teflon_local, polished_double_bottom_filled, double_bowl_bottom_filled, perforated_bottom_vacuum_port, coil_shroud, purge_gate, medical_purge_gate) VALUES
    ('6"', 550, 825, 925, 400, 725, 325, 350, 650),
    ('8"', 600, 875, 925, 400, 725, 325, 350, 650),
    ('10"', 650, 925, 1000, 450, 800, 325, 350, 650),
    ('12"', 750, 975, 1000, 450, 800, 325, 350, 750),
    ('15"', 850, 1075, 1050, 500, 850, 325, 350, 750),
    ('18"', 950, 1200, 1125, 550, 925, 325, 450, 850),
    ('21"', 1000, 1350, 1225, 650, 975, 650, 450, 850),
    ('24"', 1150, 1500, 1350, 750, 1100, 650, 450, 950),
    ('27"', 1300, 1650, 1450, 875, 1300, 650, 450, 950),
    ('30"', 1400, 1850, 1650, 1000, 1400, 650, 450, 950),
    ('36"', 1500, 2200, 1750, 1100, 1500, 650, 450, 950)
ON CONFLICT (bowl_size) DO NOTHING;

CREATE TABLE IF NOT EXISTS perf_bowl_coatings (
    bowl_size VARCHAR(32) PRIMARY KEY,
    fda_surlyn NUMERIC(10, 2) NOT NULL DEFAULT 0,
    surlyn NUMERIC(10, 2) NOT NULL DEFAULT 0,
    ss600_100p NUMERIC(10, 2) NOT NULL DEFAULT 0,
    teflon_100p_fda NUMERIC(10, 2) NOT NULL DEFAULT 0,
    normac NUMERIC(10, 2) NOT NULL DEFAULT 0,
    keco_600_tcc NUMERIC(10, 2) NOT NULL DEFAULT 0,
    keco_600_ss NUMERIC(10, 2) NOT NULL DEFAULT 0,
    urethane_sheet_1_8 NUMERIC(10, 2) NOT NULL DEFAULT 0,
    urethane_sheet_1_4 NUMERIC(10, 2) NOT NULL DEFAULT 0
);

INSERT INTO perf_bowl_coatings (bowl_size, fda_surlyn, surlyn, ss600_100p, teflon_100p_fda, normac, keco_600_tcc, keco_600_ss, urethane_sheet_1_8, urethane_sheet_1_4) VALUES
    ('6"', 1225, 1125, 2225, 1150, 1450, 1550, 1550, 850, 0),
    ('8"', 1425, 1325, 2450, 1350, 1600, 1700, 1700, 850, 0),
    ('10"', 1725, 1650, 2800, 1650, 1800, 1900, 1900, 850, 0),
    ('12"', 2050, 1950, 3000, 1950, 2150, 2250, 2250, 950, 0),
    ('15"', 2550, 2450, 3750, 2450, 2750, 2850, 2850, 1000, 0),
    ('18"', 2800, 2700, 4250, 2700, 3250, 3350, 3350, 1075, 1850),
    ('21"', 3050, 2950, 4650, 2950, 3500, 3650, 3650, 1275, 1975),
    ('24"', 3450, 3350, 5250, 3350, 3950, 4150, 4150, 1475, 2175),
    ('27"', 3850, 3750, 5775, 3800, 4500, 4800, 4800, 1750, 2325),
    ('30"', 4150, 4050, 6275, 4100, 5000, 5300, 5300, 2050, 2675),
    ('36"', 4750, 4550, 7175, 4550, 5650, 6050, 6050, 2600, 3150)
ON CONFLICT (bowl_size) DO NOTHING;

CREATE TABLE IF NOT EXISTS perf_air_jets (
    jet_count INTEGER PRIMARY KEY,
    price NUMERIC(10, 2) NOT NULL DEFAULT 0
);

INSERT INTO perf_air_jets (jet_count, price) VALUES
    (1, 375),
    (2, 400),
    (3, 425),
    (4, 475),
    (5, 550),
    (6, 600),
    (7, 650)
ON CONFLICT (jet_count) DO NOTHING;

CREATE TABLE IF NOT EXISTS perf_std_labor_hours (
    category VARCHAR(50) PRIMARY KEY,
    bowl_only_hrs NUMERIC(6, 2) NOT NULL DEFAULT 0,
    bowl_with_track_hrs NUMERIC(6, 2) NOT NULL DEFAULT 0,
    system_hrs NUMERIC(6, 2) NOT NULL DEFAULT 0
);

INSERT INTO perf_std_labor_hours (category, bowl_only_hrs, bowl_with_track_hrs, system_hrs) VALUES
    ('Engineering', 5, 15, 20),
    ('Inspection', 2, 4, 4),
    ('Crating', 1, 2, 2)
ON CONFLICT (category) DO NOTHING;

CREATE TABLE IF NOT EXISTS perf_track_vibratory (
    length_up_to VARCHAR(32) PRIMARY KEY,
    hours NUMERIC(6, 2) NOT NULL DEFAULT 0,
    std_tc_price NUMERIC(10, 2) NOT NULL DEFAULT 0,
    polish_finish NUMERIC(10, 2) NOT NULL DEFAULT 0,
    no_cbp_purchased NUMERIC(10, 2) NOT NULL DEFAULT 0,
    quick_release_handles_std NUMERIC(10, 2) NOT NULL DEFAULT 0,
    quick_release_handles_ss NUMERIC(10, 2) NOT NULL DEFAULT 0,
    coil_shroud NUMERIC(10, 2) NOT NULL DEFAULT 0,
    ss_drive_shroud NUMERIC(10, 2) NOT NULL DEFAULT 0,
    sort_order INTEGER NOT NULL DEFAULT 0
);

INSERT INTO perf_track_vibratory (length_up_to, hours, std_tc_price, polish_finish, no_cbp_purchased, quick_release_handles_std, quick_release_handles_ss, coil_shroud, ss_drive_shroud, sort_order) VALUES
    ('12" Micro', 15, 2300, 150, 400, 75, 150, 325, 3200, 1),
    ('12" Mini', 17, 2400, 150, 400, 75, 150, 325, 2700, 2),
    ('15" Maxi', 17, 2500, 150, 400, 75, 150, 325, 2700, 3),
    ('18" 2 S/P', 17, 2600, 200, 400, 100, 200, 325, 3400, 4),
    ('24" 2 S/P', 18, 2700, 250, 400, 125, 250, 325, 3400, 5),
    ('36" 3 S/P', 19, 3100, 300, 400, 150, 300, 325, 3500, 6),
    ('48" 4 S/P', 21, 3600, 400, 450, 200, 400, 325, 3600, 7),
    ('18"-24" J/Track', 42, 6350, 0, 0, 0, 0, 300, 3400, 8)
ON CONFLICT (length_up_to) DO NOTHING;

CREATE TABLE IF NOT EXISTS perf_track_gravity (
    length_up_to VARCHAR(32) PRIMARY KEY,
    straight_hours NUMERIC(6, 2) NOT NULL DEFAULT 0,
    straight_price NUMERIC(10, 2) NOT NULL DEFAULT 0,
    down_angle_hours NUMERIC(6, 2) NOT NULL DEFAULT 0,
    down_angle_price NUMERIC(10, 2) NOT NULL DEFAULT 0,
    tube_type_1_line NUMERIC(10, 2) NOT NULL DEFAULT 0,
    tube_type_2_lines NUMERIC(10, 2) NOT NULL DEFAULT 0,
    sort_order INTEGER NOT NULL DEFAULT 0
);

INSERT INTO perf_track_gravity (length_up_to, straight_hours, straight_price, down_angle_hours, down_angle_price, tube_type_1_line, tube_type_2_lines, sort_order) VALUES
    ('12"', 14, 1800, 22, 2800, 1300, 2400, 1),
    ('18"', 17, 2200, 25, 3100, 1300, 2400, 2),
    ('24"', 17, 2300, 28, 3500, 1300, 2400, 3),
    ('36"', 19, 2600, 32, 4000, 1300, 2400, 4),
    ('48"', 25, 3400, 36, 4700, 0, 0, 5)
ON CONFLICT (length_up_to) DO NOTHING;

CREATE TABLE IF NOT EXISTS perf_multiple_hardening (
    length_up_to VARCHAR(32) PRIMARY KEY,
    hours NUMERIC(6, 2) NOT NULL DEFAULT 0,
    additional_std_track_price NUMERIC(10, 2) NOT NULL DEFAULT 0,
    harden_simple_track_price NUMERIC(10, 2) NOT NULL DEFAULT 0,
    harden_complex_track_price NUMERIC(10, 2) NOT NULL DEFAULT 0,
    sort_order INTEGER NOT NULL DEFAULT 0
);

INSERT INTO perf_multiple_hardening (length_up_to, hours, additional_std_track_price, harden_simple_track_price, harden_complex_track_price, sort_order) VALUES
    ('12"', 8, 1200, 800, 1000, 1),
    ('18"', 9, 1400, 900, 1100, 2),
    ('24"', 11, 1700, 1000, 1200, 3),
    ('36"', 12, 2100, 1100, 1300, 4),
    ('48"', 13, 2400, 1200, 1500, 5)
ON CONFLICT (length_up_to) DO NOTHING;

CREATE TABLE IF NOT EXISTS perf_center_drives (
    length VARCHAR(32) PRIMARY KEY,
    w_40mm NUMERIC(10, 2) NOT NULL DEFAULT 0,
    w_80mm NUMERIC(10, 2) NOT NULL DEFAULT 0,
    w_120mm NUMERIC(10, 2) NOT NULL DEFAULT 0,
    w_160mm NUMERIC(10, 2) NOT NULL DEFAULT 0,
    sort_order INTEGER NOT NULL DEFAULT 0
);

INSERT INTO perf_center_drives (length, w_40mm, w_80mm, w_120mm, w_160mm, sort_order) VALUES
    ('24"', 0, 0, 0, 0, 1),
    ('36"', 2300, 2400, 2600, 2700, 2),
    ('48"', 2400, 2500, 2700, 2800, 3),
    ('60"', 2500, 2600, 2800, 3000, 4),
    ('72"', 2600, 2700, 3000, 3200, 5)
ON CONFLICT (length) DO NOTHING;

CREATE TABLE IF NOT EXISTS perf_center_drive_options (
    option_name VARCHAR(100) PRIMARY KEY,
    base_price NUMERIC(10, 2) NOT NULL DEFAULT 0,
    per_foot_rate NUMERIC(10, 2) NOT NULL DEFAULT 0,
    sort_order INTEGER NOT NULL DEFAULT 0
);

INSERT INTO perf_center_drive_options (option_name, base_price, per_foot_rate, sort_order) VALUES
    ('Oriental motor and control', 1150, 0, 1),
    ('Brother AC motor & KBAC-24D AC motor controller', 1400, 0, 2),
    ('Fixed Floor Stand (24" - 36")', 500, 0, 3),
    ('Incline Floor Stand (24" - 36" ± 3")', 600, 0, 4),
    ('Adjustable/Incline Floor Stand (24" - 36" ± 6")', 675, 0, 5),
    ('Table Stand (4" - 23")', 250, 0, 6),
    ('Fixed Guide Rail up to 3"', 100, 20, 7),
    ('2 way Guide Rail', 140, 30, 8),
    ('4 way Guide Rail', 180, 45, 9)
ON CONFLICT (option_name) DO NOTHING;

CREATE TABLE IF NOT EXISTS perf_hopper_pricing (
    category VARCHAR(32) NOT NULL,
    item_name VARCHAR(100) NOT NULL,
    cu_ft_025 NUMERIC(10, 2) NOT NULL DEFAULT 0,
    cu_ft_050 NUMERIC(10, 2) NOT NULL DEFAULT 0,
    cu_ft_100 NUMERIC(10, 2) NOT NULL DEFAULT 0,
    cu_ft_200 NUMERIC(10, 2) NOT NULL DEFAULT 0,
    cu_ft_300 NUMERIC(10, 2) NOT NULL DEFAULT 0,
    cu_ft_500 NUMERIC(10, 2) NOT NULL DEFAULT 0,
    sort_order INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (category, item_name)
);

INSERT INTO perf_hopper_pricing (category, item_name, cu_ft_025, cu_ft_050, cu_ft_100, cu_ft_200, cu_ft_300, cu_ft_500, sort_order) VALUES
    ('hopper', 'VP hoppers Tooled', 0, 0, 2400, 2500, 2600, 2700, 1),
    ('hopper', 'VP hopper List', 0, 0, 3500, 3600, 3700, 3800, 2),
    ('hopper', 'Conveyor hopper (add $800 for list)', 4500, 4600, 5000, 5050, 5100, 5400, 3),
    ('hopper', 'S.S. Tooled', 1950, 2000, 0, 0, 0, 0, 4),
    ('hopper', 'S.S. List', 2250, 2350, 0, 0, 0, 0, 5),
    ('hopper', 'S.S. Low Profile Tray Style', 1950, 2000, 3300, 3400, 0, 0, 6),
    ('hopper', 'Non-contact level control w/o hopper', 650, 0, 0, 0, 0, 0, 7),
    ('hopper', 'Hopper bin low level', 650, 0, 0, 0, 0, 0, 8),
    ('hopper', 'Hopper Drive unit Shroud SS', 1850, 1850, 1850, 1850, 1850, 1850, 9),
    ('hopper', 'Coil Shroud', 325, 325, 325, 325, 325, 325, 10),
    ('accessory', 'Lexan Cover', 675, 675, 725, 725, 825, 825, 11),
    ('accessory', 'Floor Stands Tooled', 675, 675, 775, 775, 875, 875, 12),
    ('accessory', 'Floor Stands List', 900, 900, 1000, 1000, 1100, 1100, 13),
    ('accessory', 'Castors Tooled', 800, 800, 800, 800, 800, 800, 14),
    ('accessory', 'Castors List', 1000, 1000, 1000, 1000, 1000, 1000, 15),
    ('accessory', 'Sunnex Leveling Castors', 1200, 1200, 1200, 1200, 1200, 1200, 16),
    ('accessory', 'Quick Dump', 650, 650, 700, 700, 700, 700, 17),
    ('accessory', 'Poly-Coat', 825, 825, 925, 925, 1000, 1000, 18)
ON CONFLICT (category, item_name) DO NOTHING;
