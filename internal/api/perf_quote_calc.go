package api

import (
	"context"
	"fmt"
	"math"
	"strconv"
	"strings"
)

// PerfCatalogSelection represents a selected catalog item and quantity.
type PerfCatalogSelection struct {
	Category string `json:"category"`
	ItemName string `json:"item_name"`
	Quantity int    `json:"quantity"`
}

// PerformanceQuoteConfig holds all user-configurable inputs for a Performance Feeders
// Stainless Steel Vibratory Bowl quote, mirroring the Configurator worksheet.
type PerformanceQuoteConfig struct {
	// Standard Basic
	BowlSize        string `json:"bowl_size"`
	ApplicationTier string `json:"application_tier"`
	TabMountOption  bool   `json:"tab_mount_option"`
	RoundDriveUnit  bool   `json:"round_drive_unit"`
	RoundDriveBasic bool   `json:"round_drive_basic"`
	RoundShrouds    bool   `json:"round_shrouds"`

	// Air Jets & Pneumatics
	AirJetsCount  int    `json:"air_jets_count"`
	FlowMeterType string `json:"flow_meter_type"`

	// Special Applications (adder hours)
	Coatings         bool `json:"coatings"`
	Cascade          bool `json:"cascade"`
	DoubleBottom     bool `json:"double_bottom"`
	Skirt1Turn       bool `json:"skirt_1_turn"`
	SkirtFullTrack   bool `json:"skirt_full_track"`
	PerforatedBottom bool `json:"perforated_bottom"`
	PerforatedTrack  bool `json:"perforated_track"`
	TabMount         bool `json:"tab_mount"`
	TopWeldBasic     bool `json:"top_weld_basic"`

	// Standard Labor Hours
	SystemScope               string  `json:"system_scope"`
	ExtraPartsFed             int     `json:"extra_parts_fed"`
	ElevatorQuoted            bool    `json:"elevator_quoted"`
	EngineeringHoursOverride  float64 `json:"engineering_hours_override"`
	InspectionHoursOverride   float64 `json:"inspection_hours_override"`
	CratingHoursOverride      float64 `json:"crating_hours_override"`

	// Bowl Linings & Accessories
	ElectroPolish               bool `json:"electro_polish"`
	StandardTeflon              bool `json:"standard_teflon"`
	PolishedDoubleBottom        bool `json:"polished_double_bottom"`
	DoubleBowlBottomFilled      bool `json:"double_bowl_bottom_filled"`
	PerforatedBottomVacuumPort  bool `json:"perforated_bottom_vacuum_port"`
	CoilShroud                  bool `json:"coil_shroud"`
	PurgeGate                   bool `json:"purge_gate"`
	MedicalPurgeGate            bool `json:"medical_purge_gate"`

	// Optional Coatings
	CoatingType string `json:"coating_type"`

	// Vibratory Track
	VibratoryTrackLength string `json:"vibratory_track_length"`
	QuickReleaseHandles  string `json:"quick_release_handles"`
	TrackShroud          string `json:"track_shroud"`
	PolishFinish         bool   `json:"polish_finish"`
	NoCBPPurchased       bool   `json:"no_cbp_purchased"`

	// Gravity Track
	GravityTrackLength      string `json:"gravity_track_length"`
	GravityTrackOrientation string `json:"gravity_track_orientation"`

	// Multiple Line & Hardening
	MultiHardeningLength string `json:"multi_hardening_length"`
	AdditionalLinesQty   int    `json:"additional_lines_qty"`
	HardeningType        string `json:"hardening_type"`
	HardenedLinesQty     int    `json:"hardened_lines_qty"`

	// Center Drive Conveyors
	ConveyorLength  string `json:"conveyor_length"`
	ConveyorWidth   string `json:"conveyor_width"`
	MotorController string `json:"motor_controller"`
	StandType       string `json:"stand_type"`
	StandQuantity   int    `json:"stand_quantity"`
	GuideRailType   string `json:"guide_rail_type"`

	// Rates
	ShopHourlyRate float64 `json:"shop_hourly_rate"`
	MarginDivisor  float64 `json:"margin_divisor"`

	// Extended Equipment: Auxiliary Hoppers & Accessories
	HopperType        string   `json:"hopper_type"`
	HopperCapacity    string   `json:"hopper_capacity"`
	HopperAccessories []string `json:"hopper_accessories"`

	// Extended Equipment: Hoppmann Prefeeders
	HoppmannModel       string `json:"hoppmann_model"`
	HoppmannExtension   string `json:"hoppmann_extension"`
	HoppmannCleatsCover bool   `json:"hoppmann_cleats_cover"`
	HoppmannBinCover    bool   `json:"hoppmann_bin_cover"`

	// Extended Equipment: PF Vertical Elevators
	ElevatorCapacity      string `json:"elevator_capacity"`
	ElevatorLowBin        bool   `json:"elevator_low_bin"`
	ElevatorLeveling      string `json:"elevator_leveling"`
	ElevatorPolycarb      bool   `json:"elevator_polycarb"`
	ElevatorSSBearing     bool   `json:"elevator_ss_bearing"`
	ElevatorElectroPolish bool   `json:"elevator_electro_polish"`

	// Extended Equipment: Spring Separators
	SpringSeparatorModel      string `json:"spring_separator_model"`
	SpringSeparatorController bool   `json:"spring_separator_controller"`
	SpringSeparatorRisers     bool   `json:"spring_separator_risers"`
	SpringSeparatorModifyBowl bool   `json:"spring_separator_modify_bowl"`

	// Extended Equipment: Controllers
	SelectedControllers []string `json:"selected_controllers"`

	// Extended Equipment: Sound Enclosures & Dust Covers
	EnclosureStyle            string `json:"enclosure_style"`
	EnclosureSealedFoam       bool   `json:"enclosure_sealed_foam"`
	EnclosureHingedDustCover  bool   `json:"enclosure_hinged_dust_cover"`
	EnclosureDiamondPlate     bool   `json:"enclosure_diamond_plate"`
	EnclosureElevatorAdder    bool   `json:"enclosure_elevator_adder"`

	// Extended Equipment: Common Base Plates
	CBPStyle          string `json:"cbp_style"`
	CBPEndStopAdder   bool   `json:"cbp_end_stop_adder"`
	CBPBlanchardStyle string `json:"cbp_blanchard_style"`
	CBPISPMCrate      bool   `json:"cbp_ispm_crate"`

	// Extended Equipment: Catalog Items (Packaged Hoppers, Step Feeders, Sensors, Mechanisms, Hardware, Vision)
	CatalogItems []PerfCatalogSelection `json:"catalog_items"`
}

