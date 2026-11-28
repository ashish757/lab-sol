# Domain Guide

This document defines the sugar manufacturing domain concepts, user roles, and operational rules implemented in the codebase. Items whose underlying business rationale is not explicit in the code are marked `TODO: confirm with owner`.

---

## Core Domain Terms

| Term | Code Representation | Meaning |
| --- | --- | --- |
| **Organization** | `Organization` | A sugar manufacturing company (tenant) containing one or more factory units and staff users. Starts `INACTIVE` until the invited `ORG_ADMIN` completes onboarding. |
| **Factory Unit** | `Unit` | An individual sugar mill / plant belonging to an `Organization`, identified by `name` (unique per org). |
| **Crushing Season / Session** | `SessionData` (`session_data`) | Operational configuration for a unit's crushing season: `sessionStartDate`, `sessionStartTime`, `dayStartTime`, optional `sessionOffDate`/`sessionOffTime`, plus plant metadata (`plantName`, `plantCode`, `crushingCapacity`, `crushingSeason`). |
| **Crop Day** | `cropDay` | Sequential day count within the active crushing season (`floor((todayDate - seasonStartDate) / 1 day) + 1`). |
| **Day Start Time** | `dayStartTime` (e.g., `08:00`) | Cutoff time defining a mill operational day. A log for date $D$ cannot be submitted until $D + 1$ at `dayStartTime` (currently evaluated in UTC in `DailyLogsService` and `NewLogPage.tsx`). |
| **Daily Log** | `DailyLog` (`daily_logs`) | One operational day's raw laboratory and manufacturing measurements (~230 fields defined in `shared/analysisFields.ts`), stored per `(unitId, createdAt)`. |
| **Day Type** | `LogDayType` | `NORMAL` (standard crushing/operation log), `SHUTDOWN` (operator-marked shutdown day with empty payload), `MISSED_SHUTDOWN` (auto-created by backend when upload window expires with no log). TODO: confirm with owner on operational distinction/reporting rules between `SHUTDOWN` and `MISSED_SHUTDOWN`. |
| **Brix & Pol** | `*Brix`, `*Pol` | Standard sugar-lab measurements (percent dissolved solids and sucrose polarization %) collected across juices, syrups, massecuites, molasses, bagasse, and filter cake. |
| **Purity (`Pty`)** | `*Pty` in `extraAdded.formulas.ts` | Ratio $\text{Pol} \times 100 / \text{Brix}$, calculated dynamically on the server. |
| **Imbibition** | `imbibitionWaterRawData`, `imbibitionWaterSpecificGavity`, `imbibitionWaterCalc` | Water applied during milling to extract juice from bagasse; converted to weight via specific gravity. |
| **Massecuite** | `aMassecuite` … `r3Massecuite` | Boiled sugar-crystal and molasses mixtures across A, A1, B, B1, C, C1, and refined R1/R2/R3 strikes. |
| **TRS / RS / Colour** | `specialAnalysisGroup` | Total Reducing Sugars (`*Trs`), Reducing Sugars per 100 Brix (`rs*`), and ICUMSA colour (`*Colour` in `IU`). |
| **Stoppages** | `stopNoCane`, `stopMechanical`, etc. | Mill downtime durations (`HH:MM` format) and reason text fields. |
| **TimeMetric (`onDate`, `toMonth`, `toDate`)** | `TimeMetric` in `server/src/comman/calc/types.ts` | Three time-window aggregations computed per formula: `onDate` (single day), `toMonth` (month-to-date, resetting on UTC day 1 of each month), `toDate` (season-to-date from the start of the `SessionData`). |
| **Additive vs. Derived Formula** | `AggregationType`: `'ADDITIVE' \| 'DERIVED'` | `ADDITIVE` metrics sum across days (`toMonth`/`toDate`). `DERIVED` metrics (e.g., averages, percentages, purities, recovery) are re-evaluated using the `toMonth` and `toDate` additive totals rather than summing daily ratios. |
| **Previous-Day Carry-Over** | `previousDayData` in `shared/analysisFields.ts` | Fields such as `caneOpeningBalance` (carries over prior day's `closingBal`), `weatherCondition`, `imbibitionWaterSpecificGavity`, `dirtPercent`, and `mixedJuiceSpecificGravity` auto-populate from the most recent earlier log on `NewLogPage.tsx`. |

---

## User Roles & Permissions

Defined by Prisma `enum Role`:

| Role | Scope | Capabilities Implemented in Code |
| --- | --- | --- |
| `SUPER_ADMIN` | Platform-wide | View all organizations, invite new organizations (`ORG_ADMIN` magic link), cancel pending org invites, inspect any org or unit details, access `/admin/dash`. |
| `ORG_ADMIN` | Single `orgId` | Create/update/delete units in their org, invite `ORG_STAFF` and `UNIT_OPERATOR` users, cancel pending user invites, reassign unit / update user status, view org logs, unlock `DailyLog` entries, view/configure unit `SessionData`. TODO: confirm with owner whether `ORG_ADMIN` should be able to edit/submit logs or only manage/unlock them. |
| `ORG_STAFF` | Single `orgId` | Read-only view of their organization (`OrgStaffDash.tsx`), unit logs list (`LogListPage.tsx`), log details (`LogDetailsPage.tsx`), and custom report view (`CustomReportPage.tsx`). TODO: confirm with owner on intended boundary vs `ORG_ADMIN`. |
| `UNIT_OPERATOR` | Single `unitId` (and `orgId`) | View unit dashboard (`UnitOperatorDash.tsx`), configure and lock `SessionData` (on `/unit/settings`), create/edit unlocked `DailyLog` entries, mark shutdown, lock logs, view/download reports, build custom TSV reports. |

---

## Business Rules

### 1. Session Locking Before Logging
- A unit must have a locked `SessionData` (`isLocked = true`) with `sessionStartDate`, `sessionStartTime`, and `dayStartTime` before any `DailyLog` can be submitted (`DailyLogsService.upsertLog`).
- Once `SessionData` is locked, `sessionStartDate`, `sessionStartTime`, `dayStartTime`, and plant metadata cannot be edited—only `sessionOffDate` and `sessionOffTime` may be updated (`SessionsService.upsertSessionData`).
- `TODO: confirm with owner`: Multi-season transition rules—currently `SessionsService.getActiveSession` returns the most recent `SessionData` by `createdAt desc`, and there is no UI/API flow documented for starting a fresh season after `sessionOffDate` is set.

### 2. Sequential Daily Uploads & Day-End Cutoff
- Logs must be uploaded sequentially from `sessionStartDate` onward (`DailyLogsService.upsertLog`). If an earlier date is missing or still `UNLOCKED`, submitting a later date fails with `Sequential upload required. You must complete data for <YYYY-MM-DD> first.`
- A log for date `D` cannot be uploaded before `D + 1` at `dayStartTime` (UTC).
- No log can be uploaded for a date strictly after `sessionOffDate`.

### 3. 48-Hour Auto-Lock, `MISSED_SHUTDOWN`, and Admin Unlock
- Triggered automatically whenever `getLogsForUnit` or `upsertLog` runs (`DailyLogsService.autoLockAndFillMissedDays`):
  - **Auto-lock:** Any `UNLOCKED` log whose close window (`createdAt + 2 days` at `dayStartTime` UTC) has passed—and has no active `unlockExpiresAt`—or whose `unlockExpiresAt` has passed is flipped to `LOCKED`.
  - **Missed day backfill:** Any past date between `sessionStartDate` and `sessionOffDate` (if set) whose 2-day upload window has closed without a log automatically gets a `LOCKED` `DailyLog` with `dayType = MISSED_SHUTDOWN` and empty `payload: {}`.
  - `TODO: confirm with owner`: Why the 2-day (48h from day start) grace window was chosen.
- **Manual lock:** `UNIT_OPERATOR` or `ORG_ADMIN` can manually lock an unlocked log via `PATCH /api/daily-logs/:id/lock`.
- **Admin unlock:** `ORG_ADMIN` or `SUPER_ADMIN` can unlock a locked log via `POST /api/daily-logs/:id/unlock` with optional `{ hours?: number }`, setting `unlockExpiresAt = now + hours`.

### 4. Cascading Historical Recalculation
- Because `toMonth` and `toDate` metrics depend cumulatively on prior days in the same `SessionData`, editing any unlocked log (e.g., after an admin unlock) automatically triggers `CalculationsService.processCalculations` for that log and **every subsequent log** (`createdAt > requestedDate`) in the same session.
