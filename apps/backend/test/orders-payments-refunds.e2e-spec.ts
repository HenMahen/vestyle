import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import {
  InventoryMovementType,
  OrderRefundStatus,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  ProductStatus,
  RefundStatus,
  UserRole,
} from '@prisma/client';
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
  phoneNumber: string | null;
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
}

interface MemProduct {
  id: string;
  name: string;
  slug: string;
  status: ProductStatus;
  basePrice: number;
}

interface MemVariant {
  id: string;
  productId: string;
  sku: string;
  size: string | null;
  color: string | null;
  price: number;
  stockOnHand: number;
  stockReserved: number;
  isActive: boolean;
}

interface MemOrderItem {
  id: string;
  orderId: string;
  productId: string;
  variantId: string;
  productName: string;
  sku: string;
  size: string | null;
  color: string | null;
  unitPrice: number;
  quantity: number;
  subtotal: number;
}

interface MemPayment {
  id: string;
  orderId: string;
  paymentMethod: PaymentMethod;
  amount: number;
  status: PaymentStatus;
  paidAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

interface MemRefund {
  id: string;
  orderId: string;
  requestedBy: string;
  reviewedBy: string | null;
  reason: string;
  adminNote: string | null;
  status: RefundStatus;
  amount: number;
  reviewedAt: Date | null;
  completedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

interface MemOrder {
  id: string;
  orderNumber: string;
  userId: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  refundStatus: OrderRefundStatus;
  subtotal: number;
  shippingFee: number;
  totalAmount: number;
  recipientName: string;
  phoneNumber: string;
  shippingAddress: string;
  city: string;
  province: string;
  postalCode: string;
  cancellationReason: string | null;
  expiresAt: Date | null;
  paidAt: Date | null;
  shippedAt: Date | null;
  deliveredAt: Date | null;
  cancelledAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

interface MemMovement {
  id: string;
  variantId: string;
  movementType: InventoryMovementType;
  quantity: number;
  referenceKey: string | null;
  note: string | null;
  createdAt: Date;
}

function createOrdersPrismaHarness() {
  const users = new Map<string, MemUser>();
  const addresses = new Map<string, MemAddress>();
  const products = new Map<string, MemProduct>();
  const variants = new Map<string, MemVariant>();
  const orders = new Map<string, MemOrder>();
  const orderItems = new Map<string, MemOrderItem>();
  const payments = new Map<string, MemPayment>();
  const refunds = new Map<string, MemRefund>();
  const movements = new Map<string, MemMovement>();

  function hydrateOrder(order: MemOrder) {
    const user = users.get(order.userId)!;
    const items = Array.from(orderItems.values())
      .filter((i) => i.orderId === order.id)
      .sort((a, b) => a.id.localeCompare(b.id));
    const payment =
      Array.from(payments.values()).find((p) => p.orderId === order.id) ?? null;
    const refund =
      Array.from(refunds.values()).find((r) => r.orderId === order.id) ?? null;
    return {
      ...order,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phoneNumber: user.phoneNumber,
      },
      items,
      payment,
      refund,
    };
  }

