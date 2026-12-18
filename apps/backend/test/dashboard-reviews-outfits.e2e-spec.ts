import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import {
  GenderTag,
  OrderRefundStatus,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  ProductStatus,
  UserRole,
} from '@prisma/client';
import * as argon2 from 'argon2';
import { randomUUID } from 'crypto';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import { PrismaService } from '../src/database/prisma.service';
import { EmailService } from '../src/modules/email/email.service';
import { UploadsService } from '../src/modules/uploads/uploads.service';

const VALID_PNG_BUFFER = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49,
  0x48, 0x44, 0x52,
]);

function createPhase6PrismaHarness() {
  const users = new Map<
    string,
    {
      id: string;
      name: string;
      email: string;
      phoneNumber: string | null;
      passwordHash: string;
      role: UserRole;
      createdAt: Date;
    }
  >();
  const products = new Map<
    string,
    {
      id: string;
      name: string;
      slug: string;
      status: ProductStatus;
      basePrice: number;
      category: { id: string; name: string; slug: string };
      subcategory: { id: string; name: string; slug: string };
      images: Array<{ filePath: string; isPrimary: boolean; sortOrder: number }>;
      variants: Array<{
        id: string;
        productId: string;
        sku: string;
        size: string | null;
        color: string | null;
        price: number;
        stockOnHand: number;
        stockReserved: number;
        isActive: boolean;
      }>;
    }
  >();
  const orders = new Map<
    string,
    {
      id: string;
      orderNumber: string;
      userId: string;
      status: OrderStatus;
      paymentStatus: PaymentStatus;
      refundStatus: OrderRefundStatus;
      totalAmount: number;
      createdAt: Date;
    }
  >();
  const orderItems = new Map<
    string,
    {
      id: string;
      orderId: string;
      productId: string;
      productName: string;
      size: string | null;
      color: string | null;
      quantity: number;
      subtotal: number;
    }
  >();
  const reviews = new Map<
    string,
    {
      id: string;
      userId: string;
      orderItemId: string;
      rating: number;
      comment: string;
      createdAt: Date;
      updatedAt: Date;
    }
  >();
  const reviewReplies = new Map<
    string,
    {
      id: string;
      reviewId: string;
      adminId: string;
      reply: string;
      createdAt: Date;
      updatedAt: Date;
    }
  >();
  const outfits = new Map<
    string,
    {
      id: string;
      createdBy: string;
      name: string;
      slug: string;
      description: string | null;
      genderTag: GenderTag;
      coverImagePath: string | null;
      status: ProductStatus;
      createdAt: Date;
      updatedAt: Date;
      productIds: string[];
    }
  >();
  let storeSetting = {
    id: randomUUID(),
    storeName: 'VESTYLE',
    currency: 'IDR',
    flatShippingFee: 15000,
    supportContact: 'support@vestyle.local',
    dispatchAddress: 'Surabaya Hub',
    updatedAt: new Date(),
  };

  function hydrateReview(review: {
    id: string;
    userId: string;
    orderItemId: string;
    rating: number;
    comment: string;
    createdAt: Date;
    updatedAt: Date;
  }) {
    const user = users.get(review.userId)!;
    const item = orderItems.get(review.orderItemId)!;
    const order = orders.get(item.orderId)!;
    const reply = Array.from(reviewReplies.values()).find(
      (r) => r.reviewId === review.id,
    );
    return {
      ...review,
      user: { id: user.id, name: user.name },
      orderItem: {
        id: item.id,
        productId: item.productId,
        productName: item.productName,
        size: item.size,
        color: item.color,
        order: { id: order.id, orderNumber: order.orderNumber },
      },
      reply: reply
        ? {
            ...reply,
            admin: {
              id: reply.adminId,
              name: users.get(reply.adminId)?.name ?? 'Admin',
            },
          }
        : null,
    };
  }

  function hydrateOutfit(outfit: {
    id: string;
    createdBy: string;
    name: string;
    slug: string;
    description: string | null;
    genderTag: GenderTag;
    coverImagePath: string | null;
    status: ProductStatus;
    createdAt: Date;
    updatedAt: Date;
    productIds: string[];
  }) {
    return {
      ...outfit,
      outfitProducts: outfit.productIds.map((pid, idx) => ({
        id: `${outfit.id}-${pid}`,
        outfitId: outfit.id,
        productId: pid,
        displayOrder: idx,
        product: products.get(pid)!,
      })),
    };
  }

  const harness = {
    isHealthy: jest.fn().mockResolvedValue(true),
    user: {
      findUnique: jest.fn(async ({ where }) => {
        const u = Array.from(users.values()).find((item) =>
          where.id ? item.id === where.id : item.email === where.email,
        );
        if (!u) return null;
        const userOrders = Array.from(orders.values()).filter(
          (o) => o.userId === u.id,
        );
        return {
          ...u,
          addresses: [],
          orders: userOrders,
        };
      }),
      findMany: jest.fn(async ({ where }) => {
        return Array.from(users.values())
          .filter((u) => !where?.role || u.role === where.role)
          .map((u) => {
            const userOrders = Array.from(orders.values()).filter(
              (o) => o.userId === u.id,
            );
            return {
              ...u,
              addresses: [],
              orders: userOrders,
              _count: { orders: userOrders.length },
            };
          });
      }),
      count: jest.fn(
        async ({ where } = {}) =>
          Array.from(users.values()).filter(
            (u) => !where?.role || u.role === where.role,
          ).length,
      ),
    },
    refreshToken: {
      create: jest.fn(async ({ data }) => data),
    },
    category: {
      count: jest.fn(async () => 2),
    },
    product: {
      count: jest.fn(
        async () =>
          Array.from(products.values()).filter(
            (p) => p.status === ProductStatus.ACTIVE,
          ).length,
      ),
      findMany: jest.fn(async ({ where }) => {
        const ids: string[] = where?.id?.in ?? [];
        return ids
          .map((id) => products.get(id))
          .filter((p): p is NonNullable<typeof p> => Boolean(p));
      }),
    },
    productVariant: {
      findMany: jest.fn(async () => {
        const list = [];
        for (const p of products.values()) {
          for (const v of p.variants) {
            list.push({ ...v, product: p });
          }
        }
        return list;
      }),
    },
    order: {
      findMany: jest.fn(async () =>
        Array.from(orders.values()).map((o) => ({
          ...o,
          user: users.get(o.userId)!,
          payment: {
            paymentMethod: PaymentMethod.BANK_TRANSFER,
            status: o.paymentStatus,
          },
          items: Array.from(orderItems.values())
            .filter((i) => i.orderId === o.id)
            .map((i) => ({
              ...i,
              product: products.get(i.productId)!,
            })),
        })),
      ),
    },
    orderItem: {
      findUnique: jest.fn(async ({ where }) => {
        const item = orderItems.get(where.id);
        if (!item) return null;
        const order = orders.get(item.orderId)!;
        const review =
          Array.from(reviews.values()).find(
            (r) => r.orderItemId === item.id,
          ) ?? null;
        return { ...item, order, review };
      }),
    },
    review: {
      findMany: jest.fn(async ({ where = {} }) => {
        return Array.from(reviews.values())
          .filter((r) => {
            if (where.orderItem?.productId) {
              const oi = orderItems.get(r.orderItemId);
              if (!oi || oi.productId !== where.orderItem.productId) {
                return false;
              }
            }
            if (where.rating && r.rating !== where.rating) return false;
            return true;
          })
          .map((r) => hydrateReview(r));
      }),
      count: jest.fn(async ({ where = {} }) => {
        return Array.from(reviews.values()).filter((r) => {
          if (where.orderItem?.productId) {
            const oi = orderItems.get(r.orderItemId);
            if (!oi || oi.productId !== where.orderItem.productId) return false;
          }
          if (where.rating && r.rating !== where.rating) return false;
          return true;
        }).length;
      }),
      findUnique: jest.fn(async ({ where }) => {
        const r = reviews.get(where.id);
        return r ? hydrateReview(r) : null;
      }),
      create: jest.fn(async ({ data }) => {
        const now = new Date();
        const created = {
          id: randomUUID(),
          userId: data.userId,
          orderItemId: data.orderItemId,
          rating: data.rating,
          comment: data.comment,
          createdAt: now,
          updatedAt: now,
        };
        reviews.set(created.id, created);
        return hydrateReview(created);
      }),
      update: jest.fn(async ({ where, data }) => {
        const existing = reviews.get(where.id)!;
        const updated = { ...existing, ...data, updatedAt: new Date() };
        reviews.set(updated.id, updated);
        return hydrateReview(updated);
      }),
      delete: jest.fn(async ({ where }) => {
        reviews.delete(where.id);
        for (const [replyId, reply] of reviewReplies.entries()) {
          if (reply.reviewId === where.id) reviewReplies.delete(replyId);
        }
      }),
    },
    reviewReply: {
      findUnique: jest.fn(async ({ where }) => {
        return (
          Array.from(reviewReplies.values()).find(
            (r) => r.reviewId === where.reviewId,
          ) ?? null
        );
      }),
      create: jest.fn(async ({ data }) => {
        const now = new Date();
        const created = {
          id: randomUUID(),
          reviewId: data.reviewId,
          adminId: data.adminId,
          reply: data.reply,
          createdAt: now,
          updatedAt: now,
        };
        reviewReplies.set(created.id, created);
        return {
          ...created,
          admin: {
            id: data.adminId,
            name: users.get(data.adminId)?.name ?? 'Admin',
          },
        };
      }),
      update: jest.fn(async ({ where, data }) => {
        const existing = Array.from(reviewReplies.values()).find(
          (r) => r.reviewId === where.reviewId,
        )!;
        const updated = { ...existing, ...data, updatedAt: new Date() };
        reviewReplies.set(updated.id, updated);
        return {
          ...updated,
          admin: {
            id: updated.adminId,
            name: users.get(updated.adminId)?.name ?? 'Admin',
          },
        };
      }),
      delete: jest.fn(async ({ where }) => {
        for (const [id, r] of reviewReplies.entries()) {
          if (r.reviewId === where.reviewId) reviewReplies.delete(id);
        }
      }),
    },
    outfit: {
      findMany: jest.fn(async ({ where = {} }) =>
        Array.from(outfits.values())
          .filter((o) => {
            if (where.status && o.status !== where.status) return false;
            if (where.genderTag && o.genderTag !== where.genderTag) {
              return false;
            }
            return true;
          })
          .map((o) => hydrateOutfit(o)),
      ),
      findFirst: jest.fn(async ({ where }) => {
        const matched = Array.from(outfits.values()).find((o) => {
          if (where.id && o.id !== where.id) return false;
          if (where.slug && o.slug !== where.slug) return false;
          if (where.status && o.status !== where.status) return false;
          return true;
        });
        return matched ? hydrateOutfit(matched) : null;
      }),
      findUnique: jest.fn(async ({ where }) => {
        const o = outfits.get(where.id);
        return o ? hydrateOutfit(o) : null;
      }),
      create: jest.fn(async ({ data }) => {
        const now = new Date();
        const id = randomUUID();
        const created = {
          id,
          createdBy: data.createdBy,
          name: data.name,
          slug: data.slug,
          description: data.description ?? null,
          genderTag: data.genderTag,
          coverImagePath: null,
          status: data.status,
          createdAt: now,
          updatedAt: now,
          productIds: (
            data.outfitProducts?.create as Array<{ productId: string }>
          ).map((i) => i.productId),
        };
        outfits.set(id, created);
        return hydrateOutfit(created);
      }),
      update: jest.fn(async ({ where, data }) => {
        const existing = outfits.get(where.id)!;
        const updated = { ...existing, ...data, updatedAt: new Date() };
        outfits.set(updated.id, updated);
        return hydrateOutfit(updated);
      }),
      delete: jest.fn(async ({ where }) => {
        outfits.delete(where.id);
      }),
    },
    outfitProduct: {
      deleteMany: jest.fn(async ({ where }) => {
        const o = outfits.get(where.outfitId);
        if (o) o.productIds = [];
      }),
      createMany: jest.fn(async ({ data }) => {
        const first = data[0];
        if (!first) return;
        const o = outfits.get(first.outfitId);
        if (o) {
          o.productIds = data.map((row: { productId: string }) => row.productId);
        }
      }),
    },
    storeSetting: {
      findFirst: jest.fn(async () => storeSetting),
      update: jest.fn(async ({ data }) => {
        storeSetting = { ...storeSetting, ...data, updatedAt: new Date() };
        return storeSetting;
      }),
      create: jest.fn(async ({ data }) => {
        storeSetting = {
          id: randomUUID(),
          ...data,
          updatedAt: new Date(),
        };
        return storeSetting;
      }),
    },
    $transaction: jest.fn(),
    _users: users,
    _products: products,
    _orders: orders,
    _orderItems: orderItems,
  };

  harness.$transaction.mockImplementation(async (arg: unknown) => {
    if (typeof arg === 'function') {
      return (arg as (tx: unknown) => Promise<unknown>)(harness);
    }
    return Promise.all(arg as Promise<unknown>[]);
  });

  return harness;
}

