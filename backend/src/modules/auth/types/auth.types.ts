import { UserRole } from '@prisma/client';

export interface JwtPayload {
  sub: string;
  organizationId: string;
  email: string;
  role: UserRole;
  iat?: number;
  exp?: number;
}

export interface AuthenticatedUser {
  userId: string;
  organizationId: string;
  email: string;
  role: UserRole;
}
