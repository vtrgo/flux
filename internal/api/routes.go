package api

import (
	"database/sql"
	"encoding/json"
	"errors"
	"log/slog"
	"net/http"
	"time"

	"github.com/google/uuid"
	"github.com/vtrgo/flux/internal/db"
	"github.com/vtrgo/flux/internal/logger"
	"github.com/vtrgo/flux/internal/models"
)

// CorsMiddleware handles CORS headers and preflight OPTIONS requests
func CorsMiddleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Access-Control-Allow-Origin", "*")
		w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization")

		if r.Method == "OPTIONS" {
			w.WriteHeader(http.StatusOK)
			return
		}

		next.ServeHTTP(w, r)
	})
}

func RegisterRoutes(mux *http.ServeMux) {
	mux.HandleFunc("GET /api/machines", getMachines)
	mux.HandleFunc("POST /api/machines", createMachine)
	mux.HandleFunc("GET /api/machines/{id}", handleGetMachineByID)
	mux.HandleFunc("PUT /api/machines/{id}", handleUpdateMachine)
	mux.Handle("DELETE /api/machines/{id}", RequireRole("admin", "manager")(http.HandlerFunc(handleDeleteMachine)))

	// Sales Orders
	mux.HandleFunc("GET /api/sales_orders", getSalesOrders)
	mux.HandleFunc("GET /api/sales_orders/{id}", getSalesOrderByID)
	mux.HandleFunc("POST /api/sales_orders", createSalesOrder)
	mux.HandleFunc("PUT /api/sales_orders/{id}", updateSalesOrder)
	mux.HandleFunc("POST /api/sales_orders/{id}/close", handleCloseSalesOrder)
	mux.HandleFunc("POST /api/sales_orders/{id}/reopen", handleReopenSalesOrder)
	mux.Handle("DELETE /api/sales_orders/{id}", RequireRole("admin", "manager")(http.HandlerFunc(deleteSalesOrder)))

	// Performance Feeders Quoting Matrix & Quotes
	mux.Handle("GET /api/sales/performance/pricing", RequireSalesAccess()(http.HandlerFunc(handleGetPerfPricing)))
	mux.Handle("PUT /api/sales/performance/pricing/{table}", RequireSalesAccess()(http.HandlerFunc(handleUpdatePerfPricingTable)))
	mux.Handle("POST /api/sales/performance/quotes/calculate", RequireSalesAccess()(http.HandlerFunc(handleCalculatePerfQuote)))
	mux.Handle("GET /api/sales/performance/quotes", RequireSalesAccess()(http.HandlerFunc(handleListPerfQuotes)))
	mux.Handle("GET /api/sales/performance/quotes/{id}", RequireSalesAccess()(http.HandlerFunc(handleGetPerfQuoteByID)))
	mux.Handle("POST /api/sales/performance/quotes", RequireSalesAccess()(http.HandlerFunc(handleCreatePerfQuote)))
	mux.Handle("PUT /api/sales/performance/quotes/{id}", RequireSalesAccess()(http.HandlerFunc(handleUpdatePerfQuote)))
	mux.Handle("DELETE /api/sales/performance/quotes/{id}", RequireSalesAccess()(http.HandlerFunc(handleDeletePerfQuote)))

	// Quality endpoints
	mux.HandleFunc("GET /api/machines/{id}/defects", handleGetMachineDefects)
	mux.HandleFunc("GET /api/machines/{id}/defects/summary", handleGetMachineDefectsSummary)
	mux.HandleFunc("POST /api/machines/{id}/defects", handleAddDefect)
	mux.HandleFunc("GET /api/defects", handleGetAllDefects)
	mux.HandleFunc("GET /api/defects/summary", handleGetAllDefectsSummary)
	mux.HandleFunc("GET /api/defects/machine_summary", handleGetMachineDefectSummaries)
	mux.HandleFunc("GET /api/defects/project_summary", handleGetProjectDefectSummaries)
	mux.HandleFunc("GET /api/defects/project_department_summary", handleGetProjectDepartmentDefectSummaries)
	mux.HandleFunc("PUT /api/defects/{defect_id}", handleUpdateDefect)
	mux.HandleFunc("PUT /api/defects/{defect_id}/edit", handleEditDefect)
	mux.Handle("DELETE /api/defects/{defect_id}", RequireRole("admin", "manager")(http.HandlerFunc(handleDeleteDefect)))

	// NCR endpoints
	mux.HandleFunc("GET /api/ncrs", handleGetNCRs)
	mux.HandleFunc("POST /api/ncrs", handleCreateNCR)
	mux.HandleFunc("GET /api/ncrs/next-number", handleGetNextNCRNumber)
	mux.HandleFunc("PUT /api/ncrs/{id}", handleUpdateNCR)

	// Auth endpoints
	mux.HandleFunc("POST /api/auth/login", handleLogin)
	mux.HandleFunc("POST /api/auth/logout", handleLogout)
	mux.HandleFunc("GET /api/auth/me", handleGetMe)
	mux.HandleFunc("POST /api/auth/change_password", handleChangePassword)

	// Users endpoints
	mux.HandleFunc("GET /api/users", handleGetUsers)
	mux.Handle("POST /api/users", RequireRole("admin")(http.HandlerFunc(handleCreateUser)))
	mux.Handle("PUT /api/users/{id}", RequireRole("admin")(http.HandlerFunc(handleUpdateUser)))
	mux.Handle("DELETE /api/users/{id}", RequireRole("admin")(http.HandlerFunc(handleDeleteUser)))

	// Attachments endpoints (often tied to defects/issues)
	mux.HandleFunc("POST /api/issues/{issue_id}/attachments", handleUploadAttachment)
	mux.HandleFunc("GET /api/attachments/{attachment_id}", handleServeAttachment)
	mux.HandleFunc("DELETE /api/attachments/{id}", handleDeleteAttachment)
	mux.HandleFunc("GET /api/issues/{issue_id}/attachments", handleListIssueAttachments)

	mux.HandleFunc("GET /api/machine-shop/tasks", handleGetAllMachineShopTasks)
	mux.HandleFunc("POST /api/machine-shop/tasks", handleAddMachineShopTask)
	mux.HandleFunc("PUT /api/machine-shop/tasks/{task_id}", handleUpdateMachineShopTask)

	mux.HandleFunc("GET /api/laser/tasks", handleGetAllLaserTasks)
	mux.HandleFunc("POST /api/laser/tasks", handleAddLaserTask)
	mux.HandleFunc("PUT /api/laser/tasks/{task_id}", handleUpdateLaserTask)

	// Rework endpoints (SOP 1-003)
	mux.HandleFunc("GET /api/rework/items", handleGetReworkItems)
	mux.HandleFunc("POST /api/rework/items", handleCreateReworkItem)
	mux.HandleFunc("GET /api/rework/items/{id}", handleGetReworkItemByID)
	mux.HandleFunc("PUT /api/rework/items/{id}", handleUpdateReworkItem)
	mux.HandleFunc("POST /api/rework/items/{id}/after-hours-drop", handleAfterHoursDrop)
	mux.Handle("DELETE /api/rework/items/{id}", RequireRole("admin", "manager")(http.HandlerFunc(handleDeleteReworkItem)))
	mux.HandleFunc("GET /api/sales_orders/{id}/rework/summary", handleGetProjectReworkSummary)
	mux.HandleFunc("GET /api/rework/controls", handleGetControlsSchematicReworks)
	mux.HandleFunc("POST /api/rework/controls", handleCreateControlsSchematicRework)
	mux.HandleFunc("PUT /api/rework/controls/{id}", handleUpdateControlsSchematicRework)

	// Timesheet and Foundational Labor Endpoints
	mux.HandleFunc("GET /api/machines/{id}/tasks", handleGetMachineTasks)
	mux.Handle("POST /api/machines/{id}/tasks", RequireRole("admin", "manager", "lead", "sales")(http.HandlerFunc(handleCreateProjectTask)))
	mux.Handle("PUT /api/tasks/{task_id}/quote", RequireRole("admin", "manager", "lead", "sales")(http.HandlerFunc(handleUpdateTaskQuote)))
	mux.HandleFunc("POST /api/time-entries", handleCreateTimeEntry)
	mux.HandleFunc("GET /api/time-entries/my", handleGetMyTimeEntries)
	mux.HandleFunc("DELETE /api/time-entries/{id}", handleDeleteTimeEntry)
	mux.HandleFunc("GET /api/machines/{id}/labor-summary", handleGetMachineLaborSummary)
	mux.HandleFunc("GET /api/machines/{id}/labor-correlation", handleGetMachineLaborCorrelation)
	mux.HandleFunc("GET /api/timesheets/quoting-review", handleGetQuotingReviewReport)
	mux.HandleFunc("GET /api/reports/production/weekly-summary", handleGetWeeklyProductionSummary)
	mux.HandleFunc("GET /api/analytics/conc", handleGetCostOfNonConformanceSummary)
	mux.HandleFunc("GET /api/machines/{id}/conc", handleGetMachineCostOfNonConformance)

	// Weekly Timesheet Endpoints
	mux.HandleFunc("GET /api/timesheets/weekly", handleGetWeeklyTimesheet)
	mux.HandleFunc("PUT /api/timesheets/weekly/{id}/save", handleSaveWeeklyTimesheet)
	mux.HandleFunc("POST /api/timesheets/weekly/{id}/submit", handleSubmitWeeklyTimesheet)
	mux.HandleFunc("POST /api/timesheets/weekly/{id}/withdraw", handleWithdrawWeeklyTimesheet)
	mux.Handle("GET /api/timesheets/approvals", RequireRole("admin", "manager", "lead")(http.HandlerFunc(handleGetTimesheetApprovals)))
	mux.Handle("POST /api/timesheets/weekly/{id}/approve", RequireRole("admin", "manager", "lead")(http.HandlerFunc(handleApproveWeeklyTimesheet)))
	mux.Handle("POST /api/timesheets/weekly/{id}/reject", RequireRole("admin", "manager", "lead")(http.HandlerFunc(handleRejectWeeklyTimesheet)))
	mux.Handle("DELETE /api/timesheets/weekly/{id}", RequireRole("admin")(http.HandlerFunc(handleDeleteWeeklyTimesheet)))

	// Department Core Task Catalog Endpoints
	mux.HandleFunc("GET /api/department-tasks", handleGetDepartmentTasks)
	mux.Handle("POST /api/department-tasks", RequireRole("admin", "manager", "lead")(http.HandlerFunc(handleCreateDepartmentTask)))
	mux.Handle("PUT /api/department-tasks/{id}", RequireRole("admin", "manager", "lead")(http.HandlerFunc(handleUpdateDepartmentTask)))
	mux.Handle("DELETE /api/department-tasks/{id}", RequireRole("admin", "manager", "lead")(http.HandlerFunc(handleDeleteDepartmentTask)))

	// Authoritative Tasks Alias
	mux.HandleFunc("GET /api/tasks", handleGetDepartmentTasks)
	mux.Handle("POST /api/tasks", RequireRole("admin", "manager", "lead")(http.HandlerFunc(handleCreateDepartmentTask)))
	mux.Handle("PUT /api/tasks/{id}", RequireRole("admin", "manager", "lead")(http.HandlerFunc(handleUpdateDepartmentTask)))
	mux.Handle("DELETE /api/tasks/{id}", RequireRole("admin", "manager", "lead")(http.HandlerFunc(handleDeleteDepartmentTask)))

	mux.HandleFunc("GET /api/logs", handleGetLogs)
	mux.HandleFunc("GET /api/system/version", handleGetSystemVersion)
	mux.HandleFunc("GET /api/system/timezone", handleGetTimezone)
	mux.HandleFunc("GET /api/system/timezones", handleGetAvailableTimezones)
	mux.Handle("PUT /api/system/timezone", RequireRole("admin")(http.HandlerFunc(handleUpdateTimezone)))
	mux.HandleFunc("GET /api/system/splash-screen", handleGetSplashScreen)
	mux.Handle("PUT /api/system/splash-screen", RequireRole("admin")(http.HandlerFunc(handleUpdateSplashScreen)))

	// Assembly & BOM Hierarchy endpoints
	mux.HandleFunc("GET /api/machines/{id}/assemblies", handleGetMachineAssemblies)
	mux.HandleFunc("GET /api/machines/{id}/assemblies/list", handleGetMachineAssembliesList)
	mux.HandleFunc("POST /api/machines/{id}/assemblies", handleCreateMachineAssembly)
	mux.HandleFunc("GET /api/assemblies/{id}", handleGetAssemblyByID)
	mux.HandleFunc("PUT /api/assemblies/{id}", handleUpdateAssembly)
	mux.HandleFunc("DELETE /api/assemblies/{id}", handleDeleteAssembly)
	mux.HandleFunc("POST /api/machines/{id}/assemblies/import/preview", handlePreviewBOMImport)
	mux.HandleFunc("POST /api/machines/{id}/assemblies/import/commit", handleCommitBOMImport)
	mux.HandleFunc("POST /api/assemblies/{id}/parts", handleAddAssemblyPart)
	mux.HandleFunc("PUT /api/kitting/parts/{id}/pick", handleUpdateKittingPartPick)
	mux.HandleFunc("POST /api/assemblies/{id}/fulfill-tote", handleFulfillTote)

	mux.HandleFunc("/api/sse", SSEHandler)
}

