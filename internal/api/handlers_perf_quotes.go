package api

import (
	"context"
	"database/sql"
	"encoding/json"
	"fmt"
	"log/slog"
	"net/http"
	"strings"
	"time"

	"github.com/vtrgo/flux/internal/db"
	"github.com/vtrgo/flux/internal/models"
)

type QuoteDocumentFields struct {
	Author            string `json:"author"`
	CoverLetter       string `json:"cover_letter"`
	TechSpecs         string `json:"tech_specs"`
	QualityCommitment string `json:"quality_commitment"`
	QuoteExpiry       string `json:"quote_expiry"`
	LeadTime          string `json:"lead_time"`
	PaymentTerms      string `json:"payment_terms"`
	ShowLineBreakdown bool   `json:"show_line_breakdown"`
}

type SavedPerfQuoteSystem struct {
	ID             string                    `json:"id,omitempty"`
	SortOrder      int                       `json:"sort_order"`
	SystemName     string                    `json:"system_name"`
	Quantity       int                       `json:"quantity"`
	Config         PerformanceQuoteConfig    `json:"config"`
	Breakdown      PerformanceQuoteBreakdown `json:"breakdown"`
	UnitSystemCost float64                   `json:"unit_system_cost"`
	UnitQuotePrice float64                   `json:"unit_quote_price"`
	LineTotalPrice float64                   `json:"line_total_price"`
}

type savedPerfQuote struct {
	ID              string                    `json:"id"`
	QuoteNumber     string                    `json:"quote_number"`
	BusinessUnit    string                    `json:"business_unit"`
	CustomerName    string                    `json:"customer_name"`
	ProjectName     string                    `json:"project_name"`
	ContactName     string                    `json:"contact_name"`
	Status          string                    `json:"status"`
	Config          PerformanceQuoteConfig    `json:"config"`
	Breakdown       PerformanceQuoteBreakdown `json:"breakdown"`
	Systems         []SavedPerfQuoteSystem    `json:"systems"`
	DocumentFields  QuoteDocumentFields       `json:"document_fields"`
	TotalSystemCost float64                   `json:"total_system_cost"`
	QuotePrice      float64                   `json:"quote_price"`
	Notes           string                    `json:"notes"`
	CreatedBy       *string                   `json:"created_by,omitempty"`
	CreatedAt       time.Time                 `json:"created_at"`
	UpdatedAt       time.Time                 `json:"updated_at"`
}

type perfQuotePayload struct {
	CustomerName   string                 `json:"customer_name"`
	ProjectName    string                 `json:"project_name"`
	ContactName    string                 `json:"contact_name"`
	Status         string                 `json:"status"`
	Notes          string                 `json:"notes"`
	Config         PerformanceQuoteConfig `json:"config"`
	Systems        []PerfQuoteSystemInput `json:"systems"`
	DocumentFields QuoteDocumentFields    `json:"document_fields"`
}

func resolveSystemInputs(req perfQuotePayload) []PerfQuoteSystemInput {
	if len(req.Systems) > 0 {
		return req.Systems
	}
	return []PerfQuoteSystemInput{
		{
			SystemName: req.ProjectName,
			Quantity:   1,
			Config:     req.Config,
		},
	}
}

