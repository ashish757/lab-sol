import { Injectable, ForbiddenException, BadRequestException, NotFoundException, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UpsertDailyLogDto } from './dto/dailyLog.dto';
import { UnlockLogDto } from './dto/unlockLog.dto';
import { Prisma, Role, LogStatus, LogDayType } from '@prisma/client';
import { CalculationsService } from '../calculations/calculations.service';

export const INDEFINITE_UNLOCK_DATE = new Date('9999-12-31T23:59:59.000Z');

@Injectable()
export class DailyLogsService {
  private readonly logger = new Logger(DailyLogsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly calculationsService: CalculationsService,
  ) {}

  private normalizeUtcDate(dateInput: string | Date): Date {
    const parsed = new Date(dateInput);
    if (Number.isNaN(parsed.getTime())) {
      throw new BadRequestException(`Invalid date: ${dateInput}`);
    }
    const dateStr = parsed.toISOString().split('T')[0];
    return new Date(`${dateStr}T00:00:00.000Z`);
  }

  async autoLockAndFillMissedDays(unitId: string, orgId: string, sessionData: any) {
    if (!sessionData || !sessionData.isLocked || !sessionData.sessionStartDate) return;

    const [h, m] = (sessionData.dayStartTime || '00:00').split(':').map(Number);
    const now = new Date();

    // 1. Lock existing unlocked logs whose window has passed or unlock has expired
    const unlockedLogs = await this.prisma.dailyLog.findMany({
      where: { unitId, sessionDataId: sessionData.id, status: LogStatus.UNLOCKED }
    });

    for (const log of unlockedLogs) {
      const closeDate = new Date(log.createdAt);
      closeDate.setUTCDate(closeDate.getUTCDate() + 2);
      closeDate.setUTCHours(h, m, 0, 0);

      const isPastCloseDate = now > closeDate;
      const isUnlockExpired = log.unlockExpiresAt && now > log.unlockExpiresAt;
      
      const shouldLock = (isPastCloseDate && !log.unlockExpiresAt) || isUnlockExpired;

      if (shouldLock) {
        await this.prisma.dailyLog.update({
          where: { id: log.id },
          data: { status: LogStatus.LOCKED, lockedAt: new Date(), unlockExpiresAt: null }
        });
      }
    }

    // 2. Find missing days and create MISSED_SHUTDOWN if window has passed
    const logs = await this.prisma.dailyLog.findMany({
      where: { unitId, sessionDataId: sessionData.id },
      select: { createdAt: true }
    });
    
    const existingDates = new Set(logs.map(l => l.createdAt.toISOString().split('T')[0]));
    const currentDate = new Date(`${sessionData.sessionStartDate}T00:00:00Z`);
    let earliestInsertedMissedDate: Date | null = null;
    
    while (true) {
      const closeDate = new Date(currentDate);
      closeDate.setUTCDate(closeDate.getUTCDate() + 2);
      closeDate.setUTCHours(h, m, 0, 0);
      
      if (now <= closeDate) break; // Upload window is still open
      
      const dateStr = currentDate.toISOString().split('T')[0];
      
      if (sessionData.sessionOffDate && dateStr > sessionData.sessionOffDate) break;

      if (!existingDates.has(dateStr)) {
        const missedDate = new Date(`${dateStr}T00:00:00Z`);
        const missedLog = await this.prisma.dailyLog.create({
          data: {
            createdAt: missedDate,
            status: LogStatus.LOCKED,
            lockedAt: new Date(),
            dayType: LogDayType.MISSED_SHUTDOWN,
            payload: {},
            unitId,
            orgId,
            sessionDataId: sessionData.id,
          }
        });
        await this.calculationsService.processCalculations(missedLog.id, {});
        if (!earliestInsertedMissedDate || missedDate < earliestInsertedMissedDate) {
          earliestInsertedMissedDate = missedDate;
        }
        existingDates.add(dateStr);
      }
      currentDate.setUTCDate(currentDate.getUTCDate() + 1);
    }

    if (earliestInsertedMissedDate) {
      const subsequentLogs = await this.prisma.dailyLog.findMany({
        where: {
          unitId,
          sessionDataId: sessionData.id,
          createdAt: { gt: earliestInsertedMissedDate },
        },
        orderBy: { createdAt: 'asc' },
      });
      for (const subLog of subsequentLogs) {
        const subPayload =
          typeof subLog.payload === 'string'
            ? JSON.parse(subLog.payload)
            : (subLog.payload as Record<string, any>);
        await this.calculationsService.processCalculations(subLog.id, subPayload);
      }
    }
  }

