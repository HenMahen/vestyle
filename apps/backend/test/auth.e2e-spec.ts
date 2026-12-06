import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { UserRole } from '@prisma/client';
import * as argon2 from 'argon2';
import { randomUUID } from 'crypto';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import { PrismaService } from '../src/database/prisma.service';
import { EmailService } from '../src/modules/email/email.service';

interface StoredUser {
  id: string;
  name: string;
  email: string;
  phoneNumber: string | null;
  passwordHash: string;
  role: UserRole;
  createdAt: Date;
  updatedAt: Date;
}

interface StoredRefreshToken {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: Date;
  revokedAt: Date | null;
  createdAt: Date;
}

interface StoredResetToken {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: Date;
  usedAt: Date | null;
  createdAt: Date;
}

function createInMemoryPrisma() {
  const users = new Map<string, StoredUser>();
  const refreshTokens = new Map<string, StoredRefreshToken>();
  const resetTokens = new Map<string, StoredResetToken>();

  const pickFields = <T extends Record<string, unknown>>(
    record: T,
    select?: Record<string, unknown>,
  ) => {
    if (!select) return { ...record };
    const result: Record<string, unknown> = {};
    for (const key of Object.keys(select)) {
      if (key === '_count') {
        result._count = { orders: 0 };
      } else if (select[key]) {
        result[key] = record[key];
      }
    }
    return result;
  };

  return {
    isHealthy: jest.fn().mockResolvedValue(true),
    user: {
      findUnique: jest.fn(async ({ where, select }) => {
        const found = where.id
          ? users.get(where.id)
          : Array.from(users.values()).find((u) => u.email === where.email);
        if (!found) return null;
        return pickFields(found as unknown as Record<string, unknown>, select);
      }),
      create: jest.fn(async ({ data, select }) => {
        const now = new Date();
        const user: StoredUser = {
          id: randomUUID(),
          name: data.name,
          email: data.email,
          phoneNumber: data.phoneNumber ?? null,
          passwordHash: data.passwordHash,
          role: data.role ?? UserRole.CUSTOMER,
          createdAt: now,
          updatedAt: now,
        };
        users.set(user.id, user);
        return pickFields(user as unknown as Record<string, unknown>, select);
      }),
      update: jest.fn(async ({ where, data, select }) => {
        const existing = users.get(where.id);
        if (!existing) throw new Error('User not found');
        const updated: StoredUser = {
          ...existing,
          ...data,
          updatedAt: new Date(),
        };
        users.set(updated.id, updated);
        return pickFields(updated as unknown as Record<string, unknown>, select);
      }),
      findMany: jest.fn(async ({ where, select }) => {
        const list = Array.from(users.values()).filter((u) => {
          if (where?.role && u.role !== where.role) return false;
          return true;
        });
        return list.map((u) =>
          pickFields(u as unknown as Record<string, unknown>, select),
        );
      }),
      count: jest.fn(async ({ where }) => {
        return Array.from(users.values()).filter((u) =>
          where?.role ? u.role === where.role : true,
        ).length;
      }),
    },
    refreshToken: {
      create: jest.fn(async ({ data }) => {
        const token: StoredRefreshToken = {
          id: data.id ?? randomUUID(),
          userId: data.userId,
          tokenHash: data.tokenHash,
          expiresAt: data.expiresAt,
          revokedAt: null,
          createdAt: new Date(),
        };
        refreshTokens.set(token.id, token);
        return token;
      }),
      findUnique: jest.fn(async ({ where, include }) => {
        const token = refreshTokens.get(where.id);
        if (!token) return null;
        if (include?.user) {
          const user = users.get(token.userId);
          return {
            ...token,
            user: user
              ? { id: user.id, email: user.email, role: user.role }
              : null,
          };
        }
        return token;
      }),
      update: jest.fn(async ({ where, data }) => {
        const token = refreshTokens.get(where.id);
        if (!token) throw new Error('Refresh token not found');
        const updated = { ...token, ...data };
        refreshTokens.set(updated.id, updated);
        return updated;
      }),
      updateMany: jest.fn(async ({ where, data }) => {
        let count = 0;
        for (const [id, token] of refreshTokens.entries()) {
          const matchId = where.id ? token.id === where.id : true;
          const matchUser = where.userId ? token.userId === where.userId : true;
          const matchRevoked =
            where.revokedAt === null ? token.revokedAt === null : true;
          if (matchId && matchUser && matchRevoked) {
            refreshTokens.set(id, { ...token, ...data });
            count += 1;
          }
        }
        return { count };
      }),
    },
    passwordResetToken: {
      create: jest.fn(async ({ data }) => {
        const token: StoredResetToken = {
          id: data.id ?? randomUUID(),
          userId: data.userId,
          tokenHash: data.tokenHash,
          expiresAt: data.expiresAt,
          usedAt: null,
          createdAt: new Date(),
        };
        resetTokens.set(token.id, token);
        return token;
      }),
      findUnique: jest.fn(async ({ where }) => {
        return resetTokens.get(where.id) ?? null;
      }),
      update: jest.fn(async ({ where, data }) => {
        const token = resetTokens.get(where.id);
        if (!token) throw new Error('Reset token not found');
        const updated = { ...token, ...data };
        resetTokens.set(updated.id, updated);
        return updated;
      }),
      updateMany: jest.fn(async ({ where, data }) => {
        let count = 0;
        for (const [id, token] of resetTokens.entries()) {
          const matchUser = where.userId ? token.userId === where.userId : true;
          const matchUsed = where.usedAt === null ? token.usedAt === null : true;
          if (matchUser && matchUsed) {
            resetTokens.set(id, { ...token, ...data });
            count += 1;
          }
        }
        return { count };
      }),
    },
    $transaction: jest.fn(async (ops: Promise<unknown>[]) => Promise.all(ops)),
    _stores: { users, refreshTokens, resetTokens },
  };
}

