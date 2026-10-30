# Flux - VTR Feeder Solutions MES

Flux is a custom, real-time Manufacturing Execution System (MES) and issue-tracking platform built for VTR Feeder Solutions. It digitizes the shop floor by replacing manual paper workflows and disconnected spreadsheets with a unified, live data hub.

## Architecture

Flux is built on a high-performance, single-executable paradigm. The modern Next.js frontend is statically exported and baked directly into the Go backend binary, resulting in an incredibly simple deployment model.

*   **Backend:** Go (Standard Library Routing `http.ServeMux` with structured `slog` logging and middleware pipeline)
*   **Database:** PostgreSQL (Raw `database/sql` queries with relational integrity)
*   **Frontend:** React / Next.js (Static HTML/CSS/JS export via `output: 'export'`)
*   **Real-time Engine:** Native Server-Sent Events (SSE) broadcasting database mutations and system logs
*   **Notifications:** Asynchronous worker-pool dispatcher delivering Microsoft Adaptive Cards (v1.2) to Microsoft Power Automate
*   **Packaging:** `//go:embed` for a single, self-contained binary artifact

## Key Features

*   **Active Pipeline Dashboard:** A nested-grid executive dashboard displaying active sales orders, project machines, and aggregated deficiency totals horizontally across all operational departments.
*   **Real-Time Department Hubs:** Dedicated Kanban-style hubs for Design, Kitting, Machine Shop, Laser, Assembly, Electrical Controls, Enclosures, and Quality / PM. 
*   **Quality Resolution Hub:** A global triage center for all quality issues, allowing cross-departmental coordination to clear defects.
*   **Non-Conformance Reporting (NCR) System:** A dedicated quality hub (`/ncrs`) for tracking formal non-conformances with unique NCR identifiers, location tracking, root cause analysis, corrective actions, role-gated manager sign-offs, and print-ready formal reports.
*   **SOP 1-003 Rework Operations Hub (`/rework`):** End-to-end digital tracking of engineering rework and modified parts across Design, PM, Machine Shop, Kitting/Receiving, and Assembly. Replaces legacy SharePoint spreadsheets with stage-segmented travelers, PDM release validation, NEW vs. MOD part classification, outside processing vendor tracking, and after-hours desk drop handoff logging.
*   **Electrical & Controls Master Schematic Redlines:** Dedicated tracking of Master Electrical Schematic redlines and final Electrical Design Checklist sign-offs (SOP 1-003 Section 6).
*   **Machine FAT Readiness Gate:** Strict quality gate (`/api/machines/{id}/fat-readiness`) preventing machines from proceeding to Factory Acceptance Testing (FAT) or shipping while incomplete rework items or open NCRs remain.
*   **Issue-to-NCR Upgrade Pipeline:** Managers and administrators can seamlessly upgrade standard shop-floor defects into formal NCRs directly from the issue modal, automatically transferring photo attachments and audit trails.
*   **Automated Notifications & Power Automate Integration:** Outbound webhook dispatch sending rich Microsoft Adaptive Cards (v1.2) to Power Automate workflows, triggering instant Microsoft Teams or Outlook alerts when defects or NCRs are logged or assigned.
*   **In-App Notification Center:** A real-time notification bell in the global header with unread badge counters, live SSE event reception, customizable filters, and persistent local history.
*   **Shop Floor Hotkeys & Fast Issue Intake:** Rapid issue logging via global keyboard shortcuts (`C` to open the issue modal, `/` to focus search) and a dedicated `+ ADD ISSUE` dashboard action.
*   **Weekly Timesheets & Payroll Tracking (`/timesheet`):** High-density shop-floor spreadsheet grid with real-time auto-saving, aggregate hour computations, day-by-day project and machine hour distribution, Excel payroll exports, and high-fidelity print views.
*   **Machine Assembly Hierarchy & Tote Fulfillment:** Deep interactive tree builder for configuring Master and Sub-Assemblies, assigning components and parts, previewing BOM imports, and tracking tote fulfillment status directly on the shop floor.
*   **Cost of Non-Conformance (CoNC) Engine:** Comprehensive defect scrap, rework labor, and material cost logging, with role-gated admin views to monitor operational waste and financial impact.
*   **Accessible Modals & Asynchronous Confirmations:** Non-blocking `ConfirmDialog` workflows replacing native browser popups, with robust focus management, keyboard ESC listeners, and state restoration.
*   **Error Boundary Fault Isolation:** Critical interactive views (Assembly Tree, Timesheet Grid) and layouts are isolated within React error boundaries to protect the application from cascading client-side render failures.
*   **Responsive Modals & Sticky Action Footers:** Viewport-bounded scrollable modals (`IssueModal`, `NCRModal`, `ReworkModal`) with sticky footers designed for touchscreens, mobile tablets, and laptop screens on the factory floor.
*   **Unified Defect Tracking & Attachments:** All deficiencies are strictly typed and displayed via uniform `IssueCard` components with consistent severity tagging and direct photo/attachment inspection.
*   **Server-Side Aggregation & Single-Resource APIs:** Highly optimized data pipelines that filter defects and aggregate project/machine totals via SQL `GROUP BY`, complemented by first-class single-entity REST endpoints (`/api/machines/{id}`, `/api/sales_orders/{id}`, `/api/defects/{id}`).
*   **Live Telemetry (SSE):** Seamless state patching across all active clients. When a task status changes on the floor, the dashboard and department hubs update instantly without page reloads.
*   **Administrative & Release Management Portal:** A centralized admin suite (`/admin`) for managing user permissions, system timezones, and viewing live build telemetry and git release milestones (`/admin/releases`).
*   **Project Kickoff Pipeline:** A centralized routing interface for initializing new projects and machine configurations into the production environment.

