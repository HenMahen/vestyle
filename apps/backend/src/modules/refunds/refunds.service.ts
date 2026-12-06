import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  InventoryMovementType,
  OrderRefundStatus,
  OrderStatus,
  RefundStatus,
  UserRole,
} from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { EmailService } from '../email/email.service';
import { RequestRefundDto } from './dto/request-refund.dto';
import { ReviewRefundDto } from './dto/review-refund.dto';

const REFUND_ELIGIBLE_ORDER_STATUSES: OrderStatus[] = [
  OrderStatus.PAID,
  OrderStatus.PROCESSING,
  OrderStatus.SHIPPED,
];

@Injectable()
export class RefundsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly emailService: EmailService,
  ) {}

  async requestRefund(userId: string, dto: RequestRefundDto) {
    const result = await this.prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({
        where: { id: dto.orderId },
        include: {
          refund: true,
          user: { select: { name: true, email: true } },
        },
      });

      if (!order) {
        throw new NotFoundException('Order not found');
      }

      if (order.userId !== userId) {
        throw new ForbiddenException(
          'You cannot request a refund for another customer order',
        );
      }

      if (order.refund) {
        throw new ConflictException(
          'A refund request has already been submitted for this order',
        );
      }

      if (!REFUND_ELIGIBLE_ORDER_STATUSES.includes(order.status)) {
        throw new ConflictException(
          `Refund cannot be requested for order status "${order.status}"`,
        );
      }

      const refund = await tx.refund.create({
        data: {
          orderId: order.id,
          requestedBy: userId,
          reason: dto.reason,
          status: RefundStatus.PENDING,
          amount: order.totalAmount,
        },
      });

      await tx.order.update({
        where: { id: order.id },
        data: {
          refundStatus: OrderRefundStatus.REFUND_PENDING,
        },
      });

      return {
        serialized: this.serializeRefund(refund),
        customer: order.user,
        orderNumber: order.orderNumber,
      };
    });

    if (result.customer?.email) {
      await this.emailService.sendRefundStatusUpdateEmail?.(
        result.customer.email,
        result.customer.name,
        {
          orderNumber: result.orderNumber,
          refundStatus: OrderRefundStatus.REFUND_PENDING,
          amount: result.serialized.amount,
        },
      );
    }

    return result.serialized;
  }

  async listCustomerRefunds(userId: string) {
    const refunds = await this.prisma.refund.findMany({
      where: { requestedBy: userId },
      include: {
        order: {
          select: {
            id: true,
            orderNumber: true,
            status: true,
            totalAmount: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return refunds.map((refund) => ({
      ...this.serializeRefund(refund),
      orderNumber: refund.order.orderNumber,
      orderStatus: refund.order.status,
    }));
  }

  async listAdminRefunds(status?: RefundStatus) {
    const refunds = await this.prisma.refund.findMany({
      where: status ? { status } : undefined,
      include: {
        order: {
          select: {
            id: true,
            orderNumber: true,
            status: true,
            totalAmount: true,
          },
        },
        requester: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return refunds.map((refund) => ({
      ...this.serializeRefund(refund),
      orderNumber: refund.order.orderNumber,
      orderStatus: refund.order.status,
      customer: refund.requester,
    }));
  }

  async getRefundById(
    refundId: string,
    requester: { id: string; role: UserRole },
  ) {
    const refund = await this.prisma.refund.findUnique({
      where: { id: refundId },
      include: {
        order: {
          select: {
            id: true,
            orderNumber: true,
            status: true,
            userId: true,
          },
        },
      },
    });

    if (!refund) {
      throw new NotFoundException('Refund request not found');
    }

    if (
      requester.role !== UserRole.ADMIN &&
      refund.order.userId !== requester.id
    ) {
      throw new ForbiddenException('You do not have access to this refund');
    }

    return {
      ...this.serializeRefund(refund),
      orderNumber: refund.order.orderNumber,
      orderStatus: refund.order.status,
    };
  }

  async approveRefund(
    adminId: string,
    refundId: string,
    dto: ReviewRefundDto,
  ) {
    const result = await this.prisma.$transaction(async (tx) => {
      const refund = await tx.refund.findUnique({
        where: { id: refundId },
        include: {
          order: {
            include: {
              items: true,
              user: { select: { name: true, email: true } },
            },
          },
        },
      });

      if (!refund) {
        throw new NotFoundException('Refund request not found');
      }

      if (refund.status !== RefundStatus.PENDING) {
        throw new ConflictException(
          `Refund request has already been processed with status "${refund.status}"`,
        );
      }

      // Restore physical stock exactly once per purchased item using idempotent reference_key.
      for (const item of refund.order.items) {
        const refKey = `REFUND_RETURN_${refund.id}_${item.variantId}`;
        const existingMovement = await tx.inventoryMovement.findUnique({
          where: { referenceKey: refKey },
          select: { id: true },
        });

        if (!existingMovement) {
          await tx.productVariant.update({
            where: { id: item.variantId },
            data: {
              stockOnHand: { increment: item.quantity },
            },
          });

          await tx.inventoryMovement.create({
            data: {
              variantId: item.variantId,
              movementType: InventoryMovementType.STOCK_RETURNED,
              quantity: item.quantity,
              referenceKey: refKey,
              note: `Stock restored after refund approval for order ${refund.order.orderNumber}`,
            },
          });
        }
      }

      const now = new Date();
      const updatedRefund = await tx.refund.update({
        where: { id: refund.id },
        data: {
          status: RefundStatus.COMPLETED,
          reviewedBy: adminId,
          adminNote: dto.adminNote || 'Refund approved and simulated',
          reviewedAt: now,
          completedAt: now,
        },
      });

      await tx.order.update({
        where: { id: refund.orderId },
        data: {
          refundStatus: OrderRefundStatus.REFUNDED,
        },
      });

      return {
        serialized: this.serializeRefund(updatedRefund),
        customer: refund.order.user,
        orderNumber: refund.order.orderNumber,
      };
    });

    if (result.customer?.email) {
      await this.emailService.sendRefundStatusUpdateEmail?.(
        result.customer.email,
        result.customer.name,
        {
          orderNumber: result.orderNumber,
          refundStatus: OrderRefundStatus.REFUNDED,
          amount: result.serialized.amount,
          adminNote: result.serialized.adminNote,
        },
      );
    }

    return result.serialized;
  }

  async rejectRefund(
    adminId: string,
    refundId: string,
    dto: ReviewRefundDto,
  ) {
    const result = await this.prisma.$transaction(async (tx) => {
      const refund = await tx.refund.findUnique({
        where: { id: refundId },
        include: {
          order: {
            include: {
              user: { select: { name: true, email: true } },
            },
          },
        },
      });

      if (!refund) {
        throw new NotFoundException('Refund request not found');
      }

      if (refund.status !== RefundStatus.PENDING) {
        throw new ConflictException(
          `Refund request has already been processed with status "${refund.status}"`,
        );
      }

      const now = new Date();
      const updatedRefund = await tx.refund.update({
        where: { id: refund.id },
        data: {
          status: RefundStatus.REJECTED,
          reviewedBy: adminId,
          adminNote: dto.adminNote || 'Refund request rejected',
          reviewedAt: now,
        },
      });

      await tx.order.update({
        where: { id: refund.orderId },
        data: {
          refundStatus: OrderRefundStatus.REFUND_REJECTED,
        },
      });

      return {
        serialized: this.serializeRefund(updatedRefund),
        customer: refund.order?.user ?? null,
        orderNumber: refund.order?.orderNumber ?? refund.orderId,
      };
    });

    if (result.customer?.email) {
      await this.emailService.sendRefundStatusUpdateEmail?.(
        result.customer.email,
        result.customer.name,
        {
          orderNumber: result.orderNumber,
          refundStatus: OrderRefundStatus.REFUND_REJECTED,
          amount: result.serialized.amount,
          adminNote: result.serialized.adminNote,
        },
      );
    }

    return result.serialized;
  }

  private serializeRefund(refund: {
    id: string;
    orderId: string;
    requestedBy: string;
    reviewedBy: string | null;
    reason: string;
    adminNote: string | null;
    status: RefundStatus;
    amount: unknown;
    reviewedAt: Date | null;
    completedAt: Date | null;
    createdAt: Date;
  }) {
    return {
      id: refund.id,
      orderId: refund.orderId,
      requestedBy: refund.requestedBy,
      reviewedBy: refund.reviewedBy,
      reason: refund.reason,
      adminNote: refund.adminNote,
      status: refund.status,
      amount: Number(refund.amount),
      reviewedAt: refund.reviewedAt,
      completedAt: refund.completedAt,
      createdAt: refund.createdAt,
    };
  }
}
