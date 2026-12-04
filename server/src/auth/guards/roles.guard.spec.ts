import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Role } from '@prisma/client';
import { RolesGuard } from './roles.guard';

describe('RolesGuard', () => {
  let reflector: jest.Mocked<Reflector>;
  let guard: RolesGuard;

  const createContext = (user: any): ExecutionContext =>
    ({
      getHandler: jest.fn(),
      getClass: jest.fn(),
      switchToHttp: () => ({
        getRequest: () => ({ user }),
      }),
    }) as unknown as ExecutionContext;

  beforeEach(() => {
    reflector = {
      getAllAndOverride: jest.fn(),
    } as unknown as jest.Mocked<Reflector>;
    guard = new RolesGuard(reflector);
  });

  it('allows access when no @Roles metadata is attached', () => {
    reflector.getAllAndOverride.mockReturnValue(undefined);
    expect(guard.canActivate(createContext({ role: Role.UNIT_OPERATOR }))).toBe(true);
  });

  it('allows access when user role matches required roles', () => {
    reflector.getAllAndOverride.mockReturnValue([Role.ORG_ADMIN, Role.UNIT_OPERATOR]);
    expect(guard.canActivate(createContext({ role: Role.ORG_ADMIN }))).toBe(true);
  });

  it('throws ForbiddenException when user role is not authorized or missing', () => {
    reflector.getAllAndOverride.mockReturnValue([Role.ORG_ADMIN]);
    expect(() => guard.canActivate(createContext({ role: Role.UNIT_OPERATOR }))).toThrow(
      ForbiddenException,
    );
    expect(() => guard.canActivate(createContext(undefined))).toThrow(ForbiddenException);
  });
});
