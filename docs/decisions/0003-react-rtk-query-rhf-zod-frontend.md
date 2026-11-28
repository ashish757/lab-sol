# ADR 0003: React 19, Vite, RTK Query, React Hook Form, and Zod Frontend

## Context

The frontend must render role-specific dashboards and a ~230-field daily laboratory/manufacturing entry form (`NewLogPage.tsx`), while synchronizing server state across logs, units, organizations, and sessions.

## Decision

Build the SPA with **React 19**, **Vite 8**, and **Tailwind CSS v4**, using:
- **Redux Toolkit + RTK Query** (`client/src/store/api/apiSlice.ts`) for all API calls, bearer token injection (`prepareHeaders`), and tag-based cache invalidation (`['Logs', 'Organizations', 'Units']`).
- **React Hook Form** (uncontrolled `register` inputs + `useWatch` in `useDailyLogCalculations.ts`) paired with a **Zod** schema dynamically generated from `shared/analysisFields.ts` (`client/src/types/analysisSchema.ts`).

> **Rationale status:** Unconfirmed (`TODO: confirm with owner` — `docs/client.md` notes avoiding per-keystroke re-renders on large forms and replacing legacy Axios/TanStack Query, though exact migration history is unconfirmed).

## Alternatives Considered

- Controlled React `useState` forms.
- Axios + TanStack Query (referenced as legacy in existing `docs/client.md`).

## Consequences

- **Positive:** Uncontrolled RHF inputs keep typing responsive on a 230-field form; dynamic Zod schema generation avoids duplicating validation definitions.
- **Negative / Constraints:** `authSlice` stores the JWT in Redux memory only (no `localStorage` persistence), so reloading the browser clears the authenticated session.