// QuoteLineItem represents one category row in the Hours & Price Summary.
type QuoteLineItem struct {
	Category     string  `json:"category"`
	Hours        float64 `json:"hours"`
	MaterialCost float64 `json:"material_cost"`
	TotalCost    float64 `json:"total_cost"`
}

// PerformanceQuoteBreakdown holds the calculated line items, hours, cost, and quote price.
type PerformanceQuoteBreakdown struct {
	LineItems       []QuoteLineItem `json:"line_items"`
	TotalHours      float64         `json:"total_hours"`
	TotalSystemCost float64         `json:"total_system_cost"`
	QuotePrice      float64         `json:"quote_price"`
	ShopHourlyRate  float64         `json:"shop_hourly_rate"`
	MarginDivisor   float64         `json:"margin_divisor"`
}

// PerfQuoteSystemInput represents a single feeder system item in a multi-system quote request.
type PerfQuoteSystemInput struct {
	SystemName string                 `json:"system_name"`
	Quantity   int                    `json:"quantity"`
	Config     PerformanceQuoteConfig `json:"config"`
}

// CalculatedPerfQuoteSystem holds the calculated unit and extended pricing for one system.
type CalculatedPerfQuoteSystem struct {
	SortOrder      int                       `json:"sort_order"`
	SystemName     string                    `json:"system_name"`
	Quantity       int                       `json:"quantity"`
	Config         PerformanceQuoteConfig    `json:"config"`
	Breakdown      PerformanceQuoteBreakdown `json:"breakdown"`
	UnitSystemCost float64                   `json:"unit_system_cost"`
	UnitQuotePrice float64                   `json:"unit_quote_price"`
	LineTotalPrice float64                   `json:"line_total_price"`
}