  function matchOrderWhere(order: MemOrder, where: Record<string, unknown> = {}) {
    if (where.userId && order.userId !== where.userId) return false;
    if (where.status && order.status !== where.status) return false;
    if (where.paymentStatus && order.paymentStatus !== where.paymentStatus) {
      return false;
    }
    if (where.expiresAt && typeof where.expiresAt === 'object') {
      const cond = where.expiresAt as { lte?: Date };
      if (cond.lte && (!order.expiresAt || order.expiresAt > cond.lte)) {
        return false;
      }
    }
    if (Array.isArray(where.OR) && where.OR.length > 0) {
      const term = (
        where.OR[0] as { orderNumber?: { contains?: string } }
      )?.orderNumber?.contains?.toLowerCase();
      if (term) {
        const hydrated = hydrateOrder(order);
        const hit =
          order.orderNumber.toLowerCase().includes(term) ||
          order.recipientName.toLowerCase().includes(term) ||
          hydrated.user.name.toLowerCase().includes(term) ||
          hydrated.user.email.toLowerCase().includes(term) ||
          hydrated.items.some((i) => i.productName.toLowerCase().includes(term));
        if (!hit) return false;
      }
    }
    return true;
  }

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
      findUnique: jest.fn(async ({ where }) => addresses.get(where.id) ?? null),
    },
    storeSetting: {
      findFirst: jest.fn(async () => ({
        id: 'store-1',
        storeName: 'VESTYLE',
        flatShippingFee: 15000,
      })),
    },
    productVariant: {
      findMany: jest.fn(async ({ where }) => {
        const ids: string[] = where?.id?.in ?? [];
        return ids
          .map((id) => variants.get(id))
          .filter((v): v is MemVariant => Boolean(v))
          .map((v) => ({
            ...v,
            product: products.get(v.productId)!,
          }));
      }),
      findUnique: jest.fn(async ({ where }) => {
        const v = variants.get(where.id);
        if (!v) return null;
        return { ...v, product: products.get(v.productId)! };
      }),
      update: jest.fn(async ({ where, data }) => {
        const v = variants.get(where.id)!;
        const next = { ...v };
        if (data.stockOnHand?.increment) {
          next.stockOnHand += data.stockOnHand.increment;
        }
        if (data.stockOnHand?.decrement) {
          next.stockOnHand -= data.stockOnHand.decrement;
        }
        if (data.stockReserved?.increment) {
          next.stockReserved += data.stockReserved.increment;
        }
        if (data.stockReserved?.decrement) {
          next.stockReserved -= data.stockReserved.decrement;
        }
        variants.set(v.id, next);
        return next;
      }),
    },
    order: {
      create: jest.fn(async ({ data }) => {
        const now = new Date();
        const orderId = randomUUID();
        const order: MemOrder = {
          id: orderId,
          orderNumber: data.orderNumber,
          userId: data.userId,
          status: data.status,
          paymentStatus: data.paymentStatus,
          refundStatus: data.refundStatus,
          subtotal: data.subtotal,
          shippingFee: data.shippingFee,
          totalAmount: data.totalAmount,
          recipientName: data.recipientName,
          phoneNumber: data.phoneNumber,
          shippingAddress: data.shippingAddress,
          city: data.city,
          province: data.province,
          postalCode: data.postalCode,
          cancellationReason: null,
          expiresAt: data.expiresAt ?? null,
          paidAt: null,
          shippedAt: null,
          deliveredAt: null,
          cancelledAt: null,
          createdAt: now,
          updatedAt: now,
        };
        orders.set(orderId, order);

        for (const item of data.items.create) {
          const itemId = randomUUID();
          orderItems.set(itemId, {
            id: itemId,
            orderId,
            ...item,
          });
        }

        if (data.payment?.create) {
          const paymentId = randomUUID();
          payments.set(paymentId, {
            id: paymentId,
            orderId,
            paymentMethod: data.payment.create.paymentMethod,
            amount: data.payment.create.amount,
            status: data.payment.create.status,
            paidAt: null,
            createdAt: now,
            updatedAt: now,
          });
        }

        return hydrateOrder(order);
      }),
      findUnique: jest.fn(async ({ where }) => {
        const order = orders.get(where.id);
        return order ? hydrateOrder(order) : null;
      }),
      findMany: jest.fn(async ({ where = {}, skip = 0, take = 50 }) => {
        return Array.from(orders.values())
          .filter((o) => matchOrderWhere(o, where))
          .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
          .slice(skip, skip + take)
          .map((o) => hydrateOrder(o));
      }),
      count: jest.fn(async ({ where = {} }) => {
        return Array.from(orders.values()).filter((o) =>
          matchOrderWhere(o, where),
        ).length;
      }),
      update: jest.fn(async ({ where, data }) => {
        const existing = orders.get(where.id)!;
        const updated: MemOrder = {
          ...existing,
          ...data,
          updatedAt: new Date(),
        };
        orders.set(updated.id, updated);
        return hydrateOrder(updated);
      }),
    },
    payment: {
      findUnique: jest.fn(async ({ where }) => {
        const payment = payments.get(where.id);
        if (!payment) return null;
        const order = orders.get(payment.orderId)!;
        return {
          ...payment,
          order: hydrateOrder(order),
        };
      }),
      update: jest.fn(async ({ where, data }) => {
        const existing = payments.get(where.id)!;
        const updated = { ...existing, ...data, updatedAt: new Date() };
        payments.set(updated.id, updated);
        return updated;
      }),
    },
    refund: {
      create: jest.fn(async ({ data }) => {
        const now = new Date();
        const refund: MemRefund = {
          id: randomUUID(),
          orderId: data.orderId,
          requestedBy: data.requestedBy,
          reviewedBy: null,
          reason: data.reason,
          adminNote: null,
          status: data.status,
          amount: data.amount,
          reviewedAt: null,
          completedAt: null,
          createdAt: now,
          updatedAt: now,
        };
        refunds.set(refund.id, refund);
        return refund;
      }),
      findMany: jest.fn(async ({ where = {} }) => {
        return Array.from(refunds.values())
          .filter((r) => {
            if (where.requestedBy && r.requestedBy !== where.requestedBy) {
              return false;
            }
            if (where.status && r.status !== where.status) return false;
            return true;
          })
          .map((r) => ({
            ...r,
            order: orders.get(r.orderId)!,
            requester: users.get(r.requestedBy)!,
          }));
      }),
      findUnique: jest.fn(async ({ where }) => {
        const refund = refunds.get(where.id);
        if (!refund) return null;
        const order = orders.get(refund.orderId)!;
        return {
          ...refund,
          order: hydrateOrder(order),
        };
      }),
      update: jest.fn(async ({ where, data }) => {
        const existing = refunds.get(where.id)!;
        const updated = { ...existing, ...data, updatedAt: new Date() };
        refunds.set(updated.id, updated);
        return updated;
      }),
    },
    inventoryMovement: {
      findUnique: jest.fn(async ({ where }) => {
        return (
          Array.from(movements.values()).find(
            (m) => m.referenceKey === where.referenceKey,
          ) ?? null
        );
      }),
      create: jest.fn(async ({ data }) => {
        const movement: MemMovement = {
          id: randomUUID(),
          variantId: data.variantId,
          movementType: data.movementType,
          quantity: data.quantity,
          referenceKey: data.referenceKey ?? null,
          note: data.note ?? null,
          createdAt: new Date(),
        };
        movements.set(movement.id, movement);
        return movement;
      }),
    },
    $transaction: jest.fn(),
    _users: users,
    _addresses: addresses,
    _products: products,
    _variants: variants,
    _orders: orders,
    _payments: payments,
    _refunds: refunds,
    _movements: movements,
  };

