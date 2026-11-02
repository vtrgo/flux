# Meeting Minutes: VTR Flux Production Reporting & Operational Alignment

**Date:** November 2, 2026  
**Participants:** Plant Manager, 1st Level Team Leads (Design, Kitting, Machine Shop, Laser, Assembly, Electrical Controls, Enclosures, Quality), Flux Engineering  
**Subject:** Aligning Flux MES to Shop Floor Realities, Production Reporting Needs, and Timesheet Automation  
**Status:** Approved Architectural Direction

---

## 1. Executive Summary & Context

Prior to this alignment session, the shop floor exhibited **zero traction** on the Flux platform. Analysis revealed that the initial rollout over-emphasized administrative data intake, formal non-conformance tracking, and multi-stage rework logging, which created friction and felt like redundant double-entry to shop-floor leads and operators.

This session established a clear, pragmatic pivot:
1. **Focus 100% on the core business driver:** Delivering accurate, weekly production reporting for executive decision-making.
2. **Eliminate manual timesheets:** Replace disconnected paper and Excel time logs with frictionless, project-linked time entry inside Flux.
3. **Formalize B.O.M. ingestion:** Map the two-source Bill of Materials workflow (Mechanical Design Master Dump + Electrical Controls Package).
4. **Explicitly de-scope heavy quality workflows:** Shelve Rework Operations (SOP 1-003), Cost of Non-Conformance (CoNC), and formal NCRs until the core production loop is actively adopted.

---

## 2. Key Takeaways & Direct Business Requirements

### A. Plant Manager Reporting Metrics: '% On Time' vs. '% Late'
* **Core Need:** The primary metric required by the Plant Manager is **`% On Time`** and **`% Late`** across all active and completed customer projects.
* **Reporting Cadence:** A **Weekly Reporting Dashboard** is fully sufficient for business reporting and executive decision-making. Real-time daily micromanagement is not requested or required at this stage.
* **Calculation Logic:**
  * **On-Time Project:** 
    * Completed project where `actual_ship_date <= target_ship_date`.
    * Active project where `status != 'closed'` and `target_ship_date >= CURRENT_DATE` (with FAT schedule on track).
  * **Late Project:** 
    * Completed project where `actual_ship_date > target_ship_date`.
    * Active project where `status != 'closed'` and `target_ship_date < CURRENT_DATE` (or FAT date breached).
  * **Aggregate Metrics:**
    $$\% \text{ On Time} = \frac{\text{On-Time Projects}}{\text{Total Active + Completed Projects}} \times 100$$
    $$\% \text{ Late} = \frac{\text{Late Projects}}{\text{Total Active + Completed Projects}} \times 100$$

### B. Elimination of Manual Timesheet Entry
* **Pain Point:** Shop floor operators are burdened by manual, disconnected timesheet systems (paper logs, spreadsheet tabs, or payroll double-entry).
* **Flux Objective:** Transition all labor capture directly into Flux by linking work to active projects and machines.
* **Operating Constraint:** Time allocation must require zero redundant data entry. Logging time against a machine/task must take under 60 seconds per shift, auto-populating active assignments.

### C. B.O.M. Structure & Multi-Departmental Ingestion
The machine definition originates from two distinct engineering pipelines:

```
┌────────────────────────────────────────────────────────┐
│ 1. MECHANICAL / DESIGN TEAM MASTER B.O.M. DUMP         │
│    ├── Manufactured Parts (Machine Shop / Laser)       │
│    ├── Master & Sub-Assemblies (Hierarchy & Totes)     │
│    └── Electro-Mechanical Barrier Components          │
│        (Sensors, Motors, Actuators, Valves, Bulkheads) │
└──────────────────────────┬─────────────────────────────┘
                           │
                           ▼
┌────────────────────────────────────────────────────────┐
│ 2. ELECTRICAL CONTROLS DEPARTMENT B.O.M.               │
│    ├── PLC Racks, Power Supplies, Safety Relays        │
│    ├── Terminal Blocks, DIN Rails, Fuses, Wire Ducts   │
│    └── Enclosure Sub-Panel & Field Wiring Components   │
└────────────────────────────────────────────────────────┘
```

1. **Mechanical Design Master Dump:**
   * Contains the complete structural machine production design, all parts requiring machining/cutting, and all master/sub-assemblies.
   * **Crucial Boundary Detail:** The mechanical design team includes basic electrical components that cross the **electro-mechanical barrier** (e.g., proximity sensors, drive motors, pneumatic manifolds, pushbuttons, cable chains) because they mount directly to physical tooling.
