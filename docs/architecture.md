# Architecture

## System Overview

The application is a TypeScript monorepo structured around three top-level directories (`client/`, `server/`, `shared/`) plus `docs/`:

- **Frontend (`client/`):** React 19 SPA built with Vite 8 and Tailwind CSS v4. State and API caching are handled by Redux Toolkit and RTK Query (`client/src/store/api/apiSlice.ts`). Complex daily log forms (~230 fields) use uncontrolled `react-hook-form` inputs validated with a dynamically constructed Zod schema (`client/src/types/analysisSchema.ts`).
- **Backend (`server/`):** NestJS 11 REST API backed by PostgreSQL via Prisma 6 (`server/prisma/schema.prisma`). Handles invite-only onboarding, JWT authentication, role-based access control, sequential daily log lifecycle enforcement, recursive formula evaluation (`CalculationsService` + `FormulaRegistry`), and Excel workbook generation (`ReportsService` + ExcelJS).
- **Shared (`shared/`):** Compile-time contracts shared between client and server—API/client routes (`routes.config.ts`), daily analysis field definitions (`analysisFields.ts`), and Excel row coordinate mappings (`excelMapping.ts`).

### Overall Architecture Diagram

```mermaid
flowchart LR
    User["User Browser (React 19 + Vite SPA)"]
    RTKQ["RTK Query (apiSlice.ts + Redux Auth)"]
    API["NestJS 11 API (server/src/main.ts)"]
    Guards["AuthGuard + RolesGuard (JWT / RBAC)"]
    Logs["DailyLogsService (Auto-lock & Sequential Checks)"]
    Calc["CalculationsService (DFS FormulaRegistry)"]
    Reports["ReportsService (ExcelJS)"]
    Mail["MailService (Resend API)"]
    DB["PostgreSQL (Prisma 6 ORM)"]
    Shared["shared/ (routes.config, analysisFields, excelMapping)"]

    User --> RTKQ
    RTKQ -->|"HTTPS + Bearer JWT"| API
    API --> Guards
    Guards --> Logs
    Guards --> Reports
    Guards --> Mail
    Logs --> Calc
    Logs --> DB
    Calc --> DB
    Reports --> DB
    Reports --> Calc
    Shared -.->|"imported at build"| RTKQ
    Shared -.->|"imported via @shared/*"| API
```

---

## Core Components & Services

| Module / Layer | Responsibility | Key Files |
| --- | --- | --- |
| **Auth & Onboarding** | Password verification, JWT signing, bcrypt-hashed invite token generation/preview/consumption | `server/src/auth/auth.service.ts`, `magicLink.service.ts`, `guards/auth.guard.ts`, `guards/roles.guard.ts` |
| **Organizations & Units** | Multi-tenant organization onboarding, unit CRUD, pending invite listing/cancellation | `server/src/organizations/`, `server/src/units/`, `server/src/users/` |
| **Sessions** | Crushing season configuration (`sessionStartDate`, `dayStartTime`, `sessionOffDate`, plant metadata) and locking | `server/src/sessions/sessions.service.ts` |
| **Daily Logs** | Sequential upload enforcement, 48-hour auto-lock & `MISSED_SHUTDOWN` generation, manual lock/unlock, cascading recalculation | `server/src/dailyLogs/dailyLogs.service.ts` |
| **Calculations** | Proxy-based DFS evaluation of `FormulaRegistry` (`ADDITIVE` vs `DERIVED`), producing `onDate`, `toMonth`, and `toDate` snapshots | `server/src/calculations/calculations.service.ts`, `server/src/comman/calc/formulas.ts` |
| **Reports** | Template-based Excel population (`daily_report_template.xlsx`) and calculated multi-column Excel export | `server/src/reports/reports.service.ts`, `reports.utils.ts` |
| **Mail** | Transactional HTML emails for org-admin and staff invitations via Resend | `server/src/mail/mail.service.ts`, `server/src/mail/templates/` |

---

## Key Data Flows

### 1. Invite-Only Onboarding & Login