func handleGetLogs(w http.ResponseWriter, r *http.Request) {
	// Import the logger package up top to use logger.ReadLastLogLines
	// Let's assume we read the last 100KB (~1000 lines max)
	const readBytes = 100 * 1024 
	
	logs, err := logger.ReadLastLogLines(int64(readBytes))
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to read logs", err)
		return
	}
	respondJSON(w, http.StatusOK, map[string]string{"logs": logs})
}

func getMachines(w http.ResponseWriter, r *http.Request) {
	soStatusNeq := r.URL.Query().Get("sales_order_status_neq")

	query := `
		SELECT 
			m.id, m.sales_order_id, m.order_number, m.model_type, m.status, m.actual_ship_date, m.fat_date, m.lead, m.created_at, m.created_by,
			u.username as created_by_user_name
		FROM machines m
		LEFT JOIN users u ON m.created_by = u.id
	`
	var args []interface{}
	if soStatusNeq != "" {
		query += `
		LEFT JOIN sales_orders so ON m.sales_order_id = so.id
		WHERE (so.status != $1 OR m.sales_order_id IS NULL)
		`
		args = append(args, soStatusNeq)
	}

	query += `
		ORDER BY m.created_at DESC
	`

	rows, err := db.DB.QueryContext(r.Context(), query, args...)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Database error", err)
		return
	}
	defer rows.Close()

	machines := []models.Machine{}
	for rows.Next() {
		var m models.Machine
		if err := rows.Scan(
			&m.ID, &m.SalesOrderID, &m.OrderNumber, &m.ModelType, &m.Status, &m.ActualShipDate, &m.FATDate, &m.Lead, &m.CreatedAt, &m.CreatedBy,
			&m.CreatedByUserName,
		); err != nil {
			respondError(w, http.StatusInternalServerError, "Error scanning row", err)
			return
		}
		machines = append(machines, m)
	}
	if err := rows.Err(); err != nil {
		respondError(w, http.StatusInternalServerError, "Error reading machines", err)
		return
	}

	respondJSON(w, http.StatusOK, machines)
}

