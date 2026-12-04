import { Test, TestingModule } from '@nestjs/testing';
import { LogDayType, LogStatus } from '@prisma/client';
import { DailyLogsService } from './dailyLogs.service';
import { PrismaService } from '../prisma/prisma.service';
import { CalculationsService } from '../calculations/calculations.service';

describe('DailyLogsService', () => {
  let service: DailyLogsService;

  const mockCalculationsService = {
    processCalculations: jest.fn().mockResolvedValue({}),
  };

  const createdLogs: any[] = [];
  let existingLogs: any[] = [];

  const mockPrisma = {
    dailyLog: {
      findMany: jest.fn(({ where }) => {
        if (where?.status === LogStatus.UNLOCKED) {
          return Promise.resolve([]);
        }
        if (where?.createdAt?.gt) {
          return Promise.resolve(
            existingLogs.filter((l) => l.createdAt > where.createdAt.gt),
          );
        }
        return Promise.resolve(existingLogs);
      }),
      update: jest.fn(),
      create: jest.fn(({ data }) => {
        const record = { id: `missed-${createdLogs.length + 1}`, ...data };
        createdLogs.push(record);
        existingLogs.push(record);
        return Promise.resolve(record);
      }),
    },
  };

  beforeEach(async () => {
    createdLogs.length = 0;
    existingLogs = [];
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DailyLogsService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: CalculationsService, useValue: mockCalculationsService },
      ],
    }).compile();

    service = module.get<DailyLogsService>(DailyLogsService);
  });

  it('processes calculations for newly created MISSED_SHUTDOWN logs and cascades subsequent logs', async () => {
    const startDate = '2026-01-01';
    existingLogs = [
      {
        id: 'log-day3',
        unitId: 'unit-1',
        sessionDataId: 'sess-1',
        createdAt: new Date('2026-01-03T00:00:00.000Z'),
        status: LogStatus.LOCKED,
        dayType: LogDayType.NORMAL,
        payload: { caneCrushed: 5000 },
      },
    ];

    await service.autoLockAndFillMissedDays('unit-1', 'org-1', {
      id: 'sess-1',
      isLocked: true,
      sessionStartDate: startDate,
      sessionOffDate: '2026-01-03',
      dayStartTime: '00:00',
    });

    // Day 1 & Day 2 were missing before Day 3, so both are filled as MISSED_SHUTDOWN
    expect(createdLogs).toHaveLength(2);
    expect(createdLogs.map((l) => l.dayType)).toEqual([
      LogDayType.MISSED_SHUTDOWN,
      LogDayType.MISSED_SHUTDOWN,
    ]);

    // Both missed logs AND the subsequent Day 3 log must be processed in order
    expect(mockCalculationsService.processCalculations).toHaveBeenCalledWith(
      'missed-1',
      {},
    );
    expect(mockCalculationsService.processCalculations).toHaveBeenCalledWith(
      'missed-2',
      {},
    );
    expect(mockCalculationsService.processCalculations).toHaveBeenCalledWith(
      'log-day3',
      { caneCrushed: 5000 },
    );
  });
});
