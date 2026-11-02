export interface ProjectMachineSummary {
  id: string;
  order_number: string;
  model_type: string;
  status: string;
  fat_date?: string | null;
  actual_ship_date?: string | null;
  is_late: boolean;
  days_late: number;
}

export interface WeeklyProjectStatus {
  id: string;
  customer_name: string;
  po_number: string;
  internal_project_number?: string | null;
  project_name?: string | null;
  responsible_person?: string | null;
  target_ship_date?: string | null;
  actual_ship_date?: string | null;
  status: string;
  schedule_status: 'on_time' | 'late' | 'at_risk';
  days_variance: number;
  machine_count: number;
  machines: ProjectMachineSummary[];
}

export interface WeeklyDepartmentLabor {
  department: string;
  hours: number;
}

export interface WeeklyProductionReportSummary {
  total_projects: number;
  on_time_count: number;
  on_time_percent: number;
  late_count: number;
  late_percent: number;
  at_risk_count: number;
  at_risk_percent: number;
  total_hours_logged_week: number;
  week_start_date: string;
  week_end_date: string;
  generated_at: string;
  projects: WeeklyProjectStatus[];
  department_labor: WeeklyDepartmentLabor[];
}