func round2(v float64) float64 {
	return math.Round(v*100) / 100
}

func findRowByStrKey(rows []map[string]any, keyCol, keyVal string) map[string]any {
	if keyVal == "" || strings.EqualFold(keyVal, "None") {
		return nil
	}
	for _, r := range rows {
		if v, ok := r[keyCol].(string); ok && v == keyVal {
			return r
		}
	}
	return nil
}

func findRowByIntKey(rows []map[string]any, keyCol string, keyVal int) map[string]any {
	for _, r := range rows {
		if v, ok := r[keyCol].(int); ok && v == keyVal {
			return r
		}
	}
	return nil
}

func getNum(row map[string]any, col string) float64 {
	if row == nil {
		return 0
	}
	if v, ok := row[col].(float64); ok {
		return v
	}
	if v, ok := row[col].(int); ok {
		return float64(v)
	}
	return 0
}

func parseInchesToFeet(lengthStr string) float64 {
	cleaned := strings.TrimSpace(strings.ReplaceAll(lengthStr, `"`, ""))
	if cleaned == "" || strings.EqualFold(cleaned, "None") {
		return 0
	}
	inches, err := strconv.ParseFloat(cleaned, 64)
	if err != nil {
		return 0
	}
	return inches / 12.0
}

func loadPerfPricingMatrix(ctx context.Context) (map[string][]map[string]any, error) {
	payload := make(map[string][]map[string]any, len(perfTableRegistry))
	for name, spec := range perfTableRegistry {
		rows, err := queryPerfTable(ctx, spec)
		if err != nil {
			return nil, err
		}
		payload[name] = rows
	}
	return payload, nil
}

