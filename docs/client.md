# Client Documentation

For system-wide context, see [architecture.md](./architecture.md).

## Tech Stack

- **Framework:** React 19 + TypeScript
- **Build Tool:** Vite 8 (`client/vite.config.ts`, with `server.fs.allow: ['..']` to import from `../shared`)
- **Styling:** Tailwind CSS v4 (`@tailwindcss/vite`)
- **State & Data Fetching:** Redux Toolkit (`client/src/store/slices/authSlice.ts`) & RTK Query (`client/src/store/api/apiSlice.ts`)
- **Form Handling & Validation:** React Hook Form (`register`, `useWatch`) + Zod (`@hookform/resolvers/zod`)
- **Routing:** React Router DOM v7 (`client/src/App.tsx`, `client/src/config/routeConfiguration.ts`)

## Core Architecture

### State Management (RTK Query + Redux)
- `apiSlice.ts` centralizes all API endpoints, injects `Authorization: Bearer <token>` from `state.auth.token` via `prepareHeaders`, and invalidates cache tags (`Logs`, `Organizations`, `Units`) on mutations.
- `authSlice.ts` keeps `{ token, user, isAuthenticated }` in Redux memory only (tokens are not persisted in `localStorage`).

### Daily Log Form & Validation
- `shared/analysisFields.ts` defines 230 fields across 16 groups (`analysisConfig`).
- `NewLogPage.tsx` uses uncontrolled `react-hook-form` inputs to avoid per-keystroke re-renders across the large form.
- `client/src/types/analysisSchema.ts` dynamically generates the Zod schema from `analysisConfig`.
- `client/src/hooks/useDailyLogCalculations.ts` uses `useWatch` on specific dependency fields to compute live preview values in the UI.

### Routing & Guards
- Public routes: `/` (`LandingPage` when unauthenticated, role-dashboard redirect when authenticated), `/login`, `/account/setup`, `/account/staff-setup`, `/account/setup/user`, `/unauthorized`.
- Protected routes are declared in `client/src/config/routeConfiguration.ts` and wrapped with `ProtectedRoute.tsx` inside `AppLayout.tsx` (`/admin/dash/*`, `/org/dash/*`, `/staff/dash`, `/unit/*`, `/settings`, `/profile`).