describe('Dashboard, Store Settings, Reviews & Outfits (e2e)', () => {
  let app: INestApplication;
  let prisma: ReturnType<typeof createPhase6PrismaHarness>;
  let customerAToken: string;
  let customerBToken: string;
  let adminToken: string;

  const customerAId = randomUUID();
  const customerBId = randomUUID();
  const adminId = randomUUID();
  const product1Id = randomUUID();
  const product2Id = randomUUID();
  const deliveredOrderId = randomUUID();
  const deliveredOrderItemId = randomUUID();
  const paidOrderId = randomUUID();
  const paidOrderItemId = randomUUID();

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    prisma = createPhase6PrismaHarness();
    const passwordHash = await argon2.hash('Password123!');

    prisma._users.set(customerAId, {
      id: customerAId,
      name: 'Nadia Putri',
      email: 'nadia@phase6.test',
      phoneNumber: '081234000001',
      passwordHash,
      role: UserRole.CUSTOMER,
      createdAt: new Date(),
    });
    prisma._users.set(customerBId, {
      id: customerBId,
      name: 'Bima Pratama',
      email: 'bima@phase6.test',
      phoneNumber: null,
      passwordHash,
      role: UserRole.CUSTOMER,
      createdAt: new Date(),
    });
    prisma._users.set(adminId, {
      id: adminId,
      name: 'Vestyle Admin',
      email: 'admin@phase6.test',
      phoneNumber: null,
      passwordHash,
      role: UserRole.ADMIN,
      createdAt: new Date(),
    });

    const catMen = { id: randomUUID(), name: 'Men', slug: 'men' };
    const subTops = { id: randomUUID(), name: 'Tops', slug: 'tops' };
    const subBottoms = { id: randomUUID(), name: 'Bottoms', slug: 'bottoms' };

    prisma._products.set(product1Id, {
      id: product1Id,
      name: 'Boxy Cotton Tee',
      slug: 'boxy-cotton-tee',
      status: ProductStatus.ACTIVE,
      basePrice: 185000,
      category: catMen,
      subcategory: subTops,
      images: [],
      variants: [
        {
          id: randomUUID(),
          productId: product1Id,
          sku: 'VST-TEE-1',
          size: 'M',
          color: 'White',
          price: 185000,
          stockOnHand: 3,
          stockReserved: 0,
          isActive: true,
        },
      ],
    });
    prisma._products.set(product2Id, {
      id: product2Id,
      name: 'Pleated Trouser',
      slug: 'pleated-trouser',
      status: ProductStatus.ACTIVE,
      basePrice: 340000,
      category: catMen,
      subcategory: subBottoms,
      images: [],
      variants: [
        {
          id: randomUUID(),
          productId: product2Id,
          sku: 'VST-TRS-1',
          size: 'L',
          color: 'Charcoal',
          price: 340000,
          stockOnHand: 12,
          stockReserved: 0,
          isActive: true,
        },
      ],
    });

    prisma._orders.set(deliveredOrderId, {
      id: deliveredOrderId,
      orderNumber: 'VST-20261201-DELIV1',
      userId: customerAId,
      status: OrderStatus.DELIVERED,
      paymentStatus: PaymentStatus.PAID,
      refundStatus: OrderRefundStatus.NOT_REQUESTED,
      totalAmount: 385000,
      createdAt: new Date('2026-12-01T08:00:00Z'),
    });
    prisma._orderItems.set(deliveredOrderItemId, {
      id: deliveredOrderItemId,
      orderId: deliveredOrderId,
      productId: product1Id,
      productName: 'Boxy Cotton Tee',
      size: 'M',
      color: 'White',
      quantity: 2,
      subtotal: 370000,
    });

    prisma._orders.set(paidOrderId, {
      id: paidOrderId,
      orderNumber: 'VST-20261201-PAID01',
      userId: customerAId,
      status: OrderStatus.PAID,
      paymentStatus: PaymentStatus.PAID,
      refundStatus: OrderRefundStatus.NOT_REQUESTED,
      totalAmount: 355000,
      createdAt: new Date('2026-12-01T10:00:00Z'),
    });
    prisma._orderItems.set(paidOrderItemId, {
      id: paidOrderItemId,
      orderId: paidOrderId,
      productId: product2Id,
      productName: 'Pleated Trouser',
      size: 'L',
      color: 'Charcoal',
      quantity: 1,
      subtotal: 340000,
    });

    const uploadsMock = {
      saveImage: jest.fn(async (file: Express.Multer.File) => {
        if (file.buffer[0] !== 0x89) {
          const { BadRequestException } = await import('@nestjs/common');
          throw new BadRequestException('Invalid image format');
        }
        return {
          fileName: 'cover-1.png',
          filePath: 'outfits/cover-1.png',
          publicUrl: '/uploads/outfits/cover-1.png',
        };
      }),
      deleteFile: jest.fn().mockResolvedValue(undefined),
    };

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(prisma)
      .overrideProvider(EmailService)
      .useValue({
        sendWelcomeEmail: jest.fn(),
        sendPasswordResetEmail: jest.fn(),
        sendOrderConfirmationEmail: jest.fn(),
      })
      .overrideProvider(UploadsService)
      .useValue(uploadsMock)
      .compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();

    const loginA = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'nadia@phase6.test', password: 'Password123!' })
      .expect(200);
    customerAToken = loginA.body.data.accessToken;

    const loginB = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'bima@phase6.test', password: 'Password123!' })
      .expect(200);
    customerBToken = loginB.body.data.accessToken;

    const loginAdmin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'admin@phase6.test', password: 'Password123!' })
      .expect(200);
    adminToken = loginAdmin.body.data.accessToken;
  });

  afterAll(async () => {
    await app.close();
  });

  it('enforces admin-only dashboard, reports, store settings, and customer detail endpoints', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/admin/dashboard/summary')
      .set('Authorization', `Bearer ${customerAToken}`)
      .expect(403);

    const summaryRes = await request(app.getHttpServer())
      .get('/api/v1/admin/dashboard/summary')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(summaryRes.body.data.totalRevenue).toBe(740000);
    expect(summaryRes.body.data.totalProductsSold).toBe(3);

    const salesRes = await request(app.getHttpServer())
      .get('/api/v1/admin/dashboard/sales?period=monthly')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(salesRes.body.data).toHaveLength(1);

    const topRes = await request(app.getHttpServer())
      .get('/api/v1/admin/dashboard/top-products?limit=5')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(topRes.body.data[0].productId).toBe(product1Id);

    const lowStockRes = await request(app.getHttpServer())
      .get('/api/v1/admin/dashboard/low-stock')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(lowStockRes.body.data).toHaveLength(1);

    await request(app.getHttpServer())
      .get('/api/v1/admin/dashboard/orders')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    // Admin can trigger the Weekly Sales Summary email; Customer is forbidden (403).
    await request(app.getHttpServer())
      .post('/api/v1/admin/dashboard/weekly-summary-email')
      .set('Authorization', `Bearer ${customerAToken}`)
      .expect(403);

    const weeklyRes = await request(app.getHttpServer())
      .post('/api/v1/admin/dashboard/weekly-summary-email')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(weeklyRes.body.data).toEqual(
      expect.objectContaining({
        delivered: expect.any(Boolean),
        skipped: expect.any(Boolean),
      }),
    );

    // Update store settings and confirm public store settings reflect new flat shipping rate.
    await request(app.getHttpServer())
      .patch('/api/v1/admin/settings')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ flatShippingFee: 20000, storeName: 'VESTYLE Studio' })
      .expect(200);

    const publicSettings = await request(app.getHttpServer())
      .get('/api/v1/store/settings')
      .expect(200);
    expect(publicSettings.body.data.flatShippingFee).toBe(20000);

    const customerDetail = await request(app.getHttpServer())
      .get(`/api/v1/admin/customers/${customerAId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(customerDetail.body.data.email).toBe('nadia@phase6.test');
    expect(customerDetail.body.data.passwordHash).toBeUndefined();
  });

  it('enforces verified-purchase reviews, prevents duplicates, and supports 1 Admin reply', async () => {
    // Undelivered PAID order item cannot be reviewed (409).
    await request(app.getHttpServer())
      .post('/api/v1/reviews')
      .set('Authorization', `Bearer ${customerAToken}`)
      .send({
        orderItemId: paidOrderItemId,
        rating: 5,
        comment: 'Not delivered yet',
      })
      .expect(409);

    // Customer B cannot review Customer A's delivered item (403).
    await request(app.getHttpServer())
      .post('/api/v1/reviews')
      .set('Authorization', `Bearer ${customerBToken}`)
      .send({
        orderItemId: deliveredOrderItemId,
        rating: 4,
        comment: 'Not my order',
      })
      .expect(403);

    // Customer A creates review on DELIVERED order item (201).
    const createdRes = await request(app.getHttpServer())
      .post('/api/v1/reviews')
      .set('Authorization', `Bearer ${customerAToken}`)
      .send({
        orderItemId: deliveredOrderItemId,
        rating: 5,
        comment: 'Heavyweight cotton feels super structured.',
      })
      .expect(201);
    const reviewId = createdRes.body.data.id;

    // Duplicate review for same order item returns 409.
    await request(app.getHttpServer())
      .post('/api/v1/reviews')
      .set('Authorization', `Bearer ${customerAToken}`)
      .send({
        orderItemId: deliveredOrderItemId,
        rating: 4,
        comment: 'Duplicate attempt',
      })
      .expect(409);

    // Customer A edits review without creating duplicate; Customer B is blocked (403).
    await request(app.getHttpServer())
      .patch(`/api/v1/reviews/${reviewId}`)
      .set('Authorization', `Bearer ${customerBToken}`)
      .send({ rating: 1 })
      .expect(403);

    const updatedRes = await request(app.getHttpServer())
      .patch(`/api/v1/reviews/${reviewId}`)
      .set('Authorization', `Bearer ${customerAToken}`)
      .send({ rating: 4, comment: 'Updated review after wash.' })
      .expect(200);
    expect(updatedRes.body.data.rating).toBe(4);

    // Public product reviews listing includes averageRating.
    const listRes = await request(app.getHttpServer())
      .get(`/api/v1/products/${product1Id}/reviews`)
      .expect(200);
    expect(listRes.body.data).toHaveLength(1);
    expect(listRes.body.meta.averageRating).toBe(4);

    // Admin adds 1 reply, duplicate reply returns 409, update & delete reply succeed.
    await request(app.getHttpServer())
      .post(`/api/v1/reviews/${reviewId}/reply`)
      .set('Authorization', `Bearer ${customerAToken}`)
      .send({ comment: 'Customer reply forbidden' })
      .expect(403);

    await request(app.getHttpServer())
      .post(`/api/v1/reviews/${reviewId}/reply`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ comment: 'Thank you for sharing your feedback!' })
      .expect(201);

    await request(app.getHttpServer())
      .post(`/api/v1/reviews/${reviewId}/reply`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ comment: 'Second reply should fail' })
      .expect(409);

    await request(app.getHttpServer())
      .patch(`/api/v1/reviews/${reviewId}/reply`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ comment: 'Updated thank you reply.' })
      .expect(200);

    await request(app.getHttpServer())
      .get('/api/v1/admin/reviews')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    await request(app.getHttpServer())
      .delete(`/api/v1/reviews/${reviewId}/reply`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    await request(app.getHttpServer())
      .delete(`/api/v1/reviews/${reviewId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
  });

  it('manages curated outfits (max 4 products, dynamic price, cover image validation, public visibility)', async () => {
    // Customer cannot create outfits (403).
    await request(app.getHttpServer())
      .post('/api/v1/outfits')
      .set('Authorization', `Bearer ${customerAToken}`)
      .send({
        name: 'Unauthorized Look',
        genderTag: GenderTag.MEN,
        productIds: [product1Id],
      })
      .expect(403);

    // Rejects > 4 products (400).
    await request(app.getHttpServer())
      .post('/api/v1/outfits')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Too Many Pieces',
        genderTag: GenderTag.MEN,
        productIds: [
          randomUUID(),
          randomUUID(),
          randomUUID(),
          randomUUID(),
          randomUUID(),
        ],
      })
      .expect(400);

    // Admin creates valid outfit with 2 products -> dynamic total = 185000 + 340000 = 525000.
    const createRes = await request(app.getHttpServer())
      .post('/api/v1/outfits')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Seoul Everyday Monochrome',
        description: 'Structured tee with wide pleated trouser.',
        genderTag: GenderTag.MEN,
        status: ProductStatus.ACTIVE,
        productIds: [product1Id, product2Id],
      })
      .expect(201);
    const outfitId = createRes.body.data.id;
    expect(createRes.body.data.totalPrice).toBe(525000);
    expect(createRes.body.data.products).toHaveLength(2);

    // Upload valid PNG cover image succeeds; invalid payload fails (400).
    await request(app.getHttpServer())
      .post(`/api/v1/outfits/${outfitId}/cover-image`)
      .set('Authorization', `Bearer ${adminToken}`)
      .attach('file', Buffer.from('not-an-image'), 'fake.png')
      .expect(400);

    const coverRes = await request(app.getHttpServer())
      .post(`/api/v1/outfits/${outfitId}/cover-image`)
      .set('Authorization', `Bearer ${adminToken}`)
      .attach('file', VALID_PNG_BUFFER, 'look.png')
      .expect(200);
    expect(coverRes.body.data.coverImageUrl).toBe('/uploads/outfits/cover-1.png');

    // Public listing & detail work cleanly.
    const publicList = await request(app.getHttpServer())
      .get('/api/v1/outfits?genderTag=MEN')
      .expect(200);
    expect(publicList.body.data).toHaveLength(1);

    await request(app.getHttpServer())
      .get(`/api/v1/outfits/${outfitId}`)
      .expect(200);

    await request(app.getHttpServer())
      .patch(`/api/v1/outfits/${outfitId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Seoul Everyday Monochrome v2' })
      .expect(200);

    await request(app.getHttpServer())
      .delete(`/api/v1/outfits/${outfitId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
  });
});
