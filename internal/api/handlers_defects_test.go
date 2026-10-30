package api

import (
	"bytes"
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"github.com/vtrgo/flux/internal/db"
	"github.com/vtrgo/flux/internal/models"
)

func TestDefects(t *testing.T) {
	setupTestDB(t)

	mux := http.NewServeMux()
	RegisterRoutes(mux)

	// Create a test machine first
	uniqueOrderNumber := fmt.Sprintf("M-DEFECT-TEST-%d", time.Now().UnixNano())
	machPayload := map[string]interface{}{
		"order_number": uniqueOrderNumber,
		"model_type":   "ModelDefectTest",
	}
	machBody, _ := json.Marshal(machPayload)
	machReq := httptest.NewRequest(http.MethodPost, "/api/machines", bytes.NewReader(machBody))
	machReq.Header.Set("Content-Type", "application/json")
	machRr := httptest.NewRecorder()
	mux.ServeHTTP(machRr, machReq)

	if machRr.Code != http.StatusCreated {
		t.Fatalf("Failed to create test machine: %v", machRr.Body.String())
	}
	var createdMachine models.Machine
	if err := json.NewDecoder(machRr.Body).Decode(&createdMachine); err != nil {
		t.Fatalf("Failed to decode machine: %v", err)
	}

	t.Cleanup(func() {
		if db.DB != nil && createdMachine.ID.String() != "" {
			if _, err := db.DB.Exec("DELETE FROM machines WHERE id = $1", createdMachine.ID); err != nil {
				t.Logf("Failed to clean up test machine %s: %v", createdMachine.ID, err)
			}
		}
	})

	var defectID string

	t.Run("Create Defect - Success with CreatedAt Timestamp", func(t *testing.T) {
		payload := map[string]interface{}{
			"source_department":   "quality",
			"assigned_department": "assembly",
			"severity":            "moderate",
			"description":         "Bolt loose on station 3",
			"notes":               "Needs torque wrench verification",
		}
		body, _ := json.Marshal(payload)
		req := httptest.NewRequest(http.MethodPost, fmt.Sprintf("/api/machines/%s/defects", createdMachine.ID), bytes.NewReader(body))
		req.Header.Set("Content-Type", "application/json")

		rr := httptest.NewRecorder()
		mux.ServeHTTP(rr, req)

		if status := rr.Code; status != http.StatusCreated {
			t.Fatalf("handler returned wrong status code: got %v want %v", status, http.StatusCreated)
		}

		var defect models.Defect
		if err := json.NewDecoder(rr.Body).Decode(&defect); err != nil {
			t.Fatalf("failed to decode response: %v", err)
		}

		if defect.ID.String() == "" {
			t.Error("expected non-empty defect ID")
		}
		if defect.CreatedAt.IsZero() {
			t.Error("expected non-zero CreatedAt timestamp on defect creation")
		}
		if defect.ResolvedAt != nil {
			t.Errorf("expected nil ResolvedAt on new defect, got %v", defect.ResolvedAt)
		}
		if defect.Status != "open" {
			t.Errorf("expected status 'open', got %s", defect.Status)
		}
		defectID = defect.ID.String()
	})

	t.Run("Update Defect to Fixed - Sets ResolvedAt Timestamp", func(t *testing.T) {
		payload := map[string]interface{}{
			"status": "fixed",
			"notes":  "Torqued to specification",
		}
		body, _ := json.Marshal(payload)
		req := httptest.NewRequest(http.MethodPut, fmt.Sprintf("/api/defects/%s", defectID), bytes.NewReader(body))
		req.Header.Set("Content-Type", "application/json")

		rr := httptest.NewRecorder()
		mux.ServeHTTP(rr, req)

		if status := rr.Code; status != http.StatusOK {
			t.Fatalf("handler returned wrong status code: got %v want %v", status, http.StatusOK)
		}

		var updated models.Defect
		if err := json.NewDecoder(rr.Body).Decode(&updated); err != nil {
			t.Fatalf("failed to decode response: %v", err)
		}

		if updated.Status != "fixed" {
			t.Errorf("expected status 'fixed', got %s", updated.Status)
		}
		if updated.ResolvedAt == nil {
			t.Error("expected non-nil ResolvedAt timestamp after marking fixed")
		}
		if updated.ResolvedBy == nil || *updated.ResolvedBy == "user_quality_01" {
			t.Errorf("expected ResolvedBy to not be hardcoded 'user_quality_01', got %v", updated.ResolvedBy)
		}
		if updated.CreatedAt.IsZero() {
			t.Error("expected CreatedAt timestamp to persist after update")
		}
	})

	t.Run("Update Defect with Authenticated User - Sets Genuine ResolvedBy", func(t *testing.T) {
		managerCookie := createTestRoleCookie(t, "manager")
		payload := map[string]interface{}{
			"status": "verified",
			"notes":  "Verified by manager",
		}
		body, _ := json.Marshal(payload)
		req := httptest.NewRequest(http.MethodPut, fmt.Sprintf("/api/defects/%s", defectID), bytes.NewReader(body))
		req.Header.Set("Content-Type", "application/json")
		req.AddCookie(managerCookie)

		rr := httptest.NewRecorder()
		AuthMiddleware(mux).ServeHTTP(rr, req)

		if status := rr.Code; status != http.StatusOK {
			t.Fatalf("handler returned wrong status code: got %v want %v: %s", status, http.StatusOK, rr.Body.String())
		}

		var updated models.Defect
		if err := json.NewDecoder(rr.Body).Decode(&updated); err != nil {
			t.Fatalf("failed to decode response: %v", err)
		}

		if updated.ResolvedBy == nil || *updated.ResolvedBy == "user_quality_01" || *updated.ResolvedBy == "" {
			t.Errorf("expected genuine ResolvedBy, got %v", updated.ResolvedBy)
		}
	})

	t.Run("Reopen Defect - Resets ResolvedAt to NULL", func(t *testing.T) {
		payload := map[string]interface{}{
			"status": "open",
		}
		body, _ := json.Marshal(payload)
		req := httptest.NewRequest(http.MethodPut, fmt.Sprintf("/api/defects/%s", defectID), bytes.NewReader(body))
		req.Header.Set("Content-Type", "application/json")

		rr := httptest.NewRecorder()
		mux.ServeHTTP(rr, req)

		if status := rr.Code; status != http.StatusOK {
			t.Fatalf("handler returned wrong status code: got %v want %v", status, http.StatusOK)
		}

		var reopened models.Defect
		if err := json.NewDecoder(rr.Body).Decode(&reopened); err != nil {
			t.Fatalf("failed to decode response: %v", err)
		}

		if reopened.Status != "open" {
			t.Errorf("expected status 'open', got %s", reopened.Status)
		}
		if reopened.ResolvedAt != nil {
			t.Errorf("expected nil ResolvedAt after reopening defect, got %v", reopened.ResolvedAt)
		}
	})

	t.Run("Get Machine Defects - Returns CreatedAt and ResolvedAt", func(t *testing.T) {
		req := httptest.NewRequest(http.MethodGet, fmt.Sprintf("/api/machines/%s/defects", createdMachine.ID), nil)
		rr := httptest.NewRecorder()
		mux.ServeHTTP(rr, req)

		if status := rr.Code; status != http.StatusOK {
			t.Fatalf("handler returned wrong status code: got %v want %v", status, http.StatusOK)
		}

		var defects []models.Defect
		if err := json.NewDecoder(rr.Body).Decode(&defects); err != nil {
			t.Fatalf("failed to decode defects: %v", err)
		}

		if len(defects) == 0 {
			t.Fatal("expected at least 1 defect for test machine")
		}
		if defects[0].CreatedAt.IsZero() {
			t.Error("expected non-zero CreatedAt in machine defects list")
		}
	})

	t.Run("Get All Defects - Success", func(t *testing.T) {
		req := httptest.NewRequest(http.MethodGet, "/api/defects", nil)
		rr := httptest.NewRecorder()
		mux.ServeHTTP(rr, req)

		if status := rr.Code; status != http.StatusOK {
			t.Errorf("handler returned wrong status code: got %v want %v", status, http.StatusOK)
		}
	})

	t.Run("Get Machine Defects - Not Found", func(t *testing.T) {
		req := httptest.NewRequest(http.MethodGet, "/api/machines/00000000-0000-0000-0000-000000000000/defects", nil)
		rr := httptest.NewRecorder()
		mux.ServeHTTP(rr, req)

		if status := rr.Code; status != http.StatusOK {
			t.Errorf("handler returned wrong status code: got %v want %v", status, http.StatusOK)
		}
	})

	t.Run("Create Defect - Missing Machine ID (Failure)", func(t *testing.T) {
		payload := map[string]interface{}{
			"severity":    "minor",
			"description": "Test defect",
		}

		body, _ := json.Marshal(payload)
		req := httptest.NewRequest(http.MethodPost, "/api/machines/00000000-0000-0000-0000-000000000000/defects", bytes.NewReader(body))
		req.Header.Set("Content-Type", "application/json")

		rr := httptest.NewRecorder()
		mux.ServeHTTP(rr, req)

		if status := rr.Code; status != http.StatusInternalServerError {
			t.Errorf("expected 500 error on foreign key violation, got %v", status)
		}
	})

	t.Run("Get Machine Defects Summary - Success", func(t *testing.T) {
		req := httptest.NewRequest(http.MethodGet, "/api/machines/00000000-0000-0000-0000-000000000000/defects/summary", nil)
		rr := httptest.NewRecorder()
		mux.ServeHTTP(rr, req)

		if status := rr.Code; status != http.StatusOK {
			t.Errorf("handler returned wrong status code: got %v want %v", status, http.StatusOK)
		}
	})

	t.Run("Create Defect with DueDate - Success", func(t *testing.T) {
		dueDateStr := "2026-09-30T12:00:00Z"
		expectedDate, _ := time.Parse(time.RFC3339, dueDateStr)
		payload := map[string]interface{}{
			"source_department":   "quality",
			"assigned_department": "machine_shop",
			"severity":            "critical",
			"description":         "Milling error on track alignment",
			"notes":               "Detailed rework notes: machine down by 1.5mm",
			"due_date":            dueDateStr,
		}
		body, _ := json.Marshal(payload)
		req := httptest.NewRequest(http.MethodPost, fmt.Sprintf("/api/machines/%s/defects", createdMachine.ID), bytes.NewReader(body))
		req.Header.Set("Content-Type", "application/json")

		rr := httptest.NewRecorder()
		mux.ServeHTTP(rr, req)

		if status := rr.Code; status != http.StatusCreated {
			t.Fatalf("handler returned wrong status code: got %v want %v", status, http.StatusCreated)
		}

		var defect models.Defect
		if err := json.NewDecoder(rr.Body).Decode(&defect); err != nil {
			t.Fatalf("failed to decode response: %v", err)
		}

		if defect.DueDate == nil {
			t.Fatal("expected non-nil DueDate on created defect")
		}
		if !defect.DueDate.Equal(expectedDate) {
			t.Errorf("expected DueDate %s, got %s", expectedDate, *defect.DueDate)
		}
	})

	t.Run("Create Defect - Long Description > 255 Chars (Success)", func(t *testing.T) {
		multiLineDescription := strings.Repeat("Detailed shop floor technician notes. Error on linear track. ", 10) // ~600 chars
		payload := map[string]interface{}{
			"source_department":   "quality",
			"assigned_department": "assembly",
			"severity":            "minor",
			"description":         multiLineDescription,
		}
		body, _ := json.Marshal(payload)
		req := httptest.NewRequest(http.MethodPost, fmt.Sprintf("/api/machines/%s/defects", createdMachine.ID), bytes.NewReader(body))
		req.Header.Set("Content-Type", "application/json")

		rr := httptest.NewRecorder()
		mux.ServeHTTP(rr, req)

		if status := rr.Code; status != http.StatusCreated {
			t.Errorf("expected 201 Created for description with > 255 chars, got %v: %s", status, rr.Body.String())
		}
	})

	t.Run("Create Defect - Description Exceeds 4000 Characters (Failure)", func(t *testing.T) {
		longDescription := strings.Repeat("a", 4001)
		payload := map[string]interface{}{
			"source_department":   "quality",
			"assigned_department": "assembly",
			"severity":            "minor",
			"description":         longDescription,
		}
		body, _ := json.Marshal(payload)
		req := httptest.NewRequest(http.MethodPost, fmt.Sprintf("/api/machines/%s/defects", createdMachine.ID), bytes.NewReader(body))
		req.Header.Set("Content-Type", "application/json")

		rr := httptest.NewRecorder()
		mux.ServeHTTP(rr, req)

		if status := rr.Code; status != http.StatusBadRequest {
			t.Errorf("expected 400 Bad Request for description > 4000 chars, got %v", status)
		}
	})

	t.Run("Edit Defect - Updates DueDate and Notes", func(t *testing.T) {
		newDueDate := "2026-10-15T12:00:00Z"
		expectedDate, _ := time.Parse(time.RFC3339, newDueDate)
		newNotes := "Expanded rework instructions for tooling department"
		payload := map[string]interface{}{
			"source_department":   "quality",
			"assigned_department": "design",
			"severity":            "moderate",
			"description":         "Updated brief description",
			"notes":               newNotes,
			"due_date":            newDueDate,
		}
		body, _ := json.Marshal(payload)
		req := httptest.NewRequest(http.MethodPut, fmt.Sprintf("/api/defects/%s/edit", defectID), bytes.NewReader(body))
		req.Header.Set("Content-Type", "application/json")

		rr := httptest.NewRecorder()
		mux.ServeHTTP(rr, req)

		if status := rr.Code; status != http.StatusOK {
			t.Fatalf("handler returned wrong status code: got %v want %v (body: %s)", status, http.StatusOK, rr.Body.String())
		}

		var updated models.Defect
		if err := json.NewDecoder(rr.Body).Decode(&updated); err != nil {
			t.Fatalf("failed to decode response: %v", err)
		}

		if updated.DueDate == nil || !updated.DueDate.Equal(expectedDate) {
			t.Errorf("expected DueDate %s, got %v", expectedDate, updated.DueDate)
		}
		if updated.Notes == nil || *updated.Notes != newNotes {
			t.Errorf("expected Notes %s, got %v", newNotes, updated.Notes)
		}
	})

	t.Run("Create Defect with SendNotification - Success", func(t *testing.T) {
		payload := map[string]interface{}{
			"source_department":   "quality",
			"assigned_department": "assembly",
			"severity":            "critical",
			"description":         "Defect created successfully",
			"notes":               "Defect flow test",
			"send_notification":   false,
		}
		body, _ := json.Marshal(payload)
		req := httptest.NewRequest(http.MethodPost, fmt.Sprintf("/api/machines/%s/defects", createdMachine.ID), bytes.NewReader(body))
		req.Header.Set("Content-Type", "application/json")

		rr := httptest.NewRecorder()
		mux.ServeHTTP(rr, req)

		if status := rr.Code; status != http.StatusCreated {
			t.Fatalf("handler returned wrong status code: got %v want %v (body: %s)", status, http.StatusCreated, rr.Body.String())
		}

		var defect models.Defect
		if err := json.NewDecoder(rr.Body).Decode(&defect); err != nil {
			t.Fatalf("failed to decode response: %v", err)
		}

		if defect.ID.String() == "" {
			t.Error("expected non-empty defect ID")
		}
		if defect.Description != "Defect created successfully" {
			t.Errorf("expected description 'Defect created successfully', got '%s'", defect.Description)
		}
	})

	t.Run("Create Defect - Assigned to Quality / PM (Success)", func(t *testing.T) {
		payload := map[string]interface{}{
			"source_department":   "assembly",
			"assigned_department": "quality",
			"severity":            "moderate",
			"description":         "Documentation and FAT signoff pending by Quality / PM",
			"notes":               "Customer FAT checklist needs PM review",
		}
		body, _ := json.Marshal(payload)
		req := httptest.NewRequest(http.MethodPost, fmt.Sprintf("/api/machines/%s/defects", createdMachine.ID), bytes.NewReader(body))
		req.Header.Set("Content-Type", "application/json")

		rr := httptest.NewRecorder()
		mux.ServeHTTP(rr, req)

		if status := rr.Code; status != http.StatusCreated {
			t.Fatalf("handler returned wrong status code: got %v want %v (body: %s)", status, http.StatusCreated, rr.Body.String())
		}

		var defect models.Defect
		if err := json.NewDecoder(rr.Body).Decode(&defect); err != nil {
			t.Fatalf("failed to decode response: %v", err)
		}

		if defect.AssignedDepartment != "quality" {
			t.Errorf("expected assigned_department 'quality', got '%s'", defect.AssignedDepartment)
		}
	})

	t.Run("Edit Defect - Route to Quality / PM (Success)", func(t *testing.T) {
		payload := map[string]interface{}{
			"source_department":   "assembly",
			"assigned_department": "quality",
			"severity":            "moderate",
			"description":         "Routed to Quality / PM for final signoff",
			"notes":               "Signoff required",
		}
		body, _ := json.Marshal(payload)
		req := httptest.NewRequest(http.MethodPut, fmt.Sprintf("/api/defects/%s/edit", defectID), bytes.NewReader(body))
		req.Header.Set("Content-Type", "application/json")

		rr := httptest.NewRecorder()
		mux.ServeHTTP(rr, req)

		if status := rr.Code; status != http.StatusOK {
			t.Fatalf("handler returned wrong status code: got %v want %v (body: %s)", status, http.StatusOK, rr.Body.String())
		}

		var updated models.Defect
		if err := json.NewDecoder(rr.Body).Decode(&updated); err != nil {
			t.Fatalf("failed to decode response: %v", err)
		}

		if updated.AssignedDepartment != "quality" {
			t.Errorf("expected assigned_department 'quality', got '%s'", updated.AssignedDepartment)
		}
	})

	t.Run("Create General Defect - Automatically Exists as Verified (Closed) with Label 'General'", func(t *testing.T) {
		payload := map[string]interface{}{
			"source_department": "assembly",
			"description":       "Vendor fastener pitch variance noted for future machine builds",
			"notes":             "No physical rework or action required on current unit",
			"label":             "General",
		}
		body, _ := json.Marshal(payload)
		req := httptest.NewRequest(http.MethodPost, fmt.Sprintf("/api/machines/%s/defects", createdMachine.ID), bytes.NewReader(body))
		req.Header.Set("Content-Type", "application/json")

		rr := httptest.NewRecorder()
		mux.ServeHTTP(rr, req)

		if status := rr.Code; status != http.StatusCreated {
			t.Fatalf("handler returned wrong status code: got %v want %v (body: %s)", status, http.StatusCreated, rr.Body.String())
		}

		var defect models.Defect
		if err := json.NewDecoder(rr.Body).Decode(&defect); err != nil {
			t.Fatalf("failed to decode response: %v", err)
		}

		if defect.Label != "General" {
			t.Errorf("expected label 'General', got '%s'", defect.Label)
		}

		if defect.Status != "verified" {
			t.Errorf("expected status 'verified' (closed), got '%s'", defect.Status)
		}

		if defect.ResolvedAt == nil {
			t.Errorf("expected resolved_at to be automatically populated, got nil")
		}

		if defect.ResolvedBy == nil || *defect.ResolvedBy == "" {
			t.Errorf("expected resolved_by to be automatically populated, got empty or nil")
		}
	})

	t.Run("Edit Defect - Update Label", func(t *testing.T) {
		payload := map[string]interface{}{
			"source_department":   "assembly",
			"assigned_department": "assembly",
			"severity":            "minor",
			"description":         "Label updated to General reference note",
			"notes":               "Recorded context for future iterations",
			"label":               "General",
		}
		body, _ := json.Marshal(payload)
		req := httptest.NewRequest(http.MethodPut, fmt.Sprintf("/api/defects/%s/edit", defectID), bytes.NewReader(body))
		req.Header.Set("Content-Type", "application/json")

		rr := httptest.NewRecorder()
		mux.ServeHTTP(rr, req)

		if status := rr.Code; status != http.StatusOK {
			t.Fatalf("handler returned wrong status code: got %v want %v (body: %s)", status, http.StatusOK, rr.Body.String())
		}

		var updated models.Defect
		if err := json.NewDecoder(rr.Body).Decode(&updated); err != nil {
			t.Fatalf("failed to decode response: %v", err)
		}

		if updated.Label != "General" {
			t.Errorf("expected updated label 'General', got '%s'", updated.Label)
		}
	})

	t.Run("Invalid_UUID_And_NonExistent_Defect_Handling", func(t *testing.T) {
		// Invalid machine UUID format returns 400
		req := httptest.NewRequest(http.MethodGet, "/api/machines/not-a-valid-uuid/defects", nil)
		rr := httptest.NewRecorder()
		mux.ServeHTTP(rr, req)
		if rr.Code != http.StatusBadRequest {
			t.Errorf("expected 400 Bad Request for invalid machine UUID, got %v", rr.Code)
		}

		// Invalid machine UUID format on summary returns 400 (not panic)
		req = httptest.NewRequest(http.MethodGet, "/api/machines/not-a-valid-uuid/defects/summary", nil)
		rr = httptest.NewRecorder()
		mux.ServeHTTP(rr, req)
		if rr.Code != http.StatusBadRequest {
			t.Errorf("expected 400 Bad Request for invalid machine UUID summary, got %v", rr.Code)
		}

		// Update non-existent defect returns 404 Not Found
		nonExistentID := "00000000-0000-0000-0000-000000000000"
		payload := map[string]string{"status": "fixed"}
		body, _ := json.Marshal(payload)
		req = httptest.NewRequest(http.MethodPut, fmt.Sprintf("/api/defects/%s", nonExistentID), bytes.NewReader(body))
		req.Header.Set("Content-Type", "application/json")
		rr = httptest.NewRecorder()
		mux.ServeHTTP(rr, req)
		if rr.Code != http.StatusNotFound {
			t.Errorf("expected 404 Not Found for non-existent defect update, got %v", rr.Code)
		}

		// Edit non-existent defect returns 404 Not Found
		editPayload := map[string]interface{}{
			"source_department":   "quality",
			"assigned_department": "assembly",
			"severity":            "moderate",
			"description":         "Non existent test",
		}
		editBody, _ := json.Marshal(editPayload)
		req = httptest.NewRequest(http.MethodPut, fmt.Sprintf("/api/defects/%s/edit", nonExistentID), bytes.NewReader(editBody))
		req.Header.Set("Content-Type", "application/json")
		rr = httptest.NewRecorder()
		mux.ServeHTTP(rr, req)
		if rr.Code != http.StatusNotFound {
			t.Errorf("expected 404 Not Found for non-existent defect edit, got %v", rr.Code)
		}
	})
}