// CalculatePerformanceQuote computes the exact hours, system cost, and quote price
// from the current pricing matrix and quote configuration.
func CalculatePerformanceQuote(matrix map[string][]map[string]any, cfg PerformanceQuoteConfig) (PerformanceQuoteBreakdown, error) {
	rate := cfg.ShopHourlyRate
	if rate == 0 {
		rate = 115
	}
	if rate < 0 {
		return PerformanceQuoteBreakdown{}, fmt.Errorf("shop_hourly_rate must be non-negative")
	}

	margin := cfg.MarginDivisor
	if margin == 0 {
		margin = 0.74
	}
	if margin <= 0 || margin > 1 {
		return PerformanceQuoteBreakdown{}, fmt.Errorf("margin_divisor must be between 0 and 1")
	}

	var items []QuoteLineItem
	addItem := func(category string, hours, material float64) {
		total := round2(material + (hours * rate))
		items = append(items, QuoteLineItem{
			Category:     category,
			Hours:        round2(hours),
			MaterialCost: round2(material),
			TotalCost:    total,
		})
	}

	// 1. Basic Bowl & Mounts
	baseRow := findRowByStrKey(matrix["perf_bowl_base_pricing"], "bowl_size", cfg.BowlSize)
	var basicHrs, basicMat float64
	if baseRow != nil {
		switch cfg.ApplicationTier {
		case "Medical #4 & #3":
			basicHrs = getNum(baseRow, "med4_3_basic_hrs")
		case "Medical #1 & #2":
			basicHrs = getNum(baseRow, "med1_2_basic_hrs")
		default:
			basicHrs = getNum(baseRow, "standard_basic_hrs")
		}
		basicMat = getNum(baseRow, "base_price")
		if cfg.TabMountOption {
			basicMat += getNum(baseRow, "tab_mount_cost")
		}
		if cfg.RoundDriveUnit {
			basicMat += getNum(baseRow, "round_drive_unit_cost")
		}
		if cfg.RoundDriveBasic {
			basicMat += getNum(baseRow, "round_drive_basic_cost")
		}
		if cfg.RoundShrouds {
			basicMat += getNum(baseRow, "round_shrouds_cost")
		}
	}
	addItem("Basic Bowl & Mounts", basicHrs, basicMat)

	// 2. Air Jets & Pneumatics
	var airMat float64
	if cfg.AirJetsCount > 0 {
		airRow := findRowByIntKey(matrix["perf_air_jets"], "jet_count", cfg.AirJetsCount)
		airMat += getNum(airRow, "price")
		var meterUnit float64
		switch cfg.FlowMeterType {
		case "Dryer Flow Meter":
			meterUnit = 250
		case "SMC Digital Flow Meter":
			meterUnit = 450
		}
		airMat += float64(cfg.AirJetsCount) * meterUnit
	}
	addItem("Air Jets & Pneumatics", 0, airMat)

	// 3. Special Applications (hours only)
	adderRow := findRowByStrKey(matrix["perf_bowl_adder_hours"], "bowl_size", cfg.BowlSize)
	var specHrs float64
	if adderRow != nil {
		if cfg.Coatings {
			specHrs += getNum(adderRow, "coatings_hrs")
		}
		if cfg.Cascade {
			specHrs += getNum(adderRow, "cascade_hrs")
		}
		if cfg.DoubleBottom {
			specHrs += getNum(adderRow, "double_bottom_hrs")
		}
		if cfg.Skirt1Turn {
			specHrs += getNum(adderRow, "skirt_1_turn_hrs")
		}
		if cfg.SkirtFullTrack {
			specHrs += getNum(adderRow, "skirt_full_track_hrs")
		}
		if cfg.PerforatedBottom {
			specHrs += getNum(adderRow, "perforated_bottom_hrs")
		}
		if cfg.PerforatedTrack {
			specHrs += getNum(adderRow, "perforated_track_hrs")
		}
		if cfg.TabMount {
			specHrs += getNum(adderRow, "tab_mount_hrs")
		}
		if cfg.TopWeldBasic {
			specHrs += getNum(adderRow, "top_weld_basic_hrs")
		}
	}
	addItem("Special Applications", specHrs, 0)

	// 4. Linings & Accessories
	accRow := findRowByStrKey(matrix["perf_bowl_accessories"], "bowl_size", cfg.BowlSize)
	var accMat float64
	if accRow != nil {
		if cfg.ElectroPolish {
			accMat += getNum(accRow, "electro_polish")
		}
		if cfg.StandardTeflon {
			accMat += getNum(accRow, "standard_teflon_local")
		}
		if cfg.PolishedDoubleBottom {
			accMat += getNum(accRow, "polished_double_bottom_filled")
		}
		if cfg.DoubleBowlBottomFilled {
			accMat += getNum(accRow, "double_bowl_bottom_filled")
		}
		if cfg.PerforatedBottomVacuumPort {
			accMat += getNum(accRow, "perforated_bottom_vacuum_port")
		}
		if cfg.CoilShroud {
			accMat += getNum(accRow, "coil_shroud")
		}
		if cfg.PurgeGate {
			accMat += getNum(accRow, "purge_gate")
		}
		if cfg.MedicalPurgeGate {
			accMat += getNum(accRow, "medical_purge_gate")
		}
	}
	addItem("Linings & Accessories", 0, accMat)

	// 5. Optional Coatings
	coatRow := findRowByStrKey(matrix["perf_bowl_coatings"], "bowl_size", cfg.BowlSize)
	var coatMat float64
	if coatRow != nil {
		coatingColMap := map[string]string{
			"FDA Surlyn":                "fda_surlyn",
			"Surlyn":                    "surlyn",
			"600SS 100P":                "ss600_100p",
			"100P FDA Teflon":           "teflon_100p_fda",
			"Normac":                    "normac",
			"Keco 600 TCC":              "keco_600_tcc",
			"Keco 600 SS":               "keco_600_ss",
			"Urethane Sheet 0.125 Inch": "urethane_sheet_1_8",
			"Urethane Sheet 0.25 Inch":  "urethane_sheet_1_4",
		}
		if col, ok := coatingColMap[cfg.CoatingType]; ok {
			coatMat = getNum(coatRow, col)
		}
	}
	addItem("Optional Coatings", 0, coatMat)

	// 6. Vibratory Track
	vibRow := findRowByStrKey(matrix["perf_track_vibratory"], "length_up_to", cfg.VibratoryTrackLength)
	var vibHrs, vibMat float64
	if vibRow != nil {
		vibHrs = getNum(vibRow, "hours")
		vibMat = getNum(vibRow, "std_tc_price")
		switch cfg.QuickReleaseHandles {
		case "Standard":
			vibMat += getNum(vibRow, "quick_release_handles_std")
		case "Stainless Steel":
			vibMat += getNum(vibRow, "quick_release_handles_ss")
		}
		switch cfg.TrackShroud {
		case "Coil Shroud":
			vibMat += getNum(vibRow, "coil_shroud")
		case "SS Drive Shroud":
			vibMat += getNum(vibRow, "ss_drive_shroud")
		}
		if cfg.PolishFinish {
			vibMat += getNum(vibRow, "polish_finish")
		}
		if cfg.NoCBPPurchased {
			vibMat += getNum(vibRow, "no_cbp_purchased")
		}
	}
	addItem("Vibratory Track", vibHrs, vibMat)

	// 7. Gravity Track
	gravRow := findRowByStrKey(matrix["perf_track_gravity"], "length_up_to", cfg.GravityTrackLength)
	var gravHrs, gravMat float64
	if gravRow != nil {
		switch cfg.GravityTrackOrientation {
		case "Straight":
			gravHrs = getNum(gravRow, "straight_hours")
			gravMat = getNum(gravRow, "straight_price")
		case "Down Angle":
			gravHrs = getNum(gravRow, "down_angle_hours")
			gravMat = getNum(gravRow, "down_angle_price")
		case "Tube 1 Line":
			gravMat = getNum(gravRow, "tube_type_1_line")
		case "Tube 2 Lines":
			gravMat = getNum(gravRow, "tube_type_2_lines")
		}
	}
	addItem("Gravity Track", gravHrs, gravMat)

	// 8. Multi-Line & Hardening
	mhRow := findRowByStrKey(matrix["perf_multiple_hardening"], "length_up_to", cfg.MultiHardeningLength)
	var mhHrs, mhMat float64
	if mhRow != nil {
		if cfg.AdditionalLinesQty > 0 {
			mhHrs = float64(cfg.AdditionalLinesQty) * getNum(mhRow, "hours")
			mhMat += float64(cfg.AdditionalLinesQty) * getNum(mhRow, "additional_std_track_price")
		}
		if cfg.HardenedLinesQty > 0 {
			switch cfg.HardeningType {
			case "Simple":
				mhMat += float64(cfg.HardenedLinesQty) * getNum(mhRow, "harden_simple_track_price")
			case "Complex":
				mhMat += float64(cfg.HardenedLinesQty) * getNum(mhRow, "harden_complex_track_price")
			}
		}
	}
	addItem("Multi-Line & Hardening", mhHrs, mhMat)

	// 9. Center Drive Conveyor
	var cdMat float64
	cdRow := findRowByStrKey(matrix["perf_center_drives"], "length", cfg.ConveyorLength)
	if cdRow != nil {
		widthColMap := map[string]string{
			"40mm":  "w_40mm",
			"80mm":  "w_80mm",
			"120mm": "w_120mm",
			"160mm": "w_160mm",
		}
		if col, ok := widthColMap[cfg.ConveyorWidth]; ok {
			cdMat += getNum(cdRow, col)
		}
	}
	if motorRow := findRowByStrKey(matrix["perf_center_drive_options"], "option_name", cfg.MotorController); motorRow != nil {
		cdMat += getNum(motorRow, "base_price")
	}
	if cfg.StandQuantity > 0 {
		if standRow := findRowByStrKey(matrix["perf_center_drive_options"], "option_name", cfg.StandType); standRow != nil {
			cdMat += float64(cfg.StandQuantity) * getNum(standRow, "base_price")
		}
	}
	if railRow := findRowByStrKey(matrix["perf_center_drive_options"], "option_name", cfg.GuideRailType); railRow != nil {
		lenFt := parseInchesToFeet(cfg.ConveyorLength)
		cdMat += getNum(railRow, "base_price") + (lenFt * getNum(railRow, "per_foot_rate"))
	}
	addItem("Center Drive Conveyor", 0, cdMat)

	// 10. Engineering, Insp. & Crating
	var laborHrs float64
	if cfg.BowlSize != "" && !strings.EqualFold(cfg.BowlSize, "None") {
		scopeCol := "bowl_only_hrs"
		switch cfg.SystemScope {
		case "Bowl With Track":
			scopeCol = "bowl_with_track_hrs"
		case "System":
			scopeCol = "system_hrs"
		}
		engRow := findRowByStrKey(matrix["perf_std_labor_hours"], "category", "Engineering")
		inspRow := findRowByStrKey(matrix["perf_std_labor_hours"], "category", "Inspection")
		crateRow := findRowByStrKey(matrix["perf_std_labor_hours"], "category", "Crating")

		extraParts := math.Max(0, float64(cfg.ExtraPartsFed))
		engHrs := cfg.EngineeringHoursOverride + getNum(engRow, scopeCol) + (extraParts * 5)
		inspHrs := cfg.InspectionHoursOverride + getNum(inspRow, scopeCol) + (extraParts * 2)
		crateHrs := cfg.CratingHoursOverride + getNum(crateRow, scopeCol)
		if cfg.ElevatorQuoted {
			crateHrs += 2
		}
		laborHrs = engHrs + inspHrs + crateHrs
	}
	addItem("Engineering, Insp. & Crating", laborHrs, 0)

	// 11. Hoppers, Hoppmann Prefeeders & Vertical Elevators
	var prefeederMat float64
	if cfg.HopperType != "" && !strings.EqualFold(cfg.HopperType, "None") && cfg.HopperCapacity != "" {
		for _, r := range matrix["perf_hopper_pricing"] {
			if r["category"] == "hopper" && r["item_name"] == cfg.HopperType {
				prefeederMat += getNum(r, cfg.HopperCapacity)
				break
			}
		}
	}
	if len(cfg.HopperAccessories) > 0 && cfg.HopperCapacity != "" {
		accSet := make(map[string]bool, len(cfg.HopperAccessories))
		for _, a := range cfg.HopperAccessories {
			accSet[a] = true
		}
		for _, r := range matrix["perf_hopper_pricing"] {
			if r["category"] == "accessory" {
				if name, ok := r["item_name"].(string); ok && accSet[name] {
					prefeederMat += getNum(r, cfg.HopperCapacity)
				}
			}
		}
	}
	if hoppRow := findRowByStrKey(matrix["perf_hoppmann_prefeeders"], "model_name", cfg.HoppmannModel); hoppRow != nil {
		prefeederMat += getNum(hoppRow, "base_price")
		switch cfg.HoppmannExtension {
		case `18"`:
			prefeederMat += getNum(hoppRow, "ext_18_price")
		case `24"`:
			prefeederMat += getNum(hoppRow, "ext_24_price")
		case `36"`:
			prefeederMat += getNum(hoppRow, "ext_36_price")
		case `54"`:
			prefeederMat += getNum(hoppRow, "ext_54_price")
		}
		if cfg.HoppmannCleatsCover {
			prefeederMat += getNum(hoppRow, "cleats_cover_price")
		}
		if cfg.HoppmannBinCover {
			prefeederMat += getNum(hoppRow, "bin_cover_price")
		}
	}
	if elevRow := findRowByStrKey(matrix["perf_vertical_elevators"], "capacity", cfg.ElevatorCapacity); elevRow != nil {
		prefeederMat += getNum(elevRow, "base_price")
		if cfg.ElevatorLowBin {
			prefeederMat += getNum(elevRow, "low_bin_price")
		}
		switch cfg.ElevatorLeveling {
		case "Leveling 1":
			prefeederMat += getNum(elevRow, "leveling_1_price")
		case "Leveling 2":
			prefeederMat += getNum(elevRow, "leveling_2_price")
		}
		if cfg.ElevatorPolycarb {
			prefeederMat += getNum(elevRow, "polycarb_price")
		}
		if cfg.ElevatorSSBearing {
			prefeederMat += getNum(elevRow, "ss_bearing_price")
		}
		if cfg.ElevatorElectroPolish {
			prefeederMat += getNum(elevRow, "electro_polish_price")
		}
	}
	for _, sel := range cfg.CatalogItems {
		if sel.Quantity <= 0 {
			continue
		}
		if sel.Category == "packaged_hopper" || sel.Category == "step_feeder" {
			for _, r := range matrix["perf_catalog_items"] {
				if r["category"] == sel.Category && r["item_name"] == sel.ItemName {
					prefeederMat += float64(sel.Quantity) * getNum(r, "price")
					break
				}
			}
		}
	}
	addItem("Hoppers & Prefeeders", 0, prefeederMat)

	// 12. Controllers
	var ctrlMat float64
	if len(cfg.SelectedControllers) > 0 {
		for _, sel := range cfg.SelectedControllers {
			for _, r := range matrix["perf_controllers"] {
				brand, _ := r["brand"].(string)
				model, _ := r["model_name"].(string)
				if sel == brand+"::"+model || sel == model {
					ctrlMat += getNum(r, "price")
					break
				}
			}
		}
	}
	addItem("Controllers", 0, ctrlMat)

	// 13. Sound Enclosures & Dust Covers
	var encHrs, encMat float64
	if encRow := findRowByStrKey(matrix["perf_sound_enclosures"], "bowl_size", cfg.BowlSize); encRow != nil {
		switch cfg.EnclosureStyle {
		case "Double Panel":
			encMat += getNum(encRow, "double_panel_price")
		case "Standard Foam":
			encMat += getNum(encRow, "standard_foam_price")
		}
		if cfg.EnclosureSealedFoam {
			encMat += getNum(encRow, "sealed_edge_foam_adder")
		}
		if cfg.EnclosureHingedDustCover {
			encMat += getNum(encRow, "hinged_dust_cover_price")
		}
		if cfg.EnclosureDiamondPlate {
			encHrs += 10
		}
		if cfg.EnclosureElevatorAdder {
			encHrs += 10
		}
	}
	addItem("Sound Enclosures & Dust Covers", encHrs, encMat)

	// 14. Common Base Plates
	var cbpMat float64
	if cbpRow := findRowByStrKey(matrix["perf_common_base_plates"], "bowl_size", cfg.BowlSize); cbpRow != nil {
		switch cfg.CBPStyle {
		case "Bowl with Gravity Track":
			cbpMat += getNum(cbpRow, "bowl_gravity_track")
		case "Bowl with Inline or Hopper":
			cbpMat += getNum(cbpRow, "bowl_inline_or_hopper")
		case "Bowl with Inline and Hopper":
			cbpMat += getNum(cbpRow, "bowl_inline_and_hopper")
		}
		if cfg.CBPEndStopAdder {
			cbpMat += getNum(cbpRow, "end_stop_mechanism_adder")
		}
		switch cfg.CBPBlanchardStyle {
		case "Inline or Hopper":
			cbpMat += getNum(cbpRow, "blanchard_inline_or_hopper_adder")
		case "Inline and Hopper":
			cbpMat += getNum(cbpRow, "blanchard_inline_and_hopper_adder")
		}
		if cfg.CBPISPMCrate {
			cbpMat += getNum(cbpRow, "ispm_crate_est")
		}
	}
	addItem("Common Base Plates", 0, cbpMat)

	// 15. Mechanisms & Spring Separators
	var mechMat float64
	if sepRow := findRowByStrKey(matrix["perf_spring_separators"], "model_name", cfg.SpringSeparatorModel); sepRow != nil {
		mechMat += getNum(sepRow, "tooled_price")
		if cfg.SpringSeparatorController {
			mechMat += getNum(sepRow, "controller_price")
		}
		if cfg.SpringSeparatorRisers {
			mechMat += getNum(sepRow, "risers_price")
		}
		if cfg.SpringSeparatorModifyBowl {
			mechMat += getNum(sepRow, "modify_to_bowl_price")
		}
	}
	for _, sel := range cfg.CatalogItems {
		if sel.Quantity <= 0 || sel.Category != "mechanism" {
			continue
		}
		for _, r := range matrix["perf_catalog_items"] {
			if r["category"] == "mechanism" && r["item_name"] == sel.ItemName {
				mechMat += float64(sel.Quantity) * getNum(r, "price")
				break
			}
		}
	}
	addItem("Mechanisms & Spring Separators", 0, mechMat)

	// 16. Sensors, Hardware & Vision
	var hwMat float64
	for _, sel := range cfg.CatalogItems {
		if sel.Quantity <= 0 {
			continue
		}
		if sel.Category == "sensor_coil" || sel.Category == "table_hardware" || sel.Category == "vision_system" {
			for _, r := range matrix["perf_catalog_items"] {
				if r["category"] == sel.Category && r["item_name"] == sel.ItemName {
					hwMat += float64(sel.Quantity) * getNum(r, "price")
					break
				}
			}
		}
	}
	addItem("Sensors, Hardware & Vision", 0, hwMat)

	var totalHrs, totalSysCost float64
	for _, it := range items {
		totalHrs += it.Hours
		totalSysCost += it.TotalCost
	}
	totalHrs = round2(totalHrs)
	totalSysCost = round2(totalSysCost)
	quotePrice := round2(totalSysCost / margin)

	return PerformanceQuoteBreakdown{
		LineItems:       items,
		TotalHours:      totalHrs,
		TotalSystemCost: totalSysCost,
		QuotePrice:      quotePrice,
		ShopHourlyRate:  rate,
		MarginDivisor:   margin,
	}, nil
}

