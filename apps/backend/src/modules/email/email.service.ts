import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OrderRefundStatus, OrderStatus } from '@prisma/client';
import nodemailer, { Transporter } from 'nodemailer';

export interface EmailDispatchResult {
  delivered: boolean;
  skipped: boolean;
}

export interface OrderConfirmationEmailPayload {
  orderNumber: string;
  totalAmount: number;
  shippingFee: number;
  subtotal: number;
  itemCount: number;
  expiresAt: Date | null;
  city?: string;
  items?: Array<{
    productName: string;
    quantity: number;
    unitPrice: number;
  }>;
}

export interface OrderStatusUpdateEmailPayload {
  orderNumber: string;
  status: OrderStatus;
  totalAmount: number;
  note?: string | null;
}

export interface RefundStatusEmailPayload {
  orderNumber: string;
  refundStatus: OrderRefundStatus;
  amount: number;
  adminNote?: string | null;
}

export interface NewOrderAdminEmailPayload {
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  itemCount: number;
  totalAmount: number;
  paymentMethod: string;
  city: string;
}

export interface LowStockAlertItem {
  productName: string;
  sku: string;
  color: string | null;
  size: string | null;
  availableStock: number;
}

export interface WeeklySalesSummaryEmailPayload {
  periodLabel: string;
  totalRevenue: number;
  validOrdersCount: number;
  totalProductsSold: number;
  cancellationRate: number;
  lowStockCount: number;
  topProducts: Array<{
    productName: string;
    unitsSold: number;
    grossRevenue: number;
  }>;
}

