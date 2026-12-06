import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  InventoryMovementType,
  OrderStatus,
  PaymentStatus,
  UserRole,
} from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { EmailService } from '../email/email.service';
import { OrdersService } from '../orders/orders.service';

@Injectable()
export class PaymentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ordersService: OrdersService,
    private readonly emailService: EmailService,
  ) {}

  async getPayment(
    paymentId: string,
    requester: { id: string; role: UserRole },
  ) {
    const payment = await this.prisma.payment.findUnique({
      where: { id: paymentId },
      include: {
        order: {
          select: {
            id: true,
            userId: true,
            orderNumber: true,
            status: true,
            expiresAt: true,
          },
        },
      },
    });

    if (!payment) {
      throw new NotFoundException('Payment not found');
    }

    if (
      requester.role !== UserRole.ADMIN &&
      payment.order.userId !== requester.id
    ) {
      throw new ForbiddenException('You do not have access to this payment');
    }

    return {
      id: payment.id,
      orderId: payment.orderId,
      orderNumber: payment.order.orderNumber,
      method: payment.paymentMethod,
      status: payment.status,
      amount: Number(payment.amount),
      expiresAt: payment.order.expiresAt,
      paidAt: payment.paidAt,
    };
  }

  async simulateSuccess(userId: string, paymentId: string) {
    const existing = await this.prisma.payment.findUnique({
      where: { id: paymentId },
      include: {
        order: {
          include: {
            items: true,
            user: {
              select: { name: true, email: true },
            },
          },
        },
      },
    });

    if (!existing) {
      throw new NotFoundException('Payment not found');
    }

    if (existing.order.userId !== userId) {
      throw new ForbiddenException(
        'Only the order owner can complete payment for this order',
      );
    }

    const now = new Date();
    if (
      existing.order.status === OrderStatus.UNPAID &&
      existing.order.expiresAt &&
      existing.order.expiresAt <= now
    ) {
      await this.ordersService.expireOrderById(existing.order.id);
      throw new ConflictException(
        'Payment reservation has expired and this order can no longer be paid',
      );
    }

    const result = await this.prisma.$transaction(async (tx) => {
      const payment = await tx.payment.findUnique({
        where: { id: paymentId },
        include: {
          order: {
            include: { items: true },
          },
        },
      });

      if (!payment) {
        throw new NotFoundException('Payment not found');
      }

      if (
        payment.status !== PaymentStatus.PENDING ||
        payment.order.status !== OrderStatus.UNPAID
      ) {
        throw new ConflictException(
          `Payment cannot be processed for order status "${payment.order.status}"`,
        );
      }

      if (payment.order.expiresAt && payment.order.expiresAt <= now) {
        throw new ConflictException('Payment reservation has expired');
      }

      for (const item of payment.order.items) {
        const refKey = `ORDER_PAYMENT_SOLD_${payment.order.id}_${item.variantId}`;
        const alreadyLogged = await tx.inventoryMovement.findUnique({
          where: { referenceKey: refKey },
          select: { id: true },
        });

        if (!alreadyLogged) {
          const variant = await tx.productVariant.findUnique({
            where: { id: item.variantId },
            select: { id: true, stockOnHand: true, stockReserved: true },
          });

          if (
            !variant ||
            variant.stockOnHand < item.quantity ||
            variant.stockReserved < item.quantity
          ) {
            throw new ConflictException(
              `Stock inconsistency detected for SKU "${item.sku}"`,
            );
          }

          await tx.productVariant.update({
            where: { id: variant.id },
            data: {
              stockOnHand: { decrement: item.quantity },
              stockReserved: { decrement: item.quantity },
            },
          });

          await tx.inventoryMovement.create({
            data: {
              variantId: variant.id,
              movementType: InventoryMovementType.STOCK_SOLD,
              quantity: -item.quantity,
              referenceKey: refKey,
              note: `Simulated payment confirmed for order ${payment.order.orderNumber}`,
            },
          });
        }
      }

      await tx.payment.update({
        where: { id: payment.id },
        data: {
          status: PaymentStatus.PAID,
          paidAt: now,
        },
      });

      await tx.order.update({
        where: { id: payment.order.id },
        data: {
          status: OrderStatus.PAID,
          paymentStatus: PaymentStatus.PAID,
          paidAt: now,
        },
      });

      return {
        paymentId: payment.id,
        paymentStatus: PaymentStatus.PAID,
        orderId: payment.order.id,
        orderStatus: OrderStatus.PAID,
      };
    });

    if (existing.order.user?.email) {
      await this.emailService.sendOrderStatusUpdateEmail?.(
        existing.order.user.email,
        existing.order.user.name,
        {
          orderNumber: existing.order.orderNumber,
          status: OrderStatus.PAID,
          totalAmount: Number(existing.order.totalAmount),
        },
      );
    }

    return result;
  }
}
