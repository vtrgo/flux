-- Migration 000033: Add Performance Feeders Extended Quoting Tables
-- Seeded from performance-quotes-table-updates.xlsx (tables sheet, rows 229-481)

CREATE TABLE IF NOT EXISTS perf_hoppmann_prefeeders (
    model_name VARCHAR(64) PRIMARY KEY,
    base_price NUMERIC(10, 2) NOT NULL DEFAULT 0,
    ext_18_price NUMERIC(10, 2) NOT NULL DEFAULT 0,
    ext_24_price NUMERIC(10, 2) NOT NULL DEFAULT 0,
    ext_36_price NUMERIC(10, 2) NOT NULL DEFAULT 0,
    ext_54_price NUMERIC(10, 2) NOT NULL DEFAULT 0,
    cleats_cover_price NUMERIC(10, 2) NOT NULL DEFAULT 0,
    bin_cover_price NUMERIC(10, 2) NOT NULL DEFAULT 0,
    sort_order INTEGER NOT NULL DEFAULT 0
);

INSERT INTO perf_hoppmann_prefeeders (model_name, base_price, ext_18_price, ext_24_price, ext_36_price, ext_54_price, cleats_cover_price, bin_cover_price, sort_order) VALUES
    ('LB-01 (1 cu ft)', 6100.0, 0.0, 0.0, 0.0, 0.0, 0.0, 825.0, 1),
    ('LB-03 (3 cu ft)', 6900.0, 0.0, 0.0, 0.0, 0.0, 0.0, 925.0, 2),
    ('LB-6 (6 cu ft)', 7600.0, 0.0, 0.0, 0.0, 0.0, 0.0, 925.0, 3),
    ('Yes (ET-02)', 10150.0, 0.0, 0.0, 0.0, 0.0, 0.0, 925.0, 4),
    ('EP-04 (4 cu ft)', 11350.0, 12150.0, 12250.0, 12450.0, 13050.0, 925.0, 1650.0, 5),
    ('EP-6 (6 cu ft)', 12250.0, 13050.0, 13150.0, 13350.0, 13590.0, 925.0, 1650.0, 6),
    ('EP-08 (8 cu ft)', 12650.0, 13550.0, 0.0, 13850.0, 14450.0, 975.0, 1750.0, 7),
    ('EP-15 (15 cu ft)', 13550.0, 14450.0, 0.0, 14750.0, 15350.0, 975.0, 1750.0, 8),
    ('EP-25 (25 cu ft)', 13750.0, 14550.0, 0.0, 14850.0, 15450.0, 975.0, 1750.0, 9),
    ('EP-10 (10 cu ft)', 16050.0, 17150.0, 0.0, 17450.0, 17950.0, 1050.0, 2000.0, 10),
    ('EP-20 (20 cu ft)', 17250.0, 18350.0, 0.0, 18650.0, 19150.0, 1050.0, 2000.0, 11),
    ('EP-30 (30 cu ft)', 17750.0, 19050.0, 0.0, 19350.0, 19850.0, 1050.0, 2000.0, 12),
    ('EP-35 (35 cu ft)', 21350.0, 22550.0, 0.0, 23150.0, 24150.0, 1250.0, 2500.0, 13),
    ('EP-50 (50 cu ft)', 22850.0, 24150.0, 0.0, 24750.0, 25750.0, 1250.0, 2500.0, 14)
ON CONFLICT (model_name) DO NOTHING;

CREATE TABLE IF NOT EXISTS perf_vertical_elevators (
    capacity VARCHAR(32) PRIMARY KEY,
    base_price NUMERIC(10, 2) NOT NULL DEFAULT 0,
    low_bin_price NUMERIC(10, 2) NOT NULL DEFAULT 0,
    leveling_1_price NUMERIC(10, 2) NOT NULL DEFAULT 0,
    leveling_2_price NUMERIC(10, 2) NOT NULL DEFAULT 0,
    polycarb_price NUMERIC(10, 2) NOT NULL DEFAULT 0,
    ss_bearing_price NUMERIC(10, 2) NOT NULL DEFAULT 0,
    electro_polish_price NUMERIC(10, 2) NOT NULL DEFAULT 0,
    sort_order INTEGER NOT NULL DEFAULT 0
);