describe('Authentication, Authorization & Profile (e2e)', () => {
  let app: INestApplication;
  let prisma: ReturnType<typeof createInMemoryPrisma>;
  let capturedResetUrl: string | null = null;
  const emailMock = {
    sendWelcomeEmail: jest.fn().mockResolvedValue(undefined),
    sendPasswordResetEmail: jest.fn(
      async (_to: string, _name: string, resetUrl: string) => {
        capturedResetUrl = resetUrl;
      },
    ),
  };

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    prisma = createInMemoryPrisma();

    // Seed one Admin account directly into the test store.
    const adminPasswordHash = await argon2.hash('AdminSecret123!');
    const adminId = randomUUID();
    prisma._stores.users.set(adminId, {
      id: adminId,
      name: 'VESTYLE Admin',
      email: 'admin@vestyle.test',
      phoneNumber: null,
      passwordHash: adminPasswordHash,
      role: UserRole.ADMIN,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(prisma)
      .overrideProvider(EmailService)
      .useValue(emailMock)
      .compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('registers a customer, rejects duplicate email and role escalation', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        name: 'Ayu Lestari',
        email: 'ayu@vestyle.test',
        password: 'CustomerPass123!',
      })
      .expect(201);

    expect(res.body.success).toBe(true);
    expect(res.body.data.user.role).toBe('CUSTOMER');
    expect(res.body.data.user.passwordHash).toBeUndefined();
    expect(emailMock.sendWelcomeEmail).toHaveBeenCalledWith(
      'ayu@vestyle.test',
      'Ayu Lestari',
    );

    // Duplicate email rejected with 409.
    await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        name: 'Duplicate Ayu',
        email: 'ayu@vestyle.test',
        password: 'CustomerPass123!',
      })
      .expect(409);

    // Non-whitelisted role field rejected with 400.
    await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        name: 'Escalator',
        email: 'escalator@vestyle.test',
        password: 'CustomerPass123!',
        role: 'ADMIN',
      })
      .expect(400);
  });

  it('enforces 401 without token, 403 for customer on admin route, and 200 for admin', async () => {
    await request(app.getHttpServer()).get('/api/v1/auth/me').expect(401);
    await request(app.getHttpServer())
      .get('/api/v1/admin/customers')
      .expect(401);

    const customerLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({
        email: 'ayu@vestyle.test',
        password: 'CustomerPass123!',
      })
      .expect(200);

    const customerToken = customerLogin.body.data.accessToken as string;

    const meRes = await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${customerToken}`)
      .expect(200);

    expect(meRes.body.data.email).toBe('ayu@vestyle.test');
    expect(meRes.body.data.passwordHash).toBeUndefined();

    // Customer cannot access Admin endpoint -> 403 Forbidden.
    await request(app.getHttpServer())
      .get('/api/v1/admin/customers')
      .set('Authorization', `Bearer ${customerToken}`)
      .expect(403);

    // Admin login & access -> 200 OK.
    const adminLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({
        email: 'admin@vestyle.test',
        password: 'AdminSecret123!',
      })
      .expect(200);

    const adminToken = adminLogin.body.data.accessToken as string;

    const customersRes = await request(app.getHttpServer())
      .get('/api/v1/admin/customers')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    expect(customersRes.body.success).toBe(true);
    expect(customersRes.body.data.length).toBeGreaterThanOrEqual(1);
    expect(customersRes.body.meta.totalItems).toBeGreaterThanOrEqual(1);
  });

  it('rotates refresh token cookie, rejects reused cookie, and revokes on logout', async () => {
    const loginRes = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({
        email: 'ayu@vestyle.test',
        password: 'CustomerPass123!',
      })
      .expect(200);

    const setCookies = loginRes.headers['set-cookie'] as unknown as string[];
    const initialCookie = setCookies.find((c) =>
      c.startsWith('vestyle_refresh_token='),
    );
    expect(initialCookie).toBeDefined();
    expect(initialCookie).toContain('HttpOnly');

    // Reject untrusted Origin header on refresh (CSRF guard).
    await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .set('Origin', 'https://evil.example')
      .set('Cookie', [initialCookie!])
      .expect(403);

    // Valid refresh rotates cookie.
    const refreshRes = await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .set('Origin', 'http://localhost:5173')
      .set('Cookie', [initialCookie!])
      .expect(200);

    expect(refreshRes.body.data.accessToken).toBeTruthy();
    const rotatedCookies = refreshRes.headers[
      'set-cookie'
    ] as unknown as string[];
    const rotatedCookie = rotatedCookies.find((c) =>
      c.startsWith('vestyle_refresh_token='),
    );
    expect(rotatedCookie).toBeDefined();

    // Logout with rotated token revokes session.
    await request(app.getHttpServer())
      .post('/api/v1/auth/logout')
      .set('Authorization', `Bearer ${refreshRes.body.data.accessToken}`)
      .set('Cookie', [rotatedCookie!])
      .expect(200);

    // Reusing logged-out refresh token fails with 401.
    await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .set('Cookie', [rotatedCookie!])
      .expect(401);
  });

  it('updates profile and supports single-use forgot/reset password flow', async () => {
    const loginRes = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({
        email: 'ayu@vestyle.test',
        password: 'CustomerPass123!',
      })
      .expect(200);

    const accessToken = loginRes.body.data.accessToken as string;

    const patchRes = await request(app.getHttpServer())
      .patch('/api/v1/users/me')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        name: 'Ayu Updated',
        phoneNumber: '+6281234567890',
      })
      .expect(200);

    expect(patchRes.body.data.name).toBe('Ayu Updated');
    expect(patchRes.body.data.phoneNumber).toBe('+6281234567890');

    // Request password reset.
    capturedResetUrl = null;
    await request(app.getHttpServer())
      .post('/api/v1/auth/forgot-password')
      .send({ email: 'ayu@vestyle.test' })
      .expect(200);

    expect(capturedResetUrl).toBeTruthy();
    const token = new URL(capturedResetUrl!).searchParams.get('token');
    expect(token).toBeTruthy();

    // Reset password succeeds once.
    await request(app.getHttpServer())
      .post('/api/v1/auth/reset-password')
      .send({
        token,
        newPassword: 'ResetPassword456!',
      })
      .expect(200);

    // Reusing the same reset token fails with 400.
    await request(app.getHttpServer())
      .post('/api/v1/auth/reset-password')
      .send({
        token,
        newPassword: 'AnotherPassword789!',
      })
      .expect(400);

    // Old password rejected, new password accepted.
    await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({
        email: 'ayu@vestyle.test',
        password: 'CustomerPass123!',
      })
      .expect(401);

    await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({
        email: 'ayu@vestyle.test',
        password: 'ResetPassword456!',
      })
      .expect(200);
  });
});
