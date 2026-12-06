import { Injectable, Optional } from '@nestjs/common';
import {
  OrderRefundStatus,
  OrderStatus,
  ProductStatus,
  UserRole,
} from '@prisma/client';
import {
  DEFAULT_FLAT_SHIPPING_FEE,
  LOW_STOCK_THRESHOLD,
} from '../../common/constants/app.constants';
import { PrismaService } from '../../database/prisma.service';
import { EmailService } from '../email/email.service';
import {
  DashboardPeriod,
  DashboardPeriodQueryDto,
  TopProductsQueryDto,
  UpdateStoreSettingsDto,
} from './dto/dashboard.dto';

// Only paid/fulfilled non-refunded orders count toward revenue and units sold.
const VALID_SALES_ORDER_STATUSES: OrderStatus[] = [
  OrderStatus.PAID,
  OrderStatus.PROCESSING,
  OrderStatus.SHIPPED,
  OrderStatus.DELIVERED,
];

function formatDateBucket(date: Date, period: DashboardPeriod): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');

  if (period === 'monthly') {
    return `${y}-${m}`;
  }

  if (period === 'weekly') {
    const copy = new Date(Date.UTC(y, date.getUTCMonth(), date.getUTCDate()));
    const day = copy.getUTCDay();
    const diffToMonday = day === 0 ? -6 : 1 - day;
    copy.setUTCDate(copy.getUTCDate() + diffToMonday);
    const wy = copy.getUTCFullYear();
    const wm = String(copy.getUTCMonth() + 1).padStart(2, '0');
    const wd = String(copy.getUTCDate()).padStart(2, '0');
    return `${wy}-${wm}-${wd}`;
  }

  return `${y}-${m}-${d}`;
}

function buildDateRangeFilter(query: {
  period?: DashboardPeriod;
  startDate?: string;
  endDate?: string;
}): { gte?: Date; lte?: Date } | undefined {
  if (query.startDate || query.endDate) {
    return {
      ...(query.startDate ? { gte: new Date(query.startDate) } : {}),
      ...(query.endDate ? { lte: new Date(query.endDate) } : {}),
    };
  }
  return undefined;
}

