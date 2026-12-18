package api

import (
	"bytes"
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/vtrgo/flux/internal/db"
)

func TestPerfQuoteSpreadsheetParityAndCRUD(t *testing.T) {
	setupTestDB(t)
	mux := http.NewServeMux()
	RegisterRoutes(mux)
	handler := AuthMiddleware(mux)

	t.Run("Matches Excel Configurator baseline calculation", func(t *testing.T) {
		matrix, err := loadPerfPricingMatrix(context.Background())
		if err != nil {
			t.Fatalf("failed to load matrix: %v", err)
		}

		cfg := PerformanceQuoteConfig{
			BowlSize:        `24"`,
			ApplicationTier: "Standard",
			AirJetsCount:    5,
			FlowMeterType:   "None",
			SystemScope:     "Bowl Only",
			ElevatorQuoted:  true,
			ShopHourlyRate:  115,
			MarginDivisor:   0.74,
		}

		res, err := CalculatePerformanceQuote(matrix, cfg)
		if err != nil {
			t.Fatalf("CalculatePerformanceQuote failed: %v", err)
		}
		if res.TotalHours != 25 {
			t.Fatalf("expected 25 total hours, got %v", res.TotalHours)
		}
		if res.TotalSystemCost != 6125 {
			t.Fatalf("expected 6125 total system cost, got %v", res.TotalSystemCost)
		}
		if res.QuotePrice != 8277.03 {
			t.Fatalf("expected 8277.03 quote price, got %v", res.QuotePrice)
		}
	})

	t.Run("Full Quote Calculate and CRUD lifecycle", func(t *testing.T) {
		salesCookie := createTestRoleCookie(t, "sales")
		opCookie := createTestRoleCookie(t, "operator")

		// Forbidden for operator
		reqOp := httptest.NewRequest(http.MethodGet, "/api/sales/performance/quotes", nil)
		reqOp.AddCookie(opCookie)
		rrOp := httptest.NewRecorder()
		handler.ServeHTTP(rrOp, reqOp)
		if rrOp.Code != http.StatusForbidden {
			t.Fatalf("expected 403 for operator, got %d", rrOp.Code)
		}

		// Calculate endpoint
		calcBody, _ := json.Marshal(PerformanceQuoteConfig{
			BowlSize:        `24"`,
			ApplicationTier: "Standard",
			AirJetsCount:    5,
			FlowMeterType:   "Dryer Flow Meter",
			SystemScope:     "Bowl Only",
			ElevatorQuoted:  true,
			ShopHourlyRate:  115,
			MarginDivisor:   0.74,
		})
		reqCalc := httptest.NewRequest(http.MethodPost, "/api/sales/performance/quotes/calculate", bytes.NewReader(calcBody))
		reqCalc.Header.Set("Content-Type", "application/json")
		reqCalc.AddCookie(salesCookie)
		rrCalc := httptest.NewRecorder()
		handler.ServeHTTP(rrCalc, reqCalc)
		if rrCalc.Code != http.StatusOK {
			t.Fatalf("expected 200 on calculate, got %d: %s", rrCalc.Code, rrCalc.Body.String())
		}
		var calcRes PerformanceQuoteBreakdown
		if err := json.Unmarshal(rrCalc.Body.Bytes(), &calcRes); err != nil {
			t.Fatalf("failed to decode calc response: %v", err)
		}
		// 5 air jets * 250 = 1250 extra -> 6125 + 1250 = 7375
		if calcRes.TotalSystemCost != 7375 {
			t.Fatalf("expected 7375 total system cost with Dryer Flow Meter, got %v", calcRes.TotalSystemCost)
		}

		// Create quote (missing customer -> 400)
		badCreate, _ := json.Marshal(map[string]any{"customer_name": ""})
		reqBad := httptest.NewRequest(http.MethodPost, "/api/sales/performance/quotes", bytes.NewReader(badCreate))
		reqBad.AddCookie(salesCookie)
		rrBad := httptest.NewRecorder()
		handler.ServeHTTP(rrBad, reqBad)
		if rrBad.Code != http.StatusBadRequest {
			t.Fatalf("expected 400 for empty customer, got %d", rrBad.Code)
		}

		// Create quote (valid -> 201)
		createBody, _ := json.Marshal(map[string]any{
			"customer_name": "Acme Packaging",
			"project_name":  "Cap Feeder",
			"contact_name":  "Jane Doe",
			"status":        "draft",
			"config": PerformanceQuoteConfig{
				BowlSize:        `24"`,
				ApplicationTier: "Standard",
				AirJetsCount:    5,
				SystemScope:     "Bowl Only",
				ElevatorQuoted:  true,
			},
		})
		reqCreate := httptest.NewRequest(http.MethodPost, "/api/sales/performance/quotes", bytes.NewReader(createBody))
		reqCreate.Header.Set("Content-Type", "application/json")
		reqCreate.AddCookie(salesCookie)
		rrCreate := httptest.NewRecorder()
		handler.ServeHTTP(rrCreate, reqCreate)
		if rrCreate.Code != http.StatusCreated {
			t.Fatalf("expected 201 on create, got %d: %s", rrCreate.Code, rrCreate.Body.String())
		}

		var created savedPerfQuote
		if err := json.Unmarshal(rrCreate.Body.Bytes(), &created); err != nil {
			t.Fatalf("failed to decode created quote: %v", err)
		}
		t.Cleanup(func() {
			_, _ = db.DB.Exec("DELETE FROM perf_quotes WHERE id = $1", created.ID)
		})
		if created.TotalSystemCost != 6125 || created.QuotePrice != 8277.03 {
			t.Fatalf("unexpected created quote totals: cost=%v price=%v", created.TotalSystemCost, created.QuotePrice)
		}

		// List quotes -> 200
		reqList := httptest.NewRequest(http.MethodGet, "/api/sales/performance/quotes", nil)
		reqList.AddCookie(salesCookie)
		rrList := httptest.NewRecorder()
		handler.ServeHTTP(rrList, reqList)
		if rrList.Code != http.StatusOK {
			t.Fatalf("expected 200 on list, got %d", rrList.Code)
		}

		// Get single quote by ID -> 200
		reqGet := httptest.NewRequest(http.MethodGet, "/api/sales/performance/quotes/"+created.ID, nil)
		reqGet.AddCookie(salesCookie)
		rrGet := httptest.NewRecorder()
		handler.ServeHTTP(rrGet, reqGet)
		if rrGet.Code != http.StatusOK {
			t.Fatalf("expected 200 on get by id, got %d: %s", rrGet.Code, rrGet.Body.String())
		}

		// Filtered list -> 200
		reqFilter := httptest.NewRequest(http.MethodGet, "/api/sales/performance/quotes?status=draft&q=Acme", nil)
		reqFilter.AddCookie(salesCookie)
		rrFilter := httptest.NewRecorder()
		handler.ServeHTTP(rrFilter, reqFilter)
		if rrFilter.Code != http.StatusOK {
			t.Fatalf("expected 200 on filtered list, got %d", rrFilter.Code)
		}

		// Non-existent quote ID -> 404
		reqMissing := httptest.NewRequest(http.MethodGet, "/api/sales/performance/quotes/00000000-0000-0000-0000-000000000000", nil)
		reqMissing.AddCookie(salesCookie)
		rrMissing := httptest.NewRecorder()
		handler.ServeHTTP(rrMissing, reqMissing)
		if rrMissing.Code != http.StatusNotFound {
			t.Fatalf("expected 404 for missing quote id, got %d", rrMissing.Code)
		}

		// Update quote -> 200
		updateBody, _ := json.Marshal(map[string]any{
			"customer_name": "Acme Packaging Updated",
			"status":        "sent",
			"config": PerformanceQuoteConfig{
				BowlSize:        `24"`,
				ApplicationTier: "Standard",
				AirJetsCount:    5,
				SystemScope:     "Bowl Only",
				ElevatorQuoted:  true,
			},
		})
		reqUpd := httptest.NewRequest(http.MethodPut, "/api/sales/performance/quotes/"+created.ID, bytes.NewReader(updateBody))
		reqUpd.Header.Set("Content-Type", "application/json")
		reqUpd.AddCookie(salesCookie)
		rrUpd := httptest.NewRecorder()
		handler.ServeHTTP(rrUpd, reqUpd)
		if rrUpd.Code != http.StatusOK {
			t.Fatalf("expected 200 on update, got %d: %s", rrUpd.Code, rrUpd.Body.String())
		}

		// Delete quote -> 200
		reqDel := httptest.NewRequest(http.MethodDelete, "/api/sales/performance/quotes/"+created.ID, nil)
		reqDel.AddCookie(salesCookie)
		rrDel := httptest.NewRecorder()
		handler.ServeHTTP(rrDel, reqDel)
		if rrDel.Code != http.StatusOK {
			t.Fatalf("expected 200 on delete, got %d: %s", rrDel.Code, rrDel.Body.String())
		}
	})

	t.Run("Multi-system quote creation, rollup totals, and update", func(t *testing.T) {
		salesCookie := createTestRoleCookie(t, "sales")

		multiBody, _ := json.Marshal(map[string]any{
			"customer_name": "MultiPack Corp",
			"project_name":  "Dual Feeder Line",
			"status":        "draft",
			"systems": []map[string]any{
				{
					"system_name": "Primary 24in Bowl",
					"quantity":    2,
					"config": PerformanceQuoteConfig{
						BowlSize:        `24"`,
						ApplicationTier: "Standard",
						AirJetsCount:    5,
						SystemScope:     "Bowl Only",
						ElevatorQuoted:  true,
					},
				},
				{
					"system_name": "Secondary 12in Bowl",
					"quantity":    1,
					"config": PerformanceQuoteConfig{
						BowlSize:        `12"`,
						ApplicationTier: "Standard",
						SystemScope:     "Bowl Only",
						ElevatorQuoted:  false,
					},
				},
			},
		})

		reqCreate := httptest.NewRequest(http.MethodPost, "/api/sales/performance/quotes", bytes.NewReader(multiBody))
		reqCreate.Header.Set("Content-Type", "application/json")
		reqCreate.AddCookie(salesCookie)
		rrCreate := httptest.NewRecorder()
		handler.ServeHTTP(rrCreate, reqCreate)
		if rrCreate.Code != http.StatusCreated {
			t.Fatalf("expected 201 on multi-system create, got %d: %s", rrCreate.Code, rrCreate.Body.String())
		}

		var created savedPerfQuote
		if err := json.Unmarshal(rrCreate.Body.Bytes(), &created); err != nil {
			t.Fatalf("failed to decode multi-system quote: %v", err)
		}
		t.Cleanup(func() {
			_, _ = db.DB.Exec("DELETE FROM perf_quotes WHERE id = $1", created.ID)
		})

		if len(created.Systems) != 2 {
			t.Fatalf("expected 2 systems, got %d", len(created.Systems))
		}
		// System 1: unit price 8277.03 * 2 = 16554.06
		if created.Systems[0].LineTotalPrice != 16554.06 {
			t.Fatalf("expected system 1 line_total_price 16554.06, got %v", created.Systems[0].LineTotalPrice)
		}
		expectedTotal := round2(16554.06 + created.Systems[1].UnitQuotePrice)
		if created.QuotePrice != expectedTotal {
			t.Fatalf("expected rolled-up quote_price %v, got %v", expectedTotal, created.QuotePrice)
		}
	})

	t.Run("Extended equipment tables calculation (Hoppmann, Controllers, Enclosures, CBPs, Catalog)", func(t *testing.T) {
		matrix, err := loadPerfPricingMatrix(context.Background())
		if err != nil {
			t.Fatalf("failed to load matrix: %v", err)
		}

		cfg := PerformanceQuoteConfig{
			BowlSize:                `24"`,
			ApplicationTier:         "Standard",
			SystemScope:             "System",
			HoppmannModel:           "EP-04 (4 cu ft)",
			HoppmannExtension:       `18"`,
			SelectedControllers:     []string{"PFI::PFN-3.1", "REO UL::MFS-368"},
			EnclosureStyle:          "Standard Foam",
			EnclosureDiamondPlate:   true,
			CBPStyle:                "Bowl with Inline and Hopper",
			SpringSeparatorModel:    "Model PSS-6 (Steel drum, constant speed 110V)",
			CatalogItems: []PerfCatalogSelection{
				{Category: "vision_system", ItemName: "Keyence IV 4", Quantity: 1},
				{Category: "table_hardware", ItemName: "Legs, each", Quantity: 4},
			},
			ShopHourlyRate: 115,
			MarginDivisor:  0.74,
		}

		res, err := CalculatePerformanceQuote(matrix, cfg)
		if err != nil {
			t.Fatalf("CalculatePerformanceQuote failed: %v", err)
		}

		byCat := map[string]QuoteLineItem{}
		for _, it := range res.LineItems {
			byCat[it.Category] = it
		}
		// Hoppmann EP-04 base (11350) + 18" ext (12150) = 23500
		if byCat["Hoppers & Prefeeders"].MaterialCost != 23500 {
			t.Fatalf("expected Hoppers & Prefeeders 23500, got %v", byCat["Hoppers & Prefeeders"].MaterialCost)
		}
		// PFI::PFN-3.1 (1375) + REO UL::MFS-368 (2650) = 4025
		if byCat["Controllers"].MaterialCost != 4025 {
			t.Fatalf("expected Controllers 4025, got %v", byCat["Controllers"].MaterialCost)
		}
		// 24" Standard Foam (4350) + Diamond Plate (10 hrs * 115 = 1150) = 5500
		if byCat["Sound Enclosures & Dust Covers"].TotalCost != 5500 {
			t.Fatalf("expected Sound Enclosures 5500, got %v", byCat["Sound Enclosures & Dust Covers"].TotalCost)
		}
		// 24" Bowl with Inline and Hopper = 2800
		if byCat["Common Base Plates"].MaterialCost != 2800 {
			t.Fatalf("expected Common Base Plates 2800, got %v", byCat["Common Base Plates"].MaterialCost)
		}
		// Keyence IV 4 (11700) + 4 * Legs (4 * 125 = 500) = 12200
		if byCat["Sensors, Hardware & Vision"].MaterialCost != 12200 {
			t.Fatalf("expected Sensors, Hardware & Vision 12200, got %v", byCat["Sensors, Hardware & Vision"].MaterialCost)
		}
	})
}