func insertQuoteSystemsTx(ctx context.Context, tx *sql.Tx, quoteID string, calculated []CalculatedPerfQuoteSystem) ([]SavedPerfQuoteSystem, error) {
	savedSystems := make([]SavedPerfQuoteSystem, 0, len(calculated))
	for _, sys := range calculated {
		cfgBytes, _ := json.Marshal(sys.Config)
		brkBytes, _ := json.Marshal(sys.Breakdown)

		var sysID string
		err := tx.QueryRowContext(ctx, `
			INSERT INTO perf_quote_systems (
				quote_id, sort_order, system_name, quantity, config, breakdown,
				unit_system_cost, unit_quote_price, line_total_price
			)
			VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
			RETURNING id
		`, quoteID, sys.SortOrder, sys.SystemName, sys.Quantity, cfgBytes, brkBytes,
			sys.UnitSystemCost, sys.UnitQuotePrice, sys.LineTotalPrice,
		).Scan(&sysID)
		if err != nil {
			return nil, err
		}

		savedSystems = append(savedSystems, SavedPerfQuoteSystem{
			ID:             sysID,
			SortOrder:      sys.SortOrder,
			SystemName:     sys.SystemName,
			Quantity:       sys.Quantity,
			Config:         sys.Config,
			Breakdown:      sys.Breakdown,
			UnitSystemCost: sys.UnitSystemCost,
			UnitQuotePrice: sys.UnitQuotePrice,
			LineTotalPrice: sys.LineTotalPrice,
		})
	}
	return savedSystems, nil
}

func handleCalculatePerfQuote(w http.ResponseWriter, r *http.Request) {
	var cfg PerformanceQuoteConfig
	if err := json.NewDecoder(r.Body).Decode(&cfg); err != nil {
		respondError(w, http.StatusBadRequest, "Invalid quote configuration", err)
		return
	}

	matrix, err := loadPerfPricingMatrix(r.Context())
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to load pricing matrix", err)
		return
	}

	breakdown, err := CalculatePerformanceQuote(matrix, cfg)
	if err != nil {
		respondError(w, http.StatusBadRequest, err.Error(), err)
		return
	}

	respondJSON(w, http.StatusOK, breakdown)
}

func handleListPerfQuotes(w http.ResponseWriter, r *http.Request) {
	statusFilter := strings.TrimSpace(r.URL.Query().Get("status"))
	searchQuery := strings.TrimSpace(r.URL.Query().Get("q"))

	query := `
		SELECT id, quote_number, business_unit, customer_name, project_name, contact_name,
		       status, config, breakdown, document_fields, total_system_cost, quote_price, notes, created_by, created_at, updated_at
		FROM perf_quotes
	`
	var where []string
	var args []any
	if statusFilter != "" && !strings.EqualFold(statusFilter, "all") {
		args = append(args, statusFilter)
		where = append(where, fmt.Sprintf("status = $%d", len(args)))
	}
	if searchQuery != "" {
		args = append(args, "%"+searchQuery+"%")
		idx := len(args)
		where = append(where, fmt.Sprintf("(customer_name ILIKE $%d OR quote_number ILIKE $%d OR project_name ILIKE $%d)", idx, idx, idx))
	}
	if len(where) > 0 {
		query += " WHERE " + strings.Join(where, " AND ")
	}
	query += " ORDER BY created_at DESC"

	rows, err := db.DB.QueryContext(r.Context(), query, args...)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to list quotes", err)
		return
	}
	defer rows.Close()

	quotes := []savedPerfQuote{}
	quoteIdx := make(map[string]int)
	for rows.Next() {
		var q savedPerfQuote
		var cfgBytes, brkBytes, docBytes []byte
		if err := rows.Scan(
			&q.ID, &q.QuoteNumber, &q.BusinessUnit, &q.CustomerName, &q.ProjectName, &q.ContactName,
			&q.Status, &cfgBytes, &brkBytes, &docBytes, &q.TotalSystemCost, &q.QuotePrice, &q.Notes,
			&q.CreatedBy, &q.CreatedAt, &q.UpdatedAt,
		); err != nil {
			respondError(w, http.StatusInternalServerError, "Failed to scan quote", err)
			return
		}
		if err := json.Unmarshal(cfgBytes, &q.Config); err != nil {
			respondError(w, http.StatusInternalServerError, "Failed to decode quote config", err)
			return
		}
		if err := json.Unmarshal(brkBytes, &q.Breakdown); err != nil {
			respondError(w, http.StatusInternalServerError, "Failed to decode quote breakdown", err)
			return
		}
		if len(docBytes) > 0 {
			_ = json.Unmarshal(docBytes, &q.DocumentFields)
		}
		q.Systems = []SavedPerfQuoteSystem{}
		quoteIdx[q.ID] = len(quotes)
		quotes = append(quotes, q)
	}
	if err := rows.Err(); err != nil {
		respondError(w, http.StatusInternalServerError, "Error reading quotes", err)
		return
	}

	if len(quotes) > 0 {
		sysRows, err := db.DB.QueryContext(r.Context(), `
			SELECT id, quote_id, sort_order, system_name, quantity, config, breakdown,
			       unit_system_cost, unit_quote_price, line_total_price
			FROM perf_quote_systems
			ORDER BY sort_order ASC, created_at ASC
		`)
		if err != nil {
			respondError(w, http.StatusInternalServerError, "Failed to load quote systems", err)
			return
		}
		defer sysRows.Close()

		for sysRows.Next() {
			var s SavedPerfQuoteSystem
			var quoteID string
			var cfgBytes, brkBytes []byte
			if err := sysRows.Scan(
				&s.ID, &quoteID, &s.SortOrder, &s.SystemName, &s.Quantity,
				&cfgBytes, &brkBytes, &s.UnitSystemCost, &s.UnitQuotePrice, &s.LineTotalPrice,
			); err != nil {
				respondError(w, http.StatusInternalServerError, "Failed to scan quote system", err)
				return
			}
			_ = json.Unmarshal(cfgBytes, &s.Config)
			_ = json.Unmarshal(brkBytes, &s.Breakdown)
			if idx, ok := quoteIdx[quoteID]; ok {
				quotes[idx].Systems = append(quotes[idx].Systems, s)
			}
		}
		if err := sysRows.Err(); err != nil {
			respondError(w, http.StatusInternalServerError, "Error reading quote systems", err)
			return
		}
	}

	respondJSON(w, http.StatusOK, quotes)
}

