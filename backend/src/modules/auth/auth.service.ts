import {
  Injectable,
  UnauthorizedException,
  Logger,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';
import { PrismaService } from '../../common/prisma/prisma.service';
import { LoginDto } from './dto/login.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { AuthResponseDto } from './dto/auth-response.dto';
import { JwtPayload } from './types/auth.types';
import { UserResponseDto } from '../users/dto/user-response.dto';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private readonly jwtSecret: string;
  private readonly jwtAccessExpiresIn: string;
  private readonly jwtRefreshExpiresInDays: number;

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {
    this.jwtSecret = this.configService.get<string>(
      'JWT_SECRET',
      'dev_jwt_access_secret_revivepay_2026',
    );
    this.jwtAccessExpiresIn = this.configService.get<string>(
      'JWT_ACCESS_EXPIRES_IN',
      '15m',
    );
    this.jwtRefreshExpiresInDays = parseInt(
      this.configService.get<string>('JWT_REFRESH_EXPIRES_IN_DAYS', '7'),
      10,
    );
  }

  /**
   * Hashes a raw refresh token using SHA-256 before database storage
   */
  hashToken(token: string): string {
    return crypto.createHash('sha256').update(token).digest('hex');
  }

  /**
   * Validates user credentials and issues an Access + Refresh Token pair
   */
  async login(
    loginDto: LoginDto,
    userAgent?: string,
    ipAddress?: string,
  ): Promise<AuthResponseDto> {
    const { email, password } = loginDto;

    const user = await this.prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() },
    });

    // Generic error on missing user or invalid password (prevents email enumeration)
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // Generate JWT access token
    const payload: JwtPayload = {
      sub: user.id,
      organizationId: user.organizationId,
      email: user.email,
      role: user.role,
    };

    const accessToken = this.jwtService.sign(payload, {
      secret: this.jwtSecret,
      expiresIn: this.jwtAccessExpiresIn,
    });

    // Generate random opaque refresh token
    const rawRefreshToken = crypto.randomBytes(40).toString('hex');
    const tokenHash = this.hashToken(rawRefreshToken);
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + this.jwtRefreshExpiresInDays);

    // Save refresh session in DB
    await this.prisma.refreshSession.create({
      data: {
        organizationId: user.organizationId,
        userId: user.id,
        tokenHash,
        expiresAt,
        userAgent,
        ipAddress,
      },
    });

    const userResponse: UserResponseDto = {
      id: user.id,
      organizationId: user.organizationId,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      createdAt: user.createdAt,
    };

    return {
      accessToken,
      refreshToken: rawRefreshToken,
      expiresIn: 900, // 15 minutes in seconds
      tokenType: 'Bearer',
      user: userResponse,
    };
  }

  /**
   * Refreshes access token with full Refresh Token Rotation and Reuse Detection
   */
  async refresh(
    refreshTokenDto: RefreshTokenDto,
    userAgent?: string,
    ipAddress?: string,
  ): Promise<AuthResponseDto> {
    const { refreshToken } = refreshTokenDto;
    const tokenHash = this.hashToken(refreshToken);

    const session = await this.prisma.refreshSession.findUnique({
      where: { tokenHash },
      include: { user: true },
    });

    // Case 1: Unknown refresh token
    if (!session) {
      throw new UnauthorizedException('Invalid or unrecognized refresh token');
    }

    // Case 2: REUSE DETECTION!
    // If a session has already been revoked or rotated, an attacker/replay is attempting reuse.
    // Invalidate ALL active sessions for this user immediately!
    if (session.revokedAt) {
      this.logger.warn(
        `🚨 REFRESH TOKEN REUSE DETECTED for user ${session.userId}! Revoking all active sessions.`,
      );
      await this.prisma.refreshSession.updateMany({
        where: { userId: session.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      throw new UnauthorizedException('Compromised refresh token: session family revoked');
    }

    // Case 3: Expired refresh token
    if (new Date() > session.expiresAt) {
      await this.prisma.refreshSession.update({
        where: { id: session.id },
        data: { revokedAt: new Date() },
      });
      throw new UnauthorizedException('Refresh token has expired, please log in again');
    }

    // Case 4: Valid session -> Rotate Token
    const user = session.user;

    // Invalidate current refresh token
    await this.prisma.refreshSession.update({
      where: { id: session.id },
      data: { revokedAt: new Date() },
    });

    // Generate new Access Token
    const payload: JwtPayload = {
      sub: user.id,
      organizationId: user.organizationId,
      email: user.email,
      role: user.role,
    };

    const accessToken = this.jwtService.sign(payload, {
      secret: this.jwtSecret,
      expiresIn: this.jwtAccessExpiresIn,
    });

    // Generate new Refresh Token (rotated)
    const newRawRefreshToken = crypto.randomBytes(40).toString('hex');
    const newTokenHash = this.hashToken(newRawRefreshToken);
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + this.jwtRefreshExpiresInDays);

    await this.prisma.refreshSession.create({
      data: {
        organizationId: user.organizationId,
        userId: user.id,
        tokenHash: newTokenHash,
        expiresAt,
        rotatedFromId: session.id,
        userAgent,
        ipAddress,
      },
    });

    const userResponse: UserResponseDto = {
      id: user.id,
      organizationId: user.organizationId,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      createdAt: user.createdAt,
    };

    return {
      accessToken,
      refreshToken: newRawRefreshToken,
      expiresIn: 900,
      tokenType: 'Bearer',
      user: userResponse,
    };
  }

  /**
   * Logs out the user by revoking the refresh session
   */
  async logout(userId: string, refreshToken?: string): Promise<{ message: string }> {
    if (refreshToken) {
      const tokenHash = this.hashToken(refreshToken);
      await this.prisma.refreshSession.updateMany({
        where: { userId, tokenHash, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    } else {
      // If no specific token supplied, revoke all active refresh sessions for user
      await this.prisma.refreshSession.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }

    return { message: 'Successfully logged out' };
  }
}