INSERT INTO perf_vertical_elevators (capacity, base_price, low_bin_price, leveling_1_price, leveling_2_price, polycarb_price, ss_bearing_price, electro_polish_price, sort_order) VALUES
    ('3 cu ft', 13650.0, 700.0, 500.0, 600.0, 2300.0, 2400.0, 2900.0, 1),
    ('5 cu ft', 14250.0, 700.0, 500.0, 600.0, 2300.0, 2400.0, 2900.0, 2),
    ('9 cu ft', 17950.0, 700.0, 500.0, 600.0, 2400.0, 2400.0, 3100.0, 3)
ON CONFLICT (capacity) DO NOTHING;

CREATE TABLE IF NOT EXISTS perf_spring_separators (
    model_name VARCHAR(100) PRIMARY KEY,
    tooled_price NUMERIC(10, 2) NOT NULL DEFAULT 0,
    controller_price NUMERIC(10, 2) NOT NULL DEFAULT 0,
    risers_price NUMERIC(10, 2) NOT NULL DEFAULT 0,
    modify_to_bowl_price NUMERIC(10, 2) NOT NULL DEFAULT 0,
    sort_order INTEGER NOT NULL DEFAULT 0
);

INSERT INTO perf_spring_separators (model_name, tooled_price, controller_price, risers_price, modify_to_bowl_price, sort_order) VALUES
    ('Model PSS-6 (Steel drum, constant speed 110V)', 2800.0, 0.0, 300.0, 1250.0, 1),
    ('Model PSS-9U (Urethane drum, variable speed 110V)', 4500.0, 650.0, 300.0, 1250.0, 2)
ON CONFLICT (model_name) DO NOTHING;

CREATE TABLE IF NOT EXISTS perf_controllers (
    brand VARCHAR(50) NOT NULL,
    model_name VARCHAR(100) NOT NULL,
    voltage_or_type VARCHAR(64) NOT NULL DEFAULT '',
    description VARCHAR(255) NOT NULL DEFAULT '',
    price NUMERIC(10, 2) NOT NULL DEFAULT 0,
    sort_order INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (brand, model_name)
);

