package api

import (
	"context"
	"encoding/json"
	"fmt"
	"log/slog"
	"math"
	"net/http"
	"strings"

	"github.com/vtrgo/flux/internal/db"
	"github.com/vtrgo/flux/internal/models"
)

type perfTableSpec struct {
	tableName    string
	keyColumns   []string
	readOnlyCols []string
	valueCols    []string
	orderBy      string
	keyIsInt     bool
}

var perfTableRegistry = map[string]perfTableSpec{
	"perf_bowl_base_pricing": {
		tableName:  "perf_bowl_base_pricing",
		keyColumns: []string{"bowl_size"},
		valueCols: []string{
			"base_price",
			"standard_basic_hrs",
			"med4_3_basic_hrs",
			"med1_2_basic_hrs",
			"tab_mount_cost",
			"round_drive_unit_cost",
			"round_drive_basic_cost",
			"round_shrouds_cost",
		},
		orderBy: "sort_order ASC, bowl_size ASC",
	},
	"perf_bowl_adder_hours": {
		tableName:  "perf_bowl_adder_hours",
		keyColumns: []string{"bowl_size"},
		valueCols: []string{
			"coatings_hrs",
			"cascade_hrs",
			"double_bottom_hrs",
			"skirt_1_turn_hrs",
			"skirt_full_track_hrs",
			"perforated_bottom_hrs",
			"perforated_track_hrs",
			"tab_mount_hrs",
			"top_weld_basic_hrs",
		},
		orderBy: "bowl_size ASC",
	},
	"perf_bowl_accessories": {
		tableName:  "perf_bowl_accessories",
		keyColumns: []string{"bowl_size"},
		valueCols: []string{
			"electro_polish",
			"standard_teflon_local",
			"polished_double_bottom_filled",
			"double_bowl_bottom_filled",
			"perforated_bottom_vacuum_port",
			"coil_shroud",
			"purge_gate",
			"medical_purge_gate",
		},
		orderBy: "bowl_size ASC",
	},
	"perf_bowl_coatings": {
		tableName:  "perf_bowl_coatings",
		keyColumns: []string{"bowl_size"},
		valueCols: []string{
			"fda_surlyn",
			"surlyn",
			"ss600_100p",
			"teflon_100p_fda",
			"normac",
			"keco_600_tcc",
			"keco_600_ss",
			"urethane_sheet_1_8",
			"urethane_sheet_1_4",
		},
		orderBy: "bowl_size ASC",
	},
	"perf_air_jets": {
		tableName:  "perf_air_jets",
		keyColumns: []string{"jet_count"},
		valueCols:  []string{"price"},
		orderBy:    "jet_count ASC",
		keyIsInt:   true,
	},
	"perf_std_labor_hours": {
		tableName:  "perf_std_labor_hours",
		keyColumns: []string{"category"},
		valueCols:  []string{"bowl_only_hrs", "bowl_with_track_hrs", "system_hrs"},
		orderBy:    "category ASC",
	},
	"perf_track_vibratory": {
		tableName:  "perf_track_vibratory",
		keyColumns: []string{"length_up_to"},
		valueCols: []string{
			"hours",
			"std_tc_price",
			"polish_finish",
			"no_cbp_purchased",
			"quick_release_handles_std",
			"quick_release_handles_ss",
			"coil_shroud",
			"ss_drive_shroud",
		},
		orderBy: "sort_order ASC, length_up_to ASC",
	},
	"perf_track_gravity": {
		tableName:  "perf_track_gravity",
		keyColumns: []string{"length_up_to"},
		valueCols: []string{
			"straight_hours",
			"straight_price",
			"down_angle_hours",
			"down_angle_price",
			"tube_type_1_line",
			"tube_type_2_lines",
		},
		orderBy: "sort_order ASC, length_up_to ASC",
	},
	"perf_multiple_hardening": {
		tableName:  "perf_multiple_hardening",
		keyColumns: []string{"length_up_to"},
		valueCols: []string{
			"hours",
			"additional_std_track_price",
			"harden_simple_track_price",
			"harden_complex_track_price",
		},
		orderBy: "sort_order ASC, length_up_to ASC",
	},
	"perf_center_drives": {
		tableName:  "perf_center_drives",
		keyColumns: []string{"length"},
		valueCols:  []string{"w_40mm", "w_80mm", "w_120mm", "w_160mm"},
		orderBy:    "sort_order ASC, length ASC",
	},
	"perf_center_drive_options": {
		tableName:  "perf_center_drive_options",
		keyColumns: []string{"option_name"},
		valueCols:  []string{"base_price", "per_foot_rate"},
		orderBy:    "sort_order ASC, option_name ASC",
	},
	"perf_hopper_pricing": {
		tableName:  "perf_hopper_pricing",
		keyColumns: []string{"category", "item_name"},
		valueCols: []string{
			"cu_ft_025",
			"cu_ft_050",
			"cu_ft_100",
			"cu_ft_200",
			"cu_ft_300",
			"cu_ft_500",
		},
		orderBy: "sort_order ASC, category ASC, item_name ASC",
	},
	"perf_hoppmann_prefeeders": {
		tableName:  "perf_hoppmann_prefeeders",
		keyColumns: []string{"model_name"},
		valueCols: []string{
			"base_price",
			"ext_18_price",
			"ext_24_price",
			"ext_36_price",
			"ext_54_price",
			"cleats_cover_price",
			"bin_cover_price",
		},
		orderBy: "sort_order ASC, model_name ASC",
	},
	"perf_vertical_elevators": {
		tableName:  "perf_vertical_elevators",
		keyColumns: []string{"capacity"},
		valueCols: []string{
			"base_price",
			"low_bin_price",
			"leveling_1_price",
			"leveling_2_price",
			"polycarb_price",
			"ss_bearing_price",
			"electro_polish_price",
		},
		orderBy: "sort_order ASC, capacity ASC",
	},
	"perf_spring_separators": {
		tableName:  "perf_spring_separators",
		keyColumns: []string{"model_name"},
		valueCols: []string{
			"tooled_price",
			"controller_price",
			"risers_price",
			"modify_to_bowl_price",
		},
		orderBy: "sort_order ASC, model_name ASC",
	},
	"perf_controllers": {
		tableName:    "perf_controllers",
		keyColumns:   []string{"brand", "model_name"},
		readOnlyCols: []string{"voltage_or_type", "description"},
		valueCols:    []string{"price"},
		orderBy:      "sort_order ASC, brand ASC, model_name ASC",
	},
	"perf_sound_enclosures": {
		tableName:  "perf_sound_enclosures",
		keyColumns: []string{"bowl_size"},
		valueCols: []string{
			"double_panel_price",
			"standard_foam_price",
			"sealed_edge_foam_adder",
			"hinged_dust_cover_price",
		},
		orderBy: "sort_order ASC, bowl_size ASC",
	},
	"perf_common_base_plates": {
		tableName:  "perf_common_base_plates",
		keyColumns: []string{"bowl_size"},
		valueCols: []string{
			"bowl_gravity_track",
			"bowl_inline_or_hopper",
			"bowl_inline_and_hopper",
			"end_stop_mechanism_adder",
			"blanchard_inline_or_hopper_adder",
			"blanchard_inline_and_hopper_adder",
			"ispm_crate_est",
		},
		orderBy: "sort_order ASC, bowl_size ASC",
	},
	"perf_catalog_items": {
		tableName:    "perf_catalog_items",
		keyColumns:   []string{"category", "item_name"},
		readOnlyCols: []string{"price_type", "notes"},
		valueCols:    []string{"price"},
		orderBy:      "sort_order ASC, category ASC, item_name ASC",
	},
}

