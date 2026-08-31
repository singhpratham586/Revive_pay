import { ApiProperty } from '@nestjs/swagger';
import { UserResponseDto } from '../../users/dto/user-response.dto';

export class AuthResponseDto {
  @ApiProperty({ example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...', description: 'Short-lived JWT access token' })
  accessToken: string;

  @ApiProperty({ example: '8f92b47e2c918374a91b8273645e9182...', description: 'Opaque rotating refresh token' })
  refreshToken: string;

  @ApiProperty({ example: 900, description: 'Access token expiration time in seconds' })
  expiresIn: number;

  @ApiProperty({ example: 'Bearer', description: 'Token authorization scheme' })
  tokenType: string;

  @ApiProperty({ type: UserResponseDto, description: 'Authenticated user profile' })
  user: UserResponseDto;
}
