import { ConfigService } from '@nestjs/config';
import { OrderRefundStatus, OrderStatus } from '@prisma/client';
import nodemailer from 'nodemailer';
import { EmailService } from './email.service';

jest.mock('nodemailer', () => ({
  __esModule: true,
  default: {
    createTransport: jest.fn(),
  },
}));

describe('EmailService (unit)', () => {
  const mockedCreateTransport = nodemailer.createTransport as jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  function createServiceWithEnv(env: Record<string, string | undefined>) {
    const configService = {
      get: jest.fn((key: string) => env[key]),
    } as unknown as ConfigService;

    return new EmailService(configService);
  }

  it('skips SMTP delivery safely when credentials are not configured', async () => {
    const service = createServiceWithEnv({ NODE_ENV: 'test' });
    expect(mockedCreateTransport).not.toHaveBeenCalled();

    const result = await service.sendWelcomeEmail('user@test.com', 'Nadia');
    expect(result).toEqual({ delivered: false, skipped: true });
    expect(service.getAdminRecipient()).toBe('admin@vestyle.local');
  });

  it('dispatches all VESTYLE email templates with HTML escaping and IDR formatting', async () => {
    const sendMail = jest.fn().mockResolvedValue({ messageId: 'msg-1' });
    mockedCreateTransport.mockReturnValue({ sendMail });

    const service = createServiceWithEnv({
      NODE_ENV: 'development',
      SMTP_HOST: 'sandbox.smtp.mailtrap.io',
      SMTP_PORT: '2525',
      SMTP_USER: 'mailtrap-user',
      SMTP_PASSWORD: 'mailtrap-password',
      SMTP_FROM: 'VESTYLE <no-reply@vestyle.local>',
      ADMIN_NOTIFICATION_EMAIL: 'ops@vestyle.local',
    });

    expect(mockedCreateTransport).toHaveBeenCalledWith({
      host: 'sandbox.smtp.mailtrap.io',
      port: 2525,
      secure: false,
      auth: { user: 'mailtrap-user', pass: 'mailtrap-password' },
    });

    // 1. Welcome Email with XSS payload escaped
    const welcome = await service.sendWelcomeEmail(
      'nadia@test.com',
      '<script>alert(1)</script>',
    );
    expect(welcome).toEqual({ delivered: true, skipped: false });
    expect(sendMail.mock.calls[0][0].html).toContain(
      '&lt;script&gt;alert(1)&lt;/script&gt;',
    );
    expect(sendMail.mock.calls[0][0].html).not.toContain('<script>');

    // 2. Password Reset Email
    await service.sendPasswordResetEmail(
      'nadia@test.com',
      'Nadia',
      'http://localhost:5173/reset-password?token=abc',
    );
    expect(sendMail.mock.calls[1][0].subject).toContain('Password Reset');

    // 3. Order Confirmation Email
    await service.sendOrderConfirmationEmail('nadia@test.com', 'Nadia', {
      orderNumber: 'VST-20261202-AAA111',
      subtotal: 320000,
      shippingFee: 15000,
      totalAmount: 335000,
      itemCount: 2,
      expiresAt: new Date(Date.now() + 3600_000),
      city: 'Surabaya',
      items: [{ productName: 'Boxy Tee', quantity: 2, unitPrice: 160000 }],
    });
    expect(sendMail.mock.calls[2][0].subject).toContain('VST-20261202-AAA111');
    expect(sendMail.mock.calls[2][0].html).toContain('Boxy Tee');

    // 4. Order Status Update Email
    await service.sendOrderStatusUpdateEmail('nadia@test.com', 'Nadia', {
      orderNumber: 'VST-20261202-AAA111',
      status: OrderStatus.SHIPPED,
      totalAmount: 335000,
      note: 'Dispatched from Surabaya hub',
    });
    expect(sendMail.mock.calls[3][0].subject).toContain('SHIPPED');
    expect(sendMail.mock.calls[3][0].html).toContain('Dispatched from Surabaya');

    // 5. Refund Status Update Email (Approved & Rejected)
    await service.sendRefundStatusUpdateEmail('nadia@test.com', 'Nadia', {
      orderNumber: 'VST-20261202-AAA111',
      refundStatus: OrderRefundStatus.REFUNDED,
      amount: 335000,
      adminNote: 'Stock returned and refund approved',
    });
    expect(sendMail.mock.calls[4][0].subject).toContain('Approved');

    await service.sendRefundStatusUpdateEmail('nadia@test.com', 'Nadia', {
      orderNumber: 'VST-20261202-AAA111',
      refundStatus: OrderRefundStatus.REFUND_REJECTED,
      amount: 335000,
    });
    expect(sendMail.mock.calls[5][0].subject).toContain('Rejected');

    // 6. Admin New Order Notification
    await service.sendNewOrderAdminEmail({
      orderNumber: 'VST-20261202-AAA111',
      customerName: 'Nadia',
      customerEmail: 'nadia@test.com',
      itemCount: 2,
      totalAmount: 335000,
      paymentMethod: 'BANK_TRANSFER',
      city: 'Surabaya',
    });
    expect(sendMail.mock.calls[6][0].to).toBe('ops@vestyle.local');
    expect(sendMail.mock.calls[6][0].subject).toContain('New VESTYLE Order');

    // 7. Admin Low-Stock Alert (and empty array skip)
    const emptyLow = await service.sendLowStockAlertEmail([]);
    expect(emptyLow).toEqual({ delivered: false, skipped: true });

    await service.sendLowStockAlertEmail([
      {
        productName: 'Relaxed Wool Trouser',
        sku: 'VST-TRS-L',
        color: 'Charcoal',
        size: 'L',
        availableStock: 2,
      },
      {
        productName: 'Minimal Loafer',
        sku: 'VST-SHO-42',
        color: 'Black',
        size: '42',
        availableStock: 0,
      },
    ]);
    expect(sendMail.mock.calls[7][0].to).toBe('ops@vestyle.local');
    expect(sendMail.mock.calls[7][0].html).toContain('OUT OF STOCK (0)');

    // 8. Admin Weekly Sales Summary
    await service.sendWeeklySalesSummaryEmail({
      periodLabel: '2026-11-25 to 2026-12-02',
      totalRevenue: 1500000,
      validOrdersCount: 4,
      totalProductsSold: 7,
      cancellationRate: 10,
      lowStockCount: 3,
      topProducts: [
        {
          productName: 'Boxy Tee',
          unitsSold: 5,
          grossRevenue: 925000,
        },
      ],
    });
    expect(sendMail.mock.calls[8][0].to).toBe('ops@vestyle.local');
    expect(sendMail.mock.calls[8][0].subject).toContain('Weekly Sales Summary');
    expect(sendMail).toHaveBeenCalledTimes(9);
  });

  it('catches SMTP errors gracefully without throwing to the caller', async () => {
    const sendMail = jest.fn().mockRejectedValue(new Error('SMTP timeout'));
    mockedCreateTransport.mockReturnValue({ sendMail });

    const service = createServiceWithEnv({
      NODE_ENV: 'production',
      SMTP_HOST: 'smtp.example.com',
      SMTP_PORT: '465',
      SMTP_USER: 'mailer',
      SMTP_PASSWORD: 'secret',
    });

    const result = await service.sendWelcomeEmail('nadia@test.com', 'Nadia');
    expect(result).toEqual({ delivered: false, skipped: false });
  });
});