2. **Electrical Department B.O.M.:**
   * The remainder of the electrical bill of materials is independently authored and managed by the Electrical Controls team.
   * Covers control enclosures, PLC hardware, internal panel components, and field cable runs.

### D. Explicit De-Scoping for Immediate Phase
To guarantee rapid floor adoption and remove cognitive overhead, the following modules are **explicitly deprioritized** and will remain secondary/dormant during this phase:
* **SOP 1-003 Rework Operations Hub (`/rework`):** Stage travelers, outside vendor coating tracking, and desk drop handoffs.
* **Cost of Non-Conformance (CoNC) Engine:** Financial scrap and rework cost calculations.
* **Non-Conformance Reporting (NCR) Hub (`/ncrs`):** Formal root-cause investigations and management sign-offs.
* **Standard Issue/Defect Triage:** General deficiency logging and escalations.

---

## 3. Cross-Check Against Existing Flux Constructs

An audit of the current Flux codebase reveals a mature conceptual framework that already supports the vast majority of these business requirements:

| Business Requirement | Existing Flux Construct | Current Codebase Location | Gap / Required Action |
| :--- | :--- | :--- | :--- |
| **Weekly Timesheets** | `WeeklyTimesheet`, `TimeEntry`, auto-save grid, Sunday–Saturday range, approvals workflow. | `internal/domain/timesheets/`<br>`frontend/src/app/(main)/timesheet/` | **High Match.** Pre-populate active machines/tasks from imported BOM assignments to make daily logging frictionless. |
| **B.O.M. Ingestion** | `GenericCSVBOMImporter`, `ParsedBOMNode`, BOM Import modal, Master/Sub-assembly hierarchy. | `internal/domain/assemblies/`<br>`frontend/src/components/assembly/BOMImportModal.tsx` | **High Match.** Add support for tagging B.O.M. source (`mechanical_design` vs. `electrical_controls`) and flagging electro-mechanical barrier components. |
| **'% On Time' / '% Late'** | `SalesOrder.TargetShipDate`, `SalesOrder.ActualShipDate`, `SalesOrder.Status`, `Machine.FATDate`. | `internal/models/models.go`<br>`internal/api/handlers_sales.go` | **Medium Gap.** Fields exist in PostgreSQL schema, but need a dedicated SQL aggregation endpoint and UI widget for weekly schedule adherence. |
| **Weekly Reporting** | Quoting Review Report (`/api/timesheets/quoting-review`), labor summary calculations. | `internal/domain/timesheets/repository.go` (`GetQuotingReviewReport`) | **Medium Gap.** Expand current quoting review into an executive **Weekly Production Reporting Dashboard** highlighting schedule health. |
| **De-scoped Modules** | Rework (`/rework`), NCRs (`/ncrs`), Defects (`/quality`). | `internal/domain/rework/`<br>`internal/domain/ncrs/` | **Ready.** Keep existing endpoints stable, but keep them secondary on the main navigation and daily terminal views. |

---

## 4. Architectural Execution Plan

### Step 1: Schedule Performance & Weekly Executive Dashboard
* **Backend:** Implement `GET /api/reports/production/weekly-summary` (or extend `sales_orders` aggregation):
  * Query all active and recently completed sales orders and machines.
  * Compute:
    * `total_projects`
    * `on_time_count` & `on_time_percentage`
    * `late_count` & `late_percentage`
    * `at_risk_count` (projects within 7 days of `target_ship_date` with open assemblies)
    * `total_hours_logged_this_week` across all departments
* **Frontend:** Create a clean, high-level **Weekly Production Summary** view for the Plant Manager.

### Step 2: Multi-Source B.O.M. Ingestion Polish
* Update the BOM importer (`internal/domain/assemblies/importer.go`) to distinguish between:
  1. `Mechanical Design Dump` (includes electro-mechanical barrier hardware like sensors and motors).
  2. `Electrical Controls Package` (panel, PLC, wiring hardware).
* Ensure BOM line items automatically generate project task queues (`models.ProjectTask`) so operators can immediately log hours against them in their weekly timesheet.

### Step 3: Frictionless Timesheet Adoption
* Enhance `/timesheet`:
  * Default rows to the operator's active project assignments derived from the machine/assembly BOM queue.
  * Reduce operator daily input to typing hours into existing project rows (no search or setup required).
  * 1-click end-of-week submission.
