import { Test, TestingModule } from '@nestjs/testing';
import * as ExcelJS from 'exceljs';
import { ReportsService } from './reports.service';
import { PrismaService } from '../prisma/prisma.service';
import { DailyLogsService } from '../dailyLogs/dailyLogs.service';
import { CalculationsService } from '../calculations/calculations.service';

describe('ReportsService', () => {
  let service: ReportsService;

  const mockPrisma = {
    dailyLog: {
      findUnique: jest.fn(),
    },
    dailyCalculation: {
      findUnique: jest.fn(),
    },
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ReportsService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: DailyLogsService, useValue: { upsertLog: jest.fn() } },
        { provide: CalculationsService, useValue: { evaluateFormulas: jest.fn() } },
      ],
    }).compile();

    service = module.get<ReportsService>(ReportsService);
  });

  it('keeps Metric ID and Metric Name strictly separate and excludes hidden helpers in multi-column Excel', async () => {
    const buffer = await service.generateMultiColumnReport({
      caneCrushed: { onDate: 1000, toMonth: 5000, toDate: 12000 },
      _primaryJuiceBrix_Product: { onDate: 20000, toMonth: 100000, toDate: 240000 },
      unknownUnregisteredKey: { onDate: 1, toMonth: 2, toDate: 3 },
    });

    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(buffer as any);
    const sheet = wb.getWorksheet('Calculations');
    expect(sheet).toBeDefined();

    const rows: Array<{ id: unknown; name: unknown; onDate: unknown; toMonth: unknown; toDate: unknown }> = [];
    sheet!.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return;
      rows.push({
        id: row.getCell(1).value,
        name: row.getCell(2).value,
        onDate: row.getCell(3).value,
        toMonth: row.getCell(4).value,
        toDate: row.getCell(5).value,
      });
    });

    expect(rows).toEqual([
      {
        id: 'caneCrushed',
        name: 'Cane Crushed',
        onDate: 1000,
        toMonth: 5000,
        toDate: 12000,
      },
    ]);
  });

  it('merges DailyCalculation TimeMetric values (onDate, toMonth, toDate) in generateDailyReportById', async () => {
    mockPrisma.dailyLog.findUnique.mockResolvedValue({
      id: 'log-1',
      createdAt: new Date('2026-03-15T00:00:00.000Z'),
      payload: { caneCrushed: 1000 },
      calculation: {
        calculatedMetrics: {
          caneCrushed: { onDate: 1000, toMonth: 5000, toDate: 12000 },
        },
      },
    });

    const buffer = await service.generateDailyReportById('log-1');
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(buffer as any);
    const rawSheet = wb.getWorksheet('rawData');
    expect(rawSheet).toBeDefined();

    // Row 14 is mapped to caneCrushed: D=onDate, E=toMonth, F=toDate
    const row14 = rawSheet!.getRow(14);
    expect(row14.getCell(4).value).toBe(1000);
    expect(row14.getCell(5).value).toBe(5000);
    expect(row14.getCell(6).value).toBe(12000);
  });
});
