import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  InventoryMovementType,
  OrderRefundStatus,
  OrderStatus,
  PaymentStatus,
  Prisma,
  ProductStatus,
  RefundStatus,
  UserRole,
} from '@prisma/client';
import { randomBytes } from 'crypto';
import {
  DEFAULT_FLAT_SHIPPING_FEE,
  LOW_STOCK_THRESHOLD,
  STOCK_RESERVATION_MINUTES,
} from '../../common/constants/app.constants';
import { PrismaService } from '../../database/prisma.service';
import { EmailService, LowStockAlertItem } from '../email/email.service';
import { CancelOrderDto } from './dto/cancel-order.dto';
import { CreateOrderDto } from './dto/create-order.dto';
import { QueryOrdersDto } from './dto/query-orders.dto';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';

const ORDER_INCLUDE = {
  user: {
    select: {
      id: true,
      name: true,
      email: true,
      phoneNumber: true,
    },
  },
  items: {
    orderBy: { id: 'asc' as const },
    include: {
      review: {
        select: {
          id: true,
          rating: true,
          comment: true,
          createdAt: true,
          updatedAt: true,
        },
      },
    },
  },
  payment: true,
  refund: true,
} satisfies Prisma.OrderInclude;

type OrderWithRelations = Prisma.OrderGetPayload<{
  include: typeof ORDER_INCLUDE;
}>;

const ALLOWED_ADMIN_TRANSITIONS: Partial<Record<OrderStatus, OrderStatus[]>> = {
  [OrderStatus.PAID]: [OrderStatus.PROCESSING],
  [OrderStatus.PROCESSING]: [OrderStatus.SHIPPED],
  [OrderStatus.SHIPPED]: [OrderStatus.DELIVERED],
};

function generateOrderNumber(): string {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  const suffix = randomBytes(3).toString('hex').toUpperCase();
  return `VST-${y}${m}${d}-${suffix}`;
}