func handleGetPerfQuoteByID(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	if id == "" {
		respondError(w, http.StatusBadRequest, "Missing quote ID", nil)
		return
	}

	var q savedPerfQuote
	var cfgBytes, brkBytes, docBytes []byte
	err := db.DB.QueryRowContext(r.Context(), `
		SELECT id, quote_number, business_unit, customer_name, project_name, contact_name,
		       status, config, breakdown, document_fields, total_system_cost, quote_price, notes, created_by, created_at, updated_at
		FROM perf_quotes
		WHERE id = $1
	`, id).Scan(
		&q.ID, &q.QuoteNumber, &q.BusinessUnit, &q.CustomerName, &q.ProjectName, &q.ContactName,
		&q.Status, &cfgBytes, &brkBytes, &docBytes, &q.TotalSystemCost, &q.QuotePrice, &q.Notes,
		&q.CreatedBy, &q.CreatedAt, &q.UpdatedAt,
	)
	if err == sql.ErrNoRows {
		respondError(w, http.StatusNotFound, "Quote not found", err)
		return
	}
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to load quote", err)
		return
	}

	if err := json.Unmarshal(cfgBytes, &q.Config); err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to decode quote config", err)
		return
	}
	if err := json.Unmarshal(brkBytes, &q.Breakdown); err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to decode quote breakdown", err)
		return
	}
	if len(docBytes) > 0 {
		_ = json.Unmarshal(docBytes, &q.DocumentFields)
	}

	q.Systems = []SavedPerfQuoteSystem{}
	sysRows, err := db.DB.QueryContext(r.Context(), `
		SELECT id, sort_order, system_name, quantity, config, breakdown,
		       unit_system_cost, unit_quote_price, line_total_price
		FROM perf_quote_systems
		WHERE quote_id = $1
		ORDER BY sort_order ASC, created_at ASC
	`, id)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to load quote systems", err)
		return
	}
	defer sysRows.Close()

	for sysRows.Next() {
		var s SavedPerfQuoteSystem
		var sCfgBytes, sBrkBytes []byte
		if err := sysRows.Scan(
			&s.ID, &s.SortOrder, &s.SystemName, &s.Quantity,
			&sCfgBytes, &sBrkBytes, &s.UnitSystemCost, &s.UnitQuotePrice, &s.LineTotalPrice,
		); err != nil {
			respondError(w, http.StatusInternalServerError, "Failed to scan quote system", err)
			return
		}
		_ = json.Unmarshal(sCfgBytes, &s.Config)
		_ = json.Unmarshal(sBrkBytes, &s.Breakdown)
		q.Systems = append(q.Systems, s)
	}
	if err := sysRows.Err(); err != nil {
		respondError(w, http.StatusInternalServerError, "Error reading quote systems", err)
		return
	}

	respondJSON(w, http.StatusOK, q)
}

