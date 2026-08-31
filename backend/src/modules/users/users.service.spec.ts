import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { UsersService } from './users.service';
import { PrismaService } from '../../common/prisma/prisma.service';
import { UserRole } from '@prisma/client';

describe('UsersService (Multi-Tenancy Isolation Unit Tests)', () => {
  let usersService: UsersService;
  let prisma: PrismaService;

  const mockOrgAUsers = [
    { id: 'usr_org_a_1', organizationId: 'org_A', email: 'admin@orgA.com', fullName: 'User A1', role: UserRole.ADMIN, createdAt: new Date() },
    { id: 'usr_org_a_2', organizationId: 'org_A', email: 'op@orgA.com', fullName: 'User A2', role: UserRole.OPERATOR, createdAt: new Date() },
  ];

  const mockOrgBUsers = [
    { id: 'usr_org_b_1', organizationId: 'org_B', email: 'admin@orgB.com', fullName: 'User B1', role: UserRole.ADMIN, createdAt: new Date() },
  ];

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        {
          provide: PrismaService,
          useValue: {
            user: {
              findFirst: jest.fn(async ({ where }) => {
                if (where.organizationId === 'org_A' && where.id === 'usr_org_a_1') {
                  return mockOrgAUsers[0];
                }
                return null;
              }),
              findMany: jest.fn(async ({ where }) => {
                if (where.organizationId === 'org_A') return mockOrgAUsers;
                if (where.organizationId === 'org_B') return mockOrgBUsers;
                return [];
              }),
            },
          },
        },
      ],
    }).compile();

    usersService = module.get<UsersService>(UsersService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  describe('Multi-Tenant Query Scoping', () => {
    it('Req 23 & 25: Queries strictly scope to authenticated organizationId', async () => {
      const orgAUsers = await usersService.findAllByOrg('org_A');
      expect(orgAUsers.length).toBe(2);
      expect(orgAUsers.every((u) => u.organizationId === 'org_A')).toBe(true);

      const orgBUsers = await usersService.findAllByOrg('org_B');
      expect(orgBUsers.length).toBe(1);
      expect(orgBUsers.every((u) => u.organizationId === 'org_B')).toBe(true);
    });

    it('Req 24: User from Org B cannot retrieve profile of Org A user', async () => {
      await expect(
        usersService.getMe('usr_org_a_1', 'org_B'), // Attacker attempts cross-tenant query
      ).rejects.toThrow(NotFoundException);
    });
  });
});
