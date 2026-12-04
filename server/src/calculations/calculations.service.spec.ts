import { Test, TestingModule } from '@nestjs/testing';
import { LogDayType } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';
import { CalculationsService } from './calculations.service';
import { PrismaService } from '../prisma/prisma.service';
import { FormulaRegistry } from '../comman/calc/formulas';
import { analysisConfig, getAllFields } from '../../../shared/analysisFields';

describe('CalculationsService & FormulaRegistry', () => {
  let service: CalculationsService;
  let logsStore: Record<string, any>;
  let calculationsStore: Record<string, any>;

  const mockPrisma = {
    dailyLog: {
      findUnique: jest.fn(({ where }) => {
        const log = logsStore[where.id];
        if (!log) return Promise.resolve(null);
        return Promise.resolve({
          ...log,
          sessionData: log.sessionData ?? { crushingCapacity: '5000 TCD' },
        });
      }),
      findFirst: jest.fn(({ where }) => {
        const candidates = Object.values(logsStore)
          .filter(
            (l) =>
              l.unitId === where.unitId &&
              l.sessionDataId === where.sessionDataId &&
              l.createdAt < where.createdAt.lt &&
              (!('calculation' in where) || Boolean(calculationsStore[l.id])),
          )
          .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
        const match = candidates[0];
        if (!match) return Promise.resolve(null);
        return Promise.resolve({
          ...match,
          calculation: calculationsStore[match.id] ?? null,
        });
      }),
    },
    dailyCalculation: {
      upsert: jest.fn(({ where, create, update }) => {
        const existing = calculationsStore[where.dailyLogId];
        const record = existing
          ? { ...existing, ...update }
          : { id: `calc-${where.dailyLogId}`, ...create };
        calculationsStore[where.dailyLogId] = record;
        return Promise.resolve(record);
      }),
    },
  };

  beforeEach(async () => {
    logsStore = {};
    calculationsStore = {};
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CalculationsService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<CalculationsService>(CalculationsService);
  });

  describe('FormulaRegistry integrity & label separation', () => {
    it('defines a distinct human-readable label (not equal to id) for every formula', () => {
      for (const [id, def] of Object.entries(FormulaRegistry)) {
        expect(typeof def.label).toBe('string');
        expect(def.label.trim().length).toBeGreaterThan(0);
        expect(def.label).not.toBe(id);
      }
    });

    it('has no duplicate formula keys across domain files', () => {
      const domainDir = path.resolve(__dirname, '../comman/calc/domains');
      const files = fs.readdirSync(domainDir).filter((f) => f.endsWith('.ts'));
      const seen = new Map<string, string>();

      for (const file of files) {
        const src = fs.readFileSync(path.join(domainDir, file), 'utf8');
        for (const match of src.matchAll(/^\s{2}([a-zA-Z0-9_]+)\s*:\s*\{/gm)) {
          const key = match[1];
          expect(seen.has(key)).toBe(false);
          seen.set(key, file);
        }
      }
    });

    it('references only valid analysisFields IDs or FormulaRegistry keys', () => {
      const knownFields = new Set(
        getAllFields(analysisConfig).map((field) => field.id),
      );
      const knownFormulas = new Set(Object.keys(FormulaRegistry));
      const domainDir = path.resolve(__dirname, '../comman/calc/domains');
      const files = fs.readdirSync(domainDir).filter((f) => f.endsWith('.ts'));

      for (const file of files) {
        const src = fs.readFileSync(path.join(domainDir, file), 'utf8');
        for (const match of src.matchAll(/\bdata\.([a-zA-Z0-9_]+)/g)) {
          const ref = match[1];
          expect(knownFields.has(ref) || knownFormulas.has(ref)).toBe(true);
        }
      }
    });

    it('evaluates all formulas on empty payload without circular dependencies, NaN, or Infinity', () => {
      const result = service.evaluateFormulas({});
      for (const id of Object.keys(FormulaRegistry)) {
        expect(Number.isFinite(result[id])).toBe(true);
      }
    });
  });

  describe('onDate, toMonth, and toDate multi-day aggregation', () => {
    const basePayloadDay1 = {
      caneCrushed: 10000,
      imbibitionWaterRawData: 2500,
      imbibitionWaterSpecificGavity: 1,
      grossMixedJuiceRawData: 10000,
      mixedJuiceSpecificGravity: 1,
      dirtPercent: 1,
      filterCakeProduction: 400,
      filterCakePol: 2,
      bagassePol: 2,
      bagasseMoisture: 50,
      primaryJuiceBrix: 20,
      primaryJuicePol: 16,
      mixedJuiceBrix: 16,
      mixedJuicePol: 13.6,
      lastMillJuiceBrix: 4,
      lastMillJuicePol: 3,
      clearJuiceBrix: 16.5,
      clearJuicePol: 14,
      divertedSyrup: 100,
      divertedSyrupBrix: 60,
      divertedSyrupPol: 50,
      finalMolassesBrix: 90,
      finalMolassesPol: 27,
      molassesSentOut: 300,
      unknownLosses: 0.1,
      polPercentSugar: 99.8,
      l31: 800,
      scrapingSugar: 200,
      l31moisture: 0.04,
      steamGeneration: 500,
      steamFuelRatio: 200,
      dayUnavaliableHours: '00:00',
      stopNoCane: '02:00',
      stopProcessMech: '02:00',
    };

    const basePayloadDay2 = {
      ...basePayloadDay1,
      caneCrushed: 20000,
      primaryJuiceBrix: 22,
      primaryJuicePol: 18.7,
      molassesSentOut: 600,
      unknownLosses: 0.2,
      steamGeneration: 1000,
      steamFuelRatio: 230,
      l31: 1800,
      scrapingSugar: 200,
      l31moisture: 0.06,
      stopNoCane: '01:30',
      stopProcessMech: '00:30',
    };

    it('computes ADDITIVE totals, weighted DERIVED averages, and stoppage hours across days and months', async () => {
      // Day 1: 2026-03-30 (month start gap, first of season)
      logsStore['log-1'] = {
        id: 'log-1',
        unitId: 'unit-1',
        sessionDataId: 'sess-1',
        dayType: LogDayType.NORMAL,
        createdAt: new Date('2026-03-30T00:00:00.000Z'),
        payload: basePayloadDay1,
      };
      const calc1 = await service.processCalculations('log-1', basePayloadDay1);
      const m1 = calc1!.calculatedMetrics as Record<string, any>;

      expect(m1.caneCrushed).toEqual({ onDate: 10000, toMonth: 10000, toDate: 10000 });
      expect(m1.totalSugarBagged).toEqual({ onDate: 1000, toMonth: 1000, toDate: 1000 });
      expect(m1.totalHoursLost).toEqual({ onDate: 4, toMonth: 4, toDate: 4 });
      expect(m1.hoursWorked).toEqual({ onDate: 20, toMonth: 20, toDate: 20 });
      expect(m1.primaryJuicePty.onDate).toBe(80);
      expect(m1.BaggingRecovery.onDate).toBe(10);
      expect(m1.RecoveryCalc.onDate).toBeCloseTo(
        m1.PolinCaneCalc.onDate - m1.TotalLossesCalc.onDate,
        6,
      );

      // Day 2: 2026-03-31 (same month)
      logsStore['log-2'] = {
        id: 'log-2',
        unitId: 'unit-1',
        sessionDataId: 'sess-1',
        dayType: LogDayType.NORMAL,
        createdAt: new Date('2026-03-31T00:00:00.000Z'),
        payload: basePayloadDay2,
      };
      const calc2 = await service.processCalculations('log-2', basePayloadDay2);
      const m2 = calc2!.calculatedMetrics as Record<string, any>;

      expect(m2.caneCrushed).toEqual({ onDate: 20000, toMonth: 30000, toDate: 30000 });
      expect(m2.molassesSentOut).toEqual({ onDate: 600, toMonth: 900, toDate: 900 });
      expect(m2.totalHoursLost).toEqual({ onDate: 2, toMonth: 6, toDate: 6 });

      // Weighted primaryJuiceBrix = (20*10000 + 22*20000)/30000 = 21.33
      // Weighted primaryJuicePol  = (16*10000 + 18.7*20000)/30000 = 17.8
      // Purity = 17.8 * 100 / 21.33 = 83.45
      expect(m2.primaryJuicePty.onDate).toBe(85);
      expect(m2.primaryJuicePty.toMonth).toBe(83.45);
      expect(m2.primaryJuicePty.toDate).toBe(83.45);

      // Weighted steamFuelRatio_Avg = (200*500 + 230*1000)/1500 = 220 (NOT 430!)
      expect(m2.steamFuelRatio_Avg.toMonth).toBe(220);
      expect(m2.steamFuelRatio_Avg.toDate).toBe(220);

      // Weighted L31 moisture = (0.04*800 + 0.06*1800) / (800+1800) = 0.0538
      expect(m2.Lmoisture_Avg.toMonth).toBe(0.0538);

      // CrushRateExclStoppages (toMonth): 30000 * 24 / (20 + 22) = 17142.86
      expect(m2.CrushRateExclStoppages.toMonth).toBe(17142.86);

      // UnknownLossesCalc is ADDITIVE so RecoveryCalc matches PolinCaneCalc - TotalLossesCalc
      expect(m2.RecoveryCalc.toMonth).toBeCloseTo(
        m2.PolinCaneCalc.toMonth - m2.TotalLossesCalc.toMonth,
        6,
      );

      // Day 3: 2026-04-02 (skipped Apr 1 — new month must still reset toMonth!)
      logsStore['log-3'] = {
        id: 'log-3',
        unitId: 'unit-1',
        sessionDataId: 'sess-1',
        dayType: LogDayType.NORMAL,
        createdAt: new Date('2026-04-02T00:00:00.000Z'),
        payload: basePayloadDay1,
      };
      const calc3 = await service.processCalculations('log-3', basePayloadDay1);
      const m3 = calc3!.calculatedMetrics as Record<string, any>;

      expect(m3.caneCrushed).toEqual({ onDate: 10000, toMonth: 10000, toDate: 40000 });
      expect(m3.primaryJuicePty.toMonth).toBe(80);
      expect(m3.primaryJuicePty.toDate).toBe(82.62);
    });

    it('preserves toMonth and toDate across MISSED_SHUTDOWN days even without prior calculation', async () => {
      logsStore['log-1'] = {
        id: 'log-1',
        unitId: 'unit-1',
        sessionDataId: 'sess-1',
        dayType: LogDayType.NORMAL,
        createdAt: new Date('2026-03-10T00:00:00.000Z'),
        payload: basePayloadDay1,
      };
      await service.processCalculations('log-1', basePayloadDay1);

      // Simulate legacy MISSED_SHUTDOWN without a DailyCalculation row
      logsStore['log-2'] = {
        id: 'log-2',
        unitId: 'unit-1',
        sessionDataId: 'sess-1',
        dayType: LogDayType.MISSED_SHUTDOWN,
        createdAt: new Date('2026-03-11T00:00:00.000Z'),
        payload: {},
      };

      logsStore['log-3'] = {
        id: 'log-3',
        unitId: 'unit-1',
        sessionDataId: 'sess-1',
        dayType: LogDayType.NORMAL,
        createdAt: new Date('2026-03-12T00:00:00.000Z'),
        payload: basePayloadDay2,
      };
      const calc3 = await service.processCalculations('log-3', basePayloadDay2);
      const m3 = calc3!.calculatedMetrics as Record<string, any>;

      expect(m3.caneCrushed).toEqual({ onDate: 20000, toMonth: 30000, toDate: 30000 });
    });
  });
});
