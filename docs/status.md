# Project Status

**Last updated:** 2026-11-29

---

## Done

- **Multi-tenant Organization & Unit Management:** `SUPER_ADMIN` org invitations/cancellation, `ORG_ADMIN` unit CRUD, staff/operator invitations, invite cancellation, and user unit reassignment/status updates.
- **Invite-Only Onboarding & RBAC Auth:** `MagicLinkService` (24h bcrypt-hashed invite tokens), Resend email templates, preview/activation endpoints, `AuthGuard` + `RolesGuard`, and frontend `ProtectedRoute` / `RoleGuard`.
- **Session Configuration & Locking:** `SessionData` management (`POST /api/sessions/upsert`, `POST /api/sessions/lock/:id`), unit season date syncing, and `SessionSettingsPage.tsx`.
- **Daily Log Entry & Lifecycle:** ~230-field form (`shared/analysisFields.ts` + RHF + dynamic Zod schema), previous-day carry-over (`previousDayData`), sequential date enforcement, 48-hour auto-lock + `MISSED_SHUTDOWN` backfill, manual lock, and admin timed unlock (`unlockExpiresAt`).
- **Calculation Engine:** `CalculationsService` recursive `FormulaRegistry` evaluation (`ADDITIVE` / `DERIVED`, `onDate` / `toMonth` / `toDate`) with cascading recalculation across subsequent logs in a session.
- **Reporting & Exports:** Calculated multi-column Excel export (`POST /api/reports/:id/calculated-excel`), template Excel export (`GET /api/reports/daily-logs/download/:id`, `POST /api/reports/save-and-generate`), and client-side Custom Report TSV builder (`CustomReportPage.tsx`).
- **Landing & Dashboards:** Responsive `LandingPage.tsx` (MillOps branding) and role dashboards (`SuperAdminDash`, `OrgAdminDash`, `OrgStaffDash`, `UnitOperatorDash`).
- **Prisma 6 Migration Baseline:** Initial migration (`server/prisma/migrations/20260902031013_init`) and `@prisma/client` `^6.18.0` in place.

---

## In Progress / Planned (`todo.txt` & Unconfirmed Roadmap)

- Periodic JWT refresh tokens (`todo.txt`) — `TODO: confirm with owner`
- Maximum concurrent sessions allowed per user (`todo.txt`) — `TODO: confirm with owner`
- Forgot password & change email flows (`todo.txt`) — `TODO: confirm with owner`
- Multi-season transition workflow per unit (starting a new `SessionData` after `sessionOffDate`) — `TODO: confirm with owner`
- Offline/local-first queueing for factory units with unstable internet (noted in legacy docs) — `TODO: confirm with owner`

---

## Known Bugs & Technical Debt

Verified from the current codebase:

1. **Mark Shutdown fails validation (`NewLogPage.tsx` vs `UpsertDailyLogDto`):** `NewLogPage.tsx` sends `{ createdAt, payload: {}, dayType: 'SHUTDOWN' }` to `PUT /api/daily-logs/unit/:unitId/upsert`, but `UpsertDailyLogDto` (`server/src/dailyLogs/dto/dailyLog.dto.ts`) only declares `createdAt` and `payload`. Because `ValidationPipe({ whitelist: true, forbidNonWhitelisted: true })` is enabled globally in `server/src/main.ts`, requests containing `dayType` are rejected.
2. **JWT user property mismatch (`id` / `userId` / `name` vs `sub`):** `AuthService.login` signs JWTs with `{ sub, email, role, orgId, unitId }`. However:
   - `SessionsService` reads `user.userId` and `user.name` (both `undefined`, leaving `createdById`/`updatedById`/`*Name` null).
   - `DailyLogsService` reads `currentUser?.id` and `currentUser?.name` (both `undefined`).
   - `UsersController.updateUser` reads `req.user.id` (so self-modification check `targetUserId === requesterId` compares against `undefined`).
