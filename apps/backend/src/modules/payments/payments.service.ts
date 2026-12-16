import {
  BadGatewayException,
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  InventoryMovementType,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  UserRole,
} from '@prisma/client';
import { createHash, timingSafeEqual } from 'crypto';
import { PrismaService } from '../../database/prisma.service';
import { EmailService } from '../email/email.service';
import { OrdersService } from '../orders/orders.service';

export interface MidtransNotificationPayload {
  order_id?: string;
  status_code?: string;
  gross_amount?: string;
  signature_key?: string;
  transaction_status?: string;
  fraud_status?: string;
  payment_type?: string;
}

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);
  private readonly isProduction: boolean;
  private readonly serverKey: string;
  private readonly clientKey: string;
  private readonly signatureSecretKey: string;
  private readonly snapBaseUrl: string;
  private readonly coreApiBaseUrl: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly ordersService: OrdersService,
    private readonly emailService: EmailService,
    private readonly configService: ConfigService,
  ) {
    this.isProduction =
      this.configService.get<string>('MIDTRANS_IS_PRODUCTION') === 'true';
    this.serverKey =
      this.configService.get<string>('MIDTRANS_SERVER_KEY')?.trim() || '';
    this.clientKey =
      this.configService.get<string>('MIDTRANS_CLIENT_KEY')?.trim() || '';
    this.signatureSecretKey =
      this.configService
        .get<string>('MIDTRANS_SIGNATURE_SECRET_KEY')
        ?.trim() || this.serverKey;

    this.snapBaseUrl = this.isProduction
      ? 'https://app.midtrans.com'
      : 'https://app.sandbox.midtrans.com';
    this.coreApiBaseUrl = this.isProduction
      ? 'https://api.midtrans.com'
      : 'https://api.sandbox.midtrans.com';
  }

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

  async createMidtransSnapToken(
    userId: string,
    paymentId: string,
    channelHint?: string,
  ) {
    if (!this.serverKey || !this.clientKey) {
      throw new BadRequestException(
        'Midtrans keys are not configured on the backend server.',
      );
    }

    const existing = await this.prisma.payment.findUnique({
      where: { id: paymentId },
      include: {
        order: {
          include: {
            items: true,
            user: {
              select: { name: true, email: true, phoneNumber: true },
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
        'Only the order owner can initiate payment for this order',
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

    if (
      existing.status !== PaymentStatus.PENDING ||
      existing.order.status !== OrderStatus.UNPAID
    ) {
      throw new ConflictException(
        `Payment cannot be initiated for order status "${existing.order.status}"`,
      );
    }

    const grossAmount = Math.round(Number(existing.amount));
    const itemDetails = existing.order.items.map((item) => ({
      id: item.sku.slice(0, 50),
      price: Math.round(Number(item.unitPrice)),
      quantity: item.quantity,
      name: item.productName.slice(0, 50),
    }));

    const shippingFee = Math.round(Number(existing.order.shippingFee));
    if (shippingFee > 0) {
      itemDetails.push({
        id: 'SHIPPING-FEE',
        price: shippingFee,
        quantity: 1,
        name: 'Flat Shipping Fee',
      });
    }

    const enabledPayments = this.resolveEnabledPayments(
      existing.paymentMethod,
      channelHint,
      grossAmount,
    );

    const frontendBase = (
      this.configService.get<string>('FRONTEND_URL') || 'http://localhost:5173'
    ).replace(/\/$/, '');

    const snapPayload = {
      transaction_details: {
        order_id: existing.order.orderNumber,
        gross_amount: grossAmount,
      },
      item_details: itemDetails,
      customer_details: {
        first_name: (
          existing.order.recipientName ||
          existing.order.user?.name ||
          'Customer'
        ).slice(0, 50),
        email: existing.order.user?.email || 'customer@vestyle.local',
        phone:
          existing.order.phoneNumber ||
          existing.order.user?.phoneNumber ||
          '08123456789',
        shipping_address: {
          first_name: (existing.order.recipientName || 'Customer').slice(
            0,
            50,
          ),
          phone: existing.order.phoneNumber || '08123456789',
          address: (existing.order.shippingAddress || '').slice(0, 200),
          city: (existing.order.city || '').slice(0, 50),
          postal_code: (existing.order.postalCode || '').slice(0, 10),
          country_code: 'IDN',
        },
      },
      enabled_payments: enabledPayments,
      callbacks: {
        finish: `${frontendBase}/orders?orderId=${encodeURIComponent(existing.order.id)}`,
      },
    };

    const authHeader = `Basic ${Buffer.from(`${this.serverKey}:`).toString('base64')}`;
    const response = await fetch(`${this.snapBaseUrl}/snap/v1/transactions`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        Authorization: authHeader,
      },
      body: JSON.stringify(snapPayload),
    });

    const body = (await response.json().catch(() => ({}))) as {
      token?: string;
      redirect_url?: string;
      error_messages?: string[];
    };

    if (!response.ok || !body.token) {
      const msg =
        body.error_messages?.join(', ') ||
        'Unable to create Midtrans Snap payment session';
      this.logger.error(`Midtrans Snap error (${response.status}): ${msg}`);
      throw new BadGatewayException(msg);
    }

    return {
      token: body.token,
      redirectUrl: body.redirect_url ?? '',
      clientKey: this.clientKey,
      isProduction: this.isProduction,
      orderNumber: existing.order.orderNumber,
    };
  }

  async syncMidtransStatus(userId: string, paymentId: string) {
    if (!this.serverKey) {
      throw new BadRequestException(
        'Midtrans Server Key is not configured on the backend server.',
      );
    }

    const existing = await this.prisma.payment.findUnique({
      where: { id: paymentId },
      include: {
        order: {
          select: {
            id: true,
            userId: true,
            orderNumber: true,
            status: true,
          },
        },
      },
    });

    if (!existing) {
      throw new NotFoundException('Payment not found');
    }

    if (existing.order.userId !== userId) {
      throw new ForbiddenException(
        'Only the order owner can sync payment status',
      );
    }

    if (
      existing.status === PaymentStatus.PAID &&
      existing.order.status !== OrderStatus.UNPAID
    ) {
      return {
        paymentId: existing.id,
        paymentStatus: existing.status,
        orderId: existing.order.id,
        orderStatus: existing.order.status,
        midtransStatus: 'settlement',
      };
    }

    const authHeader = `Basic ${Buffer.from(`${this.serverKey}:`).toString('base64')}`;
    const response = await fetch(
      `${this.coreApiBaseUrl}/v2/${encodeURIComponent(existing.order.orderNumber)}/status`,
      {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          Authorization: authHeader,
        },
      },
    );

    const data = (await response.json().catch(() => ({}))) as {
      transaction_status?: string;
      fraud_status?: string;
      payment_type?: string;
      status_code?: string;
    };

    if (!response.ok || data.status_code === '404') {
      return {
        paymentId: existing.id,
        paymentStatus: existing.status,
        orderId: existing.order.id,
        orderStatus: existing.order.status,
        midtransStatus: 'pending',
      };
    }

    const txStatus = data.transaction_status ?? 'pending';
    const isPaid =
      txStatus === 'settlement' ||
      (txStatus === 'capture' && data.fraud_status === 'accept');

    if (isPaid) {
      const paidResult = await this.markPaymentAsPaid(
        existing.id,
        `Midtrans ${data.payment_type || 'payment'} confirmed for order ${existing.order.orderNumber}`,
      );
      return {
        ...paidResult,
        midtransStatus: txStatus,
      };
    }

    if (txStatus === 'expire' && existing.order.status === OrderStatus.UNPAID) {
      await this.ordersService.expireOrderById(existing.order.id);
    }

    return {
      paymentId: existing.id,
      paymentStatus: existing.status,
      orderId: existing.order.id,
      orderStatus: existing.order.status,
      midtransStatus: txStatus,
    };
  }

  async handleMidtransNotification(payload: MidtransNotificationPayload) {
    const orderNumber = payload.order_id?.trim();
    const statusCode = payload.status_code?.trim();
    const grossAmount = payload.gross_amount?.trim();
    const signatureKey = payload.signature_key?.trim();

    if (!orderNumber || !statusCode || !grossAmount || !signatureKey) {
      throw new BadRequestException('Incomplete Midtrans notification payload');
    }

    if (!this.verifySignature(orderNumber, statusCode, grossAmount, signatureKey)) {
      throw new UnauthorizedException('Invalid Midtrans signature key');
    }

    const order = await this.prisma.order.findUnique({
      where: { orderNumber },
      include: { payment: true },
    });

    if (!order || !order.payment) {
      throw new NotFoundException('Order payment record not found');
    }

    const txStatus = payload.transaction_status ?? '';
    const isPaid =
      txStatus === 'settlement' ||
      (txStatus === 'capture' && payload.fraud_status === 'accept');

    if (isPaid) {
      if (order.payment.status === PaymentStatus.PAID) {
        return {
          received: true,
          orderNumber,
          status: order.status,
        };
      }
      const paid = await this.markPaymentAsPaid(
        order.payment.id,
        `Midtrans webhook (${payload.payment_type || 'qris'}) confirmed for order ${orderNumber}`,
      );
      return {
        received: true,
        orderNumber,
        status: paid.orderStatus,
      };
    }

    if (txStatus === 'expire' && order.status === OrderStatus.UNPAID) {
      await this.ordersService.expireOrderById(order.id);
    }

    return {
      received: true,
      orderNumber,
      status: txStatus,
    };
  }

  async simulateSuccess(userId: string, paymentId: string) {
    const existing = await this.prisma.payment.findUnique({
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

    return this.markPaymentAsPaid(
      paymentId,
      `Simulated payment confirmed for order ${existing.order.orderNumber}`,
    );
  }

  private async markPaymentAsPaid(paymentId: string, movementNote: string) {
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

    const now = new Date();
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
              note: movementNote,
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

  private resolveEnabledPayments(
    method: PaymentMethod,
    channelHint?: string,
    grossAmount = 0,
  ): string[] {
    const hint = (channelHint || '').toLowerCase();
    // QRIS / e-wallet in Indonesia is capped at Rp 10.000.000 per transaction;
    // always keep Bank Virtual Accounts available above that threshold so Snap never locks up.
    if (grossAmount > 10_000_000) {
      return [
        'bca_va',
        'mandiri_va',
        'bni_va',
        'bri_va',
        'permata_va',
        'other_qris',
        'gopay',
      ];
    }
    if (hint === 'qris' || method === PaymentMethod.E_WALLET) {
      return [
        'other_qris',
        'gopay',
        'shopeepay',
        'bca_va',
        'mandiri_va',
        'bni_va',
        'bri_va',
      ];
    }
    return [
      'bca_va',
      'bni_va',
      'bri_va',
      'mandiri_va',
      'permata_va',
      'other_qris',
      'gopay',
    ];
  }

  private verifySignature(
    orderId: string,
    statusCode: string,
    grossAmount: string,
    receivedSignature: string,
  ): boolean {
    const candidates = Array.from(
      new Set([this.signatureSecretKey, this.serverKey].filter(Boolean)),
    );
    const recvBuf = Buffer.from(receivedSignature);

    for (const secret of candidates) {
      const expected = createHash('sha512')
        .update(`${orderId}${statusCode}${grossAmount}${secret}`)
        .digest('hex');
      const expBuf = Buffer.from(expected);
      if (expBuf.length === recvBuf.length && timingSafeEqual(expBuf, recvBuf)) {
        return true;
      }
    }
    return false;
  }
}
