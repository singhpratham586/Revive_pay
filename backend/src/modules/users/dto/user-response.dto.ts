import { ApiProperty } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';

export class UserResponseDto {
  @ApiProperty({ example: 'usr_admin_01', description: 'Unique user identifier' })
  id: string;

  @ApiProperty({ example: 'org_revivepay_acme_01', description: 'Tenant organization identifier' })
  organizationId: string;

  @ApiProperty({ example: 'admin@acmesaas.in', description: 'User email address' })
  email: string;

  @ApiProperty({ example: 'Pratham Singh Bisht', description: 'Full name' })
  fullName: string;

  @ApiProperty({ enum: UserRole, example: UserRole.ADMIN, description: 'Assigned RBAC role' })
  role: UserRole;

  @ApiProperty({ example: '2026-08-31T06:00:00.000Z', description: 'Account creation timestamp' })
  createdAt: Date;
}
