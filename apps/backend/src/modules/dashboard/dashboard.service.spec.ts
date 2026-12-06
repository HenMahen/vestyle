import {
  OrderRefundStatus,
  OrderStatus,
  PaymentMethod,
  ProductStatus,
} from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { EmailService } from '../email/email.service';
import { DashboardService } from './dashboard.service';

describe('DashboardService (unit)', () => {
  function createService(overrides: Record<string, unknown> = {}) {
    const emailMock = {
      sendWeeklySalesSummaryEmail: jest
        .fn()
        .mockResolvedValue({ delivered: true, skipped: false }),
    };
    const prisma = {
      order: {
        findMany: jest.fn().mockResolvedValue([]),
      },
      product: {
        count: jest.fn().mockResolvedValue(8),
      },
      category: {
        count: jest.fn().mockResolvedValue(2),
      },
      user: {
        count: jest.fn().mockResolvedValue(3),
      },
      productVariant: {
        findMany: jest.fn().mockResolvedValue([
          {
            id: 'v1',
            productId: 'p1',
            sku: 'SKU-1',
            size: 'M',
            color: 'Black',
            stockOnHand: 3,
            stockReserved: 1,
            product: {
              id: 'p1',
              name: 'Tee',
              slug: 'tee',
              status: ProductStatus.ACTIVE,
            },
          },
          {
            id: 'v2',
            productId: 'p2',
            sku: 'SKU-2',
            size: 'L',
            color: 'Navy',
            stockOnHand: 20,
            stockReserved: 0,
            product: {
              id: 'p2',
              name: 'Coat',
              slug: 'coat',
              status: ProductStatus.ACTIVE,
            },
          },
        ]),
      },
      storeSetting: {
        findFirst: jest.fn().mockResolvedValue({
          id: 'set-1',
          storeName: 'VESTYLE',
          currency: 'IDR',
          flatShippingFee: 15000,
          supportContact: 'support@vestyle.local',
          dispatchAddress: 'Surabaya',
          updatedAt: new Date(),
        }),
        update: jest.fn(),
        create: jest.fn(),
      },
      ...overrides,
    };

    const service = new DashboardService(
      prisma as unknown as PrismaService,
      emailMock as unknown as EmailService,
    );
    return { service, prisma, emailMock };
  }

  it('computes summary excluding UNPAID, EXPIRED, CANCELLED, and REFUNDED orders', async () => {
    const { service } = createService({
      order: {
        findMany: jest.fn().mockResolvedValue([
          {
            id: 'o1',
            orderNumber: 'VST-1',
            status: OrderStatus.DELIVERED,
            refundStatus: OrderRefundStatus.NOT_REQUESTED,
            totalAmount: 400000,
            createdAt: new Date('2026-11-10T10:00:00Z'),
            user: { id: 'u1', name: 'Nadia', email: 'nadia@test.com' },
            payment: { paymentMethod: PaymentMethod.BANK_TRANSFER },
            items: [
              {
                productId: 'p1',
                quantity: 2,
                subtotal: 385000,
                product: { subcategory: { name: 'Tops' } },
              },
            ],
          },
          {
            id: 'o2',
            orderNumber: 'VST-2',
            status: OrderStatus.PAID,
            refundStatus: OrderRefundStatus.REFUNDED,
            totalAmount: 500000,
            createdAt: new Date('2026-11-11T10:00:00Z'),
            user: { id: 'u2', name: 'Bima', email: 'bima@test.com' },
            payment: { paymentMethod: PaymentMethod.E_WALLET },
            items: [
              {
                productId: 'p2',
                quantity: 1,
                subtotal: 485000,
                product: { subcategory: { name: 'Bottoms' } },
              },
            ],
          },
          {
            id: 'o3',
            orderNumber: 'VST-3',
            status: OrderStatus.CANCELLED,
            refundStatus: OrderRefundStatus.NOT_REQUESTED,
            totalAmount: 200000,
            createdAt: new Date('2026-11-12T10:00:00Z'),
            user: { id: 'u1', name: 'Nadia', email: 'nadia@test.com' },
            payment: { paymentMethod: PaymentMethod.BANK_TRANSFER },
            items: [],
          },
          {
            id: 'o4',
            orderNumber: 'VST-4',
            status: OrderStatus.UNPAID,
            refundStatus: OrderRefundStatus.NOT_REQUESTED,
            totalAmount: 300000,
            createdAt: new Date('2026-11-13T10:00:00Z'),
            user: { id: 'u1', name: 'Nadia', email: 'nadia@test.com' },
            payment: { paymentMethod: PaymentMethod.E_WALLET },
            items: [],
          },
        ]),
      },
    });

    const summary = await service.getSummary({ period: 'monthly' });

    expect(summary.totalRevenue).toBe(400000);
    expect(summary.validOrdersCount).toBe(1);
    expect(summary.totalOrders).toBe(4);
    expect(summary.totalProductsSold).toBe(2);
    expect(summary.cancellationRate).toBe(25);
    expect(summary.lowStockCount).toBe(1);
    expect(summary.revenueByCategory).toEqual([
      { category: 'Tops', revenue: 385000, sharePercent: 100 },
    ]);
  });

  it('ranks best-selling products strictly by units sold rather than gross revenue', async () => {
    const { service } = createService({
      order: {
        findMany: jest.fn().mockResolvedValue([
          {
            items: [
              {
                productId: 'p-coat',
                productName: 'Wool Coat',
                quantity: 1,
                subtotal: 1200000,
                product: {
                  id: 'p-coat',
                  name: 'Wool Coat',
                  slug: 'wool-coat',
                  category: { name: 'Men' },
                  subcategory: { name: 'Tops' },
                },
              },
              {
                productId: 'p-tee',
                productName: 'Boxy Tee',
                quantity: 4,
                subtotal: 600000,
                product: {
                  id: 'p-tee',
                  name: 'Boxy Tee',
                  slug: 'boxy-tee',
                  category: { name: 'Men' },
                  subcategory: { name: 'Tops' },
                },
              },
            ],
          },
        ]),
      },
    });

    const top = await service.getTopProducts({ limit: 5 });

    expect(top[0].productId).toBe('p-tee');
    expect(top[0].unitsSold).toBe(4);
    expect(top[1].productId).toBe('p-coat');
    expect(top[1].unitsSold).toBe(1);
  });

  it('aggregates sales trends by daily, weekly, and monthly periods', async () => {
    const { service } = createService({
      order: {
        findMany: jest.fn().mockResolvedValue([
          { totalAmount: 200000, createdAt: new Date('2026-11-02T09:00:00Z') },
          { totalAmount: 300000, createdAt: new Date('2026-11-04T09:00:00Z') },
          { totalAmount: 150000, createdAt: new Date('2026-12-01T09:00:00Z') },
        ]),
      },
    });

    const monthly = await service.getSalesTrends({ period: 'monthly' });
    expect(monthly).toEqual([
      { date: '2026-11', revenue: 500000, orders: 2 },
      { date: '2026-12', revenue: 150000, orders: 1 },
    ]);

    const weekly = await service.getSalesTrends({ period: 'weekly' });
    expect(weekly).toHaveLength(2);
    expect(weekly[0].revenue).toBe(500000);
  });

  it('dispatches weekly sales summary email using live 7-day metrics', async () => {
    const { service, emailMock } = createService();

    const result = await service.dispatchWeeklySalesSummary(
      new Date('2026-12-02T00:00:00Z'),
    );

    expect(result).toEqual({ delivered: true, skipped: false });
    expect(emailMock.sendWeeklySalesSummaryEmail).toHaveBeenCalledWith(
      expect.objectContaining({
        periodLabel: '2026-11-25 to 2026-12-02',
        lowStockCount: 1,
      }),
    );
  });
});