func handleGetMachineByID(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	if id == "" {
		respondError(w, http.StatusBadRequest, "Machine ID is required", nil)
		return
	}
	if _, err := uuid.Parse(id); err != nil {
		respondError(w, http.StatusNotFound, "Machine not found", nil)
		return
	}

	var m models.Machine
	err := db.DB.QueryRowContext(r.Context(), `
		SELECT 
			m.id, m.sales_order_id, m.order_number, m.model_type, m.status, m.actual_ship_date, m.fat_date, m.lead, m.created_at, m.created_by,
			u.username as created_by_user_name
		FROM machines m
		LEFT JOIN users u ON m.created_by = u.id
		WHERE m.id = $1
	`, id).Scan(
		&m.ID, &m.SalesOrderID, &m.OrderNumber, &m.ModelType, &m.Status, &m.ActualShipDate, &m.FATDate, &m.Lead, &m.CreatedAt, &m.CreatedBy,
		&m.CreatedByUserName,
	)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			respondError(w, http.StatusNotFound, "Machine not found", nil)
			return
		}
		respondError(w, http.StatusInternalServerError, "Database error", err)
		return
	}

	respondJSON(w, http.StatusOK, m)
}

func createMachine(w http.ResponseWriter, r *http.Request) {
	var req struct {
		SalesOrderID *string    `json:"sales_order_id"`
		OrderNumber  string     `json:"order_number"`
		ModelType    string     `json:"model_type"`
		FATDate      *time.Time `json:"fat_date"`
		Lead         *string    `json:"lead"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondError(w, http.StatusBadRequest, "Invalid request body", nil)
		return
	}

	if req.OrderNumber == "" || req.ModelType == "" {
		respondError(w, http.StatusBadRequest, "OrderNumber and ModelType are required", nil)
		return
	}

	var userID *string
	if user, ok := r.Context().Value(UserContextKey).(*models.User); ok && user != nil {
		idStr := user.ID.String()
		userID = &idStr
	}

	var newMachine models.Machine
	var err error
	if req.SalesOrderID != nil && *req.SalesOrderID != "" {
		err = db.DB.QueryRowContext(r.Context(), `
			INSERT INTO machines (sales_order_id, order_number, model_type, fat_date, lead, status, created_by) 
			VALUES ($1, $2, $3, $4, $5, 'engineering', $6) 
			RETURNING id, sales_order_id, order_number, model_type, status, actual_ship_date, fat_date, lead, created_at, created_by
		`, req.SalesOrderID, req.OrderNumber, req.ModelType, req.FATDate, req.Lead, userID).Scan(
			&newMachine.ID, &newMachine.SalesOrderID, &newMachine.OrderNumber, &newMachine.ModelType, &newMachine.Status, &newMachine.ActualShipDate, &newMachine.FATDate, &newMachine.Lead, &newMachine.CreatedAt, &newMachine.CreatedBy,
		)
	} else {
		err = db.DB.QueryRowContext(r.Context(), `
			INSERT INTO machines (order_number, model_type, fat_date, lead, status, created_by) 
			VALUES ($1, $2, $3, $4, 'engineering', $5) 
			RETURNING id, order_number, model_type, status, actual_ship_date, fat_date, lead, created_at, created_by
		`, req.OrderNumber, req.ModelType, req.FATDate, req.Lead, userID).Scan(
			&newMachine.ID, &newMachine.OrderNumber, &newMachine.ModelType, &newMachine.Status, &newMachine.ActualShipDate, &newMachine.FATDate, &newMachine.Lead, &newMachine.CreatedAt, &newMachine.CreatedBy,
		)
	}

	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to insert machine", err)
		return
	}

	BroadcastEvent("machine_created", newMachine)

	slog.Debug("Machine created", "machine_id", newMachine.ID, "order_number", newMachine.OrderNumber)

	respondJSON(w, http.StatusCreated, newMachine)
}

func handleUpdateMachine(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	if id == "" {
		respondError(w, http.StatusBadRequest, "Machine ID is required", nil)
		return
	}

	var req struct {
		OrderNumber *string    `json:"order_number"`
		ModelType   *string    `json:"model_type"`
		Status      *string    `json:"status"`
		FATDate     *time.Time `json:"fat_date"`
		Lead        *string    `json:"lead"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondError(w, http.StatusBadRequest, "Invalid request body", nil)
		return
	}

	var userID *string
	if user, ok := r.Context().Value(UserContextKey).(*models.User); ok && user != nil {
		idStr := user.ID.String()
		userID = &idStr
	}

	var m models.Machine
	err := db.DB.QueryRowContext(r.Context(), `
		UPDATE machines
		SET order_number = COALESCE($1, order_number),
		    model_type = COALESCE($2, model_type),
		    status = COALESCE($3, status),
		    fat_date = $4,
		    lead = $5,
		    updated_by = $6
		WHERE id = $7
		RETURNING id, sales_order_id, order_number, model_type, status, actual_ship_date, fat_date, lead, created_at, created_by, updated_by
	`, req.OrderNumber, req.ModelType, req.Status, req.FATDate, req.Lead, userID, id).Scan(
		&m.ID, &m.SalesOrderID, &m.OrderNumber, &m.ModelType, &m.Status, &m.ActualShipDate, &m.FATDate, &m.Lead, &m.CreatedAt, &m.CreatedBy, &m.UpdatedBy,
	)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			respondError(w, http.StatusNotFound, "Machine not found", nil)
			return
		}
		respondError(w, http.StatusInternalServerError, "Failed to update machine", err)
		return
	}

	BroadcastEvent("machine_updated", m)
	slog.Info("Machine updated", "machine_id", m.ID, "lead", m.Lead)
	respondJSON(w, http.StatusOK, m)
}

func handleDeleteMachine(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	if id == "" {
		respondError(w, http.StatusBadRequest, "Machine ID is required", nil)
		return
	}

	// Collect all defect IDs for this machine so we can clean up their
	// attachment files from disk before the DB cascade wipes the metadata rows.
	rows, err := db.DB.QueryContext(r.Context(), "SELECT id FROM defects WHERE machine_id = $1", id)
	if err != nil {
		slog.Error("Failed to query defects for machine attachment cleanup", "machine_id", id, "error", err)
	} else {
		var defectIDs []string
		for rows.Next() {
			var defectID string
			if err := rows.Scan(&defectID); err == nil {
				defectIDs = append(defectIDs, defectID)
			}
		}
		rows.Close()
		deleteAttachmentFilesForIssues(defectIDs)
	}

	_, err = db.DB.ExecContext(r.Context(), "DELETE FROM machines WHERE id = $1", id)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to delete machine", err)
		return
	}

	BroadcastEvent("machine_deleted", map[string]string{"id": id})
	slog.Debug("Machine deleted", "machine_id", id)
	w.WriteHeader(http.StatusNoContent)
}
