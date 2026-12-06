import {
  BadRequestException,
  ConflictException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { UserRole } from '@prisma/client';
import * as argon2 from 'argon2';
import { createHash, randomBytes, randomUUID } from 'crypto';
import { PrismaService } from '../../database/prisma.service';
import { EmailService } from '../email/email.service';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;
  let prismaMock: {
    user: { findUnique: jest.Mock; create: jest.Mock; update: jest.Mock };
    refreshToken: {
      create: jest.Mock;
      findUnique: jest.Mock;
      update: jest.Mock;
      updateMany: jest.Mock;
    };
    passwordResetToken: {
      create: jest.Mock;
      findUnique: jest.Mock;
      update: jest.Mock;
      updateMany: jest.Mock;
    };
    $transaction: jest.Mock;
  };
  let emailMock: {
    sendWelcomeEmail: jest.Mock;
    sendPasswordResetEmail: jest.Mock;
  };

  beforeEach(() => {
    prismaMock = {
      user: {
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
      refreshToken: {
        create: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
        updateMany: jest.fn(),
      },
      passwordResetToken: {
        create: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
        updateMany: jest.fn(),
      },
      $transaction: jest.fn((ops: Promise<unknown>[]) => Promise.all(ops)),
    };

    emailMock = {
      sendWelcomeEmail: jest.fn().mockResolvedValue(undefined),
      sendPasswordResetEmail: jest.fn().mockResolvedValue(undefined),
    };

    const configService = new ConfigService({
      JWT_ACCESS_SECRET: 'unit-test-access-secret-key-min-32-chars',
      JWT_ACCESS_EXPIRES_IN: '15m',
      JWT_REFRESH_EXPIRES_IN: '7d',
      FRONTEND_URL: 'http://localhost:5173',
    });

    service = new AuthService(
      prismaMock as unknown as PrismaService,
      new JwtService({}),
      configService,
      emailMock as unknown as EmailService,
    );
  });

  it('registers a new customer with an Argon2 hashed password and triggers welcome email', async () => {
    prismaMock.user.findUnique.mockResolvedValue(null);
    prismaMock.user.create.mockImplementation(async ({ data }) => ({
      id: 'user-uuid-1',
      name: data.name,
      email: data.email,
      role: data.role,
    }));

    const result = await service.register({
      name: 'Rina',
      email: 'rina@vestyle.test',
      password: 'StrongPassword123',
    });

    expect(result.user).toEqual({
      id: 'user-uuid-1',
      name: 'Rina',
      email: 'rina@vestyle.test',
      role: UserRole.CUSTOMER,
    });

    const createdData = prismaMock.user.create.mock.calls[0][0].data;
    expect(createdData.passwordHash).not.toBe('StrongPassword123');
    expect(await argon2.verify(createdData.passwordHash, 'StrongPassword123')).toBe(
      true,
    );
    expect(emailMock.sendWelcomeEmail).toHaveBeenCalledWith(
      'rina@vestyle.test',
      'Rina',
    );
  });

  it('rejects duplicate email registration with ConflictException', async () => {
    prismaMock.user.findUnique.mockResolvedValue({ id: 'existing-id' });

    await expect(
      service.register({
        name: 'Duplicate',
        email: 'existing@vestyle.test',
        password: 'StrongPassword123',
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('authenticates valid credentials and persists hashed refresh token', async () => {
    const hash = await argon2.hash('StrongPassword123');
    prismaMock.user.findUnique.mockResolvedValue({
      id: 'user-uuid-1',
      name: 'Rina',
      email: 'rina@vestyle.test',
      passwordHash: hash,
      role: UserRole.CUSTOMER,
    });
    prismaMock.refreshToken.create.mockResolvedValue({});

    const result = await service.login({
      email: 'rina@vestyle.test',
      password: 'StrongPassword123',
      rememberMe: true,
    });

    expect(result.accessToken).toBeTruthy();
    expect(result.refreshToken).toContain('.');
    expect(result.user.email).toBe('rina@vestyle.test');
    expect(prismaMock.refreshToken.create).toHaveBeenCalledTimes(1);
  });

  it('rejects invalid password on login with UnauthorizedException', async () => {
    const hash = await argon2.hash('CorrectPassword123');
    prismaMock.user.findUnique.mockResolvedValue({
      id: 'user-uuid-1',
      name: 'Rina',
      email: 'rina@vestyle.test',
      passwordHash: hash,
      role: UserRole.CUSTOMER,
    });

    await expect(
      service.login({
        email: 'rina@vestyle.test',
        password: 'WrongPassword123',
      }),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('revokes all active sessions when a revoked refresh token is reused', async () => {
    const tokenId = randomUUID();
    const secret = randomBytes(32).toString('hex');
    const tokenHash = createHash('sha256').update(secret).digest('hex');

    prismaMock.refreshToken.findUnique.mockResolvedValue({
      id: tokenId,
      userId: 'user-uuid-1',
      tokenHash,
      revokedAt: new Date(Date.now() - 10_000),
      expiresAt: new Date(Date.now() + 60_000),
      user: {
        id: 'user-uuid-1',
        email: 'rina@vestyle.test',
        role: UserRole.CUSTOMER,
      },
    });
    prismaMock.refreshToken.updateMany.mockResolvedValue({ count: 1 });

    await expect(service.refresh(`${tokenId}.${secret}`)).rejects.toThrow(
      UnauthorizedException,
    );
    expect(prismaMock.refreshToken.updateMany).toHaveBeenCalledTimes(1);
  });

  it('rejects expired password reset token with BadRequestException', async () => {
    const tokenId = randomUUID();
    const secret = randomBytes(32).toString('hex');
    const tokenHash = createHash('sha256').update(secret).digest('hex');

    prismaMock.passwordResetToken.findUnique.mockResolvedValue({
      id: tokenId,
      userId: 'user-uuid-1',
      tokenHash,
      usedAt: null,
      expiresAt: new Date(Date.now() - 1000),
    });

    await expect(
      service.resetPassword({
        token: `${tokenId}.${secret}`,
        newPassword: 'NewStrongPassword123',
      }),
    ).rejects.toThrow(BadRequestException);
  });
});
