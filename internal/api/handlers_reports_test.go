package api

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"github.com/google/uuid"
	"github.com/vtrgo/flux/internal/db"
	"github.com/vtrgo/flux/internal/models"
)

func TestWeeklyProductionSummary(t *testing.T) {
	setupTestDB(t)

	mux := http.NewServeMux()
	RegisterRoutes(mux)

	// Clean up any existing sales orders created by previous runs with test POs
	_, _ = db.DB.Exec("DELETE FROM sales_orders WHERE po_number LIKE 'PO-RPT-TEST-%'")

	now := time.Now().UTC()
	futureDate := now.AddDate(0, 1, 0)
	pastTargetDate := now.AddDate(0, 0, -10)
	pastActualDate := now.AddDate(0, 0, -12) // on time because actual < target

	// 1. Create an active on-time order (target 30 days in future)
	var onTimeID uuid.UUID
	err := db.DB.QueryRow(`
		INSERT INTO sales_orders (customer_name, po_number, internal_project_number, project_name, target_ship_date, status)
		VALUES ('OnTime Corp', 'PO-RPT-TEST-01', 'PRJ-RPT-01', 'OnTime Project', $1, 'open')
		RETURNING id
	`, futureDate).Scan(&onTimeID)
	if err != nil {
		t.Fatalf("Failed to create on-time order: %v", err)
	}

	// 2. Create an active late order (target 10 days in past, still open)
	var lateID uuid.UUID
	err = db.DB.QueryRow(`
		INSERT INTO sales_orders (customer_name, po_number, internal_project_number, project_name, target_ship_date, status)
		VALUES ('Late Corp', 'PO-RPT-TEST-02', 'PRJ-RPT-02', 'Late Project', $1, 'open')
		RETURNING id
	`, pastTargetDate).Scan(&lateID)
	if err != nil {
		t.Fatalf("Failed to create late order: %v", err)
	}

	// 3. Create a fulfilled on-time order (target 10 days in past, actual 12 days in past)
	var fulfilledID uuid.UUID
	err = db.DB.QueryRow(`
		INSERT INTO sales_orders (customer_name, po_number, internal_project_number, project_name, target_ship_date, actual_ship_date, status)
		VALUES ('Completed Corp', 'PO-RPT-TEST-03', 'PRJ-RPT-03', 'Completed Project', $1, $2, 'fulfilled')
		RETURNING id
	`, pastTargetDate, pastActualDate).Scan(&fulfilledID)
	if err != nil {
		t.Fatalf("Failed to create fulfilled order: %v", err)
	}

	// 4. Create an active at-risk order (target 4 days in future)
	var atRiskID uuid.UUID
	nearFutureDate := now.AddDate(0, 0, 4)
	err = db.DB.QueryRow(`
		INSERT INTO sales_orders (customer_name, po_number, internal_project_number, project_name, target_ship_date, status)
		VALUES ('AtRisk Corp', 'PO-RPT-TEST-04', 'PRJ-RPT-04', 'AtRisk Project', $1, 'open')
		RETURNING id
	`, nearFutureDate).Scan(&atRiskID)
	if err != nil {
		t.Fatalf("Failed to create at-risk order: %v", err)
	}

	t.Cleanup(func() {
		_, _ = db.DB.Exec("DELETE FROM sales_orders WHERE id IN ($1, $2, $3, $4)", onTimeID, lateID, fulfilledID, atRiskID)
	})

	t.Run("GET /api/reports/production/weekly-summary - Success (200)", func(t *testing.T) {
		req := httptest.NewRequest(http.MethodGet, "/api/reports/production/weekly-summary?scope=all", nil)
		rr := httptest.NewRecorder()

		mux.ServeHTTP(rr, req)

		if rr.Code != http.StatusOK {
			t.Fatalf("Expected status 200, got %d: %s", rr.Code, rr.Body.String())
		}

		var summary models.WeeklyProductionReportSummary
		if err := json.Unmarshal(rr.Body.Bytes(), &summary); err != nil {
			t.Fatalf("Failed to parse response JSON: %v", err)
		}

		if summary.TotalProjects < 4 {
			t.Errorf("Expected at least 4 projects, got %d", summary.TotalProjects)
		}
		if summary.LateCount < 1 {
			t.Errorf("Expected at least 1 late project, got %d", summary.LateCount)
		}
		if summary.OnTimeCount < 2 {
			t.Errorf("Expected at least 2 on-time projects, got %d", summary.OnTimeCount)
		}
		if summary.AtRiskCount < 1 {
			t.Errorf("Expected at least 1 at-risk project, got %d", summary.AtRiskCount)
		}

		// Verify percentage sanity
		if summary.OnTimePercent < 0 || summary.OnTimePercent > 100 {
			t.Errorf("Invalid on_time_percent: %f", summary.OnTimePercent)
		}
		if summary.LatePercent < 0 || summary.LatePercent > 100 {
			t.Errorf("Invalid late_percent: %f", summary.LatePercent)
		}

		// Verify that project list contains our test POs with correct schedule statuses
		foundLate := false
		foundOnTime := false
		foundAtRisk := false
		for _, p := range summary.Projects {
			if p.PONumber == "PO-RPT-TEST-02" {
				foundLate = true
				if p.ScheduleStatus != "late" {
					t.Errorf("Expected PO-RPT-TEST-02 to be 'late', got '%s'", p.ScheduleStatus)
				}
				if p.DaysVariance <= 0 {
					t.Errorf("Expected positive days_variance for late project, got %d", p.DaysVariance)
				}
			}
			if p.PONumber == "PO-RPT-TEST-01" {
				foundOnTime = true
				if p.ScheduleStatus != "on_time" {
					t.Errorf("Expected PO-RPT-TEST-01 to be 'on_time', got '%s'", p.ScheduleStatus)
				}
			}
			if p.PONumber == "PO-RPT-TEST-04" {
				foundAtRisk = true
				if p.ScheduleStatus != "at_risk" {
					t.Errorf("Expected PO-RPT-TEST-04 to be 'at_risk', got '%s'", p.ScheduleStatus)
				}
			}
		}

		if !foundLate {
			t.Errorf("Did not find late project PO-RPT-TEST-02 in summary")
		}
		if !foundOnTime {
			t.Errorf("Did not find on-time project PO-RPT-TEST-01 in summary")
		}
		if !foundAtRisk {
			t.Errorf("Did not find at-risk project PO-RPT-TEST-04 in summary")
		}
	})

	t.Run("GET /api/reports/production/weekly-summary - Invalid Date Format (400)", func(t *testing.T) {
		req := httptest.NewRequest(http.MethodGet, "/api/reports/production/weekly-summary?week_start=not-a-date", nil)
		rr := httptest.NewRecorder()

		mux.ServeHTTP(rr, req)

		if rr.Code != http.StatusBadRequest {
			t.Fatalf("Expected status 400 for invalid week_start, got %d", rr.Code)
		}
	})
}