1. **Invite creation:** A `SUPER_ADMIN` invites an organization (`POST /api/organizations/invite`), or an `ORG_ADMIN` invites `ORG_STAFF` / `UNIT_OPERATOR` (`POST /api/users/invite`).
2. **Token generation:** `MagicLinkService.generateAndSaveToken` generates a 32-byte random hex token, hashes it with `bcrypt`, stores an `InviteToken` row with a 24-hour `expiresAt`, and returns `{tokenId}.{rawRandomToken}`. `MailService` emails a link (`/account/setup?token=...` or `/account/staff-setup?token=...`) via Resend.
3. **Preview & activation:** The frontend calls `GET /api/auth/invite-preview?token=...`, then submits `POST /api/auth/setup-account` (activates `Organization` + creates `ORG_ADMIN`), `POST /api/auth/activate-staff`, or `POST /api/auth/setup-user`. The token is marked `isUsed = true` and the password is stored as a `bcrypt` hash.
4. **Login:** `POST /api/auth/login` verifies credentials and returns `{ token, user }`. The client stores `token` and `user` in Redux memory (`client/src/store/slices/authSlice.ts`); `apiSlice.ts` attaches `Authorization: Bearer <token>` via `prepareHeaders`. Token is not persisted across browser page reloads.

### 2. Daily Log Entry & Cascading Calculations

1. **Precondition (Session Lock):** An operator or admin configures `SessionData` (`POST /api/sessions/upsert`) and locks it (`POST /api/sessions/lock/:id`), fixing `sessionStartDate`, `sessionStartTime`, and `dayStartTime`.
2. **Form initialization (`NewLogPage.tsx`):** Fetches active session and unit logs (`GET /api/daily-logs/unit/:unitId`), determines the next expected date sequentially, carries over fields marked with `previousDayData` in `shared/analysisFields.ts`, and runs lightweight client-side preview calculations (`useDailyLogCalculations.ts`).
3. **Save (`PUT /api/daily-logs/unit/:unitId/upsert`):** `DailyLogsService.upsertLog`:
   - Runs `autoLockAndFillMissedDays` (locks expired `UNLOCKED` logs and backfills missed past days as `MISSED_SHUTDOWN`).
   - Validates that the target day has ended (`now >= createdAt + 1 day at dayStartTime` UTC), is not past `sessionOffDate`, is not `LOCKED`, and respects sequential ordering.
   - Upserts `DailyLog` with raw JSON `payload`.
   - Calls `CalculationsService.processCalculations(savedLog.id, sanitizedPayload)`:
     - Evaluates `FormulaRegistry` recursively using an ES6 `Proxy` with cycle detection (`dfsEvaluate`).
     - Pass 1 computes `onDate` values; Pass 2 accumulates `ADDITIVE` metrics into `toMonth` (resetting on day 1 of month) and `toDate` (accumulating across the season); Pass 3 re-evaluates `DERIVED` formulas using `toMonthSums` and `toDateSums` overrides.
     - Upserts `DailyCalculation.calculatedMetrics`.
   - Loops over all subsequent `DailyLog` rows (`createdAt > requestedDate`) in the same session and re-runs `processCalculations` so `toMonth`/`toDate` values stay consistent.

### 3. Report Generation & Custom Export

- **Calculated Excel (`POST /api/reports/:id/calculated-excel`):** Used by `LogDetailsPage.tsx`. Reads `DailyCalculation.calculatedMetrics` for the log and writes a styled `Calculations` worksheet (`Metric ID`, `Metric Name`, `On Date`, `To Month`, `To Date`) streamed as an `.xlsx` buffer.
- **Template Excel (`POST /api/reports/save-and-generate` / `GET /api/reports/daily-logs/download/:id`):** Reads `server/templates/daily_report_template.xlsx`, populates the `rawData` sheet using row mappings in `shared/excelMapping.ts` (`populateRow` in `reports.utils.ts`), and streams the workbook.
- **Custom TSV Report (`CustomReportPage.tsx`):** Filters unit logs client-side by date range, flattens `payload` + `calculatedMetrics[*].onDate`, and copies tab-separated values to the clipboard.

---

## Database Schema Summary

Defined in `server/prisma/schema.prisma` (PostgreSQL):

