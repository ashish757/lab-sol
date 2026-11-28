# Contributing Guide

## Branching, Commits & PRs

- **Default branch:** `main`
- **Commit style observed in `git log`:** Conventional Commits (`feat: ...`, `fix: ...`, `refactor: ...`, `chore: ...`).
- **Branching & PR process:** `TODO: confirm with owner` (solo developer workflow currently commits directly to `main`; no PR template or branch protection config exists in the repo).

---

## How to Add a Feature

### 1. Adding an API Endpoint
1. Add the route segment and client path helper in `shared/routes.config.ts` (`apiRoutes` and `getClientApiPath`).
2. Expose it in `client/src/config/routesConfig.ts` (`API_ENDPOINTS`).
3. Create or update a `class-validator` DTO in `server/src/<module>/dto/` (remember `ValidationPipe` strips/rejects unlisted properties).
4. Implement the controller method in `server/src/<module>/<module>.controller.ts` with `@UseGuards(AuthGuard, RolesGuard)` and `@Roles(...)`, and enforce `orgId`/`unitId` ownership checks in the controller or service.
5. Add the RTK Query endpoint and cache `providesTags` / `invalidatesTags` in `client/src/store/api/apiSlice.ts`.
6. Update `docs/api.md` and `docs/status.md`.

### 2. Adding a Daily Analysis Input Field
1. Add the field definition (`FieldConfig`) to the appropriate group in `shared/analysisFields.ts` (`analysisConfig`). `client/src/types/analysisSchema.ts` (Zod validation) and `client/src/pages/unitOperator/NewLogPage.tsx` (form rendering) consume it automatically.
2. If the field maps to `daily_report_template.xlsx`, update `shared/excelMapping.ts` (`EXCEL_ROW_SINGLE_VALUES` or `EXCEL_ROW_BRIX_POL`).
3. If it should appear in custom reports, check `client/src/config/customReportFields.ts`.

### 3. Adding a Server Calculation Formula
1. Add the formula (`type: 'ADDITIVE' | 'DERIVED'`, `label`, `calculate`) to the relevant domain file under `server/src/comman/calc/domains/` and ensure it is spread into `FormulaRegistry` in `server/src/comman/calc/formulas.ts`.
2. Ensure all referenced input keys match exact IDs in `shared/analysisFields.ts` (case-sensitive!) and avoid circular dependencies (`CalculationsService` throws `BadRequestException` on cycles).
3. Never duplicate proprietary calculation logic onto the client.

### 4. Changing the Database Schema
1. Edit `server/prisma/schema.prisma`.
2. From `server/`, generate and apply a new migration (**never edit existing applied files** in `server/prisma/migrations/`):
   ```bash
   npx prisma migrate dev --name <descriptive_migration_name>
   ```
3. Regenerate Prisma Client (`npx prisma generate`) if needed.

---

## Running Tests, Linting & Builds

```bash
# Backend unit tests & coverage
cd server && npm test
cd server && npm run test:cov

# Backend lint & format
cd server && npm run lint
cd server && npm run format

# Backend build
cd server && npm run build

# Frontend lint & typecheck + production build
cd client && npm run lint
cd client && npm run build
```

> **Note:** Check `docs/status.md` for currently broken spec/e2e configurations (`server/test 22-46-48-891/jest-e2e.json`, `units.*.spec.ts`).