INSERT INTO perf_controllers (brand, model_name, voltage_or_type, description, price, sort_order) VALUES
    ('PFI', 'PF-11 DCPM (Dart)', 'DC', 'Standard Dart DC motor controller', 600, 1),
    ('PFI', 'PF-111 DCPM (Dart)', 'DC', 'Dart DC motor controller', 750, 2),
    ('PFI', 'KBAC-24D', 'AC', 'KBAC-24D AC motor controller', 650, 3),
    ('PFI', 'Lexan box cover', 'Option', 'Lexan box cover', 175, 4),
    ('PFI', 'Painted control box', 'Option', 'Painted control box', 175, 5),
    ('PFI', 'PFN-1.1', '110V', 'Bowl only (w/sensor and air jacks)', 800.0, 6),
    ('PFI', 'PFN-1.1-I', '110V', 'Inline only (no M12 jacks)', 750.0, 7),
    ('PFI', 'PFN-1.1-H', '110V', 'Hopper only (w/sensor and enable jacks)', 800.0, 8),
    ('PFI', 'PFN-1.1-A', '110V', 'Bowl ( w/dual air blowoffs)', 1150.0, 9),
    ('PFI', 'PFN-1.1-CI', '110V', '', 800.0, 10),
    ('PFI', 'PFN-2.1-I', '110V', 'Bowl and inline only', 1025.0, 11),
    ('PFI', 'PFN-2.1-IA', '110V', 'Bowl and Inline (w/dual air blowoffs)', 1275.0, 12),
    ('PFI', 'PFN-2.1-H', '110V', 'Bowl and Hopper only', 1125.0, 13),
    ('PFI', 'PFN-2.1-HA', '110V', 'Bowl and Hopper only (w/dual air blowoffs)', 1425.0, 14),
    ('PFI', 'PFN-2.1-CI', '110V', '', 1000.0, 15),
    ('PFI', 'PFN-3.1', '110V', 'Bowl, Inline, and Hopper', 1375.0, 16),
    ('PFI', 'PFN-3.1-A', '110V', 'Bowl, Inline, and Hopper (w/dual air blowoffs)', 1575.0, 17),
    ('PFI', 'PFN-3.1-CI', '110V', 'Customer Interface (bowl, inline, hopper', 1300.0, 18),
    ('PFI', 'PFN-100.1', '220V', 'Bowl only with sensor and air jack', 800.0, 19),
    ('PFI', 'PFN-100.1-I', '220V', 'Inline only (no M12 jacks)', 750.0, 20),
    ('PFI', 'PFN-100.1H', '220V', 'Hopper only (w/sensor and enable jacks)', 800.0, 21),
    ('PFI', 'PFN-100.1A', '220V', 'Bowl ( w/dual air blowoffs)', 1150.0, 22),
    ('PFI', 'PFN-100.1-CI', '220V', '', 800.0, 23),
    ('PFI', 'PFN-200.1-I', '220V', 'Bowl and inline only', 1025.0, 24),
    ('PFI', 'PFN-200.1-IA', '220V', 'Bowl and Inline (w/dual air blowoffs)', 1275.0, 25),
    ('PFI', 'PFN-200.1-H', '220V', 'Bowl and Hopper only', 1125.0, 26),
    ('PFI', 'PFN-200.1-HA', '220V', 'Bowl and Hopper only (w/dual air blowoffs)', 1425.0, 27),
    ('PFI', 'PFN-200.1-CI', '220V', '', 1000.0, 28),
    ('PFI', 'PFN-300.1', '220V', 'Bowl, Inline, and Hopper', 1375.0, 29),
    ('PFI', 'PFN-300.1-A', '220V', 'Bowl, Inline, and Hopper (w/dual air blowoffs)', 1575.0, 30),
    ('PFI', 'PFN-300-CI', '220V', 'Customer Interface (bowl, inline, hopper)', 1300.0, 31),
    ('PFI', 'PFN-2.1-I modified for J-Track', '110V', 'Modified for J-Track', 1875, 32),
    ('PFI', 'PFN-3.1 modified for J-Track', '110V', 'Modified for J-Track', 2200, 33),
    ('PFI', 'Turck I/O TBEN-L4-16DXP', 'I/O', 'Check current pricing', 1600, 34),
    ('REO', 'MFS-368', 'Variable Freq 110V/220V 8A', 'REO Variable Frequency', 2400.0, 35),
    ('REO', 'MFS-368 with SW-70', 'Variable Freq 110V/220V 8A', 'REO Variable Frequency', 2900.0, 36),
    ('REO', 'MFS-368/368', 'Variable Freq 110V/220V 8A', 'REO Variable Frequency', 4200.0, 37),
    ('REO', 'MFS-368/368 with SW-70', 'Variable Freq 110V/220V 8A', 'REO Variable Frequency', 4700.0, 38),
    ('REO', 'MFS-368/368/368', 'Variable Freq 110V/220V 8A', 'REO Variable Frequency', 6000.0, 39),
    ('REO', 'MFS-368/368/368 with SW-70', 'Variable Freq 110V/220V 8A', 'REO Variable Frequency', 6500.0, 40),
    ('REO', 'MTS-441', 'Fixed Freq 110V/220V', 'REO Fixed Frequency', 1325.0, 41),
    ('REO', 'MTS-442', 'Fixed Freq 110V/220V', 'REO Fixed Frequency', 1700.0, 42),
    ('REO', 'MTS-443', 'Fixed Freq 110V/220V', 'REO Fixed Frequency', 2350.0, 43),
    ('REO', 'SW-70 accelerometer w/ mounting bracket', 'Option', 'REO accelerometer option', 500, 44),
    ('REO UL', 'MFS-368', 'Variable Freq 110V/220V 8A', 'REO UL Listed Variable Frequency', 2650.0, 45),
    ('REO UL', 'MFS-368 with SW-70', 'Variable Freq 110V/220V 8A', 'REO UL Listed Variable Frequency', 3150.0, 46),
    ('REO UL', 'MFS-368/368', 'Variable Freq 110V/220V 8A', 'REO UL Listed Variable Frequency', 4500.0, 47),
    ('REO UL', 'MFS-368/368 with SW-70', 'Variable Freq 110V/220V 8A', 'REO UL Listed Variable Frequency', 5100.0, 48),
    ('REO UL', 'MFS-368/368/368', 'Variable Freq 110V/220V 8A', 'REO UL Listed Variable Frequency', 6500.0, 49),
    ('REO UL', 'MFS-368/368/368 with SW-70', 'Variable Freq 110V/220V 8A', 'REO UL Listed Variable Frequency', 7100.0, 50),
    ('Rodix', 'VF-9 Auto Tune (SINGLE)', 'Variable Freq 110V/220V', 'Rodix Variable Frequency', 1400.0, 51),
    ('Rodix', 'VF-39 (DUAL)', 'Variable Freq 110V/220V', 'Rodix Variable Frequency', 2375.0, 52),
    ('Rodix', 'VF-393 (TRIPLE)', 'Variable Freq 110V/220V', 'Rodix Variable Frequency', 2950.0, 53),
    ('Rodix', 'VF-3 (3 amp single) w/accel.', 'Variable Freq 110V/220V', 'Rodix Variable Frequency', 1750.0, 54),
    ('Rodix', 'AB box for blow offs', 'Variable Freq 110V/220V', 'Rodix Variable Frequency', 825.0, 55),
    ('Rodix', 'FC-201  (SINGLE) Nema-12', 'Fixed Freq 110V/220V', 'Rodix Fixed Frequency', 1075.0, 56),
    ('Rodix', 'FC-201-2 (DUAL)Nema -12', 'Fixed Freq 110V/220V', 'Rodix Fixed Frequency', 1575.0, 57),
    ('Rodix', 'FC-201-3(TRIPLE)Nema-12', 'Fixed Freq 110V/220V', 'Rodix Fixed Frequency', 2150.0, 58),
    ('Rodix', 'FC-200  (SINGLE)NEMA-1', 'Fixed Freq 110V/220V', 'Rodix Fixed Frequency', 975.0, 59),
    ('Rodix', 'FC-200-2  (DUAL)NEMA-1', 'Fixed Freq 110V/220V', 'Rodix Fixed Frequency', 1475.0, 60),
    ('Rodix', 'FC-200-3  (TRIPLE)NEMA-1', 'Fixed Freq 110V/220V', 'Rodix Fixed Frequency', 1950.0, 61),
    ('Rodix', 'Accelerometer w/ mounting bracket', 'Option', 'Rodix accelerometer option', 300, 62),
    ('Wiring Adder', 'Customer control via IFM I/O Block', 'Option', 'IFM I/O block customer control wiring', 500, 63),
    ('Wiring Adder', 'Customer control via Junction Box', 'Option', 'Junction box customer control wiring', 1100, 64)
