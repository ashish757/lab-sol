import { Test, TestingModule } from '@nestjs/testing';
import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { AuthService } from './auth.service';
import { PrismaService } from '../prisma/prisma.service';
import { MagicLinkService } from './magicLink.service';

jest.mock('bcrypt');

describe('AuthService', () => {
  let service: AuthService;

  const mockPrisma = {
    user: {
      findUnique: jest.fn(),
    },
  };

  const mockJwtService = {
    signAsync: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: JwtService, useValue: mockJwtService },
        { provide: MagicLinkService, useValue: {} },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('throws UnauthorizedException for unknown email or invalid password', async () => {
    mockPrisma.user.findUnique.mockResolvedValue(null);
    await expect(
      service.login({ email: 'missing@mill.com', password: 'secret' }),
    ).rejects.toThrow(UnauthorizedException);

    mockPrisma.user.findUnique.mockResolvedValue({
      id: 'u1',
      email: 'op@mill.com',
      password: 'hash',
    });
    (bcrypt.compare as jest.Mock).mockResolvedValue(false);

    await expect(
      service.login({ email: 'op@mill.com', password: 'wrong' }),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('signs JWT including sub, email, name, role, orgId, and unitId on valid login', async () => {
    mockPrisma.user.findUnique.mockResolvedValue({
      id: 'user-1',
      email: 'op@mill.com',
      name: 'Operator One',
      password: 'hashed-password',
      role: Role.UNIT_OPERATOR,
      orgId: 'org-1',
      unitId: 'unit-1',
    });
    (bcrypt.compare as jest.Mock).mockResolvedValue(true);
    mockJwtService.signAsync.mockResolvedValue('signed-jwt');

    const result = await service.login({
      email: 'op@mill.com',
      password: 'correct',
    });

    expect(mockJwtService.signAsync).toHaveBeenCalledWith({
      sub: 'user-1',
      email: 'op@mill.com',
      name: 'Operator One',
      role: Role.UNIT_OPERATOR,
      orgId: 'org-1',
      unitId: 'unit-1',
    });
    expect(result).toEqual({
      token: 'signed-jwt',
      user: {
        id: 'user-1',
        email: 'op@mill.com',
        name: 'Operator One',
        role: Role.UNIT_OPERATOR,
        orgId: 'org-1',
        unitId: 'unit-1',
      },
    });
  });
});