func queryPerfTable(ctx context.Context, spec perfTableSpec) ([]map[string]any, error) {
	allCols := make([]string, 0, len(spec.keyColumns)+len(spec.readOnlyCols)+len(spec.valueCols))
	allCols = append(allCols, spec.keyColumns...)
	allCols = append(allCols, spec.readOnlyCols...)
	allCols = append(allCols, spec.valueCols...)
	query := fmt.Sprintf("SELECT %s FROM %s ORDER BY %s", strings.Join(allCols, ", "), spec.tableName, spec.orderBy)

	rows, err := db.DB.QueryContext(ctx, query)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	results := []map[string]any{}
	numKeys := len(spec.keyColumns)
	numReadOnly := len(spec.readOnlyCols)
	numVals := len(spec.valueCols)

	for rows.Next() {
		scanTargets := make([]any, len(allCols))
		intKeys := make([]int, numKeys)
		strKeys := make([]string, numKeys)
		readOnlyStrs := make([]string, numReadOnly)
		floatVals := make([]float64, numVals)

		for i := 0; i < numKeys; i++ {
			if spec.keyIsInt {
				scanTargets[i] = &intKeys[i]
			} else {
				scanTargets[i] = &strKeys[i]
			}
		}
		for i := 0; i < numReadOnly; i++ {
			scanTargets[numKeys+i] = &readOnlyStrs[i]
		}
		for i := 0; i < numVals; i++ {
			scanTargets[numKeys+numReadOnly+i] = &floatVals[i]
		}

		if err := rows.Scan(scanTargets...); err != nil {
			return nil, err
		}

		rowMap := make(map[string]any, len(allCols))
		for i, col := range spec.keyColumns {
			if spec.keyIsInt {
				rowMap[col] = intKeys[i]
			} else {
				rowMap[col] = strKeys[i]
			}
		}
		for i, col := range spec.readOnlyCols {
			rowMap[col] = readOnlyStrs[i]
		}
		for i, col := range spec.valueCols {
			rowMap[col] = floatVals[i]
		}
		results = append(results, rowMap)
	}

	if err := rows.Err(); err != nil {
		return nil, err
	}
	return results, nil
}

