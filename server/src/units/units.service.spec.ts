import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { UnitsService } from './units.service';
import { PrismaService } from '../prisma/prisma.service';

describe('UnitsService', () => {
  let service: UnitsService;

  const mockPrisma = {
    unit: {
      create: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UnitsService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<UnitsService>(UnitsService);
  });

  it('creates a unit scoped to the caller orgId', async () => {
    mockPrisma.unit.create.mockResolvedValue({
      id: 'unit-1',
      name: 'Mill A',
      orgId: 'org-1',
    });

    const result = await service.createUnit('org-1', { name: 'Mill A' });
    expect(result).toEqual({ id: 'unit-1', name: 'Mill A', orgId: 'org-1' });
    expect(mockPrisma.unit.create).toHaveBeenCalledWith({
      data: { name: 'Mill A', orgId: 'org-1' },
    });
  });

  it('throws NotFoundException when updating a unit belonging to another org', async () => {
    mockPrisma.unit.findUnique.mockResolvedValue({
      id: 'unit-2',
      orgId: 'org-2',
      name: 'Other',
    });

    await expect(
      service.updateUnit('unit-2', 'org-1', { name: 'Renamed' }),
    ).rejects.toThrow(NotFoundException);
  });

  it('maps Prisma P2002 unique constraint collision to BadRequestException on update', async () => {
    mockPrisma.unit.findUnique.mockResolvedValue({
      id: 'unit-1',
      orgId: 'org-1',
      name: 'Mill A',
    });
    mockPrisma.unit.update.mockRejectedValue({ code: 'P2002' });

    await expect(
      service.updateUnit('unit-1', 'org-1', { name: 'Duplicate' }),
    ).rejects.toThrow(BadRequestException);
  });

  it('deletes a unit owned by the organization', async () => {
    mockPrisma.unit.findUnique.mockResolvedValue({
      id: 'unit-1',
      orgId: 'org-1',
    });
    mockPrisma.unit.delete.mockResolvedValue({ id: 'unit-1' });

    const res = await service.deleteUnit('unit-1', 'org-1');
    expect(res).toEqual({ success: true, message: 'Unit deleted' });
    expect(mockPrisma.unit.delete).toHaveBeenCalledWith({
      where: { id: 'unit-1' },
    });
  });
});