const ORDER_STATUS_COPY: Record<OrderStatus, string> = {
  UNPAID: 'Your order has been created and is awaiting simulated payment.',
  PAID: 'Your payment has been confirmed. Our team will begin preparing your garments shortly.',
  PROCESSING: 'Your order is currently being inspected and packed by the VESTYLE fulfillment team.',
  SHIPPED: 'Your order has been dispatched and is on its way to your shipping address.',
  DELIVERED: 'Your order has been marked as delivered. You may now leave a verified product review in My Orders.',
  CANCELLED: 'Your order has been cancelled.',
  EXPIRED: 'The 1-hour stock reservation window has expired and this unpaid order has been closed.',
};

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private readonly transporter: Transporter | null;
  private readonly fromAddress: string;
  private readonly adminNotificationEmail: string;
  private readonly frontendUrl: string;
  private readonly isDevMode: boolean;

  constructor(private readonly configService: ConfigService) {
    const user = this.configService.get<string>('SMTP_USER')?.trim();
    const configuredHost = this.configService.get<string>('SMTP_HOST')?.trim();
    const host =
      configuredHost ||
      (user && user.toLowerCase().endsWith('@gmail.com')
        ? 'smtp.gmail.com'
        : undefined);
    const port = Number(this.configService.get<string>('SMTP_PORT') || 2525);
    const rawPass = this.configService.get<string>('SMTP_PASSWORD');
    const pass = rawPass ? rawPass.replace(/\s+/g, '') : '';
    const nodeEnv = this.configService.get<string>('NODE_ENV');
    this.isDevMode = nodeEnv !== 'production' && nodeEnv !== 'test';

    this.frontendUrl = (
      this.configService.get<string>('FRONTEND_URL') || 'http://localhost:5173'
    ).replace(/\/$/, '');

    const configuredFrom = this.configService.get<string>('SMTP_FROM')?.trim();
    const isGmailHost = Boolean(host && host.toLowerCase().includes('gmail.com'));
    if (isGmailHost && user && (!configuredFrom || configuredFrom.includes('@vestyle.local'))) {
      this.fromAddress = `VESTYLE <${user}>`;
    } else {
      this.fromAddress = configuredFrom || 'VESTYLE <no-reply@vestyle.local>';
    }

    const configuredAdminEmail = this.configService
      .get<string>('ADMIN_NOTIFICATION_EMAIL')
      ?.trim();
    const seedAdminEmail = this.configService
      .get<string>('ADMIN_SEED_EMAIL')
      ?.trim();
    this.adminNotificationEmail =
      configuredAdminEmail ||
      (isGmailHost && user ? user : undefined) ||
      seedAdminEmail ||
      'admin@vestyle.local';

    if (nodeEnv !== 'test' && host && user && pass) {
      this.transporter = nodemailer.createTransport({
        host,
        port,
        secure: port === 465,
        auth: { user, pass },
      });
      this.logger.log(`SMTP transporter configured via ${host}:${port}`);
    } else {
      this.transporter = null;
      if (this.isDevMode) {
        this.logger.warn(
          'SMTP credentials (SMTP_USER / SMTP_PASSWORD) are empty in apps/backend/.env. Emails will be logged in console until Gmail App Password is configured.',
        );
      }
    }
  }

  getAdminRecipient(): string {
    return this.adminNotificationEmail;
  }

  async sendWelcomeEmail(
    to: string,
    name: string,
  ): Promise<EmailDispatchResult> {
    const subject = 'Welcome to VESTYLE: Your Account Is Ready';
    const html = this.renderLayout({
      title: 'Welcome to VESTYLE',
      greeting: `Hello ${this.escapeHtml(name)},`,
      bodyHtml: `
        <p style="margin: 0 0 14px; color: #5F5E5B; line-height: 1.6;">
          Thank you for registering with <strong>VESTYLE</strong>. Your customer account is now active and ready to use.
        </p>
        <p style="margin: 0 0 18px; color: #5F5E5B; line-height: 1.6;">
          Explore curated head-to-toe looks in Try the Look, save favorites to your wishlist, and enjoy seamless checkout.
        </p>
        <p style="margin: 22px 0;">
          <a href="${this.escapeHtml(this.frontendUrl)}" style="display: inline-block; background: #141416; color: #FFFFFF; text-decoration: none; padding: 12px 24px; font-size: 13px; letter-spacing: 0.06em; text-transform: uppercase;">
            Explore VESTYLE
          </a>
        </p>
      `,
      footerNote:
        'You received this notification because your email was just registered on VESTYLE.',
    });

    return this.safeSend(to, subject, html, 'welcome');
  }

  async sendPasswordResetEmail(
    to: string,
    name: string,
    resetUrl: string,
  ): Promise<EmailDispatchResult> {
    const subject = 'VESTYLE Password Reset Request';
    const html = this.renderLayout({
      title: 'Password Reset Request',
      greeting: `Hello ${this.escapeHtml(name)},`,
      bodyHtml: `
        <p style="margin: 0 0 16px; color: #5F5E5B; line-height: 1.6;">
          We received a request to reset your VESTYLE password. Click the button below within <strong>5 minutes</strong> (single-use link).
        </p>
        <p style="margin: 24px 0;">
          <a href="${this.escapeHtml(resetUrl)}" style="display: inline-block; background: #141416; color: #FFFFFF; text-decoration: none; padding: 12px 24px; font-size: 13px; letter-spacing: 0.06em; text-transform: uppercase;">
            Reset Password
          </a>
        </p>
        <p style="margin: 0 0 8px; font-size: 12px; color: #5F5E5B;">
          Or copy and paste this link into your browser:
        </p>
        <p style="margin: 0; font-size: 12px; word-break: break-all;">
          <a href="${this.escapeHtml(resetUrl)}" style="color: #2F54EB;">${this.escapeHtml(resetUrl)}</a>
        </p>
      `,
      footerNote:
        'If you did not request a password reset, you can safely ignore this email.',
    });

    const result = await this.safeSend(to, subject, html, 'password-reset');
    if (result.skipped && this.isDevMode) {
      this.logger.warn(
        `[DEV FALLBACK] Password reset link for ${to}: ${resetUrl}`,
      );
    }
    return result;
  }

  async sendOrderConfirmationEmail(
    to: string,
    name: string,
    order: OrderConfirmationEmailPayload,
  ): Promise<EmailDispatchResult> {
    const subject = `VESTYLE Order Confirmation #${order.orderNumber}`;
    const itemsRows =
      order.items && order.items.length > 0
        ? `
          <table style="width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 13px;">
            <thead>
              <tr style="border-bottom: 1px solid #DDD9D1; text-align: left; color: #5F5E5B;">
                <th style="padding: 8px 0;">Item</th>
                <th style="padding: 8px 0; text-align: right;">Qty</th>
                <th style="padding: 8px 0; text-align: right;">Price</th>
              </tr>
            </thead>
            <tbody>
              ${order.items
                .map(
                  (item) => `
                <tr style="border-bottom: 1px solid #EAE7E0;">
                  <td style="padding: 8px 0;">${this.escapeHtml(item.productName)}</td>
                  <td style="padding: 8px 0; text-align: right;">${item.quantity}</td>
                  <td style="padding: 8px 0; text-align: right;">${this.escapeHtml(this.formatIdr(item.unitPrice * item.quantity))}</td>
                </tr>
              `,
                )
                .join('')}
            </tbody>
          </table>
        `
        : '';

    const html = this.renderLayout({
      title: `Order #${this.escapeHtml(order.orderNumber)} Confirmed`,
      greeting: `Hello ${this.escapeHtml(name)},`,
      bodyHtml: `
        <p style="margin: 0 0 12px; color: #5F5E5B;">
          Thank you for placing order <strong>#${this.escapeHtml(order.orderNumber)}</strong> (${order.itemCount} item(s))${order.city ? ` to ${this.escapeHtml(order.city)}` : ''}.
        </p>
        ${itemsRows}
        <p style="margin: 0 0 6px; font-size: 13px; color: #5F5E5B;">
          Subtotal: <strong style="color: #252525;">${this.escapeHtml(this.formatIdr(order.subtotal))}</strong>
        </p>
        <p style="margin: 0 0 6px; font-size: 13px; color: #5F5E5B;">
          Flat Shipping: <strong style="color: #252525;">${this.escapeHtml(this.formatIdr(order.shippingFee))}</strong>
        </p>
        <p style="margin: 0 0 16px; font-size: 15px;">
          <strong>Total Amount:</strong> ${this.escapeHtml(this.formatIdr(order.totalAmount))}
        </p>
      `,
      footerNote:
        'Please complete your simulated payment within 1 hour to confirm your stock reservation.',
    });

    return this.safeSend(to, subject, html, 'order-confirmation');
  }

  async sendOrderStatusUpdateEmail(
    to: string,
    name: string,
    payload: OrderStatusUpdateEmailPayload,
  ): Promise<EmailDispatchResult> {
    const subject = `VESTYLE Order #${payload.orderNumber} Update: ${payload.status}`;
    const statusDescription =
      ORDER_STATUS_COPY[payload.status] || 'Your order status has been updated.';

    const html = this.renderLayout({
      title: `Order #${this.escapeHtml(payload.orderNumber)} · ${this.escapeHtml(payload.status)}`,
      greeting: `Hello ${this.escapeHtml(name)},`,
      bodyHtml: `
        <p style="margin: 0 0 14px; color: #5F5E5B;">
          ${this.escapeHtml(statusDescription)}
        </p>
        <p style="margin: 0 0 8px; font-size: 14px;">
          <strong>Current Status:</strong> ${this.escapeHtml(payload.status)}
        </p>
        <p style="margin: 0 0 14px; font-size: 14px;">
          <strong>Order Total:</strong> ${this.escapeHtml(this.formatIdr(payload.totalAmount))}
        </p>
        ${
          payload.note
            ? `<p style="margin: 0 0 14px; padding: 12px; background: #F7F5F0; border-left: 3px solid #68745E; font-size: 13px;">
                <strong>Note:</strong> ${this.escapeHtml(payload.note)}
              </p>`
            : ''
        }
      `,
      footerNote: 'Track full status history anytime under My Orders.',
    });

    return this.safeSend(to, subject, html, 'order-status-update');
  }

  async sendRefundStatusUpdateEmail(
    to: string,
    name: string,
    payload: RefundStatusEmailPayload,
  ): Promise<EmailDispatchResult> {
    const label =
      payload.refundStatus === OrderRefundStatus.REFUNDED
        ? 'Approved & Completed'
        : payload.refundStatus === OrderRefundStatus.REFUND_REJECTED
          ? 'Rejected'
          : 'Submitted for Review';

    const subject = `VESTYLE Refund Update for #${payload.orderNumber}: ${label}`;
    const html = this.renderLayout({
      title: `Refund ${this.escapeHtml(label)}`,
      greeting: `Hello ${this.escapeHtml(name)},`,
      bodyHtml: `
        <p style="margin: 0 0 12px; color: #5F5E5B;">
          Your refund request for order <strong>#${this.escapeHtml(payload.orderNumber)}</strong> is now <strong>${this.escapeHtml(label)}</strong>.
        </p>
        <p style="margin: 0 0 12px; font-size: 14px;">
          <strong>Refund Amount:</strong> ${this.escapeHtml(this.formatIdr(payload.amount))}
        </p>
        ${
          payload.adminNote
            ? `<p style="margin: 0 0 14px; padding: 12px; background: #F7F5F0; border-left: 3px solid #68745E; font-size: 13px;">
                <strong>Admin Note:</strong> ${this.escapeHtml(payload.adminNote)}
              </p>`
            : ''
        }
      `,
    });

    return this.safeSend(to, subject, html, 'refund-status-update');
  }

  async sendNewOrderAdminEmail(
    payload: NewOrderAdminEmailPayload,
  ): Promise<EmailDispatchResult> {
    const subject = `[Admin] New VESTYLE Order #${payload.orderNumber}`;
    const html = this.renderLayout({
      title: `New Order #${this.escapeHtml(payload.orderNumber)}`,
      greeting: 'VESTYLE Operations Team,',
      bodyHtml: `
        <p style="margin: 0 0 12px; color: #5F5E5B;">
          A new order has been placed and reserved for 1 hour.
        </p>
        <ul style="margin: 0 0 14px; padding-left: 18px; font-size: 13px; line-height: 1.7;">
          <li><strong>Customer:</strong> ${this.escapeHtml(payload.customerName)} (${this.escapeHtml(payload.customerEmail)})</li>
          <li><strong>Items:</strong> ${payload.itemCount} unit(s)</li>
          <li><strong>Total Amount:</strong> ${this.escapeHtml(this.formatIdr(payload.totalAmount))}</li>
          <li><strong>Payment Method:</strong> ${this.escapeHtml(payload.paymentMethod)}</li>
          <li><strong>Destination City:</strong> ${this.escapeHtml(payload.city)}</li>
        </ul>
      `,
      footerNote: 'Inspect this order in the Admin Orders Console.',
    });

    return this.safeSend(
      this.adminNotificationEmail,
      subject,
      html,
      'admin-new-order',
    );
  }

  async sendLowStockAlertEmail(
    items: LowStockAlertItem[],
  ): Promise<EmailDispatchResult> {
    if (items.length === 0) {
      return { delivered: false, skipped: true };
    }

    const subject = `[Admin] Low Stock Alert (${items.length} variant${items.length === 1 ? '' : 's'})`;
    const rowsHtml = items
      .map((item) => {
        const variantLabel = [item.color || 'Default', item.size || 'One Size']
          .filter(Boolean)
          .join(' / ');
        const stockLabel =
          item.availableStock <= 0
            ? 'OUT OF STOCK (0)'
            : `${item.availableStock} remaining`;
        return `
          <tr style="border-bottom: 1px solid #EAE7E0;">
            <td style="padding: 8px 0;">${this.escapeHtml(item.productName)}</td>
            <td style="padding: 8px 0;">${this.escapeHtml(item.sku)} (${this.escapeHtml(variantLabel)})</td>
            <td style="padding: 8px 0; text-align: right; color: #BA1A1A; font-weight: 600;">${this.escapeHtml(stockLabel)}</td>
          </tr>
        `;
      })
      .join('');

    const html = this.renderLayout({
      title: 'Low Stock Inventory Alert',
      greeting: 'VESTYLE Inventory Team,',
      bodyHtml: `
        <p style="margin: 0 0 14px; color: #5F5E5B;">
          The following active product variant(s) have dropped below the low-stock threshold (10 available units):
        </p>
        <table style="width: 100%; border-collapse: collapse; margin: 12px 0; font-size: 13px;">
          <thead>
            <tr style="border-bottom: 1px solid #DDD9D1; text-align: left; color: #5F5E5B;">
              <th style="padding: 8px 0;">Product</th>
              <th style="padding: 8px 0;">Variant</th>
              <th style="padding: 8px 0; text-align: right;">Available</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      `,
      footerNote:
        'Adjust physical stock via Admin Inventory Management to prevent stockouts.',
    });

    return this.safeSend(
      this.adminNotificationEmail,
      subject,
      html,
      'admin-low-stock',
    );
  }

  async sendWeeklySalesSummaryEmail(
    summary: WeeklySalesSummaryEmailPayload,
  ): Promise<EmailDispatchResult> {
    const subject = `[Admin] VESTYLE Weekly Sales Summary (${summary.periodLabel})`;
    const topRows =
      summary.topProducts.length > 0
        ? summary.topProducts
            .map(
              (p, i) => `
            <li style="margin-bottom: 4px;">
              ${i + 1}. <strong>${this.escapeHtml(p.productName)}</strong> (${p.unitsSold} units sold · ${this.escapeHtml(this.formatIdr(p.grossRevenue))})
            </li>
          `,
            )
            .join('')
        : '<li>No completed sales recorded in this period.</li>';

    const html = this.renderLayout({
      title: `Weekly Sales Summary (${this.escapeHtml(summary.periodLabel)})`,
      greeting: 'VESTYLE Management,',
      bodyHtml: `
        <ul style="margin: 0 0 16px; padding-left: 18px; font-size: 14px; line-height: 1.7;">
          <li><strong>Net Revenue:</strong> ${this.escapeHtml(this.formatIdr(summary.totalRevenue))}</li>
          <li><strong>Valid Paid Orders:</strong> ${summary.validOrdersCount}</li>
          <li><strong>Units Sold:</strong> ${summary.totalProductsSold}</li>
          <li><strong>Cancellation Rate:</strong> ${summary.cancellationRate}%</li>
          <li><strong>Low Stock Variants (&lt; 10):</strong> ${summary.lowStockCount}</li>
        </ul>
        <p style="margin: 0 0 8px; font-size: 13px; font-weight: 600;">Best-Selling Products (by Units Sold):</p>
        <ul style="margin: 0 0 14px; padding-left: 18px; font-size: 13px; line-height: 1.6;">
          ${topRows}
        </ul>
      `,
      footerNote: 'View live interactive reports in Admin Sales Reports.',
    });

    return this.safeSend(
      this.adminNotificationEmail,
      subject,
      html,
      'admin-weekly-sales-summary',
    );
  }

  private renderLayout(params: {
    title: string;
    greeting: string;
    bodyHtml: string;
    footerNote?: string;
  }): string {
    return `
      <div style="font-family: Inter, Arial, sans-serif; color: #252525; background: #F7F5F0; padding: 24px;">
        <div style="max-width: 580px; margin: 0 auto; background: #FFFFFF; border: 1px solid #DDD9D1; padding: 32px;">
          <p style="margin: 0 0 4px; font-family: Georgia, serif; font-size: 24px; letter-spacing: 0.14em; color: #252525;">VESTYLE</p>
          <h1 style="margin: 0 0 20px; padding-bottom: 14px; border-bottom: 1px solid #DDD9D1; font-family: Georgia, serif; font-size: 20px; font-weight: 500; color: #252525;">
            ${params.title}
          </h1>
          <p style="margin: 0 0 12px; font-size: 14px;">${params.greeting}</p>
          ${params.bodyHtml}
          ${
            params.footerNote
              ? `<p style="margin: 20px 0 0; padding-top: 14px; border-top: 1px solid #EAE7E0; font-size: 12px; color: #5F5E5B;">
                  ${this.escapeHtml(params.footerNote)}
                </p>`
              : ''
          }
        </div>
      </div>
    `;
  }

  private async safeSend(
    to: string,
    subject: string,
    html: string,
    kind: string,
  ): Promise<EmailDispatchResult> {
    if (!this.transporter) {
      this.logger.log(
        `SMTP not configured; skipped sending ${kind} email to ${to}`,
      );
      return { delivered: false, skipped: true };
    }

    try {
      await this.transporter.sendMail({
        from: this.fromAddress,
        to,
        subject,
        html,
      });
      this.logger.log(`Sent ${kind} email to ${to}`);
      return { delivered: true, skipped: false };
    } catch (error) {
      // Email delivery failure must never corrupt the primary database transaction.
      this.logger.error(
        `Failed to send ${kind} email to ${to}: ${error instanceof Error ? error.message : 'unknown error'}`,
      );
      return { delivered: false, skipped: false };
    }
  }

  private formatIdr(amount: number): string {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(amount);
  }

  private escapeHtml(value: string): string {
    return value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }
}
