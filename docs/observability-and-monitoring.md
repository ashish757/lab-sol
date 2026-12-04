# Observability, Request Tracing & Monitoring Upgrade Plan

**Status:** Proposed Future Upgrade  
**Last updated:** 2026-12-04

---

## Goals

Error monitoring alone (`4xx`/`5xx`) misses **silent / undefined-behavior bugs** that return `200 OK` (for example, unexpected `toMonth`/`toDate` totals, unexpected log lock/unlock state transitions, or stale UI values). This upgrade is designed so that when an operator or admin reports a bug days later, you can trace:

1. **Which user** experienced the issue (`userId`, `email`, `role`, `orgId`, `unitId`).
2. **When** it happened and **how many times / how many users** were affected.
3. **Every API request** that user made over the last several days (both `2xx` successes and `4xx`/`5xx` failures) in chronological order.
4. **Which specific request or state mutation behaved differently**, including `before -> after` state and calculation results.
5. **What UI actions** led up to the request in the browser.

---

## Architecture Overview

```
Browser (React + RTK Query on Vercel)
  │  1. Generates X-Request-Id per API call
  │  2. Sentry Browser SDK records user, breadcrumbs & Session Replay
  ▼
NestJS API (Azure Container Apps: labsol-api)
  │  3. pinoHttp binds requestId + auth user context (customProps) on ALL requests
  │  4. Mutation Audit Interceptor logs sanitized before/after summaries
  │  5. Global AllExceptionsFilter logs unhandled errors + returns requestId
  ├──► Stdout JSON ──► Azure Log Analytics (30–90 day KQL search & 5xx alerts)
  ├──► @sentry/nestjs ──► Sentry Issues (grouped stack traces & user impact)
  └──► Prisma AuditLog table (PostgreSQL) ──► Permanent mutation & diff ledger
```

---

## 1. Backend: All-Request Tracing with `nestjs-pino`

`server/src/app.module.ts` already configures `LoggerModule.forRoot` (`nestjs-pino`), which emits JSON in `NODE_ENV=production`. Enhance `pinoHttp` so **every HTTP request (`2xx`, `4xx`, `5xx`)** carries full identity and correlation fields:

1. **Request Correlation ID (`genReqId` + response header):**
   * Read incoming `x-request-id` header if present, otherwise generate a UUID (`crypto.randomUUID()`).
   * Echo `x-request-id` back on every HTTP response.
   * Because `nestjs-pino` uses `AsyncLocalStorage`, all `this.logger.log(...)` / `warn(...)` / `error(...)` calls inside services (`DailyLogsService`, `CalculationsService`, `ReportsService`, etc.) automatically inherit `requestId`.

2. **User & Tenant Context (`customProps`):**
   * `pinoHttp.customProps(req, res)` executes on response finish — **after** `AuthGuard` has populated `req.user`:
     ```ts
     customProps: (req: any) => ({
       requestId: req.id,
       userId: req.user?.id ?? req.user?.sub ?? null,
       email: req.user?.email ?? null,
       role: req.user?.role ?? null,
       orgId: req.user?.orgId ?? null,
       unitId: req.user?.unitId ?? null,
     })
     ```

3. **Secret Redaction (`redact`):**
   * Explicitly redact `req.headers.authorization`, `req.headers.cookie`, `req.body.password`, and reset/invite tokens so credentials never appear in log storage.

4. **Global `AllExceptionsFilter`:**
   * Catch `HttpException` and unhandled runtime/Prisma errors globally.
   * Log full stack trace, route, method, Prisma error code (`P2002`, etc.), `requestId`, and user context.
   * Return `{ statusCode, message, requestId, timestamp }` so error modals in the UI can show a support reference ID (`Ref: <requestId>`).

---

## 2. Tracking `200 OK` Silent Bugs: Mutation Summary Logs & PostgreSQL `AuditLog`

Default HTTP request logs show method, URL, status, and latency (`PUT /api/daily-logs/unit/:unitId/upsert 200`), which is not enough to spot *why* a `200 OK` request produced bad data.

### A. Mutation Audit Interceptor (Logs)
For write endpoints (`POST`, `PUT`, `PATCH`, `DELETE`), add a NestJS interceptor that emits a structured `AUDIT` log event with:
* `requestId`, `userId`, `email`, `role`, `orgId`, `unitId`
* Targeted entity (`unitId`, `logId`, `sessionId`)
* Compact sanitized parameters (for `upsertLog`: `createdAt`, `dayType`, payload key count, and key headline numbers such as `caneCrushed`, `totalSugarBagged`, `l31`, `scrapingSugar`; for `unlockLog`: `hours`, `resetToNormal`, `previousStatus`, `newStatus`)

*(Avoid dumping all ~230 raw fields into stdout on every call unless gated by a debug flag, so log ingestion costs stay low.)*

### B. Permanent `AuditLog` Table in PostgreSQL (Recommended)
Add a Prisma model (`audit_logs`) for critical domain mutations (`DAILY_LOG_UPSERT`, `DAILY_LOG_LOCK`, `DAILY_LOG_UNLOCK`, `DAILY_LOG_SHUTDOWN`, `DAILY_LOG_CASCADE_CALC`, `SESSION_UPSERT`, `SESSION_LOCK`):

