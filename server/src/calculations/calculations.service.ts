import { Injectable, BadRequestException, Logger } from '@nestjs/common';
import { LogDayType, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { FormulaRegistry } from '../comman/calc/formulas';
import { TimeMetric } from '../comman/calc/types';

function sanitizeNumber(value: unknown): number {
  const num = Number(value);
  return Number.isFinite(num) ? num : 0;
}

function parseCapacityInQtls(rawCapacity: string | null | undefined): number {
  if (!rawCapacity) return 0;
  const numericMatch = rawCapacity.match(/[\d.]+/);
  if (!numericMatch) return 0;
  const parsed = Number(numericMatch[0]);
  if (!Number.isFinite(parsed) || parsed <= 0) return 0;
  if (/qtl/i.test(rawCapacity)) return parsed;
  // SessionSettingsPage specifies capacity in TCD (Tonnes Cane per Day); 1 Ton = 10 Qtls
  return parsed * 10;
}

@Injectable()
export class CalculationsService {
  private readonly logger = new Logger(CalculationsService.name);

  constructor(private prisma: PrismaService) {}

  /**
   * Evaluates ALL formulas in the registry recursively.
   * @param rawData The raw input payload for the day.
   * @param preCalculated Overrides for DFS (used to pass toMonth/toDate sums into derived calculations).
   */
  public evaluateFormulas(
    rawData: Record<string, any>,
    preCalculated: Record<string, any> = {},
  ): Record<string, any> {
    const cache: Record<string, any> = {};
    const visited = new Set<string>();

    const dfsEvaluate = (prop: string): any => {
      // 1. Check cache first
      if (Object.prototype.hasOwnProperty.call(cache, prop)) return cache[prop];

      // 2. Prevent Circular Dependencies
      if (visited.has(prop)) {
        this.logger.error(`Circular Dependency detected for formula: ${prop}`);
        throw new BadRequestException(
          `Circular Dependency detected for formula: ${prop}`,
        );
      }

      // 3. Use Pre-Calculated Overrides (CRITICAL for toMonth/toDate derived formulas)
      if (Object.prototype.hasOwnProperty.call(preCalculated, prop)) {
        cache[prop] = preCalculated[prop];
        return preCalculated[prop];
      }

      visited.add(prop);

      let result: any;
      if (FormulaRegistry[prop]) {
        const proxy = new Proxy(
          {},
          {
            get: (target, key: string | symbol) => {
              if (typeof key === 'symbol') return Reflect.get(target, key);
              if (
                ['hasOwnProperty', 'toString', 'valueOf', 'constructor'].includes(
                  key,
                )
              ) {
                return Reflect.get(target, key);
              }

              // Self-reference reads the raw input (or pre-calculated sum) directly
              if (key === prop) {
                return Object.prototype.hasOwnProperty.call(preCalculated, key)
                  ? preCalculated[key]
                  : rawData[key];
              }

              return dfsEvaluate(key);
            },
          },
        );

        try {
          result = sanitizeNumber(FormulaRegistry[prop].calculate(proxy));
        } catch (error: any) {
          if (
            error.name === 'BadRequestException' ||
            error.message?.includes('Circular')
          ) {
            throw error;
          }
          this.logger.warn(
            `Formula evaluation failed for ${prop}: ${error?.message ?? error}`,
          );
          result = 0;
        }
      } else {
        // Base case: raw input field
        result = rawData[prop];
      }

      visited.delete(prop);
      cache[prop] = result;
      return result;
    };

    const allFormulaIds = Object.keys(FormulaRegistry);
    for (const id of allFormulaIds) {
      dfsEvaluate(id);
    }

    return cache;
  }

  /**
   * Master execution pipeline: evaluates formulas and upserts the DailyCalculation record.
   */
  async processCalculations(dailyLogId: string, payload: Record<string, any>) {
    const currentLog = await this.prisma.dailyLog.findUnique({
      where: { id: dailyLogId },
      include: { sessionData: true },
    });

    if (!currentLog) {
      this.logger.warn(
        `DailyLog ${dailyLogId} not found, aborting calculations.`,
      );
      return null;
    }

    const effectivePayload: Record<string, any> = { ...payload };
    if (
      effectivePayload.PlantCrushingCapacity === undefined &&
      currentLog.dayType === LogDayType.NORMAL
    ) {
      const sessionCapacityQtls = parseCapacityInQtls(
        currentLog.sessionData?.crushingCapacity,
      );
      if (sessionCapacityQtls > 0) {
        effectivePayload.PlantCrushingCapacity = sessionCapacityQtls;
      }
    }

    // 1. Fetch most recent preceding log that has a calculation in the same session
    const yesterdayLog = await this.prisma.dailyLog.findFirst({
      where: {
        unitId: currentLog.unitId,
        sessionDataId: currentLog.sessionDataId,
        createdAt: { lt: currentLog.createdAt },
        calculation: { isNot: null },
      },
      orderBy: { createdAt: 'desc' },
      include: { calculation: true },
    });

    let yesterdayMetrics: Record<string, TimeMetric> = {};
    if (yesterdayLog?.calculation?.calculatedMetrics) {
      yesterdayMetrics =
        typeof yesterdayLog.calculation.calculatedMetrics === 'string'
          ? JSON.parse(yesterdayLog.calculation.calculatedMetrics)
          : yesterdayLog.calculation.calculatedMetrics;
    }

    // 2. Check Temporal Boundaries (month change compares against previous log's UTC year+month)
    const currentDate = new Date(currentLog.createdAt);
    const isFirstOfSeason = !yesterdayLog;
    const isNewMonth =
      !yesterdayLog ||
      (() => {
        const prevDate = new Date(yesterdayLog.createdAt);
        return (
          prevDate.getUTCFullYear() !== currentDate.getUTCFullYear() ||
          prevDate.getUTCMonth() !== currentDate.getUTCMonth()
        );
      })();

    // 3. Pass 1: Calculate onDate values using today's payload
    const onDateMetrics = this.evaluateFormulas(effectivePayload);

    const calculatedMetrics: Record<string, TimeMetric> = {};
    const toMonthSums: Record<string, number> = {};
    const toDateSums: Record<string, number> = {};

    const allFormulaIds = Object.keys(FormulaRegistry);

    // 4. Pass 2: Additive Aggregation
    for (const id of allFormulaIds) {
      const formulaDef = FormulaRegistry[id];
      const onDateVal = sanitizeNumber(onDateMetrics[id]);

      if (formulaDef.type === 'ADDITIVE') {
        const prevToMonth = sanitizeNumber(yesterdayMetrics[id]?.toMonth);
        const prevToDate = sanitizeNumber(yesterdayMetrics[id]?.toDate);

        const toMonth = isNewMonth ? onDateVal : onDateVal + prevToMonth;
        const toDate = isFirstOfSeason ? onDateVal : onDateVal + prevToDate;

        calculatedMetrics[id] = {
          onDate: onDateVal,
          toMonth,
          toDate,
        };

        toMonthSums[id] = toMonth;
        toDateSums[id] = toDate;
      }
    }

    // 5. Pass 3: Derived Aggregation using cumulative ADDITIVE sums
    const toMonthDerivedMetrics = this.evaluateFormulas(
      effectivePayload,
      toMonthSums,
    );
    const toDateDerivedMetrics = this.evaluateFormulas(
      effectivePayload,
      toDateSums,
    );

    for (const id of allFormulaIds) {
      const formulaDef = FormulaRegistry[id];

      if (formulaDef.type === 'DERIVED') {
        calculatedMetrics[id] = {
          onDate: sanitizeNumber(onDateMetrics[id]),
          toMonth: sanitizeNumber(toMonthDerivedMetrics[id]),
          toDate: sanitizeNumber(toDateDerivedMetrics[id]),
        };
      }
    }

    // 6. Upsert the DailyCalculation record
    const record = await this.prisma.dailyCalculation.upsert({
      where: { dailyLogId },
      update: {
        calculatedMetrics:
          calculatedMetrics as unknown as Prisma.InputJsonValue,
      },
      create: {
        dailyLogId,
        calculatedMetrics:
          calculatedMetrics as unknown as Prisma.InputJsonValue,
      },
    });

    this.logger.log(
      `Calculations processed successfully for log ${dailyLogId}`,
    );
    return record;
  }
}