  private async assertUnitAccess(unitId: string, currentUser?: any) {
    if (!unitId) {
      throw new BadRequestException('Unit ID is required.');
    }
    const unit = await this.prisma.unit.findUnique({ where: { id: unitId } });
    if (!unit) {
      throw new NotFoundException('Unit not found');
    }

    if (currentUser) {
      if (currentUser.role === Role.UNIT_OPERATOR && unit.id !== currentUser.unitId) {
        throw new ForbiddenException('Access denied for this unit.');
      }
      if (
        (currentUser.role === Role.ORG_ADMIN || currentUser.role === Role.ORG_STAFF) &&
        unit.orgId !== currentUser.orgId
      ) {
        throw new ForbiddenException('Access denied for this organization unit.');
      }
    }

    return unit;
  }

  async getLogsForUnit(unitId: string, currentUser?: any) {
    const unit = await this.assertUnitAccess(unitId, currentUser);

    const session = await this.prisma.sessionData.findFirst({
      where: { unitId, isLocked: true },
      orderBy: { createdAt: 'desc' }
    });

    if (session) {
      await this.autoLockAndFillMissedDays(unitId, unit.orgId, session);
    }

    return this.prisma.dailyLog.findMany({
      where: { unitId },
      orderBy: { createdAt: 'desc' },
      include: {
        unit: { select: { id: true, name: true } },
        calculation: true,
      },
    });
  }

