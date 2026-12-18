package api

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"github.com/golang-jwt/jwt/v5"
	"github.com/vtrgo/flux/internal/db"
)

func createTestUsernameCookie(t *testing.T, username, role string) *http.Cookie {
	t.Helper()
	var userID string
	// Ensure clean state if user already exists from a prior run
	_, _ = db.DB.Exec("DELETE FROM users WHERE username = $1", username)
	err := db.DB.QueryRow(`
		INSERT INTO users (username, first_name, last_name, department, role, password_hash)
		VALUES ($1, 'Test', 'User', 'sales', $2, 'hash')
		RETURNING id
	`, username, role).Scan(&userID)
	if err != nil {
		t.Fatalf("failed to insert test user %s: %v", username, err)
	}

	t.Cleanup(func() {
		_, _ = db.DB.Exec("DELETE FROM users WHERE id = $1", userID)
	})

	exp := time.Now().Add(24 * time.Hour)
	claims := &Claims{
		UserID: userID,
		RegisteredClaims: jwt.RegisteredClaims{
			ExpiresAt: jwt.NewNumericDate(exp),
		},
	}
	token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
	tokenStr, err := token.SignedString(GetJWTSecret())
	if err != nil {
		t.Fatalf("failed to sign token: %v", err)
	}

	return &http.Cookie{
		Name:     "auth_token",
		Value:    tokenStr,
		Expires:  exp,
		HttpOnly: true,
		Path:     "/",
	}
}

func TestPerfPricingAuthAndCRUD(t *testing.T) {
	setupTestDB(t)
	mux := http.NewServeMux()
	RegisterRoutes(mux)
	handler := AuthMiddleware(mux)

	t.Run("Unauthenticated request returns 401", func(t *testing.T) {
		req := httptest.NewRequest(http.MethodGet, "/api/sales/performance/pricing", nil)
		rr := httptest.NewRecorder()
		handler.ServeHTTP(rr, req)
		if rr.Code != http.StatusUnauthorized {
			t.Fatalf("expected 401, got %d: %s", rr.Code, rr.Body.String())
		}
	})

	t.Run("Operator role returns 403", func(t *testing.T) {
		cookie := createTestRoleCookie(t, "operator")
		req := httptest.NewRequest(http.MethodGet, "/api/sales/performance/pricing", nil)
		req.AddCookie(cookie)
		rr := httptest.NewRecorder()
		handler.ServeHTTP(rr, req)
		if rr.Code != http.StatusForbidden {
			t.Fatalf("expected 403, got %d: %s", rr.Code, rr.Body.String())
		}
	})

	t.Run("Sales role, Admin role, and Tom can GET all 12 pricing tables", func(t *testing.T) {
		cookies := []*http.Cookie{
			createTestRoleCookie(t, "sales"),
			createTestRoleCookie(t, "admin"),
			createTestUsernameCookie(t, "tom", "operator"),
		}
		for _, cookie := range cookies {
			req := httptest.NewRequest(http.MethodGet, "/api/sales/performance/pricing", nil)
			req.AddCookie(cookie)
			rr := httptest.NewRecorder()
			handler.ServeHTTP(rr, req)
			if rr.Code != http.StatusOK {
				t.Fatalf("expected 200, got %d: %s", rr.Code, rr.Body.String())
			}

			var data map[string][]map[string]any
			if err := json.Unmarshal(rr.Body.Bytes(), &data); err != nil {
				t.Fatalf("failed to decode response: %v", err)
			}
			if len(data) != len(perfTableRegistry) {
				t.Fatalf("expected %d tables, got %d", len(perfTableRegistry), len(data))
			}
			if len(data["perf_bowl_base_pricing"]) == 0 {
				t.Fatalf("expected seeded rows in perf_bowl_base_pricing")
			}
			if len(data["perf_hoppmann_prefeeders"]) != 14 {
				t.Fatalf("expected 14 rows in perf_hoppmann_prefeeders, got %d", len(data["perf_hoppmann_prefeeders"]))
			}
			if len(data["perf_controllers"]) == 0 || len(data["perf_catalog_items"]) == 0 {
				t.Fatalf("expected seeded rows in perf_controllers and perf_catalog_items")
			}
		}
	})

	t.Run("PUT updates row and validates errors", func(t *testing.T) {
		cookie := createTestRoleCookie(t, "sales")

		// Restore original jet_count = 1 price after test
		t.Cleanup(func() {
			_, _ = db.DB.Exec("UPDATE perf_air_jets SET price = 375 WHERE jet_count = 1")
		})

		// Valid update
		body, _ := json.Marshal(map[string]any{
			"rows": []map[string]any{
				{"jet_count": 1, "price": 399},
			},
		})
		req := httptest.NewRequest(http.MethodPut, "/api/sales/performance/pricing/perf_air_jets", bytes.NewReader(body))
		req.Header.Set("Content-Type", "application/json")
		req.AddCookie(cookie)
		rr := httptest.NewRecorder()
		handler.ServeHTTP(rr, req)
		if rr.Code != http.StatusOK {
			t.Fatalf("expected 200, got %d: %s", rr.Code, rr.Body.String())
		}

		var price float64
		if err := db.DB.QueryRow("SELECT price FROM perf_air_jets WHERE jet_count = 1").Scan(&price); err != nil {
			t.Fatalf("failed to verify updated price: %v", err)
		}
		if price != 399 {
			t.Fatalf("expected updated price 399, got %v", price)
		}

		// Invalid table name -> 400
		reqBadTable := httptest.NewRequest(http.MethodPut, "/api/sales/performance/pricing/users", bytes.NewReader(body))
		reqBadTable.AddCookie(cookie)
		rrBadTable := httptest.NewRecorder()
		handler.ServeHTTP(rrBadTable, reqBadTable)
		if rrBadTable.Code != http.StatusBadRequest {
			t.Fatalf("expected 400 for invalid table, got %d", rrBadTable.Code)
		}

		// Negative price -> 400
		negBody, _ := json.Marshal(map[string]any{
			"rows": []map[string]any{
				{"jet_count": 1, "price": -5},
			},
		})
		reqNeg := httptest.NewRequest(http.MethodPut, "/api/sales/performance/pricing/perf_air_jets", bytes.NewReader(negBody))
		reqNeg.AddCookie(cookie)
		rrNeg := httptest.NewRecorder()
		handler.ServeHTTP(rrNeg, reqNeg)
		if rrNeg.Code != http.StatusBadRequest {
			t.Fatalf("expected 400 for negative price, got %d", rrNeg.Code)
		}

		// Missing key row -> 404
		missingBody, _ := json.Marshal(map[string]any{
			"rows": []map[string]any{
				{"jet_count": 999, "price": 100},
			},
		})
		reqMissing := httptest.NewRequest(http.MethodPut, "/api/sales/performance/pricing/perf_air_jets", bytes.NewReader(missingBody))
		reqMissing.AddCookie(cookie)
		rrMissing := httptest.NewRecorder()
		handler.ServeHTTP(rrMissing, reqMissing)
		if rrMissing.Code != http.StatusNotFound {
			t.Fatalf("expected 404 for missing row, got %d", rrMissing.Code)
		}
	})
}