| Model | Table | Key Columns & Relationships |
| --- | --- | --- |
| `Organization` | `Organization` | `id` (UUID), `name`, `status` (`INACTIVE`/`ACTIVE`); `1:N` with `Unit`, `User`, `DailyLog`, `SessionData` |
| `Unit` | `Unit` | `id` (UUID), `name`, `orgId`, season start/end fields; `@@unique([name, orgId])`; `1:N` with `User`, `DailyLog`, `SessionData` |
| `User` | `User` | `id` (UUID), `email` (unique), `name?`, `password?`, `status`, `role` (`Role`), `orgId?`, `unitId?`; audit relations to `DailyLog` & `SessionData` |
| `InviteToken` | `InviteToken` | `id` (UUID), `tokenString` (unique bcrypt hash), `email`, `role`, `orgId`, `unitId?`, `expiresAt`, `isUsed` |
| `SessionData` | `session_data` | `id` (UUID), `unitId`, `orgId`, `sessionStartDate`, `sessionStartTime`, `sessionOffDate`, `sessionOffTime`, `dayStartTime`, `isLocked`, `lockedAt`, plant metadata (`plantName`, `plantCode`, `crushingCapacity`, `crushingSeason`), `@@index([unitId, isLocked])` |
| `DailyLog` | `daily_logs` | `id` (UUID), `createdAt` (`created_at`), `status` (`LogStatus`), `lockedAt`, `unlockExpiresAt`, `dayType` (`LogDayType`), `payload` (`Json`), `unitId`, `sessionDataId?`, `orgId`, audit fields; `@@unique([unitId, createdAt])` |
| `DailyCalculation` | `daily_calculations` | `id` (UUID), `dailyLogId` (unique FK -> `DailyLog` cascade delete), `calculatedMetrics` (`Json`) |

Enums:
- `Role`: `SUPER_ADMIN`, `ORG_ADMIN`, `ORG_STAFF`, `UNIT_OPERATOR`
- `LogStatus`: `UNLOCKED`, `LOCKED`
- `LogDayType`: `NORMAL`, `SHUTDOWN`, `MISSED_SHUTDOWN`

---

## Auth & Authorization Approach

- **Authentication:** `AuthGuard` (`server/src/auth/guards/auth.guard.ts`) extracts `Authorization: Bearer <jwt>` and verifies it with `JwtService` (`process.env.JWT_SECRET || 'secret'`), assigning the decoded payload (`{ sub, email, role, orgId, unitId }`) to `request.user`.
- **Authorization:** `RolesGuard` reads `@Roles(...)` metadata. Resource ownership checks (`orgId`, `unitId`) are implemented inside controllers/services (e.g., `OrganizationsController`, `UnitsController`, `DailyLogsService`). Note gaps documented in `docs/status.md`.
- **Frontend guards:** `ProtectedRoute.tsx` checks `state.auth.isAuthenticated` and `allowedRoles` (redirecting to `/login` or `/unauthorized`); `RoleGuard.tsx` conditionally hides UI elements.

---

## Folder Structure

```text
project/
├── client/
│   ├── public/                  # Static assets (favicon.svg)
│   └── src/
│       ├── assets/              # App.css, index.css
│       ├── components/          # analysis/, common/ (modals, ServerStatus), guards/, layout/
│       ├── config/              # analysisConfig.ts, customReportFields.ts, navigationConfig.ts, routesConfig.ts, routeConfiguration.ts
│       ├── hooks/               # useDailyLogCalculations.ts, useModal.tsx, useScrollSpy.ts
│       ├── pages/               # LandingPage, auth/, superAdmin/, orgAdmin/, orgStaff/, unitOperator/, ProfilePage, SettingsPage
│       ├── store/               # store.ts, api/apiSlice.ts, slices/authSlice.ts
│       ├── types/               # analysisSchema.ts, auth.ts, dailyLogs.ts
│       └── utils/               # urlHelpers.ts
├── server/
│   ├── prisma/                  # schema.prisma, migrations/, seed.ts
│   ├── templates/               # daily_report_template.xlsx
│   └── src/
│       ├── auth/                # AuthController, AuthService, MagicLinkService, DTOs, guards, decorators
│       ├── calculations/        # CalculationsController, CalculationsService
│       ├── comman/calc/         # FormulaRegistry (formulas.ts), types.ts, domains/*.formulas.ts
│       ├── dailyLogs/           # DailyLogsController, DailyLogsService, DTOs
│       ├── mail/                # MailService, HTML templates
│       ├── organizations/       # OrganizationsController, OrganizationsService, DTOs
│       ├── prisma/              # PrismaModule, PrismaService
│       ├── reports/             # ReportsController, ReportsService, reports.utils.ts
│       ├── sessions/            # SessionsController, SessionsService
│       ├── units/               # UnitsController, UnitsService, DTOs
│       └── users/               # UsersController, UsersService, DTOs
├── shared/                      # analysisFields.ts, excelMapping.ts, routes.config.ts
└── docs/                        # Project documentation and ADRs
```