// handleGetPerfPricing returns all 12 Performance Feeders quoting matrix tables.
func handleGetPerfPricing(w http.ResponseWriter, r *http.Request) {
	payload := make(map[string][]map[string]any, len(perfTableRegistry))
	for name, spec := range perfTableRegistry {
		rows, err := queryPerfTable(r.Context(), spec)
		if err != nil {
			respondError(w, http.StatusInternalServerError, "Failed to load pricing matrix", err)
			return
		}
		payload[name] = rows
	}
	respondJSON(w, http.StatusOK, payload)
}

// handleUpdatePerfPricingTable updates numeric values for an allowlisted Performance Feeders pricing table.
func handleUpdatePerfPricingTable(w http.ResponseWriter, r *http.Request) {
	table := r.PathValue("table")
	spec, ok := perfTableRegistry[table]
	if !ok {
		respondError(w, http.StatusBadRequest, "Invalid pricing table", nil)
		return
	}

	var req struct {
		Rows []map[string]any `json:"rows"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondError(w, http.StatusBadRequest, "Invalid JSON payload", err)
		return
	}
	if len(req.Rows) == 0 {
		respondError(w, http.StatusBadRequest, "At least one row is required", nil)
		return
	}

	setClauses := make([]string, len(spec.valueCols))
	for i, col := range spec.valueCols {
		setClauses[i] = fmt.Sprintf("%s = $%d", col, i+1)
	}
	whereClauses := make([]string, len(spec.keyColumns))
	for i, col := range spec.keyColumns {
		whereClauses[i] = fmt.Sprintf("%s = $%d", col, len(spec.valueCols)+i+1)
	}
	updateSQL := fmt.Sprintf(
		"UPDATE %s SET %s WHERE %s",
		spec.tableName,
		strings.Join(setClauses, ", "),
		strings.Join(whereClauses, " AND "),
	)

	tx, err := db.DB.BeginTx(r.Context(), nil)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to start database transaction", err)
		return
	}
	defer func() { _ = tx.Rollback() }()

	for idx, row := range req.Rows {
		args := make([]any, 0, len(spec.valueCols)+len(spec.keyColumns))
		for _, col := range spec.valueCols {
			rawVal, exists := row[col]
			if !exists {
				respondError(w, http.StatusBadRequest, fmt.Sprintf("Missing column %s in row %d", col, idx), nil)
				return
			}
			numVal, ok := rawVal.(float64)
			if !ok || math.IsNaN(numVal) || math.IsInf(numVal, 0) || numVal < 0 {
				respondError(w, http.StatusBadRequest, fmt.Sprintf("Invalid non-negative number for %s in row %d", col, idx), nil)
				return
			}
			args = append(args, numVal)
		}

		for _, keyCol := range spec.keyColumns {
			rawKey, exists := row[keyCol]
			if !exists {
				respondError(w, http.StatusBadRequest, fmt.Sprintf("Missing key column %s in row %d", keyCol, idx), nil)
				return
			}
			if spec.keyIsInt {
				numKey, ok := rawKey.(float64)
				if !ok || math.Trunc(numKey) != numKey {
					respondError(w, http.StatusBadRequest, fmt.Sprintf("Invalid integer key %s in row %d", keyCol, idx), nil)
					return
				}
				args = append(args, int(numKey))
			} else {
				strKey, ok := rawKey.(string)
				if !ok || strings.TrimSpace(strKey) == "" {
					respondError(w, http.StatusBadRequest, fmt.Sprintf("Invalid key %s in row %d", keyCol, idx), nil)
					return
				}
				args = append(args, strKey)
			}
		}

		res, err := tx.ExecContext(r.Context(), updateSQL, args...)
		if err != nil {
			respondError(w, http.StatusInternalServerError, "Failed to update pricing row", err)
			return
		}
		affected, err := res.RowsAffected()
		if err != nil {
			respondError(w, http.StatusInternalServerError, "Failed to verify update", err)
			return
		}
		if affected == 0 {
			respondError(w, http.StatusNotFound, fmt.Sprintf("Pricing row not found in %s", table), nil)
			return
		}
	}

	if err := tx.Commit(); err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to commit pricing updates", err)
		return
	}

	username := "unknown"
	if user, ok := r.Context().Value(UserContextKey).(*models.User); ok && user != nil {
		username = user.Username
	}
	slog.Info("Performance pricing table updated",
		slog.String("table", table),
		slog.Int("rows_updated", len(req.Rows)),
		slog.String("updated_by", username),
	)

	BroadcastEvent("perf_pricing_updated", map[string]string{"table": table})
	respondJSON(w, http.StatusOK, map[string]any{
		"status":       "updated",
		"table":        table,
		"rows_updated": len(req.Rows),
	})
}
