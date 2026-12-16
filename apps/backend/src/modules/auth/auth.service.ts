import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { UserRole } from '@prisma/client';
import * as argon2 from 'argon2';
import { createHash, randomBytes, randomUUID, timingSafeEqual } from 'crypto';
import { PASSWORD_RESET_TOKEN_MINUTES } from '../../common/constants/app.constants';
import { PrismaService } from '../../database/prisma.service';
import { EmailService } from '../email/email.service';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { JwtAccessPayload } from './strategies/jwt.strategy';

export interface PublicUserSummary {
  id: string;
  name: string;
  email: string;
  phoneNumber?: string | null;
  role: UserRole;
}

export interface LoginResult {
  accessToken: string;
  refreshToken: string;
  refreshMaxAgeMs: number;
  rememberMe: boolean;
  user: PublicUserSummary;
}

export interface RefreshResult {
  accessToken: string;
  refreshToken: string;
  refreshMaxAgeMs: number;
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function parseDurationToMs(value: string, fallbackMs: number): number {
  const match = /^(\d+)([smhd])$/i.exec(value.trim());
  if (!match) {
    return fallbackMs;
  }

  const amount = Number(match[1]);
  const unit = match[2].toLowerCase();
  const multipliers: Record<string, number> = {
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000,
  };

  return amount * (multipliers[unit] ?? 1000);
}

@Injectable()
export class AuthService {
  private readonly accessExpiresInSeconds: number;
  private readonly refreshExpiresMs: number;

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly emailService: EmailService,
  ) {
    const accessExpires =
      this.configService.get<string>('JWT_ACCESS_EXPIRES_IN') || '15m';
    const refreshExpires =
      this.configService.get<string>('JWT_REFRESH_EXPIRES_IN') || '7d';

    this.accessExpiresInSeconds = Math.max(
      60,
      Math.floor(parseDurationToMs(accessExpires, 15 * 60 * 1000) / 1000),
    );
    this.refreshExpiresMs = parseDurationToMs(
      refreshExpires,
      7 * 24 * 60 * 60 * 1000,
    );
  }

  async register(dto: RegisterDto): Promise<{ user: PublicUserSummary }> {
    const existing = await this.prisma.user.findUnique({
      where: { email: dto.email },
      select: { id: true },
    });

    if (existing) {
      throw new ConflictException('Email is already registered');
    }

    const passwordHash = await argon2.hash(dto.password);

    const user = await this.prisma.user.create({
      data: {
        name: dto.name,
        email: dto.email,
        passwordHash,
        role: UserRole.CUSTOMER,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
      },
    });

    await this.emailService.sendWelcomeEmail(user.email, user.name);

    return { user };
  }

  async login(dto: LoginDto): Promise<LoginResult> {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const validPassword = await argon2.verify(user.passwordHash, dto.password);
    if (!validPassword) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const accessToken = await this.signAccessToken(
      user.id,
      user.email,
      user.role,
    );
    const { rawToken, tokenId, tokenHash, expiresAt } =
      this.createOpaqueToken(this.refreshExpiresMs);

    await this.prisma.refreshToken.create({
      data: {
        id: tokenId,
        userId: user.id,
        tokenHash,
        expiresAt,
      },
    });

    return {
      accessToken,
      refreshToken: rawToken,
      refreshMaxAgeMs: this.refreshExpiresMs,
      rememberMe: dto.rememberMe ?? true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    };
  }

