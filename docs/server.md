# Server Documentation

For system-wide context and full endpoint reference, see [architecture.md](./architecture.md) and [api.md](./api.md).

## Tech Stack

- **Framework:** NestJS 11 (`server/src/main.ts`)
- **Database ORM:** Prisma 6 (`server/prisma/schema.prisma`)
- **Database:** PostgreSQL
- **Validation:** Global `ValidationPipe` (`whitelist: true`, `forbidNonWhitelisted: true`, `transform: true`) with `class-validator` DTOs
- **Logging:** `nestjs-pino` (`pino-pretty` when `NODE_ENV !== 'production'`)

## Key Modules

### Calculation Engine (`CalculationsService` + `FormulaRegistry`)
- Implemented in `server/src/calculations/calculations.service.ts` and `server/src/comman/calc/formulas.ts` (aggregating 9 domain formula files under `server/src/comman/calc/domains/`).
- Evaluates formulas recursively via an ES6 `Proxy` with cycle detection (`evaluateFormulas`).
- `processCalculations` computes `onDate`, `toMonth` (resetting on UTC day 1), and `toDate` (season-to-date) `TimeMetric` values for both `ADDITIVE` and `DERIVED` formulas, persisting results to `DailyCalculation`.
- Editing any log cascades recalculation synchronously across all subsequent logs in the same `SessionData` (`DailyLogsService.upsertLog`).

### Excel Report Generation (`ReportsService`)
- `POST /api/reports/:id/calculated-excel` generates a styled `Calculations` sheet (`Metric ID`, `Metric Name`, `On Date`, `To Month`, `To Date`) from `DailyCalculation.calculatedMetrics`.
- `GET /api/reports/daily-logs/download/:id` and `POST /api/reports/save-and-generate` populate `server/templates/daily_report_template.xlsx` (`rawData` sheet) using `shared/excelMapping.ts` and `server/src/reports/reports.utils.ts`.

### Magic Link Onboarding (`MagicLinkService` + `MailService`)
- `SUPER_ADMIN` and `ORG_ADMIN` invite users via email.
- `MagicLinkService` creates a 24-hour `InviteToken` (`{tokenId}.{rawRandomToken}`, bcrypt-hashed) and `MailService` dispatches the activation email via Resend.
- Setup endpoints verify and consume the token (`isUsed = true`), hash the user's password with `bcrypt`, and activate the account.
