# AGENTS.md

Multi-tenant sugar mill operations and daily laboratory analysis platform (branded **MillOps** in UI, **LabSol** in infra; TODO: confirm with owner). Organizations manage manufacturing units, crushing seasons (`SessionData`), and daily ~230-field analysis logs (`DailyLog`), while a NestJS backend computes `onDate`/`toMonth`/`toDate` metrics via a recursive formula registry and exports Excel reports.

## Commands

- **Install:** `cd server && npm install` and `cd client && npm install`
- **Dev:** `cd server && npm run start:dev` (port `3000`) | `cd client && npm run dev` (port `5173`)
- **Build:** `cd server && npm run build` | `cd client && npm run build` (runs `tsc -b && vite build`)
- **Typecheck:** `cd client && npx tsc -b --noEmit` | `cd server && npx tsc --noEmit`
- **Lint:** `cd server && npm run lint` | `cd client && npm run lint`
- **Test:** `cd server && npm test` (Jest unit tests; `npm run test:e2e` config path is currently broken—see `docs/status.md`) | `cd client && npm test` (Vitest + RTL)
- **Migrate / Seed:** `cd server && npx prisma generate && npx prisma migrate deploy` | `npx prisma db seed` (truncates tables!)

## Project Structure

- `shared/` — Single source of truth imported by both client and server (`@shared/*` on server, relative import on client):
  - `routes.config.ts`: API route constants (`apiRoutes`, `getClientApiPath`) and client paths (`clientRoutes`)
  - `analysisFields.ts`: 230 daily log field definitions (`analysisConfig`)
  - `excelMapping.ts`: Row mappings for `server/templates/daily_report_template.xlsx`
- `server/` — NestJS 11 + Prisma 6 + PostgreSQL API (`src/main.ts` entrypoint):
  - `src/auth/`, `src/organizations/`, `src/units/`, `src/users/`, `src/sessions/`, `src/dailyLogs/`, `src/calculations/`, `src/reports/`, `src/mail/`, `src/prisma/`
  - `src/comman/calc/`: `FormulaRegistry` (`formulas.ts`) and 9 domain formula files in `domains/` (note folder spelling `comman`)
  - `prisma/schema.prisma`, `prisma/migrations/`, `prisma/seed.ts`
- `client/` — React 19 + Vite 8 + Tailwind v4 SPA (`src/main.tsx`, `src/App.tsx`):
  - `src/store/api/apiSlice.ts` (RTK Query), `src/store/slices/authSlice.ts` (in-memory JWT state)
  - `src/config/`, `src/pages/`, `src/components/`, `src/hooks/`, `src/types/`
- `docs/` — Architecture, domain, API, deployment, ADRs (`docs/decisions/`), status, contributing

## Conventions

- **Naming:** `camelCase` for variables, functions, and non-component files; `PascalCase` for React components, DTO classes, types, and NestJS modules/services/controllers. Minimal comments, no emojis.
- **API & Routing:** Define new endpoints in `shared/routes.config.ts` and use `apiRoutes` in NestJS `@Controller` / method decorators and `API_ENDPOINTS` (`client/src/config/routesConfig.ts`) in RTK Query.
- **Validation:** Backend uses global `ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true })` in `server/src/main.ts`; declare every accepted body field in a `class-validator` DTO. Frontend generates Zod validation dynamically in `client/src/types/analysisSchema.ts` from `shared/analysisFields.ts` and uses uncontrolled `react-hook-form` (`register`) for the large daily log form.
- **State:** Use RTK Query (`apiSlice.ts`) with `tagTypes: ['Logs', 'Organizations', 'Units']` for all server data; `authSlice` stores `{ token, user, isAuthenticated }` in Redux memory only.
- **AuthZ:** Protect NestJS routes with `@UseGuards(AuthGuard, RolesGuard)` + `@Roles(...)` and verify `orgId` / `unitId` ownership in controllers/services.

## Rules (Never Touch / Do Not Do)

- **Never modify** applied files in `server/prisma/migrations/` — create a new migration for schema changes (`npx prisma migrate dev`).
- **Never edit** generated Prisma output (`server/generated/`, `server/src/generated*`, `node_modules/@prisma/client`).
- **Never commit or print secrets** from `server/.env`, `client/.env`, or `DevOps.txt`.
- **Never move proprietary formulas** (`server/src/comman/calc/`) to the client; client calculations (`useDailyLogCalculations.ts`) are preview-only UI helpers.
- **Do not alter column structure** of `server/templates/daily_report_template.xlsx` without updating `shared/excelMapping.ts` and `server/src/reports/reports.utils.ts`.

## Detailed Docs

- [docs/architecture.md](./docs/architecture.md) | [docs/domain.md](./docs/domain.md) | [docs/api.md](./docs/api.md)
- [docs/deployment.md](./docs/deployment.md) | [docs/decisions/](./docs/decisions/) | [docs/status.md](./docs/status.md) | [docs/contributing.md](./docs/contributing.md)

## Keeping It Current

After any significant change, update docs/status.md, and add an ADR if an architectural decision was made.
