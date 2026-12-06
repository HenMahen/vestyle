import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  OrderRefundStatus,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  ProductStatus,
} from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { EmailService } from '../email/email.service';
import { OrdersService } from './orders.service';

describe('OrdersService (unit)', () => {
  const userId = '11111111-1111-4111-8111-111111111111';
  const addressId = '22222222-2222-4222-8222-222222222222';
  const variantId = '33333333-3333-4333-8333-333333333333';
  const productId = '44444444-4444-4444-8444-444444444444';

  function createService(txOverrides: Record<string, unknown> = {}) {
    const tx = {
      address: {
        findUnique: jest.fn().mockResolvedValue({
          id: addressId,
          userId,
          recipientName: 'Sari Dewi',
          phoneNumber: '081234567890',
          addressLine: 'Jl. Dharmahusada 10',
          city: 'Surabaya',
          province: 'Jawa Timur',
          postalCode: '60115',
        }),
      },
      productVariant: {
        findMany: jest.fn().mockResolvedValue([
          {
            id: variantId,
            productId,
            sku: 'VST-TEE-BLK-M',
            size: 'M',
            color: 'Black',
            price: 185000,
            stockOnHand: 5,
            stockReserved: 1,
            isActive: true,
            product: {
              id: productId,
              name: 'Boxy Cotton Tee',
              status: ProductStatus.ACTIVE,
            },
          },
        ]),
        findUnique: jest.fn(),
        update: jest.fn().mockResolvedValue({}),
      },
      storeSetting: {
        findFirst: jest.fn().mockResolvedValue({ flatShippingFee: 15000 }),
      },
      order: {
        create: jest.fn(),
        findUnique: jest.fn(),
        findMany: jest.fn(),
        update: jest.fn(),
      },
      payment: {
        update: jest.fn(),
      },
      inventoryMovement: {
        findUnique: jest.fn().mockResolvedValue(null),
        create: jest.fn().mockResolvedValue({}),
      },
      ...txOverrides,
    };

    const prisma = {
      ...tx,
      $transaction: jest.fn(async (arg: unknown) => {
        if (typeof arg === 'function') {
          return (arg as (client: typeof tx) => Promise<unknown>)(tx);
        }
        return Promise.all(arg as Promise<unknown>[]);
      }),
    };

    const emailService = {
      sendOrderConfirmationEmail: jest.fn().mockResolvedValue(undefined),
    };

    const configService = {
      get: jest.fn().mockReturnValue('test'),
    };

    const service = new OrdersService(
      prisma as unknown as PrismaService,
      emailService as unknown as EmailService,
      configService as unknown as ConfigService,
    );

    return { service, prisma, tx, emailService };
  }

  it('rejects checkout with 409 priceChanges when expectedUnitPrice differs from current price', async () => {
    const { service, tx } = createService();

    let caught: unknown;
    try {
      await service.createOrder(userId, {
        addressId,
        paymentMethod: PaymentMethod.BANK_TRANSFER,
        items: [{ variantId, quantity: 1, expectedUnitPrice: 150000 }],
      });
    } catch (error) {
      caught = error;
    }

    expect(caught).toBeInstanceOf(ConflictException);
    const response = (caught as ConflictException).getResponse() as {
      message: string;
      data: { priceChanges: Array<{ oldPrice: number; newPrice: number }> };
    };
    expect(response.data.priceChanges).toEqual([
      {
        variantId,
        productName: 'Boxy Cotton Tee',
        oldPrice: 150000,
        newPrice: 185000,
      },
    ]);
    expect(tx.productVariant.update).not.toHaveBeenCalled();
  });

  it('merges duplicate variantIds and rejects when total quantity exceeds available stock', async () => {
    const { service, tx } = createService();

    // Available stock is 5 - 1 = 4; submitting 3 + 2 = 5 must fail with 409.
    await expect(
      service.createOrder(userId, {
        addressId,
        paymentMethod: PaymentMethod.E_WALLET,
        items: [
          { variantId, quantity: 3 },
          { variantId, quantity: 2 },
        ],
      }),
    ).rejects.toThrow(ConflictException);

    expect(tx.order.create).not.toHaveBeenCalled();
  });

  it('rejects checkout when using another customer shipping address', async () => {
    const { service } = createService({
      address: {
        findUnique: jest.fn().mockResolvedValue({
          id: addressId,
          userId: '99999999-9999-4999-8999-999999999999',
        }),
      },
    });

    await expect(
      service.createOrder(userId, {
        addressId,
        paymentMethod: PaymentMethod.BANK_TRANSFER,
        items: [{ variantId, quantity: 1 }],
      }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('rejects checkout when product status is not ACTIVE', async () => {
    const { service } = createService({
      productVariant: {
        findMany: jest.fn().mockResolvedValue([
          {
            id: variantId,
            productId,
            sku: 'VST-TEE-BLK-M',
            size: 'M',
            color: 'Black',
            price: 185000,
            stockOnHand: 10,
            stockReserved: 0,
            isActive: true,
            product: {
              id: productId,
              name: 'Archived Tee',
              status: ProductStatus.ARCHIVED,
            },
          },
        ]),
        update: jest.fn(),
      },
    });

    await expect(
      service.createOrder(userId, {
        addressId,
        paymentMethod: PaymentMethod.BANK_TRANSFER,
        items: [{ variantId, quantity: 1 }],
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('expires an overdue UNPAID order idempotently and releases stock once', async () => {
    const orderId = '55555555-5555-4555-8555-555555555555';
    let currentStatus: OrderStatus = OrderStatus.UNPAID;
    let reserved = 2;
    const movements = new Set<string>();

    const { service, tx } = createService({
      order: {
        findUnique: jest.fn().mockImplementation(async () => ({
          id: orderId,
          orderNumber: 'VST-20261202-AAAAAA',
          status: currentStatus,
          expiresAt: new Date(Date.now() - 60_000),
          items: [{ variantId, quantity: 2 }],
          payment: { id: 'pay-1', status: PaymentStatus.PENDING },
        })),
        update: jest.fn().mockImplementation(async () => {
          currentStatus = OrderStatus.EXPIRED;
          return {};
        }),
      },
      productVariant: {
        findUnique: jest.fn().mockImplementation(async () => ({
          id: variantId,
          stockReserved: reserved,
        })),
        update: jest.fn().mockImplementation(async ({ data }) => {
          reserved -= data.stockReserved.decrement;
          return {};
        }),
      },
      inventoryMovement: {
        findUnique: jest
          .fn()
          .mockImplementation(async ({ where }) =>
            movements.has(where.referenceKey) ? { id: 'exists' } : null,
          ),
        create: jest.fn().mockImplementation(async ({ data }) => {
          movements.add(data.referenceKey);
          return {};
        }),
      },
    });

    const first = await service.expireOrderById(orderId);
    const second = await service.expireOrderById(orderId);

    expect(first).toBe(true);
    expect(second).toBe(false);
    expect(reserved).toBe(0);
    expect(tx.productVariant.update).toHaveBeenCalledTimes(1);
    expect(tx.inventoryMovement.create).toHaveBeenCalledTimes(1);
  });

  it('rejects admin status update for invalid transition or already refunded order', async () => {
    const orderId = '66666666-6666-4666-8666-666666666666';

    const { service } = createService({
      order: {
        findUnique: jest.fn().mockResolvedValue({
          id: orderId,
          status: OrderStatus.PAID,
          refundStatus: OrderRefundStatus.REFUNDED,
          expiresAt: null,
          items: [],
          payment: null,
          refund: null,
        }),
      },
    });

    await expect(
      service.updateOrderStatusByAdmin(orderId, {
        status: OrderStatus.PROCESSING,
      }),
    ).rejects.toThrow(ConflictException);
  });
});
