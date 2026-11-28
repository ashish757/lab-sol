# ADR 0007: Containerized Azure Backend and Vercel SPA Deployment

## Context

The NestJS + Prisma backend requires a persistent Node runtime and managed PostgreSQL database, while the Vite React frontend is a static SPA with client-side routing.

## Decision

- Package the backend via a multi-stage `server/Dockerfile` (`node:20-alpine`), publish container images to **GitHub Container Registry (GHCR)** via `.github/workflows/deploy-backend.yml`, and run on **Azure Container Apps** (`labsol-api`) connected to **Azure Database for PostgreSQL** (`labsol-db-server`).
- Configure the frontend for **Vercel** SPA deployment using `client/vercel.json` (`/(.*) -> /index.html`).

> **Rationale status:** Unconfirmed (`TODO: confirm with owner` on hosting provider selection and scaling settings).

## Alternatives Considered

- Deploying both frontend and backend on a single VM, Render/Railway, or Azure Static Web Apps.

## Consequences

- **Positive:** Independent scaling/deployment of static SPA assets and containerized API; container startup runs `npx prisma migrate deploy` automatically before booting Node.
- **Negative / Constraints:** Pushing to `:latest` in CI overwrites the prior image tag; running `migrate deploy` on container startup couples app boot with DB reachability.
