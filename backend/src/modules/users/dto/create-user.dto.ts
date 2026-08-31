import { ApiProperty } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { IsEmail, IsEnum, IsNotEmpty, IsString, MinLength, MaxLength } from 'class-validator';

export class CreateUserDto {
  @ApiProperty({ example: 'priya.finance@acmesaas.in', description: 'User email address' })
  @IsEmail({}, { message: 'Please provide a valid email address' })
  @IsNotEmpty({ message: 'Email is required' })
  email: string;

  @ApiProperty({ example: 'Priya Sharma', description: 'Full name' })
  @IsString({ message: 'Full name must be a string' })
  @IsNotEmpty({ message: 'Full name is required' })
  fullName: string;

  @ApiProperty({ example: 'SecurePassword123!', description: 'Initial account password' })
  @IsString()
  @IsNotEmpty({ message: 'Password is required' })
  @MinLength(6, { message: 'Password must be at least 6 characters long' })
  @MaxLength(100, { message: 'Password cannot exceed 100 characters' })
  password: string;

  @ApiProperty({ enum: UserRole, example: UserRole.OPERATOR, description: 'Role to assign within organization' })
  @IsEnum(UserRole, { message: 'Role must be one of ADMIN, OPERATOR, AUDITOR, VIEWER' })
  @IsNotEmpty({ message: 'Role is required' })
  role: UserRole;
}