// CalculateMultiSystemQuote calculates unit and extended pricing for a slice of feeder systems.
func CalculateMultiSystemQuote(
	matrix map[string][]map[string]any,
	inputs []PerfQuoteSystemInput,
) ([]CalculatedPerfQuoteSystem, float64, float64, error) {
	if len(inputs) == 0 {
		return nil, 0, 0, fmt.Errorf("at least one feeder system is required")
	}

	calculated := make([]CalculatedPerfQuoteSystem, 0, len(inputs))
	var totalSystemCost, totalQuotePrice float64

	for i, in := range inputs {
		qty := in.Quantity
		if qty < 1 {
			return nil, 0, 0, fmt.Errorf("quantity must be at least 1 for system %d", i+1)
		}

		brk, err := CalculatePerformanceQuote(matrix, in.Config)
		if err != nil {
			return nil, 0, 0, fmt.Errorf("system %d: %w", i+1, err)
		}

		name := strings.TrimSpace(in.SystemName)
		if name == "" {
			if in.Config.BowlSize != "" && !strings.EqualFold(in.Config.BowlSize, "None") {
				name = fmt.Sprintf("%s Vibratory Bowl System", in.Config.BowlSize)
			} else {
				name = fmt.Sprintf("Feeder System %d", i+1)
			}
		}

		lineTotal := round2(brk.QuotePrice * float64(qty))
		totalSystemCost = round2(totalSystemCost + (brk.TotalSystemCost * float64(qty)))
		totalQuotePrice = round2(totalQuotePrice + lineTotal)

		calculated = append(calculated, CalculatedPerfQuoteSystem{
			SortOrder:      i + 1,
			SystemName:     name,
			Quantity:       qty,
			Config:         in.Config,
			Breakdown:      brk,
			UnitSystemCost: brk.TotalSystemCost,
			UnitQuotePrice: brk.QuotePrice,
			LineTotalPrice: lineTotal,
		})
	}

	return calculated, totalSystemCost, totalQuotePrice, nil
}
