# API Reference

All API route paths are defined in `shared/routes.config.ts` (`apiRoutes`) except `CalculationsController` (`api/calculations`). Global `ValidationPipe` (`whitelist: true`, `forbidNonWhitelisted: true`, `transform: true`) is enabled in `server/src/main.ts`.

Unless noted otherwise, authenticated endpoints require:
`Authorization: Bearer <jwt>` (verified by `AuthGuard`).

---

## Health

| Method | Path | Auth / Roles | Request | Response |
| --- | --- | --- | --- | --- |
| `GET` | `/health` | Public | — | `"Server is running!"` (text) |

---

## Authentication & Onboarding (`/api/auth`)

| Method | Path | Auth / Roles | Request Body / Query | Response |
| --- | --- | --- | --- | --- |
| `POST` | `/api/auth/login` | Public | `LoginDto`: `{ email: string, password: string }` | `{ token: string, user: { id, email, role, orgId, unitId } }` |
| `GET` | `/api/auth/invite-preview` | Public | Query: `?token=<tokenId>.<rawToken>` | `{ orgName, orgId, unitName, unitId, email, role }` |
| `POST` | `/api/auth/setup-account` | Public (consumes invite token) | `SetupAccountDto`: `{ token, updatedOrgName, adminName, password (>=6) }` | `{ success: true, userId }` (activates Org + creates `ORG_ADMIN`) |
| `POST` | `/api/auth/activate-staff` | Public (consumes invite token) | `ActivateStaffDto`: `{ token, fullName, password (>=6) }` | `{ success: true, userId }` (creates `ORG_STAFF` or `UNIT_OPERATOR`) |
| `POST` | `/api/auth/setup-user` | Public (consumes invite token) | `SetupUserDto`: `{ token, name, password (>=6) }` | `{ success: true, userId }` |

---

## Organizations (`/api/organizations`)

| Method | Path | Auth / Roles | Request | Response |
| --- | --- | --- | --- | --- |
| `POST` | `/api/organizations/invite` | JWT + `SUPER_ADMIN` | `InviteOrgDto`: `{ orgName, email, orgId? }` | `{ success, message, inviteToken, orgId }` |
| `GET` | `/api/organizations` | JWT + `SUPER_ADMIN` | — | Array of organizations with `_count: { units, users }` |
| `GET` | `/api/organizations/:id` | JWT + `SUPER_ADMIN`, `ORG_ADMIN`, `ORG_STAFF`, `UNIT_OPERATOR` (non-`SUPER_ADMIN` restricted to own `orgId`) | Param: `id` | Organization with `units`, sanitized `users`, and `pendingInvites` (unused `InviteToken`s) |
| `DELETE` | `/api/organizations/:id/invite` | JWT + `SUPER_ADMIN` | Param: `id` (must be `INACTIVE` org) | `{ success: true, message: "Organization invite cancelled" }` |

---

## Units (`/api/units`)

| Method | Path | Auth / Roles | Request | Response |
| --- | --- | --- | --- | --- |
| `POST` | `/api/units` | JWT + `ORG_ADMIN` | `CreateUnitDto`: `{ name }` (uses `request.user.orgId`) | Created `Unit` record |
| `GET` | `/api/units/:id` | JWT + all roles (`UNIT_OPERATOR` restricted to own `unitId`; `ORG_ADMIN`/`ORG_STAFF` to own `orgId`) | Param: `id` | `Unit` with `org: { name }`, `users`, `_count.users` |
| `PATCH` | `/api/units/:id` | JWT + `ORG_ADMIN` (own `orgId`) | `UpdateUnitDto`: `{ name, seasonStartDate?, seasonStartTime?, seasonEndDate?, seasonEndTime? }` | Updated `Unit` record |
| `DELETE` | `/api/units/:id` | JWT + `ORG_ADMIN` (own `orgId`) | Param: `id` | `{ success: true, message: "Unit deleted" }` |

---

## Users (`/api/users`)

| Method | Path | Auth / Roles | Request | Response |
| --- | --- | --- | --- | --- |
| `POST` | `/api/users/invite` | JWT + `ORG_ADMIN` | `InviteStaffDto`: `{ email, role: 'ORG_STAFF' \| 'UNIT_OPERATOR', unitId? }` (`unitId` required for `UNIT_OPERATOR`) | `{ success, message, inviteToken }` |
| `DELETE` | `/api/users/invite/:tokenId` | JWT + `ORG_ADMIN` | Param: `tokenId` | `{ success: true, message: "User invite cancelled" }` |
| `PATCH` | `/api/users/:id` | JWT + `ORG_ADMIN` | `UpdateUserDto`: `{ unitId?, status? }` | Updated `User` record |