ON CONFLICT (brand, model_name) DO NOTHING;

CREATE TABLE IF NOT EXISTS perf_sound_enclosures (
    bowl_size VARCHAR(32) PRIMARY KEY,
    double_panel_price NUMERIC(10, 2) NOT NULL DEFAULT 0,
    standard_foam_price NUMERIC(10, 2) NOT NULL DEFAULT 0,
    sealed_edge_foam_adder NUMERIC(10, 2) NOT NULL DEFAULT 0,
    hinged_dust_cover_price NUMERIC(10, 2) NOT NULL DEFAULT 0,
    sort_order INTEGER NOT NULL DEFAULT 0
);

INSERT INTO perf_sound_enclosures (bowl_size, double_panel_price, standard_foam_price, sealed_edge_foam_adder, hinged_dust_cover_price, sort_order) VALUES
    ('6"', 0.0, 2700.0, 500.0, 1350.0, 1),
    ('8"', 0.0, 2800.0, 500.0, 1350.0, 2),
    ('10"', 0.0, 2900.0, 500.0, 1450.0, 3),
    ('12"', 0.0, 3100.0, 600.0, 1550.0, 4),
    ('15"', 0.0, 3400.0, 600.0, 1650.0, 5),
    ('18"', 0.0, 3750.0, 800.0, 1750.0, 6),
    ('21"', 10550.0, 4050.0, 800.0, 1850.0, 7),
    ('24"', 11450.0, 4350.0, 950.0, 1950.0, 8),
    ('27"', 12300.0, 4700.0, 950.0, 0.0, 9),
    ('30"', 13200.0, 5100.0, 1150.0, 0.0, 10),
    ('36"', 14500.0, 5450.0, 1150.0, 0.0, 11)