  async upsertLog(unitId: string, orgId: string, currentUser: any, dto: UpsertDailyLogDto & { dayType?: LogDayType }) {
    const unit = await this.assertUnitAccess(unitId, currentUser);
    const effectiveOrgId = unit.orgId ?? orgId;
    const userId = currentUser?.id ?? currentUser?.sub ?? null;
    const userName = currentUser?.name ?? null;
    const requestedDate = this.normalizeUtcDate(dto.createdAt);
    const requestedDateStr = requestedDate.toISOString().split('T')[0];

    const session = await this.prisma.sessionData.findFirst({
      where: { unitId, isLocked: true },
      orderBy: { createdAt: 'desc' }
    });

    if (!session) {
      this.logger.warn(`Failed to upsert log for unit ${unitId}: No active locked session data found`);
      throw new BadRequestException('No active locked session data found. Please contact admin to lock session data first.');
    }

    await this.autoLockAndFillMissedDays(unitId, effectiveOrgId, session);

    if (session.sessionOffDate) {
      if (requestedDateStr > session.sessionOffDate) {
        this.logger.warn(`Failed to upsert log for unit ${unitId}: Session ended on ${session.sessionOffDate}`);
        throw new BadRequestException('The session has ended.');
      }
    }

    const [h, m] = (session.dayStartTime || '00:00').split(':').map(Number);
    const dayEndDate = new Date(requestedDate);
    dayEndDate.setUTCDate(dayEndDate.getUTCDate() + 1);
    dayEndDate.setUTCHours(h, m, 0, 0);

    const now = new Date();
    if (now < dayEndDate) {
      this.logger.warn(`Failed to upsert log for unit ${unitId}: Day has not ended yet (${dayEndDate.toISOString()})`);
      throw new BadRequestException('The day has not ended yet. You can only log data after the day is complete.');
    }

    const existingLog = await this.prisma.dailyLog.findUnique({
      where: { unitId_createdAt: { unitId, createdAt: requestedDate } },
    });

    if (existingLog && existingLog.status === LogStatus.LOCKED) {
      this.logger.warn(`Failed to upsert log for unit ${unitId}: Log for ${requestedDateStr} is already locked`);
      throw new ForbiddenException('Upload window for this date has closed. Log is locked and cannot be edited.');
    }
    
    if (existingLog && existingLog.status === LogStatus.UNLOCKED && existingLog.unlockExpiresAt && now > existingLog.unlockExpiresAt) {
      await this.prisma.dailyLog.update({ where: { id: existingLog.id }, data: { status: LogStatus.LOCKED, unlockExpiresAt: null, lockedAt: new Date() }});
      this.logger.warn(`Failed to upsert log for unit ${unitId}: Unlock expired for ${requestedDateStr}`);
      throw new ForbiddenException('The temporary unlock period has expired. Log is now locked.');
    }

    const allLogs = await this.prisma.dailyLog.findMany({
      where: { unitId, sessionDataId: session.id },
      orderBy: { createdAt: 'asc' },
    });

    let nextExpectedDate: string | null = null;
    let missingOrUnlocked = false;

    const seasonStartDateStr = session.sessionStartDate!;
    const currentDate = new Date(`${seasonStartDateStr}T00:00:00Z`);

    if (allLogs.length > 0) {
      for (const log of allLogs) {
        const logDateStr = log.createdAt.toISOString().split('T')[0];
        const currentDateStr = currentDate.toISOString().split('T')[0];

        if (logDateStr < seasonStartDateStr) continue;

        if (logDateStr > currentDateStr) {
          nextExpectedDate = currentDateStr;
          missingOrUnlocked = true;
          break;
        }

        if (log.status === LogStatus.UNLOCKED && !log.unlockExpiresAt) {
          nextExpectedDate = logDateStr;
          missingOrUnlocked = true;
          break;
        }

        currentDate.setUTCDate(currentDate.getUTCDate() + 1);
      }

      if (!missingOrUnlocked) {
        nextExpectedDate = currentDate.toISOString().split('T')[0];
      }
    } else {
      nextExpectedDate = seasonStartDateStr;
    }

    if (nextExpectedDate && requestedDateStr > nextExpectedDate) {
      this.logger.warn(`Failed to upsert log for unit ${unitId}: Missing sequential logs. Expected ${nextExpectedDate}, got ${requestedDateStr}`);
      throw new BadRequestException(`Sequential upload required. You must complete data for ${nextExpectedDate} first.`);
    }

    const effectiveDayType = dto.dayType ?? LogDayType.NORMAL;
    const sanitizedPayload =
      effectiveDayType === LogDayType.SHUTDOWN
        ? {}
        : { ...(dto.payload as Record<string, any>) };

    const savedLog = await this.prisma.dailyLog.upsert({
      where: { unitId_createdAt: { unitId, createdAt: requestedDate } },
      update: {
        payload: sanitizedPayload as Prisma.InputJsonValue,
        dayType: effectiveDayType,
        updatedById: userId,
        updatedByEmail: currentUser?.email,
        updatedByName: userName,
      },
      create: {
        createdAt: requestedDate,
        payload: sanitizedPayload as Prisma.InputJsonValue,
        status: LogStatus.UNLOCKED,
        dayType: effectiveDayType,
        unitId: unitId,
        orgId: effectiveOrgId,
        sessionDataId: session.id,
        createdById: userId,
        createdByEmail: currentUser?.email,
        createdByName: userName,
        updatedById: userId,
        updatedByEmail: currentUser?.email,
        updatedByName: userName,
      },
    });

    // Auto-calculate required metrics and save to DailyCalculation table
    await this.calculationsService.processCalculations(savedLog.id, sanitizedPayload);

    // CRITICAL: Cascade recalculation to all subsequent logs in the same session
    // because their "toMonth" and "toDate" aggregations depend on this updated log.
    const subsequentLogs = await this.prisma.dailyLog.findMany({
      where: {
        unitId,
        sessionDataId: session.id,
        createdAt: { gt: requestedDate }
      },
      orderBy: { createdAt: 'asc' }
    });

    if (subsequentLogs.length > 0) {
      this.logger.log(`Cascading recalculation to ${subsequentLogs.length} subsequent logs for unit ${unitId}...`);
      for (const subLog of subsequentLogs) {
        const payload = typeof subLog.payload === 'string' ? JSON.parse(subLog.payload as string) : subLog.payload;
        await this.calculationsService.processCalculations(subLog.id, payload as Record<string, any>);
      }
      this.logger.log(`Cascading recalculation complete.`);
    }

    this.logger.log(`Successfully upserted daily log ${savedLog.id} for unit ${unitId} on ${requestedDateStr}`);

    return savedLog;
  }