  harness.$transaction.mockImplementation(async (arg: unknown) => {
    if (typeof arg === 'function') {
      return (arg as (tx: unknown) => Promise<unknown>)(harness);
    }
    return Promise.all(arg as Promise<unknown>[]);
  });

  return harness;
}

describe('Orders, Payments, Expiration & Refunds (e2e)', () => {
  let app: INestApplication;
  let prisma: ReturnType<typeof createOrdersPrismaHarness>;
  let emailMock: {
    sendWelcomeEmail: jest.Mock;
    sendPasswordResetEmail: jest.Mock;
    sendOrderConfirmationEmail: jest.Mock;
    sendOrderStatusUpdateEmail: jest.Mock;
    sendRefundStatusUpdateEmail: jest.Mock;
    sendNewOrderAdminEmail: jest.Mock;
    sendLowStockAlertEmail: jest.Mock;
  };

  let customerAToken: string;
  let customerBToken: string;
  let adminToken: string;

  const customerAId = randomUUID();
  const customerBId = randomUUID();
  const adminId = randomUUID();
  const addressAId = randomUUID();
  const addressBId = randomUUID();
  const activeProductId = randomUUID();
  const draftProductId = randomUUID();
  const activeVariantId = randomUUID();
  const draftVariantId = randomUUID();

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    prisma = createOrdersPrismaHarness();
    emailMock = {
      sendWelcomeEmail: jest.fn().mockResolvedValue(undefined),
      sendPasswordResetEmail: jest.fn().mockResolvedValue(undefined),
      sendOrderConfirmationEmail: jest.fn().mockResolvedValue(undefined),
      sendOrderStatusUpdateEmail: jest.fn().mockResolvedValue(undefined),
      sendRefundStatusUpdateEmail: jest.fn().mockResolvedValue(undefined),
      sendNewOrderAdminEmail: jest.fn().mockResolvedValue(undefined),
      sendLowStockAlertEmail: jest.fn().mockResolvedValue(undefined),
    };

    const passwordHash = await argon2.hash('Password123!');

    prisma._users.set(customerAId, {
      id: customerAId,
      name: 'Nadia Putri',
      email: 'nadia@orders.test',
      phoneNumber: '081234500001',
      passwordHash,
      role: UserRole.CUSTOMER,
    });
    prisma._users.set(customerBId, {
      id: customerBId,
      name: 'Bima Pratama',
      email: 'bima@orders.test',
      phoneNumber: '081234500002',
      passwordHash,
      role: UserRole.CUSTOMER,
    });
    prisma._users.set(adminId, {
      id: adminId,
      name: 'Vestyle Admin',
      email: 'admin@orders.test',
      phoneNumber: null,
      passwordHash,
      role: UserRole.ADMIN,
    });

    prisma._addresses.set(addressAId, {
      id: addressAId,
      userId: customerAId,
      label: 'Home',
      recipientName: 'Nadia Putri',
      phoneNumber: '081234500001',
      addressLine: 'Jl. Basuki Rahmat 12',
      city: 'Surabaya',
      province: 'Jawa Timur',
      postalCode: '60261',
      isDefault: true,
    });
    prisma._addresses.set(addressBId, {
      id: addressBId,
      userId: customerBId,
      label: 'Studio',
      recipientName: 'Bima Pratama',
      phoneNumber: '081234500002',
      addressLine: 'Jl. Kemang Raya 88',
      city: 'Jakarta Selatan',
      province: 'DKI Jakarta',
      postalCode: '12730',
      isDefault: true,
    });

    prisma._products.set(activeProductId, {
      id: activeProductId,
      name: 'Relaxed Wool Trouser',
      slug: 'relaxed-wool-trouser',
      status: ProductStatus.ACTIVE,
      basePrice: 320000,
    });
    prisma._products.set(draftProductId, {
      id: draftProductId,
      name: 'Unreleased Trench',
      slug: 'unreleased-trench',
      status: ProductStatus.DRAFT,
      basePrice: 890000,
    });

    prisma._variants.set(activeVariantId, {
      id: activeVariantId,
      productId: activeProductId,
      sku: 'VST-TRS-CHR-L',
      size: 'L',
      color: 'Charcoal',
      price: 320000,
      stockOnHand: 10,
      stockReserved: 0,
      isActive: true,
    });
    prisma._variants.set(draftVariantId, {
      id: draftVariantId,
      productId: draftProductId,
      sku: 'VST-TRN-OLV-M',
      size: 'M',
      color: 'Olive',
      price: 890000,
      stockOnHand: 5,
      stockReserved: 0,
      isActive: true,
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

    const loginA = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'nadia@orders.test', password: 'Password123!' })
      .expect(200);
    customerAToken = loginA.body.data.accessToken;

    const loginB = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'bima@orders.test', password: 'Password123!' })
      .expect(200);
    customerBToken = loginB.body.data.accessToken;

    const loginAdmin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'admin@orders.test', password: 'Password123!' })
      .expect(200);
    adminToken = loginAdmin.body.data.accessToken;
  });

  afterAll(async () => {
    await app.close();
  });

  it('rejects checkout with foreign address (403), draft product (400), price mismatch (409), and insufficient stock (409)', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${customerAToken}`)
      .send({
        addressId: addressBId,
        paymentMethod: PaymentMethod.BANK_TRANSFER,
        items: [{ variantId: activeVariantId, quantity: 1 }],
      })
      .expect(403);

    await request(app.getHttpServer())
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${customerAToken}`)
      .send({
        addressId: addressAId,
        paymentMethod: PaymentMethod.BANK_TRANSFER,
        items: [{ variantId: draftVariantId, quantity: 1 }],
      })
      .expect(400);

    const priceConflict = await request(app.getHttpServer())
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${customerAToken}`)
      .send({
        addressId: addressAId,
        paymentMethod: PaymentMethod.BANK_TRANSFER,
        items: [
          {
            variantId: activeVariantId,
            quantity: 1,
            expectedUnitPrice: 280000,
          },
        ],
      })
      .expect(409);
    expect(priceConflict.body.data.priceChanges).toHaveLength(1);
    expect(priceConflict.body.data.priceChanges[0].newPrice).toBe(320000);

    await request(app.getHttpServer())
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${customerAToken}`)
      .send({
        addressId: addressAId,
        paymentMethod: PaymentMethod.BANK_TRANSFER,
        items: [{ variantId: activeVariantId, quantity: 99 }],
      })
      .expect(409);

    // Stock remains untouched after all failed checkouts.
    expect(prisma._variants.get(activeVariantId)!.stockReserved).toBe(0);
  });

  it('completes full checkout -> simulated payment -> admin fulfillment -> blocks refund after DELIVERED', async () => {
    const createRes = await request(app.getHttpServer())
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${customerAToken}`)
      .send({
        addressId: addressAId,
        paymentMethod: PaymentMethod.BANK_TRANSFER,
        items: [
          {
            variantId: activeVariantId,
            quantity: 2,
            expectedUnitPrice: 320000,
          },
        ],
      })
      .expect(201);

    const order = createRes.body.data;
    expect(order.status).toBe(OrderStatus.UNPAID);
    expect(order.subtotal).toBe(640000);
    expect(order.shippingFee).toBe(15000);
    expect(order.total).toBe(655000);
    expect(order.payment.status).toBe(PaymentStatus.PENDING);
    expect(prisma._variants.get(activeVariantId)!.stockReserved).toBe(2);
    expect(prisma._variants.get(activeVariantId)!.stockOnHand).toBe(10);
    expect(emailMock.sendOrderConfirmationEmail).toHaveBeenCalledTimes(1);
    expect(emailMock.sendNewOrderAdminEmail).toHaveBeenCalledTimes(1);

    // Ownership isolation: Customer B cannot view order or payment or pay.
    await request(app.getHttpServer())
      .get(`/api/v1/orders/${order.id}`)
      .set('Authorization', `Bearer ${customerBToken}`)
      .expect(403);

    await request(app.getHttpServer())
      .get(`/api/v1/payments/${order.payment.id}`)
      .set('Authorization', `Bearer ${customerBToken}`)
      .expect(403);

    await request(app.getHttpServer())
      .post(`/api/v1/payments/${order.payment.id}/simulate-success`)
      .set('Authorization', `Bearer ${customerBToken}`)
      .expect(403);

    // Customer A inspects payment and simulates payment success.
    await request(app.getHttpServer())
      .get(`/api/v1/payments/${order.payment.id}`)
      .set('Authorization', `Bearer ${customerAToken}`)
      .expect(200);

    const payRes = await request(app.getHttpServer())
      .post(`/api/v1/payments/${order.payment.id}/simulate-success`)
      .set('Authorization', `Bearer ${customerAToken}`)
      .expect(200);

    expect(payRes.body.data.orderStatus).toBe(OrderStatus.PAID);
    expect(prisma._variants.get(activeVariantId)!.stockOnHand).toBe(8);
    expect(prisma._variants.get(activeVariantId)!.stockReserved).toBe(0);

    // Duplicate simulated payment must fail with 409 and NOT deduct stock again.
    await request(app.getHttpServer())
      .post(`/api/v1/payments/${order.payment.id}/simulate-success`)
      .set('Authorization', `Bearer ${customerAToken}`)
      .expect(409);
    expect(prisma._variants.get(activeVariantId)!.stockOnHand).toBe(8);

    // Admin invalid transition PAID -> DELIVERED returns 409.
    await request(app.getHttpServer())
      .patch(`/api/v1/admin/orders/${order.id}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: OrderStatus.DELIVERED })
      .expect(409);

    // Valid Admin sequence: PAID -> PROCESSING -> SHIPPED -> DELIVERED.
    await request(app.getHttpServer())
      .patch(`/api/v1/admin/orders/${order.id}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: OrderStatus.PROCESSING })
      .expect(200);

    // Customer cannot cancel once PROCESSING.
    await request(app.getHttpServer())
      .patch(`/api/v1/orders/${order.id}/cancel`)
      .set('Authorization', `Bearer ${customerAToken}`)
      .send({ reason: 'Too late' })
      .expect(409);

    await request(app.getHttpServer())
      .patch(`/api/v1/admin/orders/${order.id}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: OrderStatus.SHIPPED })
      .expect(200);

    const deliveredRes = await request(app.getHttpServer())
      .patch(`/api/v1/admin/orders/${order.id}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: OrderStatus.DELIVERED })
      .expect(200);
    expect(deliveredRes.body.data.deliveredAt).toBeTruthy();

    // Refund is rejected once order is DELIVERED.
    await request(app.getHttpServer())
      .post('/api/v1/refunds')
      .set('Authorization', `Bearer ${customerAToken}`)
      .send({ orderId: order.id, reason: 'Want refund after delivery' })
      .expect(409);
  });

  it('releases stock on UNPAID cancellation and on expired reservation payment attempt', async () => {
    const startOnHand = prisma._variants.get(activeVariantId)!.stockOnHand; // 8

    // Order 1: UNPAID cancellation releases reservation.
    const unpaidRes = await request(app.getHttpServer())
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${customerAToken}`)
      .send({
        addressId: addressAId,
        paymentMethod: PaymentMethod.E_WALLET,
        items: [{ variantId: activeVariantId, quantity: 2 }],
      })
      .expect(201);
    const unpaidOrderId = unpaidRes.body.data.id;
    expect(prisma._variants.get(activeVariantId)!.stockReserved).toBe(2);

    const cancelRes = await request(app.getHttpServer())
      .patch(`/api/v1/orders/${unpaidOrderId}/cancel`)
      .set('Authorization', `Bearer ${customerAToken}`)
      .send({})
      .expect(200);

    expect(cancelRes.body.data.status).toBe(OrderStatus.CANCELLED);
    expect(cancelRes.body.data.paymentStatus).toBe(PaymentStatus.FAILED);
    expect(prisma._variants.get(activeVariantId)!.stockReserved).toBe(0);
    expect(prisma._variants.get(activeVariantId)!.stockOnHand).toBe(startOnHand);

    // Order 2: Expired reservation rejects payment and releases stock once.
    const expiringRes = await request(app.getHttpServer())
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${customerAToken}`)
      .send({
        addressId: addressAId,
        paymentMethod: PaymentMethod.BANK_TRANSFER,
        items: [{ variantId: activeVariantId, quantity: 1 }],
      })
      .expect(201);

    const expiringOrder = expiringRes.body.data;
    expect(prisma._variants.get(activeVariantId)!.stockReserved).toBe(1);

    // Backdate expiresAt in memory to simulate 1-hour expiry passing.
    const stored = prisma._orders.get(expiringOrder.id)!;
    stored.expiresAt = new Date(Date.now() - 5_000);

    await request(app.getHttpServer())
      .post(`/api/v1/payments/${expiringOrder.payment.id}/simulate-success`)
      .set('Authorization', `Bearer ${customerAToken}`)
      .expect(409);

    const expiredDetail = await request(app.getHttpServer())
      .get(`/api/v1/orders/${expiringOrder.id}`)
      .set('Authorization', `Bearer ${customerAToken}`)
      .expect(200);

    expect(expiredDetail.body.data.status).toBe(OrderStatus.EXPIRED);
    expect(expiredDetail.body.data.paymentStatus).toBe(PaymentStatus.EXPIRED);
    expect(prisma._variants.get(activeVariantId)!.stockReserved).toBe(0);
  });

  it('handles PAID cancellation auto-refund, idempotent refund approval (restores stock once), and refund rejection (no stock restore)', async () => {
    const beforeOnHand = prisma._variants.get(activeVariantId)!.stockOnHand; // 8

    // Flow A: Create -> Pay -> Cancel PAID (requires reason) -> Admin Approve Refund -> stock restored once.
    const orderARes = await request(app.getHttpServer())
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${customerAToken}`)
      .send({
        addressId: addressAId,
        paymentMethod: PaymentMethod.E_WALLET,
        items: [{ variantId: activeVariantId, quantity: 2 }],
      })
      .expect(201);
    const orderA = orderARes.body.data;

    await request(app.getHttpServer())
      .post(`/api/v1/payments/${orderA.payment.id}/simulate-success`)
      .set('Authorization', `Bearer ${customerAToken}`)
      .expect(200);
    expect(prisma._variants.get(activeVariantId)!.stockOnHand).toBe(
      beforeOnHand - 2,
    );

    // PAID cancel without reason fails (400).
    await request(app.getHttpServer())
      .patch(`/api/v1/orders/${orderA.id}/cancel`)
      .set('Authorization', `Bearer ${customerAToken}`)
      .send({})
      .expect(400);

    // PAID cancel with reason succeeds and opens REFUND_PENDING.
    const cancelledPaid = await request(app.getHttpServer())
      .patch(`/api/v1/orders/${orderA.id}/cancel`)
      .set('Authorization', `Bearer ${customerAToken}`)
      .send({ reason: 'Ordered wrong trouser size' })
      .expect(200);
    expect(cancelledPaid.body.data.status).toBe(OrderStatus.CANCELLED);
    expect(cancelledPaid.body.data.refundStatus).toBe(
      OrderRefundStatus.REFUND_PENDING,
    );
    const refundAId = cancelledPaid.body.data.refund.id;

    // Customer cannot approve own refund (403).
    await request(app.getHttpServer())
      .patch(`/api/v1/admin/refunds/${refundAId}/approve`)
      .set('Authorization', `Bearer ${customerAToken}`)
      .send({ adminNote: 'Self approve' })
      .expect(403);

    // Admin approves refund -> restores stockOnHand by +2.
    const approvedRes = await request(app.getHttpServer())
      .patch(`/api/v1/admin/refunds/${refundAId}/approve`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ adminNote: 'Verified and approved' })
      .expect(200);
    expect(approvedRes.body.data.status).toBe(RefundStatus.COMPLETED);
    expect(prisma._variants.get(activeVariantId)!.stockOnHand).toBe(
      beforeOnHand,
    );

    // Duplicate approval must return 409 and NOT restore stock a second time.
    await request(app.getHttpServer())
      .patch(`/api/v1/admin/refunds/${refundAId}/approve`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ adminNote: 'Second click' })
      .expect(409);
    expect(prisma._variants.get(activeVariantId)!.stockOnHand).toBe(
      beforeOnHand,
    );

    // Flow B: Create -> Pay -> SHIPPED -> Customer requests refund -> Admin rejects (NO stock restore).
    const orderBRes = await request(app.getHttpServer())
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${customerAToken}`)
      .send({
        addressId: addressAId,
        paymentMethod: PaymentMethod.BANK_TRANSFER,
        items: [{ variantId: activeVariantId, quantity: 1 }],
      })
      .expect(201);
    const orderB = orderBRes.body.data;

    await request(app.getHttpServer())
      .post(`/api/v1/payments/${orderB.payment.id}/simulate-success`)
      .set('Authorization', `Bearer ${customerAToken}`)
      .expect(200);

    await request(app.getHttpServer())
      .patch(`/api/v1/admin/orders/${orderB.id}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: OrderStatus.PROCESSING })
      .expect(200);

    await request(app.getHttpServer())
      .patch(`/api/v1/admin/orders/${orderB.id}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: OrderStatus.SHIPPED })
      .expect(200);

    const stockAfterSaleB = prisma._variants.get(activeVariantId)!.stockOnHand;

    const refundBRes = await request(app.getHttpServer())
      .post('/api/v1/refunds')
      .set('Authorization', `Bearer ${customerAToken}`)
      .send({ orderId: orderB.id, reason: 'Package delayed past event date' })
      .expect(201);
    const refundBId = refundBRes.body.data.id;

    // Duplicate refund request returns 409.
    await request(app.getHttpServer())
      .post('/api/v1/refunds')
      .set('Authorization', `Bearer ${customerAToken}`)
      .send({ orderId: orderB.id, reason: 'Duplicate request attempt' })
      .expect(409);

    // Customer & Admin list / detail endpoints work.
    await request(app.getHttpServer())
      .get('/api/v1/refunds/my-refunds')
      .set('Authorization', `Bearer ${customerAToken}`)
      .expect(200);
    await request(app.getHttpServer())
      .get(`/api/v1/refunds/${refundBId}`)
      .set('Authorization', `Bearer ${customerAToken}`)
      .expect(200);
    await request(app.getHttpServer())
      .get('/api/v1/admin/refunds')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    // Admin rejects refund -> stockOnHand stays unchanged!
    const rejectedRes = await request(app.getHttpServer())
      .patch(`/api/v1/admin/refunds/${refundBId}/reject`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ adminNote: 'Item already in transit per policy' })
      .expect(200);
    expect(rejectedRes.body.data.status).toBe(RefundStatus.REJECTED);
    expect(prisma._variants.get(activeVariantId)!.stockOnHand).toBe(
      stockAfterSaleB,
    );

    // Customer order history & Admin orders list return paginated data.
    const myOrdersRes = await request(app.getHttpServer())
      .get('/api/v1/orders/my-orders?page=1&limit=10')
      .set('Authorization', `Bearer ${customerAToken}`)
      .expect(200);
    expect(myOrdersRes.body.data.length).toBeGreaterThanOrEqual(4);

    const adminOrdersRes = await request(app.getHttpServer())
      .get('/api/v1/admin/orders?search=Nadia')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(adminOrdersRes.body.data.length).toBeGreaterThanOrEqual(4);

    // Verify order status & refund notification emails were triggered across lifecycle.
    expect(emailMock.sendOrderStatusUpdateEmail).toHaveBeenCalled();
    expect(emailMock.sendRefundStatusUpdateEmail).toHaveBeenCalledWith(
      'nadia@orders.test',
      'Nadia Putri',
      expect.objectContaining({
        refundStatus: OrderRefundStatus.REFUNDED,
      }),
    );
    expect(emailMock.sendRefundStatusUpdateEmail).toHaveBeenCalledWith(
      'nadia@orders.test',
      'Nadia Putri',
      expect.objectContaining({
        refundStatus: OrderRefundStatus.REFUND_REJECTED,
      }),
    );
  });
});
