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

interface MemUser {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
}

interface MemAddress {
  id: string;
  userId: string;
  label: string;
  recipientName: string;
  phoneNumber: string;
  addressLine: string;
  city: string;
  province: string;
  postalCode: string;
  isDefault: boolean;
  createdAt: Date;
  updatedAt: Date;
}

function createAddressesPrismaHarness() {
  const users = new Map<string, MemUser>();
  const addresses = new Map<string, MemAddress>();

  const harness = {
    isHealthy: jest.fn().mockResolvedValue(true),
    user: {
      findUnique: jest.fn(async ({ where }) =>
        Array.from(users.values()).find((u) =>
          where.id ? u.id === where.id : u.email === where.email,
        ) ?? null,
      ),
    },
    refreshToken: {
      create: jest.fn(async ({ data }) => data),
    },
    address: {
      findMany: jest.fn(async ({ where }) =>
        Array.from(addresses.values())
          .filter((a) => a.userId === where.userId)
          .sort((a, b) => Number(b.isDefault) - Number(a.isDefault)),
      ),
      findUnique: jest.fn(async ({ where }) => addresses.get(where.id) ?? null),
      count: jest.fn(async ({ where }) =>
        Array.from(addresses.values()).filter((a) => a.userId === where.userId)
          .length,
      ),
      create: jest.fn(async ({ data }) => {
        const now = new Date();
        const address: MemAddress = {
          id: randomUUID(),
          ...data,
          createdAt: now,
          updatedAt: now,
        };
        addresses.set(address.id, address);
        return address;
      }),
      update: jest.fn(async ({ where, data }) => {
        const existing = addresses.get(where.id)!;
        const updated = { ...existing, ...data, updatedAt: new Date() };
        addresses.set(updated.id, updated);
        return updated;
      }),
      updateMany: jest.fn(async ({ where, data }) => {
        let count = 0;
        for (const [id, addr] of addresses.entries()) {
          if (addr.userId !== where.userId) continue;
          if (where.isDefault !== undefined && addr.isDefault !== where.isDefault) {
            continue;
          }
          if (where.id?.not && addr.id === where.id.not) continue;
          addresses.set(id, { ...addr, ...data });
          count += 1;
        }
        return { count };
      }),
      delete: jest.fn(async ({ where }) => {
        addresses.delete(where.id);
      }),
    },
    $transaction: jest.fn(),
    _users: users,
  };

  harness.$transaction.mockImplementation(async (cb: (tx: unknown) => Promise<unknown>) =>
    cb(harness),
  );

  return harness;
}

describe('Addresses Management & Ownership (e2e)', () => {
  let app: INestApplication;
  let prisma: ReturnType<typeof createAddressesPrismaHarness>;
  let customerAToken: string;
  let customerBToken: string;
  let adminToken: string;

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    prisma = createAddressesPrismaHarness();

    const hash = await argon2.hash('Password123!');
    const aId = randomUUID();
    const bId = randomUUID();
    const adminId = randomUUID();

    prisma._users.set(aId, {
      id: aId,
      name: 'Customer A',
      email: 'a@addr.test',
      passwordHash: hash,
      role: UserRole.CUSTOMER,
    });
    prisma._users.set(bId, {
      id: bId,
      name: 'Customer B',
      email: 'b@addr.test',
      passwordHash: hash,
      role: UserRole.CUSTOMER,
    });
    prisma._users.set(adminId, {
      id: adminId,
      name: 'Admin',
      email: 'admin@addr.test',
      passwordHash: hash,
      role: UserRole.ADMIN,
    });

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(prisma)
      .overrideProvider(EmailService)
      .useValue({
        sendWelcomeEmail: jest.fn(),
        sendPasswordResetEmail: jest.fn(),
      })
      .compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();

    customerAToken = (
      await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ email: 'a@addr.test', password: 'Password123!' })
    ).body.data.accessToken as string;

    customerBToken = (
      await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ email: 'b@addr.test', password: 'Password123!' })
    ).body.data.accessToken as string;

    adminToken = (
      await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ email: 'admin@addr.test', password: 'Password123!' })
    ).body.data.accessToken as string;
  });

  afterAll(async () => {
    await app.close();
  });

  it('enforces auth, customer role, 5-digit postal code, default switching, and ownership isolation', async () => {
    await request(app.getHttpServer()).get('/api/v1/addresses').expect(401);

    // Admin cannot use customer shipping address endpoints -> 403.
    await request(app.getHttpServer())
      .get('/api/v1/addresses')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(403);

    // Invalid postal code -> 400.
    await request(app.getHttpServer())
      .post('/api/v1/addresses')
      .set('Authorization', `Bearer ${customerAToken}`)
      .send({
        label: 'Home',
        recipientName: 'Customer A',
        phoneNumber: '081234567890',
        addressLine: 'Jl. Diponegoro No. 12',
        city: 'Surabaya',
        province: 'East Java',
        postalCode: '123',
      })
      .expect(400);

    // First address becomes default automatically.
    const addr1 = await request(app.getHttpServer())
      .post('/api/v1/addresses')
      .set('Authorization', `Bearer ${customerAToken}`)
      .send({
        label: 'Home',
        recipientName: 'Customer A',
        phoneNumber: '081234567890',
        addressLine: 'Jl. Diponegoro No. 12',
        city: 'Surabaya',
        province: 'East Java',
        postalCode: '60111',
      })
      .expect(201);

    expect(addr1.body.data.isDefault).toBe(true);
    const addr1Id = addr1.body.data.id as string;

    // Customer B cannot read, edit, or delete Customer A's address -> 403.
    await request(app.getHttpServer())
      .get(`/api/v1/addresses/${addr1Id}`)
      .set('Authorization', `Bearer ${customerBToken}`)
      .expect(403);

    await request(app.getHttpServer())
      .patch(`/api/v1/addresses/${addr1Id}`)
      .set('Authorization', `Bearer ${customerBToken}`)
      .send({ label: 'Hijacked' })
      .expect(403);

    await request(app.getHttpServer())
      .delete(`/api/v1/addresses/${addr1Id}`)
      .set('Authorization', `Bearer ${customerBToken}`)
      .expect(403);

    // Second address set as default unsets first address.
    const addr2 = await request(app.getHttpServer())
      .post('/api/v1/addresses')
      .set('Authorization', `Bearer ${customerAToken}`)
      .send({
        label: 'Office',
        recipientName: 'Customer A',
        phoneNumber: '081299998888',
        addressLine: 'Jl. Sudirman No. 45',
        city: 'Jakarta',
        province: 'DKI Jakarta',
        postalCode: '10210',
        isDefault: false,
      })
      .expect(201);
    const addr2Id = addr2.body.data.id as string;
    expect(addr2.body.data.isDefault).toBe(false);

    await request(app.getHttpServer())
      .patch(`/api/v1/addresses/${addr2Id}/default`)
      .set('Authorization', `Bearer ${customerAToken}`)
      .expect(200);

    const listRes = await request(app.getHttpServer())
      .get('/api/v1/addresses')
      .set('Authorization', `Bearer ${customerAToken}`)
      .expect(200);

    const defaults = (listRes.body.data as Array<{ id: string; isDefault: boolean }>).filter(
      (a) => a.isDefault,
    );
    expect(defaults).toHaveLength(1);
    expect(defaults[0].id).toBe(addr2Id);

    // Delete works for owner.
    await request(app.getHttpServer())
      .delete(`/api/v1/addresses/${addr1Id}`)
      .set('Authorization', `Bearer ${customerAToken}`)
      .expect(200);
  });
});
