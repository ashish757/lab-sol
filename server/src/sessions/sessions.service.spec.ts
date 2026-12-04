import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { SessionsService } from './sessions.service';
import { PrismaService } from '../prisma/prisma.service';

describe('SessionsService', () => {
  let service: SessionsService;

  const mockPrisma = {
    sessionData: {
      findFirst: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    unit: {
      update: jest.fn(),
    },
  };

  const user = {
    userId: 'user-1',
    email: 'admin@mill.com',
    name: 'Admin User',
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SessionsService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<SessionsService>(SessionsService);
  });

  it('creates a new session and syncs season dates to the Unit model', async () => {
    mockPrisma.sessionData.findFirst.mockResolvedValue(null);
    mockPrisma.sessionData.create.mockResolvedValue({
      id: 'sess-1',
      unitId: 'unit-1',
      orgId: 'org-1',
      sessionStartDate: '2026-11-01',
      sessionStartTime: '08:00',
      sessionOffDate: null,
      sessionOffTime: null,
      dayStartTime: '08:00',
      isLocked: false,
    });
    mockPrisma.unit.update.mockResolvedValue({});

    const result = await service.upsertSessionData(
      'unit-1',
      'org-1',
      {
        sessionStartDate: '2026-11-01',
        sessionStartTime: '08:00',
        dayStartTime: '08:00',
      },
      user,
    );

    expect(result.id).toBe('sess-1');
    expect(mockPrisma.unit.update).toHaveBeenCalledWith({
      where: { id: 'unit-1' },
      data: {
        seasonStartDate: '2026-11-01',
        seasonStartTime: '08:00',
        seasonEndDate: null,
        seasonEndTime: null,
      },
    });
  });

  it('rejects editing immutable start fields on a locked session, while allowing sessionOffDate updates', async () => {
    mockPrisma.sessionData.findFirst.mockResolvedValue({
      id: 'sess-1',
      unitId: 'unit-1',
      isLocked: true,
      sessionStartDate: '2026-11-01',
      sessionStartTime: '08:00',
      dayStartTime: '08:00',
      plantName: 'Unit A',
      plantCode: 'UA',
      crushingCapacity: '5000 TCD',
      crushingSeason: '2026-2027',
      sessionOffDate: null,
      sessionOffTime: null,
    });

    await expect(
      service.upsertSessionData(
        'unit-1',
        'org-1',
        { sessionStartDate: '2026-11-05' },
        user,
      ),
    ).rejects.toThrow(BadRequestException);

    mockPrisma.sessionData.update.mockResolvedValue({
      id: 'sess-1',
      sessionStartDate: '2026-11-01',
      sessionStartTime: '08:00',
      sessionOffDate: '2027-04-30',
      sessionOffTime: '20:00',
    });
    mockPrisma.unit.update.mockResolvedValue({});

    const updated = await service.upsertSessionData(
      'unit-1',
      'org-1',
      { sessionOffDate: '2027-04-30', sessionOffTime: '20:00' },
      user,
    );
    expect(updated.sessionOffDate).toBe('2027-04-30');
  });

  it('requires sessionStartDate, sessionStartTime, and dayStartTime before locking', async () => {
    mockPrisma.sessionData.findUnique.mockResolvedValue({
      id: 'sess-1',
      isLocked: false,
      sessionStartDate: '2026-11-01',
      sessionStartTime: '',
      dayStartTime: '08:00',
    });

    await expect(service.lockSessionData('sess-1', user)).rejects.toThrow(
      BadRequestException,
    );
  });
});