| Column | Type | Purpose |
| --- | --- | --- |
| `id` | `String @id @default(uuid())` | Unique audit entry ID |
| `createdAt` | `DateTime @default(now())` | Event timestamp |
| `requestId` | `String?` | Matches `pino` & frontend `X-Request-Id` |
| `actorId`, `actorEmail`, `actorRole` | `String?` | Who performed the action |
| `orgId`, `unitId` | `String?` | Tenant scope |
| `action` | `String` | Domain event name |
| `entityType`, `entityId` | `String` | e.g., `DailyLog`, `<log-uuid>` |
| `beforeState` | `Json?` | Previous `status`, `dayType`, `unlockExpiresAt`, changed fields |
| `afterState` | `Json?` | New `status`, `dayType`, `unlockExpiresAt`, key calculated metrics |

This allows instant SQL investigation even weeks later (e.g., seeing whether an admin unlocked a log, an operator overwrote it with `0`, or a cascade updated subsequent dates).

---

## 3. Hosting Platform Configuration (Azure Container Apps + PostgreSQL)

1. **Azure Container Apps (`labsol-api`) + Azure Log Analytics:**
   * Link a Log Analytics Workspace to the Container Apps Environment (`ContainerAppConsoleLogs_CL`).
   * Keep `NODE_ENV=production` so `nestjs-pino` emits single-line JSON parsed automatically by Log Analytics.
   * Retain logs for 30–90 days. Example KQL investigations:
     * **Trace all requests by one operator over the last 7 days:**
       Filter `ContainerAppConsoleLogs_CL` by parsed `email == "<operator-email>"` ordered by `TimeGenerated asc`.
     * **Pinpoint anomalies / repeated errors:**
       Summarize `res.statusCode >= 400` or slow responses (`responseTime > 2000`) by `req.url`, `count()`, and `dcount(userId)`.
   * Configure **Azure Monitor Alerts**:
     * Alert on HTTP `5xx` spike (e.g., `> 5` in 5 minutes).
     * Configure uptime ping against `GET /health`.

2. **Azure Database for PostgreSQL (`labsol-db-server`):**
   * Enable slow-query logging (`log_min_duration_statement = 500`) to catch slow cascade recalculations or lock waits.

---

## 4. Error Grouping & Frontend Visibility (Sentry + RTK Query)

1. **Client Correlation (`client/src/store/api/apiSlice.ts`):**
   * Generate `crypto.randomUUID()` and attach `X-Request-Id` in `prepareHeaders`.
   * Surface `requestId` from error responses in `useModal` alerts (`Failed to save Data (Ref: <id>)`).

2. **Frontend Crash & Action Timeline (`@sentry/react`):**
   * Wrap `App` in `Sentry.ErrorBoundary`.
   * Call `Sentry.setUser({ id, email })` and set tags (`role`, `orgId`, `unitId`) on login/logout (`authSlice.ts`).
   * Record Redux/RTK Query and UI click breadcrumbs; optionally enable **Sentry Session Replay** (on error + low baseline sample rate) to inspect UI steps prior to undefined behavior.

3. **Backend Exception Grouping (`@sentry/nestjs`):**
   * Capture unhandled `5xx` errors and Prisma failures using `SENTRY_DSN` with the same `user` / `orgId` / `unitId` / `requestId` tags to track *"how many times and how many distinct users"* immediately.

---

## 5. Planned Env Variables (When Implemented)

| Variable | Side | Purpose | Example Format |
| --- | --- | --- | --- |
| `SENTRY_DSN` | Backend | Enable `@sentry/nestjs` error reporting | `https://key@o0.ingest.sentry.io/0` |
| `VITE_SENTRY_DSN` | Frontend | Enable `@sentry/react` error & replay reporting | `https://key@o0.ingest.sentry.io/0` |
| `LOG_LEVEL` | Backend | Control `pino` verbosity (`info`, `debug`) | `info` |
| `AUDIT_LOG_ENABLED` | Backend | Toggle DB mutation audit logging | `true` |

---

## 6. Phased Rollout

1. **Phase 1 (Backend Request Context + Client Correlation ID):** Configure `pinoHttp` (`genReqId`, `customProps`, `redact`), global `AllExceptionsFilter`, mutation audit logs, and client `X-Request-Id`.
2. **Phase 2 (Hosting Setup):** Verify Azure Log Analytics retention (30–90 days) on `labsol-api`, enable slow-query logging on `labsol-db-server`, and add 5xx + `/health` alerts.
3. **Phase 3 (Sentry Integration):** Add `@sentry/nestjs` and `@sentry/react` (`ErrorBoundary` + breadcrumbs/replay).
4. **Phase 4 (Postgres Audit Trail):** Add the `AuditLog` Prisma model + migration and record `beforeState`/`afterState` diffs on `DailyLog` and `SessionData` mutations.
