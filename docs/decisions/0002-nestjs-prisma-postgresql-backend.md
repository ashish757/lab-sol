# ADR 0002: NestJS, Prisma 6, and PostgreSQL Backend

## Context

The backend needs to serve multi-tenant REST APIs, enforce role-based access control, validate DTO payloads, persist structured organization/unit/session/log data, run server-side calculations, send invite emails, and stream Excel workbooks.

## Decision

Use **NestJS 11** (`@nestjs/common`, `@nestjs/core`, `@nestjs/jwt`) with **Prisma 6** (`@prisma/client` `^6.18.0`) on **PostgreSQL**, using `class-validator`/`class-transformer` via a global `ValidationPipe` (`whitelist: true`, `forbidNonWhitelisted: true`, `transform: true`) and `nestjs-pino` for structured logging.

> **Rationale status:** Unconfirmed (`TODO: confirm with owner` why NestJS + Prisma + PostgreSQL were selected over alternatives).

## Alternatives Considered

- Express/Fastify without NestJS DI/module structure.
- TypeORM, Drizzle, or raw SQL instead of Prisma.

## Consequences

- **Positive:** Clear modular separation (`auth`, `organizations`, `units`, `users`, `sessions`, `dailyLogs`, `calculations`, `reports`, `mail`, `prisma`), strong DTO validation, and declarative schema migrations (`server/prisma/migrations/`).
- **Negative / Constraints:** Compilation of `../shared/*` alongside `server/src/*` causes NestJS to emit the entrypoint at `dist/server/src/main.js` (reflected in `server/package.json` `start:prod` and `server/Dockerfile`).
