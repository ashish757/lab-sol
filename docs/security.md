# Security & Authentication

See also [architecture.md](./architecture.md), [api.md](./api.md), and [status.md](./status.md) for current gaps.

## Role Hierarchy (`enum Role` in `server/prisma/schema.prisma`)

- `SUPER_ADMIN`: Cross-organization management and org invitations.
- `ORG_ADMIN`: Organization-scoped management (units, staff/operator invites, user updates, log unlocks).
- `ORG_STAFF`: Organization-scoped read-only access to org dashboard and logs.
- `UNIT_OPERATOR`: Unit-scoped access for session settings, daily log submission/locking, and reports.

## Backend Enforcement

- `AuthGuard` (`server/src/auth/guards/auth.guard.ts`) validates `Authorization: Bearer <jwt>` using `process.env.JWT_SECRET || 'secret'`.
- `RolesGuard` (`server/src/auth/guards/roles.guard.ts`) checks `@Roles(...)` decorator metadata.
- Tenant (`orgId`/`unitId`) ownership checks are enforced in services/controllers where implemented (see [status.md](./status.md) for endpoints missing `RolesGuard` or ownership checks).

## Frontend Enforcement

- `client/src/config/routeConfiguration.ts` maps protected routes to `allowedRoles`, enforced by `ProtectedRoute.tsx` (redirects to `/login` or `/unauthorized`).
- `RoleGuard.tsx` conditionally renders UI controls by role.

## Invite-Only Onboarding

1. Admin triggers `POST /api/organizations/invite` or `POST /api/users/invite`.
2. `MagicLinkService` stores a bcrypt-hashed `InviteToken` with a 24-hour expiry and emails a link (`/account/setup?token=...` or `/account/staff-setup?token=...`) via Resend.
3. Public setup pages (`SetupAccount.tsx`, `StaffSetupAccount.tsx`, `UserSetupPage.tsx`) call `GET /api/auth/invite-preview` and submit the activation payload to consume the token and create the `ACTIVE` user.
