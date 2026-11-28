# Deployment Guide

## Environments

| Environment | Frontend | Backend | Database |
| --- | --- | --- | --- |
| **Local Development** | Vite dev server (`http://localhost:5173`) | NestJS watch server (`http://localhost:3000`) | Local or remote PostgreSQL (`server/.env` `DATABASE_URL`) |
| **Staging** | TODO: confirm with owner | TODO: confirm with owner | TODO: confirm with owner |
| **Production** | Vercel SPA (`client/vercel.json` rewrites all routes to `/index.html`); TODO: confirm with owner on exact domain | Azure Container Apps (`labsol-api` in resource group `labsol-rg`, port `3000`) pulling from GHCR | Azure Database for PostgreSQL Flexible Server (`labsol-db-server`) |

---

## Backend Deployment (Docker + GHCR + Azure Container Apps)

### Container Build (`server/Dockerfile`)

The multi-stage `server/Dockerfile` **must be built with the repository root (`.`) as the Docker build context** so it can copy `shared/` alongside `server/`:

- **Stage 1 (`builder`, `node:20-alpine`):**
  1. Copies `shared/` to `/app/shared`.
  2. Copies `server/package*.json` and `server/prisma/` to `/app/server`.
  3. Runs `npm ci` and `npx prisma generate`.
  4. Copies `server/` and runs `npm run build` (`nest build`).
- **Stage 2 (`production`, `node:20-alpine`):**
  1. Installs production dependencies (`npm ci --only=production`) and runs `npx prisma generate`.
  2. Copies compiled `dist/` from `builder`.
  3. Switches to non-root user `node`, exposes `3000`, and runs:
     `npx prisma migrate deploy && node dist/server/src/main.js`

### CI/CD Workflow (`.github/workflows/deploy-backend.yml`)

Triggered manually via `workflow_dispatch`:
1. Checks out the repository and logs into `ghcr.io` with `GITHUB_TOKEN`.
2. Builds `./server/Dockerfile` with `context: .` and pushes `ghcr.io/<github.repository_owner>/labsol-api:latest`.
3. Logs into Azure (`secrets.AZURE_CREDENTIALS`) and runs:
   `az containerapp update --name labsol-api --resource-group labsol-rg --image ghcr.io/<owner>/labsol-api:latest`

*(Note: `DevOps.txt` at the repo root documents manual `az containerapp` / `docker` commands and is gitignored.)*

---

## Frontend Deployment (Vercel)

- `client/vercel.json` configures SPA fallback rewrites (`/(.*) -> /index.html`).
- Build command: `npm run build` (`tsc -b && vite build`), outputting to `client/dist/`.
- `VITE_ENV` and `VITE_API_URL` are baked into the client bundle at Vite build time (`client/src/store/api/apiSlice.ts`, `client/src/utils/urlHelpers.ts`).
- `TODO: confirm with owner`: Exact Vercel project settings, root directory (`client`), and production domain.

---

## Environment Variables

Never commit real secrets. Only variable names and example formats are listed here.

### Backend (`server/`)

| Variable | Required | Purpose | Example Format |
| --- | --- | --- | --- |
| `DATABASE_URL` | Yes | PostgreSQL connection string for Prisma | `postgresql://user:pass@host:5432/dbname?sslmode=require` |
| `ENV` | Yes (prod) | Enables production CORS origin and production invite link URL when `"production"` | `development` or `production` |
| `NODE_ENV` | Recommended | Disables `pino-pretty` transport when `"production"` | `production` |
| `FRONTEND_URL` | Yes (when `ENV=production`) | Allowed CORS origin and base URL in invite emails | `https://app.example.com` |
| `JWT_SECRET` | **Critical in prod** | Secret used to sign/verify JWTs (`AuthModule`, `AuthGuard`). Falls back to `'secret'` if unset! | `<64-char random hex string>` |
| `RESEND_API_KEY` | Yes (for emails) | Resend API key used by `MailService`. Falls back to `'re_mock_key'` if unset. | `re_xxxxxxxxxxxxx` |
| `MAIL_FROM` | Recommended | Sender address for Resend emails. Falls back to `'onboarding@resend.dev'` if unset. | `noreply@yourdomain.com` |
| `PORT` | Optional | HTTP listening port (defaults to `3000`) | `3000` |

### Frontend (`client/`)

| Variable | Required | Purpose | Example Format |
| --- | --- | --- | --- |
| `VITE_ENV` | Yes (prod) | Switches API base URL from `http://localhost:3000` to `VITE_API_URL` when `"production"` | `development` or `production` |
| `VITE_API_URL` | Yes (when `VITE_ENV=production`) | Backend API base URL | `https://api.example.com` |

---

## Rollback Procedure

- **Backend (Azure Container Apps):**
  - Currently `.github/workflows/deploy-backend.yml` overwrites the `:latest` tag on every build, so re-pulling `:latest` cannot revert to a previous image.
  - Roll back using Azure Container Apps revisions (activate the previous healthy revision via Azure Portal or `az containerapp revision`), or re-build/re-tag a specific git commit SHA in GHCR. `TODO: confirm with owner` on preferred revision/tagging strategy.
- **Frontend (Vercel):**
  - Promote a previous deployment in the Vercel dashboard. `TODO: confirm with owner`.
- **Database (Prisma Migrations):**
  - Prisma does not auto-generate down migrations. Forward-fix migrations or restore from Azure PostgreSQL automated backups before redeploying an older app revision. `TODO: confirm with owner` on backup/restore runbook.