ON CONFLICT (bowl_size) DO NOTHING;

CREATE TABLE IF NOT EXISTS perf_common_base_plates (
    bowl_size VARCHAR(32) PRIMARY KEY,
    bowl_gravity_track NUMERIC(10, 2) NOT NULL DEFAULT 0,
    bowl_inline_or_hopper NUMERIC(10, 2) NOT NULL DEFAULT 0,
    bowl_inline_and_hopper NUMERIC(10, 2) NOT NULL DEFAULT 0,
    requires_fm_hopper BOOLEAN NOT NULL DEFAULT FALSE,
    end_stop_mechanism_adder NUMERIC(10, 2) NOT NULL DEFAULT 0,
    blanchard_inline_or_hopper_adder NUMERIC(10, 2) NOT NULL DEFAULT 0,
    blanchard_inline_and_hopper_adder NUMERIC(10, 2) NOT NULL DEFAULT 0,
    ispm_crate_est NUMERIC(10, 2) NOT NULL DEFAULT 0,
    sort_order INTEGER NOT NULL DEFAULT 0
);

INSERT INTO perf_common_base_plates (bowl_size, bowl_gravity_track, bowl_inline_or_hopper, bowl_inline_and_hopper, requires_fm_hopper, end_stop_mechanism_adder, blanchard_inline_or_hopper_adder, blanchard_inline_and_hopper_adder, ispm_crate_est, sort_order) VALUES
    ('6"', 775.0, 875.0, 975.0, FALSE, 200.0, 400.0, 550.0, 500.0, 1),
    ('8"', 825.0, 925.0, 1025.0, FALSE, 200.0, 450.0, 600.0, 550.0, 2),
    ('10"', 850.0, 950.0, 1050.0, FALSE, 200.0, 500.0, 650.0, 600.0, 3),
    ('12"', 875.0, 975.0, 1175.0, FALSE, 250.0, 600.0, 775.0, 700.0, 4),
    ('15"', 1000.0, 1200.0, 1500.0, FALSE, 325.0, 800.0, 1100.0, 800.0, 5),
    ('18"', 1200.0, 1600.0, 2100.0, FALSE, 350.0, 1000.0, 1300.0, 900.0, 6),
    ('21"', 1450.0, 1800.0, 2350.0, FALSE, 425.0, 1200.0, 1650.0, 1100.0, 7),
    ('24"', 1600.0, 2200.0, 2800.0, FALSE, 500.0, 1450.0, 1900.0, 1300.0, 8),
    ('27"', 2100.0, 2800.0, 3500.0, FALSE, 600.0, 1700.0, 2200.0, 1500.0, 9),
    ('30"', 2500.0, 3400.0, 0.0, TRUE, 700.0, 2000.0, 0.0, 1700.0, 10),
    ('36"', 3100.0, 4000.0, 0.0, TRUE, 850.0, 2400.0, 0.0, 2000.0, 11)
