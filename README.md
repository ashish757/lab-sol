# MillOps / LabSol (Sugar Mill Operations & Analysis Platform)

> **Note:** The landing page (`client/src/pages/LandingPage.tsx`) brands the product as **MillOps**, while container/infrastructure config (`server/Dockerfile`, `.github/workflows/deploy-backend.yml`) uses **LabSol** (`labsol-api`). TODO: confirm with owner on official product name and current stage.

A full-stack web application for sugar manufacturing organizations to manage multi-unit factory operations, record daily laboratory and production logs (~230 fields), run server-side sugar-recovery and efficiency calculations (`onDate`, `toMonth`, `toDate`), and export Excel reports.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** (`client/`) | React 19, TypeScript, Vite 8, Tailwind CSS v4, Redux Toolkit + RTK Query, React Router v7, React Hook Form + Zod, Lucide React |
| **Backend** (`server/`) | NestJS 11, TypeScript, Prisma 6, PostgreSQL, `class-validator` / `class-transformer`, `@nestjs/jwt`, `bcrypt`, ExcelJS, Resend, `nestjs-pino` |
| **Shared** (`shared/`) | TypeScript route contracts (`routes.config.ts`), analysis field schema (`analysisFields.ts`), Excel row mappings (`excelMapping.ts`) |
| **Infrastructure** | Docker (multi-stage), GitHub Container Registry (GHCR), Azure Container Apps, Azure Database for PostgreSQL, Vercel (frontend SPA rewrites) |

---

## Prerequisites

- **Node.js** 20+ (matches `server/Dockerfile` `node:20-alpine`) and **npm**
- **PostgreSQL** instance (local or managed)

---

## Local Setup

### 1. Clone and install dependencies

```bash
git clone <repository-url>
cd project

# Install backend dependencies
cd server && npm install

# Install frontend dependencies
cd ../client && npm install
```

### 2. Configure environment variables

Create `server/.env` and `client/.env` (never commit real secrets).

**`server/.env`:**

```env
DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/millops?schema=public"
RESEND_API_KEY="re_xxxxxxxxxxxxxxxxx"
ENV="development"
FRONTEND_URL="http://localhost:5173"
JWT_SECRET="replace_with_a_long_random_secret"
MAIL_FROM="onboarding@resend.dev"
PORT=3000
```

**`client/.env`:**

```env
VITE_ENV="development"
VITE_API_URL="http://localhost:3000"
```

### 3. Initialize the database

From `server/`:

```bash
# Generate Prisma Client
npx prisma generate

# Apply existing migrations
npx prisma migrate deploy

# Optional: seed sample organizations, units, and test users (password: "pass")
# WARNING: prisma/seed.ts TRUNCATES all public tables (except _prisma_migrations)!
npx prisma db seed
```

### 4. Run locally

Open two terminals:

```bash
# Terminal 1 — Backend (http://localhost:3000)
cd server
npm run start:dev

# Terminal 2 — Frontend (http://localhost:5173)
cd client
npm run dev
```

Verify the backend health endpoint:

```bash
curl http://localhost:3000/health
# Expected: Server is running!
```

### 5. Run tests and linters

```bash
# Backend unit tests
cd server && npm test

# Backend lint & format
cd server && npm run lint

# Frontend lint & typecheck + build
cd client && npm run lint && npm run build
```

---

## Main Scripts

### Server (`server/package.json`)

| Command | Purpose |
| --- | --- |
| `npm run start:dev` | Start NestJS in watch mode |
| `npm run build` | Build NestJS (`nest build`) to `server/dist/` |
| `npm run start:prod` | Run compiled production build (`node dist/server/src/main`) |
| `npm run test` | Run Jest unit tests (`*.spec.ts` under `server/src`) |
| `npm run test:cov` | Run Jest with coverage |
| `npm run lint` | Run ESLint with `--fix` |
| `npm run format` | Format TypeScript files with Prettier |
| `npx prisma migrate deploy` | Apply Prisma migrations |
| `npx prisma db seed` | Reset and seed dev data (`prisma/seed.ts`) |

### Client (`client/package.json`)

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start Vite dev server (default port `5173`) |
| `npm run build` | Type-check (`tsc -b`) and build production bundle (`vite build`) |
| `npm run lint` | Run ESLint across `client/` |
| `npm run preview` | Preview production Vite build |

---

## Documentation Index

- [AGENTS.md](./AGENTS.md) — Concise AI agent entry point and repo rules
- [Architecture](./docs/architecture.md) — System overview, data flows, database schema, Mermaid diagram
- [Domain](./docs/domain.md) — Sugar mill business terms, roles, and operational rules
- [API Reference](./docs/api.md) — HTTP endpoints, DTOs, auth/role guards, response shapes
- [Deployment](./docs/deployment.md) — Docker, GHCR, Azure Container Apps, Vercel, env vars, rollback
- [Architecture Decisions](./docs/decisions/) — ADRs (`0001-*.md` …)
- [Status](./docs/status.md) — Implemented features, roadmap, known bugs, and tech debt
- [Contributing](./docs/contributing.md) — Workflow, how to add fields/formulas/routes, testing
