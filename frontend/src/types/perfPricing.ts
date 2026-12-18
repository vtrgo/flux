export type PerfPricingRow = Record<string, string | number>;

export type PerfPricingMatrix = Record<string, PerfPricingRow[]>;

export type PerfColumnFormat = "key" | "currency" | "hours";

export interface PerfColumnDef {
  key: string;
  label: string;
  format: PerfColumnFormat;
}

export interface PerfTableDef {
  tableName: string;
  title: string;
  description: string;
  keyColumns: string[];
  columns: PerfColumnDef[];
}

export interface PerfPricingGroup {
  id: string;
  label: string;
  tables: PerfTableDef[];
}

export interface PerfCatalogSelection {
  category: string;
  item_name: string;
  quantity: number;
}

export interface PerformanceQuoteConfig {
  bowl_size: string;
  application_tier: string;
  tab_mount_option: boolean;
  round_drive_unit: boolean;
  round_drive_basic: boolean;
  round_shrouds: boolean;

  air_jets_count: number;
  flow_meter_type: string;

  coatings: boolean;
  cascade: boolean;
  double_bottom: boolean;
  skirt_1_turn: boolean;
  skirt_full_track: boolean;
  perforated_bottom: boolean;
  perforated_track: boolean;
  tab_mount: boolean;
  top_weld_basic: boolean;

  system_scope: string;
  extra_parts_fed: number;
  elevator_quoted: boolean;
  engineering_hours_override: number;
  inspection_hours_override: number;
  crating_hours_override: number;

  electro_polish: boolean;
  standard_teflon: boolean;
  polished_double_bottom: boolean;
  double_bowl_bottom_filled: boolean;
  perforated_bottom_vacuum_port: boolean;
  coil_shroud: boolean;
  purge_gate: boolean;
  medical_purge_gate: boolean;

  coating_type: string;

  vibratory_track_length: string;
  quick_release_handles: string;
  track_shroud: string;
  polish_finish: boolean;
  no_cbp_purchased: boolean;

  gravity_track_length: string;
  gravity_track_orientation: string;

  multi_hardening_length: string;
  additional_lines_qty: number;
  hardening_type: string;
  hardened_lines_qty: number;

  conveyor_length: string;
  conveyor_width: string;
  motor_controller: string;
  stand_type: string;
  stand_quantity: number;
  guide_rail_type: string;

  shop_hourly_rate: number;
  margin_divisor: number;

  hopper_type?: string;
  hopper_capacity?: string;
  hopper_accessories?: string[];

  hoppmann_model?: string;
  hoppmann_extension?: string;
  hoppmann_cleats_cover?: boolean;
  hoppmann_bin_cover?: boolean;

  elevator_capacity?: string;
  elevator_low_bin?: boolean;
  elevator_leveling?: string;
  elevator_polycarb?: boolean;
  elevator_ss_bearing?: boolean;
  elevator_electro_polish?: boolean;

  spring_separator_model?: string;
  spring_separator_controller?: boolean;
  spring_separator_risers?: boolean;
  spring_separator_modify_bowl?: boolean;

  selected_controllers?: string[];

  enclosure_style?: string;
  enclosure_sealed_foam?: boolean;
  enclosure_hinged_dust_cover?: boolean;
  enclosure_diamond_plate?: boolean;
  enclosure_elevator_adder?: boolean;

  cbp_style?: string;
  cbp_end_stop_adder?: boolean;
  cbp_blanchard_style?: string;
  cbp_ispm_crate?: boolean;

  catalog_items?: PerfCatalogSelection[];
}

export interface QuoteLineItem {
  category: string;
  hours: number;
  material_cost: number;
  total_cost: number;
}

export interface PerformanceQuoteBreakdown {
  line_items: QuoteLineItem[];
  total_hours: number;
  total_system_cost: number;
  quote_price: number;
  shop_hourly_rate: number;
  margin_divisor: number;

  hopper_type?: string;
  hopper_capacity?: string;
  hopper_accessories?: string[];

  hoppmann_model?: string;
  hoppmann_extension?: string;
  hoppmann_cleats_cover?: boolean;
  hoppmann_bin_cover?: boolean;

  elevator_capacity?: string;
  elevator_low_bin?: boolean;
  elevator_leveling?: string;
  elevator_polycarb?: boolean;
  elevator_ss_bearing?: boolean;
  elevator_electro_polish?: boolean;

  spring_separator_model?: string;
  spring_separator_controller?: boolean;
  spring_separator_risers?: boolean;
  spring_separator_modify_bowl?: boolean;

  selected_controllers?: string[];

  enclosure_style?: string;
  enclosure_sealed_foam?: boolean;
  enclosure_hinged_dust_cover?: boolean;
  enclosure_diamond_plate?: boolean;
  enclosure_elevator_adder?: boolean;

  cbp_style?: string;
  cbp_end_stop_adder?: boolean;
  cbp_blanchard_style?: string;
  cbp_ispm_crate?: boolean;

  catalog_items?: PerfCatalogSelection[];
}

export interface QuoteDocumentFields {
  author: string;
  cover_letter: string;
  tech_specs: string;
  quality_commitment: string;
  quote_expiry: string;
  lead_time: string;
  payment_terms: string;
  show_line_breakdown: boolean;
}

export interface SavedPerfQuoteSystem {
  id?: string;
  sort_order?: number;
  system_name: string;
  quantity: number;
  config: PerformanceQuoteConfig;
  breakdown: PerformanceQuoteBreakdown;
  unit_system_cost: number;
  unit_quote_price: number;
  line_total_price: number;
}

export interface SavedPerfQuote {
  id: string;
  quote_number: string;
  business_unit: string;
  customer_name: string;
  project_name: string;
  contact_name: string;
  status: string;
  config: PerformanceQuoteConfig;
  breakdown: PerformanceQuoteBreakdown;
  systems?: SavedPerfQuoteSystem[];
  document_fields?: QuoteDocumentFields;
  total_system_cost: number;
  quote_price: number;
  notes: string;
  created_by?: string;
  created_at: string;
  updated_at: string;
}