---

## Sessions (`/api/sessions`)

*(Protected by `AuthGuard` only; no `RolesGuard` or explicit `orgId` check in controller.)*

| Method | Path | Auth / Roles | Request | Response |
| --- | --- | --- | --- | --- |
| `GET` | `/api/sessions/active/:unitId` | JWT (`AuthGuard`) | Param: `unitId` | Latest `SessionData` record for `unitId` (or `null`) |
| `POST` | `/api/sessions/upsert` | JWT (`AuthGuard`) | Body (untyped `any`): `{ unitId, orgId, payload: { sessionStartDate?, sessionStartTime?, sessionOffDate?, sessionOffTime?, dayStartTime?, plantName?, plantCode?, crushingCapacity?, crushingSeason? } }` | Upserted `SessionData` (also syncs season dates to `Unit`) |
| `POST` | `/api/sessions/lock/:id` | JWT (`AuthGuard`) | Param: `id` | Locked `SessionData` (`isLocked: true`, `lockedAt`) |

---

## Daily Logs (`/api/daily-logs`)

| Method | Path | Auth / Roles | Request | Response |
| --- | --- | --- | --- | --- |
| `GET` | `/api/daily-logs/unit/:unitId` | JWT + all roles | Param: `unitId` | Runs `autoLockAndFillMissedDays`, returns `DailyLog[]` (desc by `createdAt`) with `unit` and `calculation` |
| `PUT` | `/api/daily-logs/unit/:unitId/upsert` | JWT + `UNIT_OPERATOR`, `ORG_ADMIN` | Param: `unitId`; Body `UpsertDailyLogDto`: `{ createdAt: ISO date string, payload: Record<string, unknown> }` *(Note: `dayType` is not in DTO—see `docs/status.md`)* | Upserted `DailyLog` (also runs `processCalculations` + cascades to subsequent logs) |
| `PATCH` | `/api/daily-logs/:id/lock` | JWT + `UNIT_OPERATOR`, `ORG_ADMIN` | Param: `id` | Updated `DailyLog` (`status: 'LOCKED'`) |
| `POST` | `/api/daily-logs/:id/unlock` | JWT + `ORG_ADMIN`, `SUPER_ADMIN` | Param: `id`; Body: `{ hours?: number }` *(Note: controller types inline `{ hours?: number }` instead of `UnlockLogDto`)* | Updated `DailyLog` (`status: 'UNLOCKED'`, `unlockExpiresAt`) |
| `POST` | `/api/daily-logs` | JWT + `SUPER_ADMIN`, `ORG_ADMIN`, `UNIT_OPERATOR` | `UpsertDailyLogDto` (uses `request.user.unitId`, `request.user.orgId`) | Upserted `DailyLog` |
| `GET` | `/api/daily-logs` | JWT + all roles | Optional query: `?date=YYYY-MM-DD` | Scoped `DailyLog[]` (by `orgId` or `unitId` based on role) with `unit: { id, name }` |
| `GET` | `/api/daily-logs/:id` | JWT + all roles | Param: `id` | Scoped `DailyLog` record |

---

## Calculations (`/api/calculations`)

*(Defined directly in `CalculationsController`; not listed in `shared/routes.config.ts`.)*

| Method | Path | Auth / Roles | Request | Response |
| --- | --- | --- | --- | --- |
| `POST` | `/api/calculations/evaluate` | JWT (`AuthGuard`) | `Record<string, any>` raw log payload | Evaluated `onDate` formula map (`Record<string, any>`) |

---

## Reports (`/api/reports`)

| Method | Path | Auth / Roles | Request | Response |
| --- | --- | --- | --- | --- |
| `GET` | `/api/reports/daily-logs/download` | **Public** (no guard) | — | Streams blank `daily_report_template.xlsx` (`application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`) |
| `GET` | `/api/reports/daily-logs/download/:id` | JWT (`AuthGuard` only) | Param: `id` (`DailyLog.id`) | Populated `Daily_Report_<id>.xlsx` buffer |
| `POST` | `/api/reports/save-and-generate` | JWT (`AuthGuard` only) | `UpsertDailyLogDto` (uses `req.user.unitId`, `req.user.orgId`) | Upserts log, evaluates formulas, streams `Daily_Report_<id>.xlsx` buffer |
| `POST` | `/api/reports/:id/calculated-excel` | JWT (`AuthGuard` only) | Param: `id` (`DailyLog.id`) | Multi-column `Calculated_Report_<id>.xlsx` (`Metric ID`, `Metric Name`, `On Date`, `To Month`, `To Date`) from `DailyCalculation` |
