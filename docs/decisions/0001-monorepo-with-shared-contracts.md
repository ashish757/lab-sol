# ADR 0001: Monorepo with Shared Contracts Directory

## Context

Both the frontend (`client/`) and backend (`server/`) need synchronized definitions for API endpoint strings, frontend route paths, ~230 daily analysis field configurations, and Excel template row mappings.

## Decision

Keep `client/`, `server/`, and `shared/` in a single repository:
- `shared/routes.config.ts` exports `apiRoutes`, `clientRoutes`, and `getClientApiPath`.
- `shared/analysisFields.ts` exports `analysisConfig` and field helpers (`getAllFields`, `getAllSectionIds`).
- `shared/excelMapping.ts` exports `EXCEL_ROW_SINGLE_VALUES` and `EXCEL_ROW_BRIX_POL`.
- `server/tsconfig.json` maps `@shared/*` to `../shared/*`; `client/vite.config.ts` sets `server.fs.allow: ['..']` so Vite can import from `../shared/*`; `server/Dockerfile` builds from repo root (`.`) to copy `shared/` into the container.

> **Rationale status:** Unconfirmed (`TODO: confirm with owner` why a plain `shared/` folder in a monorepo was chosen over alternatives).

## Alternatives Considered

- Separate client and server repositories with duplicated types/routes or published npm packages.
- OpenAPI/Swagger code generation from NestJS controllers.

## Consequences

- **Positive:** Route renames and field additions propagate immediately at TypeScript compile time without a separate package release step.
- **Negative / Constraints:** Docker builds and tooling must include the repository root context (`server/Dockerfile` cannot be built with `server/` alone as context). `client/` and `server/` still manage separate `package.json` and `node_modules/`.