  async findAll(currentUser: any) {
    let whereClause = {};
    if (currentUser.role === Role.ORG_ADMIN || currentUser.role === Role.ORG_STAFF) {
      whereClause = { orgId: currentUser.orgId };
    } else if (currentUser.role === Role.UNIT_OPERATOR) {
      whereClause = { unitId: currentUser.unitId };
    }

    return this.prisma.dailyLog.findMany({
      where: whereClause,
      orderBy: { createdAt: 'desc' },
      include: {
        unit: { select: { id: true, name: true } }
      }
    });
  }

  async findByDate(dateString: string, currentUser: any) {
    const start = this.normalizeUtcDate(dateString);
    const end = new Date(start);
    end.setUTCDate(end.getUTCDate() + 1);

    const whereClause: any = {
      createdAt: { gte: start, lt: end },
    };

    if (currentUser.role === Role.ORG_ADMIN || currentUser.role === Role.ORG_STAFF) {
      whereClause.orgId = currentUser.orgId;
    } else if (currentUser.role === Role.UNIT_OPERATOR) {
      whereClause.unitId = currentUser.unitId;
    }

    return this.prisma.dailyLog.findMany({
      where: whereClause,
      orderBy: { createdAt: 'desc' },
      include: {
        unit: { select: { id: true, name: true } }
      }
    });
  }

  async findOne(id: string, currentUser: any) {
    const whereClause: any = { id };
    
    if (currentUser.role === Role.ORG_ADMIN || currentUser.role === Role.ORG_STAFF) {
      whereClause.orgId = currentUser.orgId;
    } else if (currentUser.role === Role.UNIT_OPERATOR) {
      whereClause.unitId = currentUser.unitId;
    }

    return this.prisma.dailyLog.findFirst({
      where: whereClause,
    });
  }

  async lockUnitLog(id: string, currentUser: any) {
    const log = await this.findOne(id, currentUser);
    if (!log) {
      throw new NotFoundException('Daily log not found');
    }

    if (log.status === LogStatus.LOCKED) {
      throw new BadRequestException('Daily log is already locked');
    }

    const userId = currentUser?.id ?? currentUser?.sub ?? null;
    const userName = currentUser?.name ?? null;

    const updatedLog = await this.prisma.dailyLog.update({
      where: { id },
      data: {
        status: LogStatus.LOCKED,
        lockedAt: new Date(),
        unlockExpiresAt: null,
        updatedById: userId,
        updatedByEmail: currentUser?.email,
        updatedByName: userName,
      }
    });

    this.logger.log(`Successfully locked daily log ${id} by user ${currentUser?.email}`);
    
    return updatedLog;
  }

  async unlockLog(id: string, currentUser?: any, options?: UnlockLogDto) {
    const log = await this.prisma.dailyLog.findUnique({ where: { id } });
    if (!log) throw new NotFoundException('Log not found');

    if (
      currentUser?.role === Role.ORG_ADMIN &&
      log.orgId !== currentUser.orgId
    ) {
      throw new ForbiddenException('Access denied for this organization log.');
    }

    const hours = options?.hours;
    const unlockExpiresAt: Date =
      hours && hours > 0
        ? new Date(Date.now() + hours * 3600 * 1000)
        : INDEFINITE_UNLOCK_DATE;

    const userId = currentUser?.id ?? currentUser?.sub ?? null;
    const userName = currentUser?.name ?? null;

    return this.prisma.dailyLog.update({
      where: { id },
      data: {
        status: LogStatus.UNLOCKED,
        lockedAt: null,
        unlockExpiresAt,
        ...(options?.resetToNormal ? { dayType: LogDayType.NORMAL } : {}),
        updatedById: userId,
        updatedByEmail: currentUser?.email,
        updatedByName: userName,
      },
    });
  }
}