@Injectable()
export class OrdersService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(OrdersService.name);
  private expirationTimer: NodeJS.Timeout | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly emailService: EmailService,
    private readonly configService: ConfigService,
  ) {}

  onModuleInit(): void {
    if (this.configService.get<string>('NODE_ENV') === 'test') {
      return;
    }

    this.expirationTimer = setInterval(() => {
      void this.expireOverdueOrders().catch((error) => {
        this.logger.warn(
          `Periodic order expiration check failed: ${error instanceof Error ? error.message : 'unknown error'}`,
        );
      });
    }, 60_000);
    this.expirationTimer.unref();
  }

  onModuleDestroy(): void {
    if (this.expirationTimer) {
      clearInterval(this.expirationTimer);
      this.expirationTimer = null;
    }
  }

  async createOrder(userId: string, dto: CreateOrderDto) {
    // Merge duplicate variantIds submitted in the same checkout payload.
    const mergedMap = new Map<
      string,
      { variantId: string; quantity: number; expectedUnitPrice?: number }
    >();
    for (const item of dto.items) {
      const prev = mergedMap.get(item.variantId);
      if (prev) {
        prev.quantity += item.quantity;
        if (item.expectedUnitPrice !== undefined) {
          prev.expectedUnitPrice = item.expectedUnitPrice;
        }
      } else {
        mergedMap.set(item.variantId, { ...item });
      }
    }
    const requestedItems = Array.from(mergedMap.values());

    const lowStockAlerts: LowStockAlertItem[] = [];

    const createdOrder = await this.prisma.$transaction(async (tx) => {
      const variantIds = requestedItems.map((i) => i.variantId);
      const [address, variants, setting] = await Promise.all([
        tx.address.findUnique({
          where: { id: dto.addressId },
        }),
        tx.productVariant.findMany({
          where: { id: { in: variantIds } },
          include: {
            product: true,
          },
        }),
        tx.storeSetting.findFirst(),
      ]);

      if (!address) {
        throw new NotFoundException('Shipping address not found');
      }

      if (address.userId !== userId) {
        throw new ForbiddenException(
          'You cannot use another customer shipping address',
        );
      }

      const variantMap = new Map(variants.map((v) => [v.id, v]));

      const priceChanges: Array<{
        variantId: string;
        productName: string;
        oldPrice: number;
        newPrice: number;
      }> = [];

      for (const reqItem of requestedItems) {
        const variant = variantMap.get(reqItem.variantId);
        if (!variant || !variant.isActive) {
          throw new BadRequestException(
            `Variant "${reqItem.variantId}" is unavailable`,
          );
        }

        if (variant.product.status !== ProductStatus.ACTIVE) {
          throw new BadRequestException(
            `Product "${variant.product.name}" is no longer available for purchase`,
          );
        }

        const currentPrice = Number(variant.price);
        if (
          reqItem.expectedUnitPrice !== undefined &&
          Math.abs(currentPrice - reqItem.expectedUnitPrice) > 0.001
        ) {
          priceChanges.push({
            variantId: variant.id,
            productName: variant.product.name,
            oldPrice: reqItem.expectedUnitPrice,
            newPrice: currentPrice,
          });
        }
      }

      if (priceChanges.length > 0) {
        throw new ConflictException({
          message: 'Product prices have changed',
          data: { priceChanges },
        });
      }

      let subtotal = 0;
      const preparedItems: Array<{
        productId: string;
        variantId: string;
        productName: string;
        sku: string;
        size: string | null;
        color: string | null;
        unitPrice: number;
        quantity: number;
        subtotal: number;
      }> = [];

      for (const reqItem of requestedItems) {
        const variant = variantMap.get(reqItem.variantId)!;
        const availableStock = variant.stockOnHand - variant.stockReserved;

        if (availableStock < reqItem.quantity) {
          throw new ConflictException(
            `Insufficient stock for "${variant.product.name}" (${variant.sku}). Available: ${Math.max(0, availableStock)}`,
          );
        }

        const remainingAfterReserve = availableStock - reqItem.quantity;
        if (remainingAfterReserve < LOW_STOCK_THRESHOLD) {
          lowStockAlerts.push({
            productName: variant.product.name,
            sku: variant.sku,
            color: variant.color,
            size: variant.size,
            availableStock: Math.max(0, remainingAfterReserve),
          });
        }

        const unitPrice = Number(variant.price);
        const itemSubtotal = unitPrice * reqItem.quantity;
        subtotal += itemSubtotal;

        preparedItems.push({
          productId: variant.productId,
          variantId: variant.id,
          productName: variant.product.name,
          sku: variant.sku,
          size: variant.size,
          color: variant.color,
          unitPrice,
          quantity: reqItem.quantity,
          subtotal: itemSubtotal,
        });
      }

      const shippingFee = setting
        ? Number(setting.flatShippingFee)
        : DEFAULT_FLAT_SHIPPING_FEE;
      const totalAmount = subtotal + shippingFee;
      const expiresAt = new Date(
        Date.now() + STOCK_RESERVATION_MINUTES * 60 * 1000,
      );

      const order = await tx.order.create({
        data: {
          orderNumber: generateOrderNumber(),
          userId,
          status: OrderStatus.UNPAID,
          paymentStatus: PaymentStatus.PENDING,
          refundStatus: OrderRefundStatus.NOT_REQUESTED,
          subtotal,
          shippingFee,
          totalAmount,
          recipientName: address.recipientName,
          phoneNumber: address.phoneNumber,
          shippingAddress: address.addressLine,
          city: address.city,
          province: address.province,
          postalCode: address.postalCode,
          expiresAt,
          items: {
            create: preparedItems,
          },
          payment: {
            create: {
              paymentMethod: dto.paymentMethod,
              amount: totalAmount,
              status: PaymentStatus.PENDING,
            },
          },
        },
        include: ORDER_INCLUDE,
      });

      await Promise.all(
        preparedItems.map(async (item) => {
          await tx.productVariant.update({
            where: { id: item.variantId },
            data: {
              stockReserved: { increment: item.quantity },
            },
          });

          await tx.inventoryMovement.create({
            data: {
              variantId: item.variantId,
              movementType: InventoryMovementType.STOCK_RESERVED,
              quantity: item.quantity,
              referenceKey: `ORDER_RESERVE_${order.id}_${item.variantId}`,
              note: `Reserved for order ${order.orderNumber}`,
            },
          });
        }),
      );

      return order;
    });

    const itemCount = createdOrder.items.reduce(
      (sum, i) => sum + i.quantity,
      0,
    );

    await this.emailService.sendOrderConfirmationEmail?.(
      createdOrder.user.email,
      createdOrder.user.name,
      {
        orderNumber: createdOrder.orderNumber,
        subtotal: Number(createdOrder.subtotal),
        shippingFee: Number(createdOrder.shippingFee),
        totalAmount: Number(createdOrder.totalAmount),
        itemCount,
        expiresAt: createdOrder.expiresAt,
        city: createdOrder.city,
        items: createdOrder.items.map((item) => ({
          productName: item.productName,
          quantity: item.quantity,
          unitPrice: Number(item.unitPrice),
        })),
      },
    );

    await this.emailService.sendNewOrderAdminEmail?.({
      orderNumber: createdOrder.orderNumber,
      customerName: createdOrder.user.name,
      customerEmail: createdOrder.user.email,
      itemCount,
      totalAmount: Number(createdOrder.totalAmount),
      paymentMethod: createdOrder.payment?.paymentMethod ?? dto.paymentMethod,
      city: createdOrder.city,
    });

    if (lowStockAlerts.length > 0) {
      await this.emailService.sendLowStockAlertEmail?.(lowStockAlerts);
    }

    return this.serializeOrder(createdOrder);
  }

  async listCustomerOrders(userId: string, query: QueryOrdersDto) {
    await this.expireOverdueOrders(userId);
    return this.queryOrders({ ...query }, userId);
  }

  async listAdminOrders(query: QueryOrdersDto) {
    await this.expireOverdueOrders();
    return this.queryOrders(query);
  }

  async getOrderDetail(
    orderId: string,
    requester: { id: string; role: UserRole },
  ) {
    await this.expireOrderById(orderId);

    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: ORDER_INCLUDE,
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    if (requester.role !== UserRole.ADMIN && order.userId !== requester.id) {
      throw new ForbiddenException('You do not have access to this order');
    }

    return this.serializeOrder(order);
  }

  async cancelOrder(
    userId: string,
    orderId: string,
    dto: CancelOrderDto,
  ) {
    await this.expireOrderById(orderId);

    const cancelled = await this.prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({
        where: { id: orderId },
        include: ORDER_INCLUDE,
      });

      if (!order) {
        throw new NotFoundException('Order not found');
      }

      if (order.userId !== userId) {
        throw new ForbiddenException('You do not have access to this order');
      }

      if (
        order.status !== OrderStatus.UNPAID &&
        order.status !== OrderStatus.PAID
      ) {
        throw new ConflictException(
          `Order with status "${order.status}" cannot be cancelled by customer`,
        );
      }

      if (order.refundStatus === OrderRefundStatus.REFUNDED) {
        throw new ConflictException('Refunded orders cannot be cancelled');
      }

      const now = new Date();

      if (order.status === OrderStatus.UNPAID) {
        for (const item of order.items) {
          const refKey = `ORDER_CANCEL_RELEASE_${order.id}_${item.variantId}`;
          const existingMove = await tx.inventoryMovement.findUnique({
            where: { referenceKey: refKey },
            select: { id: true },
          });

          if (!existingMove) {
            const variant = await tx.productVariant.findUnique({
              where: { id: item.variantId },
              select: { id: true, stockReserved: true },
            });

            if (variant) {
              const releaseQty = Math.min(variant.stockReserved, item.quantity);
              if (releaseQty > 0) {
                await tx.productVariant.update({
                  where: { id: variant.id },
                  data: {
                    stockReserved: { decrement: releaseQty },
                  },
                });
              }
            }

            await tx.inventoryMovement.create({
              data: {
                variantId: item.variantId,
                movementType: InventoryMovementType.STOCK_RELEASED,
                quantity: item.quantity,
                referenceKey: refKey,
                note: `Reservation released on customer cancellation of ${order.orderNumber}`,
              },
            });
          }
        }

        if (order.payment) {
          await tx.payment.update({
            where: { id: order.payment.id },
            data: { status: PaymentStatus.FAILED },
          });
        }

        return tx.order.update({
          where: { id: order.id },
          data: {
            status: OrderStatus.CANCELLED,
            paymentStatus: PaymentStatus.FAILED,
            cancellationReason: dto.reason || 'Cancelled by customer',
            cancelledAt: now,
          },
          include: ORDER_INCLUDE,
        });
      }

      // PAID cancellation before PROCESSING requires a reason and opens a pending refund.
      if (!dto.reason || dto.reason.trim().length < 3) {
        throw new BadRequestException(
          'Cancellation reason is required for paid orders',
        );
      }

      if (!order.refund) {
        await tx.refund.create({
          data: {
            orderId: order.id,
            requestedBy: userId,
            reason: dto.reason.trim(),
            status: RefundStatus.PENDING,
            amount: order.totalAmount,
          },
        });
      }

      return tx.order.update({
        where: { id: order.id },
        data: {
          status: OrderStatus.CANCELLED,
          refundStatus: OrderRefundStatus.REFUND_PENDING,
          cancellationReason: dto.reason.trim(),
          cancelledAt: now,
        },
        include: ORDER_INCLUDE,
      });
    });

    await this.emailService.sendOrderStatusUpdateEmail?.(
      cancelled.user.email,
      cancelled.user.name,
      {
        orderNumber: cancelled.orderNumber,
        status: cancelled.status,
        totalAmount: Number(cancelled.totalAmount),
        note: cancelled.cancellationReason,
      },
    );

    if (cancelled.refundStatus === OrderRefundStatus.REFUND_PENDING) {
      await this.emailService.sendRefundStatusUpdateEmail?.(
        cancelled.user.email,
        cancelled.user.name,
        {
          orderNumber: cancelled.orderNumber,
          refundStatus: OrderRefundStatus.REFUND_PENDING,
          amount: Number(cancelled.totalAmount),
        },
      );
    }

    return this.serializeOrder(cancelled);
  }

  async updateOrderStatusByAdmin(
    orderId: string,
    dto: UpdateOrderStatusDto,
  ) {
    await this.expireOrderById(orderId);

    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: ORDER_INCLUDE,
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    if (order.refundStatus === OrderRefundStatus.REFUNDED) {
      throw new ConflictException(
        'Cannot update fulfillment status for an already refunded order',
      );
    }

    const allowedNext = ALLOWED_ADMIN_TRANSITIONS[order.status] ?? [];
    if (!allowedNext.includes(dto.status)) {
      throw new ConflictException(
        `Invalid status transition from "${order.status}" to "${dto.status}"`,
      );
    }

    const now = new Date();
    const updated = await this.prisma.order.update({
      where: { id: orderId },
      data: {
        status: dto.status,
        ...(dto.status === OrderStatus.SHIPPED ? { shippedAt: now } : {}),
        ...(dto.status === OrderStatus.DELIVERED ? { deliveredAt: now } : {}),
      },
      include: ORDER_INCLUDE,
    });

    await this.emailService.sendOrderStatusUpdateEmail?.(
      updated.user.email,
      updated.user.name,
      {
        orderNumber: updated.orderNumber,
        status: updated.status,
        totalAmount: Number(updated.totalAmount),
      },
    );

    return this.serializeOrder(updated);
  }

  async expireOrderById(orderId: string): Promise<boolean> {
    return this.prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({
        where: { id: orderId },
        include: { items: true, payment: true },
      });

      const now = new Date();
      if (
        !order ||
        order.status !== OrderStatus.UNPAID ||
        !order.expiresAt ||
        order.expiresAt > now
      ) {
        return false;
      }

      for (const item of order.items) {
        const refKey = `ORDER_EXPIRE_RELEASE_${order.id}_${item.variantId}`;
        const existingMove = await tx.inventoryMovement.findUnique({
          where: { referenceKey: refKey },
          select: { id: true },
        });

        if (!existingMove) {
          const variant = await tx.productVariant.findUnique({
            where: { id: item.variantId },
            select: { id: true, stockReserved: true },
          });

          if (variant) {
            const releaseQty = Math.min(variant.stockReserved, item.quantity);
            if (releaseQty > 0) {
              await tx.productVariant.update({
                where: { id: variant.id },
                data: {
                  stockReserved: { decrement: releaseQty },
                },
              });
            }
          }

          await tx.inventoryMovement.create({
            data: {
              variantId: item.variantId,
              movementType: InventoryMovementType.STOCK_RELEASED,
              quantity: item.quantity,
              referenceKey: refKey,
              note: `Reservation expired for order ${order.orderNumber}`,
            },
          });
        }
      }

      if (order.payment) {
        await tx.payment.update({
          where: { id: order.payment.id },
          data: { status: PaymentStatus.EXPIRED },
        });
      }

      await tx.order.update({
        where: { id: order.id },
        data: {
          status: OrderStatus.EXPIRED,
          paymentStatus: PaymentStatus.EXPIRED,
        },
      });

      return true;
    });
  }

  async expireOverdueOrders(userId?: string): Promise<number> {
    const overdue = await this.prisma.order.findMany({
      where: {
        ...(userId ? { userId } : {}),
        status: OrderStatus.UNPAID,
        expiresAt: { lte: new Date() },
      },
      select: { id: true },
    });

    let count = 0;
    for (const row of overdue) {
      const expired = await this.expireOrderById(row.id);
      if (expired) {
        count += 1;
      }
    }
    return count;
  }

  private async queryOrders(query: QueryOrdersDto, userId?: string) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;

    const where: Prisma.OrderWhereInput = {
      ...(userId ? { userId } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(query.paymentStatus ? { paymentStatus: query.paymentStatus } : {}),
      ...(query.startDate || query.endDate
        ? {
            createdAt: {
              ...(query.startDate ? { gte: new Date(query.startDate) } : {}),
              ...(query.endDate ? { lte: new Date(query.endDate) } : {}),
            },
          }
        : {}),
      ...(query.search
        ? {
            OR: [
              { orderNumber: { contains: query.search, mode: 'insensitive' } },
              {
                recipientName: {
                  contains: query.search,
                  mode: 'insensitive',
                },
              },
              {
                user: {
                  name: { contains: query.search, mode: 'insensitive' },
                },
              },
              {
                user: {
                  email: { contains: query.search, mode: 'insensitive' },
                },
              },
              {
                items: {
                  some: {
                    productName: {
                      contains: query.search,
                      mode: 'insensitive',
                    },
                  },
                },
              },
            ],
          }
        : {}),
    };

    const [orders, totalItems] = await this.prisma.$transaction([
      this.prisma.order.findMany({
        where,
        include: ORDER_INCLUDE,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.order.count({ where }),
    ]);

    return {
      data: orders.map((order) => this.serializeOrder(order)),
      meta: {
        page,
        limit,
        totalItems,
        totalPages: Math.max(1, Math.ceil(totalItems / limit)),
      },
    };
  }

  serializeOrder(order: OrderWithRelations) {
    return {
      id: order.id,
      orderNumber: order.orderNumber,
      userId: order.userId,
      customer: order.user,
      status: order.status,
      paymentStatus: order.paymentStatus,
      refundStatus: order.refundStatus,
      subtotal: Number(order.subtotal),
      shippingFee: Number(order.shippingFee),
      total: Number(order.totalAmount),
      cancellationReason: order.cancellationReason,
      shippingAddress: {
        recipientName: order.recipientName,
        phoneNumber: order.phoneNumber,
        addressLine: order.shippingAddress,
        city: order.city,
        province: order.province,
        postalCode: order.postalCode,
      },
      reservationExpiresAt: order.expiresAt,
      paidAt: order.paidAt,
      shippedAt: order.shippedAt,
      deliveredAt: order.deliveredAt,
      cancelledAt: order.cancelledAt,
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
      items: order.items.map((item) => ({
        id: item.id,
        productId: item.productId,
        variantId: item.variantId,
        productName: item.productName,
        sku: item.sku,
        size: item.size,
        color: item.color,
        unitPrice: Number(item.unitPrice),
        quantity: item.quantity,
        subtotal: Number(item.subtotal),
        review: item.review ?? null,
      })),
      payment: order.payment
        ? {
            id: order.payment.id,
            method: order.payment.paymentMethod,
            status: order.payment.status,
            amount: Number(order.payment.amount),
            paidAt: order.payment.paidAt,
          }
        : null,
      refund: order.refund
        ? {
            id: order.refund.id,
            status: order.refund.status,
            reason: order.refund.reason,
            adminNote: order.refund.adminNote,
            amount: Number(order.refund.amount),
            reviewedAt: order.refund.reviewedAt,
            completedAt: order.refund.completedAt,
            createdAt: order.refund.createdAt,
          }
        : null,
    };
  }
}
