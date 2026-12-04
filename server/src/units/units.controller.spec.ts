import { Test, TestingModule } from '@nestjs/testing';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Role } from '@prisma/client';
import { UnitsController } from './units.controller';
import { UnitsService } from './units.service';
import { AuthGuard } from '../auth/guards/auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';

describe('UnitsController', () => {
  let controller: UnitsController;

  const mockUnitsService = {
    createUnit: jest.fn(),
    getUnitById: jest.fn(),
    updateUnit: jest.fn(),
    deleteUnit: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [UnitsController],
      providers: [{ provide: UnitsService, useValue: mockUnitsService }],
    })
      .overrideGuard(AuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(RolesGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<UnitsController>(UnitsController);
  });

  it('returns unit details when ORG_ADMIN accesses a unit in their organization', async () => {
    const unit = { id: 'unit-1', orgId: 'org-1', name: 'Mill A' };
    mockUnitsService.getUnitById.mockResolvedValue(unit);

    const res = await controller.getUnitById('unit-1', {
      user: { role: Role.ORG_ADMIN, orgId: 'org-1' },
    });
    expect(res).toEqual(unit);
  });

  it('throws ForbiddenException when UNIT_OPERATOR accesses another unit', async () => {
    mockUnitsService.getUnitById.mockResolvedValue({
      id: 'unit-2',
      orgId: 'org-1',
    });

    await expect(
      controller.getUnitById('unit-2', {
        user: { role: Role.UNIT_OPERATOR, orgId: 'org-1', unitId: 'unit-1' },
      }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('throws ForbiddenException when ORG_ADMIN accesses a unit from another org', async () => {
    mockUnitsService.getUnitById.mockResolvedValue({
      id: 'unit-2',
      orgId: 'org-2',
    });

    await expect(
      controller.getUnitById('unit-2', {
        user: { role: Role.ORG_ADMIN, orgId: 'org-1' },
      }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('throws NotFoundException when unit does not exist', async () => {
    mockUnitsService.getUnitById.mockResolvedValue(null);

    await expect(
      controller.getUnitById('missing', {
        user: { role: Role.SUPER_ADMIN },
      }),
    ).rejects.toThrow(NotFoundException);
  });
});