3. **Client formula bug (`client/src/hooks/useDailyLogCalculations.ts`):** `grossMixedJuice` multiplies `grossMixedJuiceRawData * imbibitionWater` instead of `grossMixedJuiceRawData * mixedJuiceSpecificGravity`.
4. **Server formula key mismatches & duplicates (`server/src/comman/calc/domains/`):**
   - `extraAdded.formulas.ts` references keys that do not exist in `shared/analysisFields.ts` or `FormulaRegistry` (e.g., `totalCaneCrushed` instead of `caneCrushed`, `PolPercentSugar` vs `polPercentSugar`, `DayAvailableHrs` vs `dayAvaliableHours`, `HoursWorked`, `PlantCrushingCapacity`, `ImbibitionPercentCane` vs `imbibitionPercentCane`, `NetMixedJuicePerCane` vs `NetMixedJuicePercentCane`, `RemaltingWhiteSugar` vs `remaltingWhiteSugar`, `ReproceScrapingSugar*` vs `reprocessScrapingSugar*`, `WaterVacuumFilter`, `WaterPanA_Ref`, `WaterPanB_C`).
   - `sugar.formulas.ts` uses `ScrapingSugar` and `RemaltingWhiteSugar` instead of `scrapingSugar` and `remaltingWhiteSugar`.
   - `sugarAnalysis.formulas.ts` uses `LsugarColourGs10` etc. instead of `l31sugarColourGs10` etc.
   - `utility.formulas.ts` and `extraAdded.formulas.ts` both define `steamFuelRatio` (the latter overwrites the former).
   - `stoppages.formulas.ts` uses `Number(data.stopNoCane)` even though `shared/analysisFields.ts` defines stoppage fields as `type: 'duration'` (`HH:MM` strings).
5. **Stale Excel & Custom Report field mappings:**
   - `shared/excelMapping.ts` uses legacy keys (`plantStartDate`, `imbibition`, `l31S`, `bagasseBrix`, etc.) that differ from `shared/analysisFields.ts`.
   - `client/src/config/customReportFields.ts` lists `totalCaneCrushed`, `primaryJuicePurity`, `mixedJuicePurity`, and `yieldEst`, which do not match `FormulaRegistry` keys.
6. **Authorization gaps:**
   - `SessionsController` uses `AuthGuard` without `RolesGuard` or `orgId` ownership checks.
   - `ReportsController` `downloadTemplate` has no auth guard; `downloadOne`, `saveAndGenerate`, and `downloadCalculatedExcel` lack `RolesGuard` and `orgId`/`unitId` ownership checks.
   - `UsersController.cancelInvite` has a `TODO` comment to verify `tokenId` belongs to `request.user.orgId`.
7. **Security / Auth hardening:**
   - `AuthModule` and `AuthGuard` fall back to hardcoded `'secret'` if `JWT_SECRET` is unset, and JWTs have no expiration (`expiresIn`).
   - `LoginPage.tsx` pre-fills seed credentials (`admin@example.com` / `pass`) in initial React state.
   - Redux `authSlice` does not persist tokens across page reloads.
8. **Timezone assumptions:** `DailyLogsService` and `NewLogPage.tsx` evaluate day-end and 48-hour auto-lock boundaries using `UTC` (`setUTCHours`, `toISOString().split('T')[0]`), which may not align with local mill timezones (e.g., IST).
9. **Broken tests & workspace clutter:**
   - `server/package.json` `test:e2e` references `./test/jest-e2e.json`, while the directory is named `server/test 22-46-48-891/`.
   - `UnitsController` and `UnitsService` specs lack mocked `PrismaService` providers.
   - Root/subfolders contain leftover duplicate/artifact files (`server/node_modules 14-58-19-518/`, `server/src/generated 14-52-58-427/`, `server/src/app.controller.spec.ts 22-46-52-291.ts`, `client/src/assets 22-05-51-577/`, `client/client.zip`, `server/error.log`, `server/clean-duplicates.js`, `server/rename-duplicates.js`).

---

## Next Steps

- Fix `UpsertDailyLogDto` (`dayType`), JWT `sub` vs `id`/`userId` mismatch, and `FormulaRegistry` / `excelMapping.ts` key alignment.
- Add `RolesGuard` and tenant ownership checks to `SessionsController`, `ReportsController`, and `UsersController.cancelInvite`.
- Configure `JWT_SECRET` (fail fast if missing in production) and JWT expiration / refresh tokens.
- Clean up duplicate timestamped folders/files and repair Jest unit + e2e test suites.