func handleCreatePerfQuote(w http.ResponseWriter, r *http.Request) {
	var req perfQuotePayload
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondError(w, http.StatusBadRequest, "Invalid JSON payload", err)
		return
	}
	if strings.TrimSpace(req.CustomerName) == "" {
		respondError(w, http.StatusBadRequest, "Customer name is required", nil)
		return
	}
	if req.Status == "" {
		req.Status = "draft"
	}

	matrix, err := loadPerfPricingMatrix(r.Context())
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to load pricing matrix", err)
		return
	}

	systemInputs := resolveSystemInputs(req)
	calculated, totalSysCost, totalQuotePrice, err := CalculateMultiSystemQuote(matrix, systemInputs)
	if err != nil {
		respondError(w, http.StatusBadRequest, err.Error(), err)
		return
	}

	primaryCfg := calculated[0].Config
	primaryBrk := calculated[0].Breakdown
	cfgBytes, _ := json.Marshal(primaryCfg)
	brkBytes, _ := json.Marshal(primaryBrk)
	docBytes, _ := json.Marshal(req.DocumentFields)

	tx, err := db.DB.BeginTx(r.Context(), nil)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to start database transaction", err)
		return
	}
	defer func() { _ = tx.Rollback() }()

	var seq int
	if err := tx.QueryRowContext(r.Context(), "SELECT nextval('perf_quote_seq')").Scan(&seq); err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to generate quote number", err)
		return
	}
	quoteNumber := fmt.Sprintf("PF-%d-%04d", time.Now().Year(), seq)

	var createdBy *string
	if user, ok := r.Context().Value(UserContextKey).(*models.User); ok && user != nil {
		idStr := user.ID.String()
		createdBy = &idStr
	}

	var id string
	var createdAt, updatedAt time.Time
	err = tx.QueryRowContext(r.Context(), `
		INSERT INTO perf_quotes (
			quote_number, business_unit, customer_name, project_name, contact_name,
			status, config, breakdown, document_fields, total_system_cost, quote_price, notes, created_by
		)
		VALUES ($1, 'Performance Feeders', $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
		RETURNING id, created_at, updated_at
	`, quoteNumber, req.CustomerName, req.ProjectName, req.ContactName, req.Status,
		cfgBytes, brkBytes, docBytes, totalSysCost, totalQuotePrice, req.Notes, createdBy,
	).Scan(&id, &createdAt, &updatedAt)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to save quote", err)
		return
	}

	savedSystems, err := insertQuoteSystemsTx(r.Context(), tx, id, calculated)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to save quote systems", err)
		return
	}

	if err := tx.Commit(); err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to commit quote", err)
		return
	}

	slog.Info("Performance quote created",
		slog.String("quote_id", id),
		slog.String("quote_number", quoteNumber),
		slog.Int("systems_count", len(savedSystems)),
		slog.Float64("quote_price", totalQuotePrice),
	)
	BroadcastEvent("perf_quote_created", map[string]string{"id": id, "quote_number": quoteNumber})

	respondJSON(w, http.StatusCreated, savedPerfQuote{
		ID:              id,
		QuoteNumber:     quoteNumber,
		BusinessUnit:    "Performance Feeders",
		CustomerName:    req.CustomerName,
		ProjectName:     req.ProjectName,
		ContactName:     req.ContactName,
		Status:          req.Status,
		Config:          primaryCfg,
		Breakdown:       primaryBrk,
		Systems:         savedSystems,
		DocumentFields:  req.DocumentFields,
		TotalSystemCost: totalSysCost,
		QuotePrice:      totalQuotePrice,
		Notes:           req.Notes,
		CreatedBy:       createdBy,
		CreatedAt:       createdAt,
		UpdatedAt:       updatedAt,
	})
}

