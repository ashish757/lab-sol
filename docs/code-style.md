# Code Style & Guidelines

See [AGENTS.md](../AGENTS.md) and [contributing.md](./contributing.md) for active repo conventions and workflow rules.

## Naming Conventions

- Use `camelCase` for variables, functions, and non-component files.
- Use `PascalCase` for React components, DTO/service/controller classes, and TypeScript types/interfaces.
- Use descriptive, self-explanatory names (standard abbreviations like `req`, `res`, `dto` are acceptable).

## Comments

- Keep comments minimal and avoid emojis.
- Comment *why* a non-obvious workaround or invariant exists rather than restating *what* the code does.

## Modularity & Validation

- Keep controllers thin and business logic in NestJS services (`server/src/*/*.service.ts`).
- Keep client data-fetching in `client/src/store/api/apiSlice.ts` and shared contracts in `shared/`.
- Use `react-hook-form` (`register`) + Zod on the frontend and `class-validator` DTOs on the backend.
