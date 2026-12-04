# Project Documentation Index

This directory is the canonical documentation for the codebase (MillOps / LabSol; `TODO: confirm with owner`).

## Core Documentation

- [Architecture](./architecture.md) — System overview, key data flows, database schema, folder structure, and Mermaid diagram
- [Domain](./domain.md) — Sugar manufacturing terms, user roles, session locking, and daily log business rules
- [API Reference](./api.md) — Endpoints, DTOs, auth/role guards, and response shapes
- [Deployment](./deployment.md) — Docker, GHCR, Azure Container Apps, Vercel, environment variables, and rollback
- [Decisions (ADRs)](./decisions/) — Architecture Decision Records (`0001-*.md` … `0007-*.md`)
- [Status](./status.md) — Implemented features, roadmap, known bugs, and tech debt
- [Contributing](./contributing.md) — Commits, how to add routes/fields/formulas/migrations, and running checks

## Supplemental Notes

- [Client](./client.md) | [Server](./server.md) | [Client-Server Integration](./client-server-integration.md)
- [Security](./security.md) | [Code Style](./code-style.md) | [Observability & Monitoring Plan](./observability-and-monitoring.md)
- [Known Bugs & Limitations](./known-bugs-or-limitations.md) *(superseded by [status.md](./status.md))*
- [Future Development](./future-development.md) *(superseded by [status.md](./status.md))*
