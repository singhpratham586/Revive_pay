import { Reflector } from '@nestjs/core';
import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { RolesGuard } from './roles.guard';
import { UserRole } from '@prisma/client';

describe('RolesGuard (RBAC Matrix Unit Tests)', () => {
  let guard: RolesGuard;
  let reflector: Reflector;

  beforeEach(() => {
    reflector = new Reflector();
    guard = new RolesGuard(reflector);
  });

  function createMockContext(userRole: UserRole): ExecutionContext {
    return {
      getHandler: () => ({}),
      getClass: () => ({}),
      switchToHttp: () => ({
        getRequest: () => ({
          user: {
            userId: 'usr_test_01',
            organizationId: 'org_acme_01',
            email: 'user@acmesaas.in',
            role: userRole,
          },
        }),
      }),
    } as unknown as ExecutionContext;
  }

  describe('RBAC Role Permission Evaluations', () => {
    it('Req 18: ADMIN access succeeds for ADMIN-only routes', () => {
      jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue([UserRole.ADMIN]);
      const context = createMockContext(UserRole.ADMIN);
      expect(guard.canActivate(context)).toBe(true);
    });

    it('Req 19: OPERATOR access succeeds for OPERATOR routes but fails for ADMIN-only', () => {
      jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue([UserRole.ADMIN, UserRole.OPERATOR]);
      const context = createMockContext(UserRole.OPERATOR);
      expect(guard.canActivate(context)).toBe(true);

      jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue([UserRole.ADMIN]);
      expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
    });

    it('Req 20: AUDITOR access succeeds for AUDITOR routes but fails for ADMIN-only', () => {
      jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue([UserRole.ADMIN, UserRole.AUDITOR]);
      const context = createMockContext(UserRole.AUDITOR);
      expect(guard.canActivate(context)).toBe(true);

      jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue([UserRole.ADMIN]);
      expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
    });

    it('Req 21 & 22: VIEWER receives 403 Forbidden for restricted operational/admin actions', () => {
      jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue([UserRole.ADMIN, UserRole.OPERATOR]);
      const context = createMockContext(UserRole.VIEWER);
      expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
    });
  });
});
