import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import * as bcrypt from 'bcrypt';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/common/prisma/prisma.service';
import { RedisService } from '../src/common/redis/redis.service';
import { UserRole } from '@prisma/client';

describe('Auth & RBAC (e2e)', () => {
  let app: INestApplication;

  const mockAdminUser = {
    id: 'usr_admin_01',
    organizationId: 'org_acme_01',
    email: 'admin@acmesaas.in',
    fullName: 'Pratham Singh Bisht',
    passwordHash: '',
    role: UserRole.ADMIN,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockViewerUser = {
    id: 'usr_viewer_01',
    organizationId: 'org_acme_01',
    email: 'viewer@acmesaas.in',
    fullName: 'Viewer Test',
    passwordHash: '',
    role: UserRole.VIEWER,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const sessionsStore: Map<string, any> = new Map();

  beforeAll(async () => {
    mockAdminUser.passwordHash = await bcrypt.hash('AdminPassword123!', 10);
    mockViewerUser.passwordHash = await bcrypt.hash('ViewerPassword123!', 10);

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue({
        ping: jest.fn().mockResolvedValue(true),
        $connect: jest.fn().mockResolvedValue(undefined),
        $disconnect: jest.fn().mockResolvedValue(undefined),
        user: {
          findUnique: jest.fn(async ({ where }) => {
            if (where.email === 'admin@acmesaas.in') return mockAdminUser;
            if (where.email === 'viewer@acmesaas.in') return mockViewerUser;
            return null;
          }),
          findFirst: jest.fn(async ({ where }) => {
            if (where.id === mockAdminUser.id && where.organizationId === mockAdminUser.organizationId) {
              return mockAdminUser;
            }
            if (where.id === mockViewerUser.id && where.organizationId === mockViewerUser.organizationId) {
              return mockViewerUser;
            }
            return null;
          }),
          findMany: jest.fn(async ({ where }) => {
            if (where.organizationId === 'org_acme_01') return [mockAdminUser, mockViewerUser];
            return [];
          }),
          create: jest.fn(async ({ data }) => ({
            id: `usr_new_${Date.now()}`,
            ...data,
            createdAt: new Date(),
            updatedAt: new Date(),
          })),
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
            return { ...sess, user: mockAdminUser };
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
      })
      .overrideProvider(RedisService)
      .useValue({
        ping: jest.fn().mockResolvedValue(true),
        onModuleDestroy: jest.fn().mockResolvedValue(undefined),
      })
      .compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  let adminAccessToken: string;
  let adminRefreshToken: string;
  let viewerAccessToken: string;

  describe('1. POST /api/v1/auth/login', () => {
    it('should log in successfully with valid credentials and return tokens', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ email: 'admin@acmesaas.in', password: 'AdminPassword123!' })
        .expect(200);

      expect(res.body.accessToken).toBeDefined();
      expect(res.body.refreshToken).toBeDefined();
      expect(res.body.user.email).toBe('admin@acmesaas.in');
      expect(res.body.user.passwordHash).toBeUndefined();

      adminAccessToken = res.body.accessToken;
      adminRefreshToken = res.body.refreshToken;
    });

    it('should log in viewer user successfully', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ email: 'viewer@acmesaas.in', password: 'ViewerPassword123!' })
        .expect(200);

      viewerAccessToken = res.body.accessToken;
    });

    it('should return 401 on invalid password', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ email: 'admin@acmesaas.in', password: 'WrongPassword!' })
        .expect(401);
    });

    it('should return 400 on invalid email DTO format', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ email: 'not-an-email', password: 'Short' })
        .expect(400);
    });
  });

  describe('2. POST /api/v1/auth/refresh', () => {
    it('should rotate refresh token and issue new access token', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/v1/auth/refresh')
        .send({ refreshToken: adminRefreshToken })
        .expect(200);

      expect(res.body.accessToken).toBeDefined();
      expect(res.body.refreshToken).toBeDefined();
      expect(res.body.refreshToken).not.toBe(adminRefreshToken);
    });

    it('should return 401 when attempting to reuse the old refresh token', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/auth/refresh')
        .send({ refreshToken: adminRefreshToken })
        .expect(401);
    });
  });

  describe('3. GET /api/v1/users/me (JWT Protected)', () => {
    it('should return user profile when authenticated with Bearer token', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/users/me')
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .expect(200);

      expect(res.body.email).toBe('admin@acmesaas.in');
      expect(res.body.role).toBe(UserRole.ADMIN);
      expect(res.body.passwordHash).toBeUndefined();
    });

    it('should return 401 when Authorization header is missing', async () => {
      await request(app.getHttpServer()).get('/api/v1/users/me').expect(401);
    });

    it('should return 401 when Authorization header has invalid token', async () => {
      await request(app.getHttpServer())
        .get('/api/v1/users/me')
        .set('Authorization', 'Bearer invalid.token.value')
        .expect(401);
    });
  });

  describe('4. RBAC Authorization (RolesGuard)', () => {
    it('should allow ADMIN to list organization users', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/users')
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .expect(200);

      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBe(2);
    });

    it('should return 403 Forbidden when VIEWER attempts restricted action', async () => {
      await request(app.getHttpServer())
        .get('/api/v1/users')
        .set('Authorization', `Bearer ${viewerAccessToken}`)
        .expect(403);
    });

    it('should allow ADMIN to provision new organization user', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/v1/users')
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .send({
          email: 'newoperator@acmesaas.in',
          fullName: 'New Operator',
          password: 'SecurePassword123!',
          role: UserRole.OPERATOR,
        })
        .expect(201);

      expect(res.body.email).toBe('newoperator@acmesaas.in');
      expect(res.body.role).toBe(UserRole.OPERATOR);
    });

    it('should return 403 Forbidden when non-ADMIN attempts to provision user', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/users')
        .set('Authorization', `Bearer ${viewerAccessToken}`)
        .send({
          email: 'another@acmesaas.in',
          fullName: 'Another User',
          password: 'SecurePassword123!',
          role: UserRole.OPERATOR,
        })
        .expect(403);
    });
  });

  describe('5. POST /api/v1/auth/logout', () => {
    it('should successfully log out and revoke session', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/auth/logout')
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .expect(200);
    });
  });
});
