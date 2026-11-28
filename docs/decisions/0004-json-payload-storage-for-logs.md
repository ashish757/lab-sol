# ADR 0004: JSON Columns for Daily Log Inputs and Calculated Metrics

## Context

Each daily log captures ~230 heterogeneous operational/laboratory fields across 16 groups (`shared/analysisFields.ts`), and the server calculation engine produces ~242 `TimeMetric` objects (`onDate`, `toMonth`, `toDate`) per day (`DailyCalculation`).

## Decision

Store `DailyLog.payload` (`metrics`) and `DailyCalculation.calculatedMetrics` (`calculated_metrics`) as PostgreSQL `Json` columns in `server/prisma/schema.prisma`, keyed by field/formula IDs, rather than normalizing all ~230+ metrics into individual relational columns.

> **Rationale status:** Unconfirmed (`TODO: confirm with owner` why JSON columns were chosen over wide tables or EAV).

## Alternatives Considered

- Wide PostgreSQL table with 230+ typed columns per log/calculation.
- Entity-Attribute-Value (EAV) relational rows per field per day.

## Consequences

- **Positive:** Adding or modifying fields in `shared/analysisFields.ts` or formulas in `FormulaRegistry` does not require database schema migrations, and partial payloads (e.g., `SHUTDOWN` `{}`) are stored cleanly.
- **Negative / Constraints:** Lack of database-level column constraints/indexes on individual metrics; consumers must defensively parse JSON (some code handles both stringified and object JSON) and handle missing or renamed keys in historical logs.
