package models

import (
	"time"

	"github.com/google/uuid"
)

// WeeklyProductionReportSummary contains aggregate production metrics for executive reporting
type WeeklyProductionReportSummary struct {
	TotalProjects        int                     `json:"total_projects"`
	OnTimeCount          int                     `json:"on_time_count"`
	OnTimePercent        float64                 `json:"on_time_percent"`
	LateCount            int                     `json:"late_count"`
	LatePercent          float64                 `json:"late_percent"`
	AtRiskCount          int                     `json:"at_risk_count"`
	AtRiskPercent        float64                 `json:"at_risk_percent"`
	TotalHoursLoggedWeek float64                 `json:"total_hours_logged_week"`
	WeekStartDate        string                  `json:"week_start_date"`
	WeekEndDate          string                  `json:"week_end_date"`
	GeneratedAt          time.Time               `json:"generated_at"`
	Projects             []WeeklyProjectStatus   `json:"projects"`
	DepartmentLabor      []WeeklyDepartmentLabor `json:"department_labor"`
}

// WeeklyProjectStatus represents the schedule health of a single sales order / machine project
type WeeklyProjectStatus struct {
	ID                    uuid.UUID        `json:"id"`
	CustomerName          string           `json:"customer_name"`
	PONumber              string           `json:"po_number"`
	InternalProjectNumber *string          `json:"internal_project_number,omitempty"`
	ProjectName           *string          `json:"project_name,omitempty"`
	ResponsiblePerson     *string          `json:"responsible_person,omitempty"`
	TargetShipDate        *time.Time       `json:"target_ship_date,omitempty"`
	ActualShipDate        *time.Time       `json:"actual_ship_date,omitempty"`
	Status                string           `json:"status"` // open, partially_shipped, fulfilled, closed
	ScheduleStatus        string           `json:"schedule_status"` // "on_time", "late", "at_risk"
	DaysVariance          int              `json:"days_variance"` // positive = days overdue/late, negative = days remaining
	MachineCount          int              `json:"machine_count"`
	Machines              []ProjectMachine `json:"machines"`
}

// ProjectMachine provides machine context under a project
type ProjectMachine struct {
	ID             uuid.UUID  `json:"id"`
	OrderNumber    string     `json:"order_number"`
	ModelType      string     `json:"model_type"`
	Status         string     `json:"status"`
	FATDate        *time.Time `json:"fat_date,omitempty"`
	ActualShipDate *time.Time `json:"actual_ship_date,omitempty"`
	IsLate         bool       `json:"is_late"`
	DaysLate       int        `json:"days_late"`
}

// WeeklyDepartmentLabor captures total hours logged per department in the current week
type WeeklyDepartmentLabor struct {
	Department string  `json:"department"`
	Hours      float64 `json:"hours"`
}
