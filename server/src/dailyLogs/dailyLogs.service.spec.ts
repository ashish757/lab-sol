import { Test, TestingModule } from '@nestjs/testing';
import { ForbiddenException } from '@nestjs/common';
import { LogDayType, LogStatus, Role } from '@prisma/client';
import { validate } from 'class-validator';
import { plainToInstance } from 'class-transformer';
import { DailyLogsService, INDEFINITE_UNLOCK_DATE } from './dailyLogs.service';
import { PrismaService } from '../prisma/prisma.service';
import { CalculationsService } from '../calculations/calculations.service';
import { UpsertDailyLogDto } from './dto/dailyLog.dto';
import { UnlockLogDto } from './dto/unlockLog.dto';

describe('DailyLogsService & DTOs', () => {
  let service: DailyLogsService;

  const mockCalculationsService = {
    processCalculations: jest.fn().mockResolvedValue({}),
  };

  let logsStore: any[];
  let unitsStore: Record<string, any>;
  let sessionsStore: any[];

  const mockPrisma = {
    unit: {
      findUnique: jest.fn(({ where }) => Promise.resolve(unitsStore[where.id] ?? null)),
    },
    sessionData: {
      findFirst: jest.fn(({ where }) => {
        const match = sessionsStore.find(
          (s) => s.unitId === where.unitId && s.isLocked === where.isLocked,
        );
        return Promise.resolve(match ?? null);
      }),
    },
    dailyLog: {
      findMany: jest.fn(({ where }) => {
        return Promise.resolve(
          logsStore.filter((l) => {
            if (where?.unitId && l.unitId !== where.unitId) return false;
            if (where?.sessionDataId && l.sessionDataId !== where.sessionDataId) return false;
            if (where?.status && l.status !== where.status) return false;
            if (where?.createdAt?.gt && !(l.createdAt > where.createdAt.gt)) return false;
            return true;
          }),
        );
      }),
      findUnique: jest.fn(({ where }) => {
        if (where.id) {
          return Promise.resolve(logsStore.find((l) => l.id === where.id) ?? null);
        }
        if (where.unitId_createdAt) {
          return Promise.resolve(
            logsStore.find(
              (l) =>
                l.unitId === where.unitId_createdAt.unitId &&
                l.createdAt.getTime() === where.unitId_createdAt.createdAt.getTime(),
            ) ?? null,
          );
        }
        return Promise.resolve(null);
      }),
      findFirst: jest.fn(({ where }) => {
        return Promise.resolve(
          logsStore.find((l) => {
            if (where.id && l.id !== where.id) return false;
            if (where.orgId && l.orgId !== where.orgId) return false;
            if (where.unitId && l.unitId !== where.unitId) return false;
            return true;
          }) ?? null,
        );
      }),
      create: jest.fn(({ data }) => {
        const record = { id: `log-${logsStore.length + 1}`, ...data };
        logsStore.push(record);
        return Promise.resolve(record);
      }),
      update: jest.fn(({ where, data }) => {
        const idx = logsStore.findIndex((l) => l.id === where.id);
        logsStore[idx] = { ...logsStore[idx], ...data };
        return Promise.resolve(logsStore[idx]);
      }),
      upsert: jest.fn(({ where, update, create }) => {
        const idx = logsStore.findIndex(
          (l) =>
            l.unitId === where.unitId_createdAt.unitId &&
            l.createdAt.getTime() === where.unitId_createdAt.createdAt.getTime(),
        );
        if (idx >= 0) {
          logsStore[idx] = { ...logsStore[idx], ...update };
          return Promise.resolve(logsStore[idx]);
        }
        const record = { id: `log-${logsStore.length + 1}`, ...create };
        logsStore.push(record);
        return Promise.resolve(record);
      }),
    },
  };

  beforeEach(async () => {
    logsStore = [];
    unitsStore = {
      'unit-1': { id: 'unit-1', orgId: 'org-1', name: 'Unit 1' },
      'unit-2': { id: 'unit-2', orgId: 'org-2', name: 'Unit 2' },
    };
    sessionsStore = [
      {
        id: 'sess-1',
        unitId: 'unit-1',
        isLocked: true,
        sessionStartDate: '2026-01-01',
        sessionOffDate: '2026-01-10',
        dayStartTime: '00:00',
      },
    ];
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

  it('validates dayType on UpsertDailyLogDto and hours/resetToNormal on UnlockLogDto', async () => {
    const shutdownDto = plainToInstance(UpsertDailyLogDto, {
      createdAt: '2026-01-01',
      payload: {},
      dayType: LogDayType.SHUTDOWN,
    });
    expect(await validate(shutdownDto)).toHaveLength(0);

    const unlockDto = plainToInstance(UnlockLogDto, {
      hours: 0,
      resetToNormal: true,
    });
    expect(await validate(unlockDto)).toHaveLength(0);
  });

  const utcDateStr = (daysOffsetFromToday: number) => {
    const d = new Date();
    d.setUTCDate(d.getUTCDate() + daysOffsetFromToday);
    return d.toISOString().split('T')[0];
  };

  it('processes calculations for newly created MISSED_SHUTDOWN logs and cascades subsequent logs', async () => {
    logsStore = [
      {
        id: 'log-day3',
        unitId: 'unit-1',
        orgId: 'org-1',
        sessionDataId: 'sess-1',
        createdAt: new Date('2026-01-03T00:00:00.000Z'),
        status: LogStatus.LOCKED,
        dayType: LogDayType.NORMAL,
        payload: { caneCrushed: 5000 },
      },
    ];

    await service.autoLockAndFillMissedDays('unit-1', 'org-1', {
      ...sessionsStore[0],
      sessionOffDate: '2026-01-03',
    });

    const missed = logsStore.filter((l) => l.dayType === LogDayType.MISSED_SHUTDOWN);
    expect(missed).toHaveLength(2);
    expect(mockCalculationsService.processCalculations).toHaveBeenCalledWith(
      'log-day3',
      { caneCrushed: 5000 },
    );
  });

  it('keeps indefinitely unlocked (hours=0) past logs UNLOCKED across autoLockAndFillMissedDays until manually locked', async () => {
    logsStore = [
      {
        id: 'log-1',
        unitId: 'unit-1',
        orgId: 'org-1',
        sessionDataId: 'sess-1',
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
        status: LogStatus.LOCKED,
        dayType: LogDayType.SHUTDOWN,
        unlockExpiresAt: null,
        payload: {},
      },
    ];

    const adminUser = {
      id: 'admin-1',
      email: 'admin@org1.com',
      name: 'Org Admin',
      role: Role.ORG_ADMIN,
      orgId: 'org-1',
    };

    const unlocked = await service.unlockLog('log-1', adminUser, {
      hours: 0,
      resetToNormal: true,
    });

    expect(unlocked.status).toBe(LogStatus.UNLOCKED);
    expect(unlocked.dayType).toBe(LogDayType.NORMAL);
    expect(unlocked.unlockExpiresAt).toEqual(INDEFINITE_UNLOCK_DATE);
    expect(unlocked.updatedById).toBe('admin-1');

    // Simulating immediate getLogsForUnit refetch after unlock
    await service.autoLockAndFillMissedDays('unit-1', 'org-1', sessionsStore[0]);
    expect(logsStore[0].status).toBe(LogStatus.UNLOCKED);

    // Manual lock clears unlockExpiresAt and locks the log
    const locked = await service.lockUnitLog('log-1', adminUser);
    expect(locked.status).toBe(LogStatus.LOCKED);
    expect(locked.unlockExpiresAt).toBeNull();
  });

  it('allows SHUTDOWN submission and does not let admin-unlocked past logs block today entry', async () => {
    const day1Str = utcDateStr(-3);
    const day2Str = utcDateStr(-2);
    const day3Str = utcDateStr(-1); // yesterday: ended at 00:00 today, still inside 48h window!

    sessionsStore[0] = {
      id: 'sess-1',
      unitId: 'unit-1',
      isLocked: true,
      sessionStartDate: day1Str,
      sessionOffDate: utcDateStr(5),
      dayStartTime: '00:00',
    };

    logsStore = [
      {
        id: 'log-1',
        unitId: 'unit-1',
        orgId: 'org-1',
        sessionDataId: 'sess-1',
        createdAt: new Date(`${day1Str}T00:00:00.000Z`),
        status: LogStatus.UNLOCKED,
        dayType: LogDayType.NORMAL,
        unlockExpiresAt: INDEFINITE_UNLOCK_DATE,
        payload: { caneCrushed: 1000 },
      },
      {
        id: 'log-2',
        unitId: 'unit-1',
        orgId: 'org-1',
        sessionDataId: 'sess-1',
        createdAt: new Date(`${day2Str}T00:00:00.000Z`),
        status: LogStatus.LOCKED,
        dayType: LogDayType.NORMAL,
        unlockExpiresAt: null,
        payload: { caneCrushed: 1200 },
      },
    ];

    const operatorUser = {
      sub: 'op-1',
      email: 'op@org1.com',
      name: 'Operator',
      role: Role.UNIT_OPERATOR,
      orgId: 'org-1',
      unitId: 'unit-1',
    };

    const saved = await service.upsertLog('unit-1', 'org-1', operatorUser, {
      createdAt: day3Str,
      payload: { caneCrushed: 999 },
      dayType: LogDayType.SHUTDOWN,
    });

    expect(saved.dayType).toBe(LogDayType.SHUTDOWN);
    expect(saved.payload).toEqual({});
    expect(saved.createdById).toBe('op-1');
  });

  it('enforces unit and org ownership checks on upsert, getLogsForUnit, and unlockLog', async () => {
    logsStore = [
      {
        id: 'log-org2',
        unitId: 'unit-2',
        orgId: 'org-2',
        sessionDataId: 'sess-2',
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
        status: LogStatus.LOCKED,
        dayType: LogDayType.NORMAL,
        payload: {},
      },
    ];

    const org1Admin = { id: 'a1', role: Role.ORG_ADMIN, orgId: 'org-1' };
    const unit1Op = { id: 'u1', role: Role.UNIT_OPERATOR, orgId: 'org-1', unitId: 'unit-1' };

    await expect(service.getLogsForUnit('unit-2', org1Admin)).rejects.toThrow(ForbiddenException);
    await expect(service.unlockLog('log-org2', org1Admin, { hours: 5 })).rejects.toThrow(
      ForbiddenException,
    );
    await expect(
      service.upsertLog('unit-2', 'org-1', unit1Op, { createdAt: '2026-01-01', payload: {} }),
    ).rejects.toThrow(ForbiddenException);
  });
});
