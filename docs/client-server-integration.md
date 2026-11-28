# Client-Server Integration

## Shared Single Source of Truth (`shared/`)

Both `client/` and `server/` import directly from `shared/`:
- `shared/routes.config.ts`: Defines `apiRoutes`, `clientRoutes`, and `getClientApiPath` so controller paths (`server/src/**/*.controller.ts`) and RTK Query endpoints (`client/src/config/routesConfig.ts`, `client/src/store/api/apiSlice.ts`) stay synchronized. (Exception: `POST /api/calculations/evaluate` is defined directly on `CalculationsController`.)
- `shared/analysisFields.ts`: Defines `analysisConfig` (230 fields). The client generates Zod validation from it (`client/src/types/analysisSchema.ts`); the server validates request envelopes via `class-validator` DTOs and uses `analysisConfig` for field types/labels in `ReportsService`.
- `shared/excelMapping.ts`: Maps row numbers in `server/templates/daily_report_template.xlsx` (`rawData` sheet) to field IDs.

## RTK Query Synchronization (`client/src/store/api/apiSlice.ts`)

- **Base URL:** Uses `import.meta.env.VITE_API_URL` when `VITE_ENV == "production"`, otherwise `http://localhost:3000`.
- **Auth Header Injection:** `prepareHeaders` reads `state.auth.token` from Redux and sets `Authorization: Bearer <token>`.
- **Cache Invalidation:** Uses `tagTypes: ['Logs', 'Organizations', 'Units']` to automatically refetch affected queries after mutations.
- **Binary Downloads:** `saveAndGenerateReport` and `generateCalculatedReport` use custom `responseHandler`s to read `Blob` responses and extract filenames from `Content-Disposition`.
