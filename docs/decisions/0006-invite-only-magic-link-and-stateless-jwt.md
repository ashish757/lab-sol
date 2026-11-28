# ADR 0006: Invite-Only Magic Link Onboarding and Stateless JWT Auth

## Context

The platform is multi-tenant and closed-loop: organizations and factory staff should only join when provisioned by a `SUPER_ADMIN` or `ORG_ADMIN`.

## Decision

- **No open self-signup:** Onboarding uses `InviteToken` records (`server/src/auth/magicLink.service.ts`). Tokens are formatted `{tokenId}.{rawRandomToken}`, with `rawRandomToken` hashed via `bcrypt`, a 24-hour TTL, and single-use `isUsed` tracking. Invitation emails are sent via **Resend** (`MailService`).
- **Stateless JWT:** `POST /api/auth/login` issues a JWT signed via `@nestjs/jwt` containing `{ sub, email, role, orgId, unitId }`. `AuthGuard` verifies the Bearer token on protected routes without server-side session storage or refresh tokens.

> **Rationale status:** Unconfirmed (`TODO: confirm with owner` why stateless JWT without refresh tokens was chosen initially).

## Alternatives Considered

- Open registration with admin approval.
- Stateful cookie sessions or JWT access + refresh token rotation (listed as future work in `todo.txt`).

## Consequences

- **Positive:** Simple stateless verification and strict admin-controlled tenant onboarding.
- **Negative / Constraints:** Tokens cannot be revoked before expiry; `JwtModule` has no `signOptions.expiresIn` configured in `AuthModule`; `AuthModule`/`AuthGuard` fall back to `'secret'` if `JWT_SECRET` is unset; and `authSlice` does not persist tokens across page reloads.
