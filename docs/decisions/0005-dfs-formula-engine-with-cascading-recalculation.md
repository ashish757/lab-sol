# ADR 0005: Server-Side DFS Formula Engine with Cascading Recalculation

## Context

Sugar mill reporting requires derived metrics (e.g., `Recovery`, `PolinSugar`, purities, averages) that depend on intermediate formulas and cumulative season (`toDate`) and monthly (`toMonth`) totals. Editing a historical unlocked day changes all subsequent days' cumulative aggregations.

## Decision

Implement `CalculationsService` (`server/src/calculations/calculations.service.ts`) backed by `FormulaRegistry` (`server/src/comman/calc/formulas.ts`):
- Each formula is classified as `ADDITIVE` or `DERIVED`.
- `evaluateFormulas` uses an ES6 `Proxy` with recursive depth-first evaluation (`dfsEvaluate`), memoization cache, and cycle detection (`BadRequestException`).
- `processCalculations` runs three passes: (1) `onDate` evaluation, (2) `ADDITIVE` accumulation against yesterday's `DailyCalculation` snapshot (`toMonth` resets on UTC day 1), and (3) `DERIVED` re-evaluation using `toMonthSums` / `toDateSums` overrides.
- `DailyLogsService.upsertLog` synchronously cascades `processCalculations` across all subsequent logs (`createdAt > requestedDate`) in the same `SessionData`.

> **Rationale status:** Unconfirmed (`TODO: confirm with owner` — `docs/server.md` notes keeping proprietary "Secret Math" on the server, though exact design tradeoffs vs. SQL/queue workers are unconfirmed).

## Alternatives Considered

- Client-side calculation of all report metrics.
- Background job queue (e.g., BullMQ) for cascading historical recalculations.
- Database SQL views or Excel-only formula evaluation.

## Consequences

- **Positive:** Proprietary formulas stay server-side; `DERIVED` metrics (`toMonth`/`toDate` purities, recovery %) are computed over cumulative sums rather than averaged ratios; historical edits keep downstream days consistent.
- **Negative / Constraints:** Cascading recalculation runs synchronously inside the `upsertLog` HTTP request, which grows linearly with remaining days in the season. Errors inside individual formula functions are caught and coerced to `null` (and `0` in `Number(...) || 0`), which can mask broken formula key references.
