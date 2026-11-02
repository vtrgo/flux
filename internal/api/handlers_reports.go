package api

import (
	"database/sql"
	"log/slog"
	"math"
	"net/http"
	"time"

	"github.com/google/uuid"
	"github.com/vtrgo/flux/internal/db"
	"github.com/vtrgo/flux/internal/models"
)

// handleGetWeeklyProductionSummary aggregates project schedule health and labor hours for the plant manager
func handleGetWeeklyProductionSummary(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	scope := r.URL.Query().Get("scope")
	if scope == "" {
		scope = "active"
	}

	weekStartParam := r.URL.Query().Get("week_start")
	var weekStart time.Time
	var err error

	now := time.Now()
	if weekStartParam != "" {
		weekStart, err = time.Parse("2006-01-02", weekStartParam)
		if err != nil {
			respondError(w, http.StatusBadRequest, "Invalid week_start format. Expected YYYY-MM-DD", err)
			return
		}
	} else {
		// Calculate current week's Sunday
		weekday := int(now.Weekday()) // Sunday = 0
		weekStart = time.Date(now.Year(), now.Month(), now.Day()-weekday, 0, 0, 0, 0, time.UTC)
	}

	weekEnd := weekStart.AddDate(0, 0, 6)
	weekStartStr := weekStart.Format("2006-01-02")
	weekEndStr := weekEnd.Format("2006-01-02")

	// 1. Fetch sales orders based on scope
	query := `
		SELECT 
			so.id, so.customer_name, so.po_number, so.internal_project_number,
			so.project_name, so.responsible_person, so.target_ship_date,
			so.actual_ship_date, so.status
		FROM sales_orders so
	`

	var args []interface{}
	if scope == "active" {
		// Active projects + orders closed recently within the current window
		query += `
			WHERE so.status NOT IN ('closed', 'fulfilled')
			   OR (so.actual_ship_date IS NOT NULL AND so.actual_ship_date >= $1::date)
			   OR (so.status IN ('closed', 'fulfilled') AND so.created_at >= NOW() - INTERVAL '30 days')
		`
		args = append(args, weekStartStr)
	}

	query += `
		ORDER BY 
			CASE 
				WHEN so.status NOT IN ('fulfilled', 'closed') AND so.target_ship_date IS NOT NULL AND so.target_ship_date < NOW() THEN 1
				WHEN so.status NOT IN ('fulfilled', 'closed') THEN 2
				ELSE 3
			END,
			so.target_ship_date ASC NULLS LAST,
			so.created_at DESC
	`

	rows, err := db.DB.QueryContext(ctx, query, args...)
	if err != nil {
		slog.Error("Failed to query sales orders for weekly production report", "error", err)
		respondError(w, http.StatusInternalServerError, "Failed to load project schedule data", err)
		return
	}
	defer rows.Close()

	type rawOrder struct {
		id                    uuid.UUID
		customerName          string
		poNumber              string
		internalProjectNumber *string
		projectName           *string
		responsiblePerson     *string
		targetShipDate        *time.Time
		actualShipDate        *time.Time
		status                string
	}

	var rawOrders []rawOrder
	orderIDs := make(map[uuid.UUID]bool)

	for rows.Next() {
		var o rawOrder
		if err := rows.Scan(
			&o.id, &o.customerName, &o.poNumber, &o.internalProjectNumber,
			&o.projectName, &o.responsiblePerson, &o.targetShipDate,
			&o.actualShipDate, &o.status,
		); err != nil {
			slog.Error("Failed to scan sales order row", "error", err)
			respondError(w, http.StatusInternalServerError, "Failed to parse project data", err)
			return
		}
		rawOrders = append(rawOrders, o)
		orderIDs[o.id] = true
	}
	if err := rows.Err(); err != nil {
		slog.Error("Sales orders cursor error", "error", err)
		respondError(w, http.StatusInternalServerError, "Error reading project data", err)
		return
	}

	// 2. Fetch machines linked to these sales orders
	machinesByOrder := make(map[uuid.UUID][]models.ProjectMachine)
	if len(orderIDs) > 0 {
		machineQuery := `
			SELECT 
				m.id, m.sales_order_id, m.order_number, m.model_type, m.status, m.fat_date, m.actual_ship_date
			FROM machines m
			WHERE m.sales_order_id IS NOT NULL
			ORDER BY m.order_number ASC
		`
		mRows, err := db.DB.QueryContext(ctx, machineQuery)
		if err == nil {
			defer mRows.Close()
			for mRows.Next() {
				var mid uuid.UUID
				var soID uuid.UUID
				var orderNum, modelType, mStatus string
				var fatDate, actualShipDate *time.Time

				if err := mRows.Scan(&mid, &soID, &orderNum, &modelType, &mStatus, &fatDate, &actualShipDate); err == nil {
					isLate := false
					daysLate := 0
					if fatDate != nil && mStatus != "shipped" {
						if now.After(*fatDate) {
							isLate = true
							daysLate = int(now.Sub(*fatDate).Hours()/24) + 1
						}
					}
					machinesByOrder[soID] = append(machinesByOrder[soID], models.ProjectMachine{
						ID:             mid,
						OrderNumber:    orderNum,
						ModelType:      modelType,
						Status:         mStatus,
						FATDate:        fatDate,
						ActualShipDate: actualShipDate,
						IsLate:         isLate,
						DaysLate:       daysLate,
					})
				}
			}
		} else {
			slog.Warn("Failed to fetch machines for production report", "error", err)
		}
	}

	// 3. Evaluate each project schedule status
	var projects []models.WeeklyProjectStatus
	onTimeCount := 0
	lateCount := 0
	atRiskCount := 0

	for _, o := range rawOrders {
		machines := machinesByOrder[o.id]
		if machines == nil {
			machines = []models.ProjectMachine{}
		}

		isCompleted := o.status == "fulfilled" || o.status == "closed" || o.actualShipDate != nil
		var scheduleStatus string
		var daysVariance int

		if isCompleted {
			if o.actualShipDate != nil && o.targetShipDate != nil {
				diff := int(o.actualShipDate.Sub(*o.targetShipDate).Hours() / 24)
				daysVariance = diff
				if diff > 0 {
					scheduleStatus = "late"
				} else {
					scheduleStatus = "on_time"
				}
			} else {
				scheduleStatus = "on_time"
				daysVariance = 0
			}
		} else {
			// Active project evaluation
			if o.targetShipDate != nil {
				if now.After(*o.targetShipDate) {
					scheduleStatus = "late"
					daysVariance = int(now.Sub(*o.targetShipDate).Hours()/24) + 1
				} else {
					remainingDays := int(o.targetShipDate.Sub(now).Hours() / 24)
					daysVariance = -remainingDays // negative indicates days remaining

					// Check if any machine FAT is already overdue or target is within 7 days
					hasOverdueMachine := false
					for _, m := range machines {
						if m.IsLate {
							hasOverdueMachine = true
							break
						}
					}

					if remainingDays <= 7 || hasOverdueMachine {
						scheduleStatus = "at_risk"
					} else {
						scheduleStatus = "on_time"
					}
				}
			} else {
				// No target ship date: inspect machine FAT dates
				hasLateMachine := false
				for _, m := range machines {
					if m.IsLate {
						hasLateMachine = true
						daysVariance = m.DaysLate
						break
					}
				}
				if hasLateMachine {
					scheduleStatus = "late"
				} else {
					scheduleStatus = "on_time"
					daysVariance = 0
				}
			}
		}

		switch scheduleStatus {
		case "late":
			lateCount++
		case "at_risk":
			atRiskCount++
		default:
			onTimeCount++
		}

		projects = append(projects, models.WeeklyProjectStatus{
			ID:                    o.id,
			CustomerName:          o.customerName,
			PONumber:              o.poNumber,
			InternalProjectNumber: o.internalProjectNumber,
			ProjectName:           o.projectName,
			ResponsiblePerson:     o.responsiblePerson,
			TargetShipDate:        o.targetShipDate,
			ActualShipDate:        o.actualShipDate,
			Status:                o.status,
			ScheduleStatus:        scheduleStatus,
			DaysVariance:          daysVariance,
			MachineCount:          len(machines),
			Machines:              machines,
		})
	}

	totalProjects := len(projects)
	var onTimePct, latePct, atRiskPct float64
	if totalProjects > 0 {
		onTimePct = math.Round((float64(onTimeCount)/float64(totalProjects)*100)*10) / 10
		latePct = math.Round((float64(lateCount)/float64(totalProjects)*100)*10) / 10
		atRiskPct = math.Round((float64(atRiskCount)/float64(totalProjects)*100)*10) / 10
	}

	if projects == nil {
		projects = []models.WeeklyProjectStatus{}
	}

	// 4. Query weekly department labor logged
	laborQuery := `
		SELECT 
			COALESCE(NULLIF(TRIM(u.department), ''), 'Unassigned') as dept,
			COALESCE(SUM(te.hours_spent), 0.0) as total_hours
		FROM time_entries te
		JOIN users u ON te.user_id = u.id
		WHERE te.work_date >= $1::date AND te.work_date <= $2::date
		GROUP BY dept
		ORDER BY total_hours DESC
	`

	var deptLabor []models.WeeklyDepartmentLabor
	var totalHoursLoggedWeek float64

	lRows, err := db.DB.QueryContext(ctx, laborQuery, weekStartStr, weekEndStr)
	if err == nil {
		defer lRows.Close()
		for lRows.Next() {
			var dl models.WeeklyDepartmentLabor
			if err := lRows.Scan(&dl.Department, &dl.Hours); err == nil {
				dl.Hours = math.Round(dl.Hours*100) / 100
				deptLabor = append(deptLabor, dl)
				totalHoursLoggedWeek += dl.Hours
			}
		}
	} else if err != sql.ErrNoRows {
		slog.Warn("Failed to query weekly labor entries", "error", err)
	}

	if deptLabor == nil {
		deptLabor = []models.WeeklyDepartmentLabor{}
	}
	totalHoursLoggedWeek = math.Round(totalHoursLoggedWeek*100) / 100

	summary := models.WeeklyProductionReportSummary{
		TotalProjects:        totalProjects,
		OnTimeCount:          onTimeCount,
		OnTimePercent:        onTimePct,
		LateCount:            lateCount,
		LatePercent:          latePct,
		AtRiskCount:          atRiskCount,
		AtRiskPercent:        atRiskPct,
		TotalHoursLoggedWeek: totalHoursLoggedWeek,
		WeekStartDate:        weekStartStr,
		WeekEndDate:          weekEndStr,
		GeneratedAt:          now,
		Projects:             projects,
		DepartmentLabor:      deptLabor,
	}

	slog.Info("Generated weekly production report",
		"total_projects", totalProjects,
		"on_time_pct", onTimePct,
		"late_pct", latePct,
		"at_risk_pct", atRiskPct,
		"week_start", weekStartStr,
	)

	respondJSON(w, http.StatusOK, summary)
}