## Configuration & Environment Variables

Flux reads configuration settings from environment variables or a local `.env` file. A complete reference is provided in [`.env.example`](.env.example).

| Variable | Default | Description |
| :--- | :--- | :--- |
| `PORT` | `8080` | Port on which the HTTP server listens. |
| `DATABASE_URL` | `host=/var/run/postgresql dbname=flux sslmode=disable` | PostgreSQL connection string. |
| `JWT_SECRET` | *(Random secret required)* | Secret key for JWT session authentication. |
| `NOTIFICATIONS_ENABLED` | `true` | Globally toggles outbound webhook notifications. |
| `POWER_AUTOMATE_WEBHOOK_URL` | *(Production webhook URL)* | Microsoft Power Automate HTTP trigger webhook endpoint. |
| `DEFAULT_NOTIFICATION_RECIPIENT_EMAIL` | `justin@vtrfeedersolutions.com` | Fallback recipient email for unassigned issue alerts. |
| `LDAP_ENABLED` | `false` | Enables on-premises Active Directory / LDAP authentication. |

For full notification payload specifications and architecture, see the [Notification Documentation](docs/notifications/README.md).

## Quick Start & Development

We provide automated scripts to make spinning up the environment simple.

### 1. Database Initialization
Ensure PostgreSQL is running, then use the bootstrap script to automatically create the `flux` database, apply all schema migrations, and optionally seed it with sample data:
```bash
./scripts/bootstrap_flux_db.sh
```

### 2. Testing
Before running or building, ensure the environment is healthy by executing the unified test suite (which validates Go handlers via `httptest` and runs frontend unit tests via `vitest`). Live Microsoft Teams notifications are strictly suppressed during all test executions to protect production channels:
```bash
./scripts/test.sh
```

### 3. Running Locally (Development Mode)
To take advantage of hot-reloading while developing:

**Terminal 1 (Backend):**
```bash
go run ./cmd/flux
```

**Terminal 2 (Frontend):**
```bash
cd frontend
npm install
npm run dev
```

### 4. Production Build
To compile the entire application into a single, self-contained production binary, simply run:
```bash
./scripts/build.sh
```
This script will automatically generate the Next.js static export, embed it into the Go binary, and output the final artifact to `./bin/flux`.

## Codebase Organization

*   `/cmd/flux`: The Go application entry point, middleware chaining, and graceful shutdown orchestration.
*   `/internal/api`: Go HTTP handlers (`handlers_rework.go`, `handlers_ncrs.go`, `handlers_defects.go`), SSE broadcaster hub, unified JSON responses, and route definitions.
*   `/internal/notifications`: Notification dispatcher worker pool, Power Automate Adaptive Card builder, and transport channels (with automated test isolation).
*   `/internal/models`: Go structs reflecting the PostgreSQL schema (defects, NCRs, machines, sales orders, rework items, controls schematics).
*   `/internal/db`: Database connection pool initialization and migration routines (`scripts/migrations`).
*   `/internal/logger`: Structured `slog` logging configuration and SSE log broadcasting.
*   `/internal/version`: Embedded release and runtime version telemetry.
*   `/docs`: Technical architecture, SOP guides, and payload schemas:
    *   [`docs/REWORK_SOP_TRACKING.md`](docs/REWORK_SOP_TRACKING.md): Comprehensive SOP 1-003 Rework implementation and API reference.
    *   [`docs/notifications/README.md`](docs/notifications/README.md): Adaptive Card specifications and Power Automate integration guide.
*   `/frontend/src/app/(main)`: Next.js page router (Dashboard, Departments, Quality, NCRs, Rework Hub, Kickoff, Timesheet, Admin).
*   `/frontend/src/types`: Domain-modular TypeScript contracts (`sales.ts`, `defects.ts`, `rework.ts`, `timesheet.ts`, `conc.ts`, `assembly.ts`, `common.ts`) re-exported via `index.ts`.
*   `/frontend/src/components`: Reusable, heavily memoized UI modules (e.g., `IssueCard`, `MachineCard`, `NotificationBell`, `IssueModal`, `NCRModal`, `ReworkModal`, `ConfirmDialog`, `ErrorBoundary`, `AssemblyTreeBuilder`, `ControlsSchematicTracker`).
*   `/frontend/src/hooks`: Decoupled data-fetching, keyboard hotkeys, in-app alerts, rework telemetry (`useReworkData`), user role verification (`useUserRole`), and SSE state orchestration.
