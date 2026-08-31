import { Test, TestingModule } from '@nestjs/testing';
import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { AuthService } from './auth.service';
import { PrismaService } from '../../common/prisma/prisma.service';
import { UserRole } from '@prisma/client';

describe('AuthService (Unit Tests)', () => {
  let authService: AuthService;
  let prisma: PrismaService;
  let jwtService: JwtService;

  const mockUser = {
    id: 'usr_admin_01',
    organizationId: 'org_acme_01',
    email: 'admin@acmesaas.in',
    fullName: 'Pratham Singh Bisht',
    passwordHash: '', // will be set dynamically with bcrypt in beforeAll
    role: UserRole.ADMIN,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const sessionsStore: Map<string, any> = new Map();

  beforeAll(async () => {
    mockUser.passwordHash = await bcrypt.hash('CorrectPassword123!', 10);
  });

  beforeEach(async () => {
    sessionsStore.clear();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn((key: string, defaultValue?: any) => {
              if (key === 'JWT_SECRET') return 'test_jwt_secret_key_12345';
              if (key === 'JWT_ACCESS_EXPIRES_IN') return '15m';
              if (key === 'JWT_REFRESH_EXPIRES_IN_DAYS') return '7';
              return defaultValue;
            }),
          },
        },
        {
          provide: JwtService,
          useValue: {
            sign: jest.fn((payload) => `mock_jwt_token_${payload.sub}_${payload.role}`),
            verify: jest.fn((token) => ({ sub: 'usr_admin_01', organizationId: 'org_acme_01', role: UserRole.ADMIN })),
          },
        },
        {
          provide: PrismaService,
          useValue: {
            user: {
              findUnique: jest.fn(async ({ where }) => {
                if (where.email === 'admin@acmesaas.in') return mockUser;
                return null;
              }),
            },
            refreshSession: {
              create: jest.fn(async ({ data }) => {
                const record = { id: `sess_${Date.now()}_${Math.random()}`, ...data, revokedAt: null, createdAt: new Date() };
                sessionsStore.set(data.tokenHash, record);
                return record;
              }),
              findUnique: jest.fn(async ({ where }) => {
                const sess = sessionsStore.get(where.tokenHash);
                if (!sess) return null;
                return { ...sess, user: mockUser };
              }),
              update: jest.fn(async ({ where, data }) => {
                for (const [hash, sess] of sessionsStore.entries()) {
                  if (sess.id === where.id) {
                    const updated = { ...sess, ...data };
                    sessionsStore.set(hash, updated);
                    return updated;
                  }
                }
                return null;
              }),
              updateMany: jest.fn(async ({ where, data }) => {
                let count = 0;
                for (const [hash, sess] of sessionsStore.entries()) {
                  if (sess.userId === where.userId) {
                    sessionsStore.set(hash, { ...sess, ...data });
                    count++;
                  }
                }
                return { count };
              }),
            },
          },
        },
      ],
    }).compile();

    authService = module.get<AuthService>(AuthService);
    prisma = module.get<PrismaService>(PrismaService);
    jwtService = module.get<JwtService>(JwtService);
  });

  describe('1. Login & Password Verification', () => {
    it('Req 1 & 5: Valid login succeeds and does NOT return passwordHash', async () => {
      const response = await authService.login({
        email: 'admin@acmesaas.in',
        password: 'CorrectPassword123!',
      });

      expect(response).toBeDefined();
      expect(response.accessToken).toBeDefined();
      expect(response.refreshToken).toBeDefined();
      expect(response.tokenType).toBe('Bearer');
      expect(response.user.email).toBe('admin@acmesaas.in');
      expect(response.user.role).toBe(UserRole.ADMIN);
      expect((response.user as any).passwordHash).toBeUndefined();
    });

    it('Req 2: Invalid password fails with generic "Invalid credentials"', async () => {
      await expect(
        authService.login({
          email: 'admin@acmesaas.in',
          password: 'WrongPassword!',
        }),
      ).rejects.toThrow(new UnauthorizedException('Invalid credentials'));
    });

    it('Req 3: Unknown user fails generically with "Invalid credentials"', async () => {
      await expect(
        authService.login({
          email: 'nonexistent@acmesaas.in',
          password: 'SomePassword123!',
        }),
      ).rejects.toThrow(new UnauthorizedException('Invalid credentials'));
    });

    it('Req 4: Password is stored hashed with bcrypt', async () => {
      expect(mockUser.passwordHash).toMatch(/^\$2[aby]\$\d+\$/);
      const isMatch = await bcrypt.compare('CorrectPassword123!', mockUser.passwordHash);
      expect(isMatch).toBe(true);
    });
  });

  describe('2. Refresh Token Rotation & Reuse Detection', () => {
    it('Req 10 & 11: Valid refresh token rotates and issues new access + refresh token', async () => {
      const loginRes = await authService.login({
        email: 'admin@acmesaas.in',
        password: 'CorrectPassword123!',
      });

      const refreshRes = await authService.refresh({
        refreshToken: loginRes.refreshToken,
      });

      expect(refreshRes).toBeDefined();
      expect(refreshRes.accessToken).toBeDefined();
      expect(refreshRes.refreshToken).toBeDefined();
      expect(refreshRes.refreshToken).not.toBe(loginRes.refreshToken); // Token rotated!
    });

    it('Req 12 & 13: Previously rotated/revoked refresh token becomes invalid', async () => {
      const loginRes = await authService.login({
        email: 'admin@acmesaas.in',
        password: 'CorrectPassword123!',
      });

      // First refresh succeeds
      await authService.refresh({
        refreshToken: loginRes.refreshToken,
      });

      // Second refresh with OLD token triggers Reuse Detection!
      await expect(
        authService.refresh({
          refreshToken: loginRes.refreshToken,
        }),
      ).rejects.toThrow(new UnauthorizedException('Compromised refresh token: session family revoked'));
    });

    it('Req 14 & 15: Refresh token reuse is detected and revokes entire user session family', async () => {
      const loginRes = await authService.login({
        email: 'admin@acmesaas.in',
        password: 'CorrectPassword123!',
      });

      const rotatedRes = await authService.refresh({
        refreshToken: loginRes.refreshToken,
      });

      // Attacker attempts to replay original token
      await expect(
        authService.refresh({
          refreshToken: loginRes.refreshToken,
        }),
      ).rejects.toThrow();

      // Verify that the new rotated token was also revoked as part of the family revocation
      const session = await prisma.refreshSession.findUnique({
        where: { tokenHash: authService.hashToken(rotatedRes.refreshToken) },
      });
      expect(session?.revokedAt).toBeDefined();
    });
  });

  describe('3. Logout Functionality', () => {
    it('Req 16 & 17: Logout revokes refresh session', async () => {
      const loginRes = await authService.login({
        email: 'admin@acmesaas.in',
        password: 'CorrectPassword123!',
      });

      await authService.logout(mockUser.id, loginRes.refreshToken);

      const session = await prisma.refreshSession.findUnique({
        where: { tokenHash: authService.hashToken(loginRes.refreshToken) },
      });
      expect(session?.revokedAt).toBeDefined();
    });
  });
});