func handleUpdatePerfQuote(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	if id == "" {
		respondError(w, http.StatusBadRequest, "Missing quote ID", nil)
		return
	}

	var req perfQuotePayload
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondError(w, http.StatusBadRequest, "Invalid JSON payload", err)
		return
	}
	if strings.TrimSpace(req.CustomerName) == "" {
		respondError(w, http.StatusBadRequest, "Customer name is required", nil)
		return
	}
	if req.Status == "" {
		req.Status = "draft"
	}

	matrix, err := loadPerfPricingMatrix(r.Context())
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to load pricing matrix", err)
		return
	}

	systemInputs := resolveSystemInputs(req)
	calculated, totalSysCost, totalQuotePrice, err := CalculateMultiSystemQuote(matrix, systemInputs)
	if err != nil {
		respondError(w, http.StatusBadRequest, err.Error(), err)
		return
	}

	primaryCfg := calculated[0].Config
	primaryBrk := calculated[0].Breakdown
	cfgBytes, _ := json.Marshal(primaryCfg)
	brkBytes, _ := json.Marshal(primaryBrk)
	docBytes, _ := json.Marshal(req.DocumentFields)

	tx, err := db.DB.BeginTx(r.Context(), nil)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to start database transaction", err)
		return
	}
	defer func() { _ = tx.Rollback() }()

	res, err := tx.ExecContext(r.Context(), `
		UPDATE perf_quotes
		SET customer_name = $1, project_name = $2, contact_name = $3, status = $4,
		    config = $5, breakdown = $6, document_fields = $7, total_system_cost = $8, quote_price = $9,
		    notes = $10, updated_at = NOW()
		WHERE id = $11
	`, req.CustomerName, req.ProjectName, req.ContactName, req.Status,
		cfgBytes, brkBytes, docBytes, totalSysCost, totalQuotePrice, req.Notes, id,
	)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to update quote", err)
		return
	}
	affected, err := res.RowsAffected()
	if err != nil || affected == 0 {
		respondError(w, http.StatusNotFound, "Quote not found", err)
		return
	}

	if _, err := tx.ExecContext(r.Context(), "DELETE FROM perf_quote_systems WHERE quote_id = $1", id); err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to replace quote systems", err)
		return
	}

	savedSystems, err := insertQuoteSystemsTx(r.Context(), tx, id, calculated)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to save updated quote systems", err)
		return
	}

	if err := tx.Commit(); err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to commit quote update", err)
		return
	}

	BroadcastEvent("perf_quote_updated", map[string]string{"id": id})
	respondJSON(w, http.StatusOK, map[string]any{
		"status":            "updated",
		"breakdown":         primaryBrk,
		"systems":           savedSystems,
		"total_system_cost": totalSysCost,
		"quote_price":       totalQuotePrice,
	})
}

func handleDeletePerfQuote(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	if id == "" {
		respondError(w, http.StatusBadRequest, "Missing quote ID", nil)
		return
	}

	res, err := db.DB.ExecContext(r.Context(), "DELETE FROM perf_quotes WHERE id = $1", id)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to delete quote", err)
		return
	}
	affected, err := res.RowsAffected()
	if err != nil || affected == 0 {
		respondError(w, http.StatusNotFound, "Quote not found", err)
		return
	}

	BroadcastEvent("perf_quote_deleted", map[string]string{"id": id})
	respondJSON(w, http.StatusOK, map[string]string{"status": "deleted"})
}