@Injectable()
export class DashboardService {
  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly emailService?: EmailService,
  ) {}

  async getSummary(query: DashboardPeriodQueryDto) {
    const createdAtFilter = buildDateRangeFilter(query);
    const orderWhere = createdAtFilter ? { createdAt: createdAtFilter } : {};

    const [
      orders,
      activeProductsCount,
      totalCategoriesCount,
      totalCustomersCount,
      variants,
    ] = await Promise.all([
      this.prisma.order.findMany({
        where: orderWhere,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { id: true, name: true, email: true } },
          payment: { select: { paymentMethod: true, status: true } },
          items: {
            include: {
              product: {
                select: {
                  subcategory: { select: { name: true } },
                },
              },
            },
          },
        },
      }),
      this.prisma.product.count({ where: { status: ProductStatus.ACTIVE } }),
      this.prisma.category.count(),
      this.prisma.user.count({ where: { role: UserRole.CUSTOMER } }),
      this.prisma.productVariant.findMany({
        where: { isActive: true },
        select: { stockOnHand: true, stockReserved: true },
      }),
    ]);

    const statusCounts: Record<OrderStatus, number> = {
      UNPAID: 0,
      PAID: 0,
      PROCESSING: 0,
      SHIPPED: 0,
      DELIVERED: 0,
      CANCELLED: 0,
      EXPIRED: 0,
    };

    let totalRevenue = 0;
    let validOrdersCount = 0;
    let totalProductsSold = 0;
    let pendingRefundsCount = 0;
    const categoryRevenueMap = new Map<string, number>();

    for (const order of orders) {
      statusCounts[order.status] += 1;
      if (order.refundStatus === OrderRefundStatus.REFUND_PENDING) {
        pendingRefundsCount += 1;
      }

      const isValidSale =
        VALID_SALES_ORDER_STATUSES.includes(order.status) &&
        order.refundStatus !== OrderRefundStatus.REFUNDED;

      if (isValidSale) {
        totalRevenue += Number(order.totalAmount);
        validOrdersCount += 1;

        for (const item of order.items) {
          totalProductsSold += item.quantity;
          const catName = item.product?.subcategory?.name || 'Other';
          categoryRevenueMap.set(
            catName,
            (categoryRevenueMap.get(catName) ?? 0) + Number(item.subtotal),
          );
        }
      }
    }

    const totalOrders = orders.length;
    const averageOrderValue =
      validOrdersCount > 0 ? Math.round(totalRevenue / validOrdersCount) : 0;
    const cancellationRate =
      totalOrders > 0
        ? Number(((statusCounts.CANCELLED / totalOrders) * 100).toFixed(1))
        : 0;

    const lowStockCount = variants.filter(
      (v) => Math.max(0, v.stockOnHand - v.stockReserved) < LOW_STOCK_THRESHOLD,
    ).length;

    const totalCategoryRevenue = Array.from(categoryRevenueMap.values()).reduce(
      (sum, val) => sum + val,
      0,
    );
    const revenueByCategory = Array.from(categoryRevenueMap.entries())
      .map(([category, revenue]) => ({
        category,
        revenue,
        sharePercent:
          totalCategoryRevenue > 0
            ? Number(((revenue / totalCategoryRevenue) * 100).toFixed(1))
            : 0,
      }))
      .sort((a, b) => b.revenue - a.revenue);

    const recentOrders = orders.slice(0, 5).map((order) => ({
      id: order.id,
      orderNumber: order.orderNumber,
      customerName: order.user.name,
      customerEmail: order.user.email,
      paymentMethod: order.payment?.paymentMethod ?? null,
      status: order.status,
      refundStatus: order.refundStatus,
      total: Number(order.totalAmount),
      createdAt: order.createdAt,
    }));

    return {
      totalRevenue,
      totalOrders,
      validOrdersCount,
      totalProductsSold,
      averageOrderValue,
      cancellationRate,
      pendingOrders: statusCounts.UNPAID,
      paidOrders: statusCounts.PAID,
      processingOrders: statusCounts.PROCESSING,
      shippedOrders: statusCounts.SHIPPED,
      deliveredOrders: statusCounts.DELIVERED,
      cancelledOrders: statusCounts.CANCELLED,
      expiredOrders: statusCounts.EXPIRED,
      pendingRefundsCount,
      activeProductsCount,
      totalCategoriesCount,
      totalCustomersCount,
      lowStockCount,
      revenueByCategory,
      recentOrders,
    };
  }

  async getSalesTrends(query: DashboardPeriodQueryDto) {
    const period: DashboardPeriod = query.period ?? 'monthly';
    const createdAtFilter = buildDateRangeFilter(query);

    const orders = await this.prisma.order.findMany({
      where: {
        status: { in: VALID_SALES_ORDER_STATUSES },
        refundStatus: { not: OrderRefundStatus.REFUNDED },
        ...(createdAtFilter ? { createdAt: createdAtFilter } : {}),
      },
      orderBy: { createdAt: 'asc' },
      select: {
        totalAmount: true,
        createdAt: true,
      },
    });

    const buckets = new Map<string, { revenue: number; orders: number }>();

    for (const order of orders) {
      const key = formatDateBucket(order.createdAt, period);
      const existing = buckets.get(key) ?? { revenue: 0, orders: 0 };
      existing.revenue += Number(order.totalAmount);
      existing.orders += 1;
      buckets.set(key, existing);
    }

    return Array.from(buckets.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, stats]) => ({
        date,
        revenue: stats.revenue,
        orders: stats.orders,
      }));
  }

  async getTopProducts(query: TopProductsQueryDto) {
    const limit = query.limit ?? 5;
    const createdAtFilter = buildDateRangeFilter(query);

    const validOrders = await this.prisma.order.findMany({
      where: {
        status: { in: VALID_SALES_ORDER_STATUSES },
        refundStatus: { not: OrderRefundStatus.REFUNDED },
        ...(createdAtFilter ? { createdAt: createdAtFilter } : {}),
      },
      include: {
        items: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                slug: true,
                category: { select: { name: true } },
                subcategory: { select: { name: true } },
              },
            },
          },
        },
      },
    });

    const productTotals = new Map<
      string,
      {
        productId: string;
        productName: string;
        slug: string;
        categoryName: string;
        subcategoryName: string;
        unitsSold: number;
        grossRevenue: number;
      }
    >();

    for (const order of validOrders) {
      for (const item of order.items) {
        const prev = productTotals.get(item.productId) ?? {
          productId: item.productId,
          productName: item.product?.name ?? item.productName,
          slug: item.product?.slug ?? '',
          categoryName: item.product?.category?.name ?? '',
          subcategoryName: item.product?.subcategory?.name ?? '',
          unitsSold: 0,
          grossRevenue: 0,
        };
        prev.unitsSold += item.quantity;
        prev.grossRevenue += Number(item.subtotal);
        productTotals.set(item.productId, prev);
      }
    }

    // Rank strictly by units sold descending per API specification.
    return Array.from(productTotals.values())
      .sort((a, b) => b.unitsSold - a.unitsSold || b.grossRevenue - a.grossRevenue)
      .slice(0, limit);
  }

  async getLowStock() {
    const variants = await this.prisma.productVariant.findMany({
      where: { isActive: true },
      include: {
        product: {
          select: {
            id: true,
            name: true,
            slug: true,
            status: true,
          },
        },
      },
      orderBy: { stockOnHand: 'asc' },
    });

    return variants
      .map((v) => ({
        variantId: v.id,
        productId: v.productId,
        productName: v.product.name,
        productSlug: v.product.slug,
        productStatus: v.product.status,
        sku: v.sku,
        size: v.size,
        color: v.color,
        stockOnHand: v.stockOnHand,
        stockReserved: v.stockReserved,
        availableStock: Math.max(0, v.stockOnHand - v.stockReserved),
      }))
      .filter((item) => item.availableStock < LOW_STOCK_THRESHOLD)
      .sort((a, b) => a.availableStock - b.availableStock);
  }

  async getOrderStatusSummary() {
    const orders = await this.prisma.order.findMany({
      select: { status: true, refundStatus: true },
    });

    const summary = {
      UNPAID: 0,
      PAID: 0,
      PROCESSING: 0,
      SHIPPED: 0,
      DELIVERED: 0,
      CANCELLED: 0,
      EXPIRED: 0,
      pendingRefunds: 0,
      total: orders.length,
    };

    for (const order of orders) {
      summary[order.status] += 1;
      if (order.refundStatus === OrderRefundStatus.REFUND_PENDING) {
        summary.pendingRefunds += 1;
      }
    }

    return summary;
  }

  async getStoreSettings() {
    const existing = await this.prisma.storeSetting.findFirst();
    if (!existing) {
      const created = await this.prisma.storeSetting.create({
        data: {
          storeName: 'VESTYLE',
          currency: 'IDR',
          flatShippingFee: DEFAULT_FLAT_SHIPPING_FEE,
        },
      });
      return this.serializeStoreSetting(created);
    }
    return this.serializeStoreSetting(existing);
  }

  async updateStoreSettings(dto: UpdateStoreSettingsDto) {
    const existing = await this.prisma.storeSetting.findFirst();

    const updated = existing
      ? await this.prisma.storeSetting.update({
          where: { id: existing.id },
          data: {
            ...(dto.storeName !== undefined ? { storeName: dto.storeName } : {}),
            ...(dto.currency !== undefined ? { currency: dto.currency } : {}),
            ...(dto.flatShippingFee !== undefined
              ? { flatShippingFee: dto.flatShippingFee }
              : {}),
            ...(dto.supportContact !== undefined
              ? { supportContact: dto.supportContact || null }
              : {}),
            ...(dto.dispatchAddress !== undefined
              ? { dispatchAddress: dto.dispatchAddress || null }
              : {}),
          },
        })
      : await this.prisma.storeSetting.create({
          data: {
            storeName: dto.storeName ?? 'VESTYLE',
            currency: dto.currency ?? 'IDR',
            flatShippingFee: dto.flatShippingFee ?? DEFAULT_FLAT_SHIPPING_FEE,
            supportContact: dto.supportContact || null,
            dispatchAddress: dto.dispatchAddress || null,
          },
        });

    return this.serializeStoreSetting(updated);
  }

  async dispatchWeeklySalesSummary(referenceDate = new Date()) {
    const endDate = referenceDate.toISOString();
    const startDate = new Date(
      referenceDate.getTime() - 7 * 24 * 60 * 60 * 1000,
    ).toISOString();

    const [summary, topProducts] = await Promise.all([
      this.getSummary({ period: 'weekly', startDate, endDate }),
      this.getTopProducts({ limit: 5, startDate, endDate }),
    ]);

    const periodLabel = `${startDate.slice(0, 10)} to ${endDate.slice(0, 10)}`;

    return this.emailService?.sendWeeklySalesSummaryEmail?.({
      periodLabel,
      totalRevenue: summary.totalRevenue,
      validOrdersCount: summary.validOrdersCount,
      totalProductsSold: summary.totalProductsSold,
      cancellationRate: summary.cancellationRate,
      lowStockCount: summary.lowStockCount,
      topProducts: topProducts.map((p) => ({
        productName: p.productName,
        unitsSold: p.unitsSold,
        grossRevenue: p.grossRevenue,
      })),
    });
  }

  private serializeStoreSetting(setting: {
    id: string;
    storeName: string;
    currency: string;
    flatShippingFee: unknown;
    supportContact: string | null;
    dispatchAddress: string | null;
    updatedAt: Date;
  }) {
    return {
      id: setting.id,
      storeName: setting.storeName,
      currency: setting.currency,
      flatShippingFee: Number(setting.flatShippingFee),
      supportContact: setting.supportContact,
      dispatchAddress: setting.dispatchAddress,
      updatedAt: setting.updatedAt,
    };
  }
}