ON CONFLICT (bowl_size) DO NOTHING;

CREATE TABLE IF NOT EXISTS perf_catalog_items (
    category VARCHAR(50) NOT NULL,
    item_name VARCHAR(255) NOT NULL,
    price NUMERIC(10, 2) NOT NULL DEFAULT 0,
    price_type VARCHAR(32) NOT NULL DEFAULT 'fixed',
    notes VARCHAR(255) NOT NULL DEFAULT '',
    sort_order INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (category, item_name)
);

INSERT INTO perf_catalog_items (category, item_name, price, price_type, notes, sort_order) VALUES
    ('packaged_hopper', '1 cu ft floor mount conveyor hopper w/ motor, controller & stands', 7800, 'fixed', 'Floor mount package', 1),
    ('packaged_hopper', '2 cu ft floor mount conveyor hopper w/ motor, controller & stands', 8100, 'fixed', 'Floor mount package', 2),
    ('packaged_hopper', '3 cu ft floor mount conveyor hopper w/ motor, controller & stands', 8300, 'fixed', 'Floor mount package', 3),
    ('packaged_hopper', '1 cu ft table mount conveyor hopper w/ motor, controller & stands', 7100, 'fixed', 'Add to plate price', 4),
    ('packaged_hopper', '2 cu ft table mount conveyor hopper w/ motor, controller & stands', 7400, 'fixed', 'Add to plate price', 5),
    ('packaged_hopper', '3 cu ft table mount conveyor hopper w/ motor, controller & stands', 7600, 'fixed', 'Add to plate price', 6),
    ('packaged_hopper', '2 cu ft floor mount vibratory hopper feeding cleated belt conveyor', 22750, 'fixed', 'Cleated belt conveyor system', 7),
    ('packaged_hopper', '5 cu ft floor mount vibratory hopper feeding cleated belt conveyor', 22950, 'fixed', 'Cleated belt conveyor system', 8),
    ('step_feeder', 'Mini, .200 cu. ft., SS', 7900, 'fixed', 'Stand-alone unit w/ cylinder, sensors & SMC solenoid', 9),
    ('step_feeder', 'Single, .375 cu. ft.', 9300, 'fixed', 'Stand-alone unit w/ cylinder, sensors & SMC solenoid', 10),
    ('step_feeder', '3 Step, 1.5 cu. ft.', 27950, 'fixed', 'Stand-alone unit w/ cylinder, sensors & SMC solenoid', 11),
    ('step_feeder', 'Step feeder controller', 2150, 'fixed', 'Controller for step feeder', 12),
    ('sensor_coil', 'Banner Q45', 650, 'fixed', 'Standard track sensor', 13),
    ('sensor_coil', 'Banner Q45 with solenoid for air blow-off', 950, 'fixed', 'Standard track sensor', 14),
    ('sensor_coil', 'Warning light, stand and wired to junction box', 1100, 'fixed', 'Track / system indicator', 15),
    ('sensor_coil', 'Keyence, FS-N41-C Amplifier w/ FU-R77TG fibers', 750, 'fixed', 'Fiber optic sensor', 16),
    ('sensor_coil', 'Banner SLM Slot series / Balluff slot 24 vdc', 650, 'fixed', 'Slot sensor', 17),
    ('sensor_coil', 'Add per sensor for blow offs', 300, 'per_unit', 'Blow-off adder', 18),
    ('sensor_coil', 'Bowl low level sensor with stand', 650, 'fixed', 'Level sensor', 19),
    ('sensor_coil', 'Keyence LR-W500', 900, 'fixed', 'Color / appearance sensor', 20),
    ('sensor_coil', 'CE coils (110V or 220V) - Tooled Adder', 100, 'fixed', 'Add 00 to tooled coil', 21),
    ('sensor_coil', 'Junction box for dual coil base units (Tooled)', 300, 'fixed', 'Required for dual coil base units', 22),
    ('sensor_coil', 'Junction box for dual coil base units (List)', 400, 'fixed', 'Required for dual coil base units', 23),
    ('mechanism', '2-Finger Escapement w/ position sensors, PIP sensor & solenoid', 4600, 'fixed', 'Basic price; adjust for complexity', 24),
    ('mechanism', 'Add Venturi', 1500, 'fixed', 'Mechanism adder', 25),
    ('mechanism', 'Side Shuttle: 1" slide w/ position sensors, PIP sensor & solenoid', 6450, 'fixed', 'Basic price; adjust for complexity', 26),
    ('mechanism', 'Add Hold Back', 2200, 'fixed', 'Mechanism adder', 27),
    ('mechanism', 'PFI standard screw escapement', 7950, 'fixed', 'Screw escapement', 28),
    ('mechanism', 'Dead end nest w/ stand and Banner PIP sensor', 2500, 'fixed', 'Add for complicated parts', 29),
    ('mechanism', 'EMI Air indexer 4 position', 11800, 'fixed', '4-position air indexer', 30),
    ('table_hardware', 'Gas Shocks for enclosure lids (each)', 175, 'per_unit', '2 required on 21" and up', 31),
    ('table_hardware', 'Paint system Steel-it', 600, 'fixed', 'Table/frame paint', 32),
    ('table_hardware', 'Legs, each', 125, 'per_unit', 'Table legs', 33),
    ('table_hardware', 'Cross bars, each', 225, 'per_unit', 'Table cross bars', 34),
    ('table_hardware', 'Castor w/ Adjustable Leg, each', 525, 'per_unit', 'Adjustable leg castor', 35),
    ('table_hardware', '4 table legs', 500, 'fixed', 'Leg set', 36),
    ('table_hardware', '18" - 27" Systems 5 Legs', 625, 'fixed', 'Leg set', 37),
    ('table_hardware', '30" and 36" Systems 6 Legs', 750, 'fixed', 'Leg set', 38),
    ('table_hardware', '4 cross bars', 900, 'fixed', 'Cross bar set', 39),
    ('table_hardware', '5 cross bars', 1125, 'fixed', 'Cross bar set', 40),
    ('table_hardware', '6 cross bars', 1350, 'fixed', 'Cross bar set', 41),
    ('table_hardware', 'Pedestals', 875, 'fixed', 'Table pedestal', 42),
    ('table_hardware', 'Sunnex Pads #32 4" Zinc, each', 125, 'per_unit', 'Leveling pad', 43),
    ('table_hardware', 'Polymount 1" - 8 pads, each', 150, 'per_unit', 'Leveling pad', 44),
    ('table_hardware', 'Docking Station', 2950, 'fixed', 'Docking station', 45),
    ('table_hardware', 'NGI pads, each', 125, 'per_unit', 'Leveling pad', 46),
    ('table_hardware', 'Castors, each', 225, 'per_unit', 'Castor', 47),
    ('table_hardware', 'Sunnex Leveling castors, each', 300, 'per_unit', 'Leveling castor', 48),
    ('table_hardware', 'Fork Truck Tubes (set of 2 up to 5 ft long)', 1000, 'fixed', 'Fork truck tubes', 49),
    ('vision_system', 'Keyence IV 4', 11700, 'fixed', 'Vision sensor', 50),
    ('vision_system', 'Keyence IV 2', 9100, 'fixed', 'Vision sensor', 51),
    ('vision_system', 'Keyence Low end checker', 3650, 'fixed', 'Vision checker', 52),
    ('vision_system', 'Cognex 3800', 11950, 'fixed', 'Vision system', 53),
    ('vision_system', 'Cognex 2800', 9100, 'fixed', 'Vision system', 54)
ON CONFLICT (category, item_name) DO NOTHING;