  async loginAdmin(dto: LoginDto): Promise<LoginResult> {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });

    if (!user || user.role !== UserRole.ADMIN) {
      throw new UnauthorizedException('Invalid admin email or password');
    }

    const validPassword = await argon2.verify(user.passwordHash, dto.password);
    if (!validPassword) {
      throw new UnauthorizedException('Invalid admin email or password');
    }

    const accessToken = await this.signAccessToken(
      user.id,
      user.email,
      user.role,
    );
    const { rawToken, tokenId, tokenHash, expiresAt } =
      this.createOpaqueToken(this.refreshExpiresMs);

    await this.prisma.refreshToken.create({
      data: {
        id: tokenId,
        userId: user.id,
        tokenHash,
        expiresAt,
      },
    });

    return {
      accessToken,
      refreshToken: rawToken,
      refreshMaxAgeMs: this.refreshExpiresMs,
      rememberMe: dto.rememberMe ?? false,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    };
  }

  async refresh(rawRefreshToken: string | undefined): Promise<RefreshResult> {
    const parsed = this.parseOpaqueToken(rawRefreshToken);
    if (!parsed) {
      throw new UnauthorizedException('Invalid or missing refresh token');
    }

    const stored = await this.prisma.refreshToken.findUnique({
      where: { id: parsed.tokenId },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            role: true,
          },
        },
      },
    });

    if (!stored) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const now = new Date();
    const secretMatches = this.verifySecretHash(parsed.secret, stored.tokenHash);

    if (!secretMatches) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    if (stored.revokedAt) {
      // Revoked token reuse indicates possible theft; revoke all active sessions for this user.
      await this.prisma.refreshToken.updateMany({
        where: { userId: stored.userId, revokedAt: null },
        data: { revokedAt: now },
      });
      throw new UnauthorizedException('Refresh token has been revoked');
    }

    if (stored.expiresAt <= now) {
      await this.prisma.refreshToken.update({
        where: { id: stored.id },
        data: { revokedAt: now },
      });
      throw new UnauthorizedException('Refresh token has expired');
    }

    const rotated = this.createOpaqueToken(this.refreshExpiresMs);

    await this.prisma.$transaction([
      this.prisma.refreshToken.update({
        where: { id: stored.id },
        data: { revokedAt: now },
      }),
      this.prisma.refreshToken.create({
        data: {
          id: rotated.tokenId,
          userId: stored.user.id,
          tokenHash: rotated.tokenHash,
          expiresAt: rotated.expiresAt,
        },
      }),
    ]);

    const accessToken = await this.signAccessToken(
      stored.user.id,
      stored.user.email,
      stored.user.role,
    );

    return {
      accessToken,
      refreshToken: rotated.rawToken,
      refreshMaxAgeMs: this.refreshExpiresMs,
    };
  }

  async logout(userId: string, rawRefreshToken?: string): Promise<void> {
    const parsed = this.parseOpaqueToken(rawRefreshToken);
    if (!parsed) {
      return;
    }

    await this.prisma.refreshToken.updateMany({
      where: {
        id: parsed.tokenId,
        userId,
        revokedAt: null,
      },
      data: {
        revokedAt: new Date(),
      },
    });
  }

  async getMe(userId: string): Promise<PublicUserSummary> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        phoneNumber: true,
        role: true,
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return user;
  }

  async forgotPassword(dto: ForgotPasswordDto): Promise<void> {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
      select: { id: true, name: true, email: true },
    });

    if (!user) {
      return;
    }

    const now = new Date();
    const resetTtlMs = PASSWORD_RESET_TOKEN_MINUTES * 60 * 1000;
    const resetToken = this.createOpaqueToken(resetTtlMs);

    await this.prisma.$transaction([
      this.prisma.passwordResetToken.updateMany({
        where: { userId: user.id, usedAt: null },
        data: { usedAt: now },
      }),
      this.prisma.passwordResetToken.create({
        data: {
          id: resetToken.tokenId,
          userId: user.id,
          tokenHash: resetToken.tokenHash,
          expiresAt: resetToken.expiresAt,
        },
      }),
    ]);

    const frontendUrl = (
      this.configService.get<string>('FRONTEND_URL') || 'http://localhost:5173'
    ).replace(/\/$/, '');
    const resetUrl = `${frontendUrl}/reset-password?token=${encodeURIComponent(resetToken.rawToken)}`;

    await this.emailService.sendPasswordResetEmail(
      user.email,
      user.name,
      resetUrl,
    );
  }

  async resetPassword(dto: ResetPasswordDto): Promise<void> {
    const parsed = this.parseOpaqueToken(dto.token);
    if (!parsed) {
      throw new BadRequestException('Invalid or expired password reset token');
    }

    const stored = await this.prisma.passwordResetToken.findUnique({
      where: { id: parsed.tokenId },
    });

    const now = new Date();
    if (
      !stored ||
      stored.usedAt !== null ||
      stored.expiresAt <= now ||
      !this.verifySecretHash(parsed.secret, stored.tokenHash)
    ) {
      throw new BadRequestException('Invalid or expired password reset token');
    }

    const newPasswordHash = await argon2.hash(dto.newPassword);

    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: stored.userId },
        data: { passwordHash: newPasswordHash },
      }),
      this.prisma.passwordResetToken.update({
        where: { id: stored.id },
        data: { usedAt: now },
      }),
      this.prisma.refreshToken.updateMany({
        where: { userId: stored.userId, revokedAt: null },
        data: { revokedAt: now },
      }),
    ]);
  }

  private async signAccessToken(
    userId: string,
    email: string,
    role: UserRole,
  ): Promise<string> {
    const payload: JwtAccessPayload = {
      sub: userId,
      email,
      role,
    };

    return this.jwtService.signAsync(payload, {
      secret: this.configService.getOrThrow<string>('JWT_ACCESS_SECRET'),
      expiresIn: this.accessExpiresInSeconds,
    });
  }

  private createOpaqueToken(ttlMs: number): {
    tokenId: string;
    rawToken: string;
    tokenHash: string;
    expiresAt: Date;
  } {
    const tokenId = randomUUID();
    const secret = randomBytes(32).toString('hex');
    const tokenHash = this.hashSecret(secret);
    const expiresAt = new Date(Date.now() + ttlMs);

    return {
      tokenId,
      rawToken: `${tokenId}.${secret}`,
      tokenHash,
      expiresAt,
    };
  }

  private parseOpaqueToken(
    rawToken?: string,
  ): { tokenId: string; secret: string } | null {
    if (!rawToken || typeof rawToken !== 'string') {
      return null;
    }

    const parts = rawToken.split('.');
    if (parts.length !== 2) {
      return null;
    }

    const [tokenId, secret] = parts;
    if (!UUID_REGEX.test(tokenId) || secret.length < 32) {
      return null;
    }

    return { tokenId, secret };
  }

  private hashSecret(secret: string): string {
    return createHash('sha256').update(secret).digest('hex');
  }

  private verifySecretHash(secret: string, expectedHash: string): boolean {
    const actualBuffer = Buffer.from(this.hashSecret(secret), 'hex');
    const expectedBuffer = Buffer.from(expectedHash, 'hex');

    if (actualBuffer.length !== expectedBuffer.length) {
      return false;
    }

    return timingSafeEqual(actualBuffer, expectedBuffer);
  }
}
