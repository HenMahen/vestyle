import { BadRequestException, NotFoundException } from '@nestjs/common';
import { InventoryMovementType } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { EmailService } from '../email/email.service';
import { InventoryService } from './inventory.service';

describe('InventoryService', () => {
  let service: InventoryService;
  let emailMock: { sendLowStockAlertEmail: jest.Mock };
  let prismaMock: {
    productVariant: { findUnique: jest.Mock; update: jest.Mock; findMany: jest.Mock };
    inventoryMovement: { create: jest.Mock };
    $transaction: jest.Mock;
  };

  beforeEach(() => {
    prismaMock = {
      productVariant: {
        findUnique: jest.fn(),
        update: jest.fn(),
        findMany: jest.fn(),
      },
      inventoryMovement: {
        create: jest.fn(),
      },
      $transaction: jest.fn(async (cb: (tx: unknown) => Promise<unknown>) =>
        cb(prismaMock),
      ),
    };
    emailMock = {
      sendLowStockAlertEmail: jest.fn().mockResolvedValue(undefined),
    };

    service = new InventoryService(
      prismaMock as unknown as PrismaService,
      emailMock as unknown as EmailService,
    );
  });

  it('restocks variant and logs STOCK_IN movement', async () => {
    prismaMock.productVariant.findUnique.mockResolvedValue({
      id: 'v1',
      sku: 'VST-001',
      stockOnHand: 4,
      stockReserved: 1,
    });
    prismaMock.productVariant.update.mockResolvedValue({
      id: 'v1',
      sku: 'VST-001',
      stockOnHand: 14,
      stockReserved: 1,
    });
    prismaMock.inventoryMovement.create.mockResolvedValue({});

    const result = await service.adjustStock('v1', {
      quantity: 10,
      reason: 'RESTOCK',
    });

    expect(result.stockOnHand).toBe(14);
    expect(result.availableStock).toBe(13);
    expect(result.status).toBe('IN_STOCK');
    expect(prismaMock.inventoryMovement.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          variantId: 'v1',
          movementType: InventoryMovementType.STOCK_IN,
          quantity: 10,
        }),
      }),
    );
  });

  it('rejects adjustment that drops stockOnHand below stockReserved', async () => {
    prismaMock.productVariant.findUnique.mockResolvedValue({
      id: 'v1',
      sku: 'VST-001',
      stockOnHand: 5,
      stockReserved: 4,
    });

    await expect(
      service.adjustStock('v1', { quantity: -2, reason: 'CORRECTION' }),
    ).rejects.toThrow(BadRequestException);
  });

  it('throws NotFoundException when variant does not exist', async () => {
    prismaMock.productVariant.findUnique.mockResolvedValue(null);

    await expect(
      service.adjustStock('missing', { quantity: 5 }),
    ).rejects.toThrow(NotFoundException);
  });

  it('returns only active variants with availableStock < 10 for low-stock alerts', async () => {
    prismaMock.productVariant.findMany.mockResolvedValue([
      {
        id: 'v1',
        productId: 'p1',
        sku: 'SKU-OK',
        size: 'M',
        color: 'Ivory',
        price: 200000,
        stockOnHand: 15,
        stockReserved: 2,
        product: { id: 'p1', name: 'Tee', status: 'ACTIVE' },
      },
      {
        id: 'v2',
        productId: 'p1',
        sku: 'SKU-LOW',
        size: 'L',
        color: 'Black',
        price: 200000,
        stockOnHand: 9,
        stockReserved: 2,
        product: { id: 'p1', name: 'Tee', status: 'ACTIVE' },
      },
    ]);

    const low = await service.getLowStockVariants();
    expect(low).toHaveLength(1);
    expect(low[0].sku).toBe('SKU-LOW');
    expect(low[0].availableStock).toBe(7);
    expect(low[0].status).toBe('LOW_STOCK');
  });

  it('triggers low-stock email alert when downward stock adjustment drops below 10 units', async () => {
    prismaMock.productVariant.findUnique.mockResolvedValue({
      id: 'v1',
      sku: 'VST-LOW-1',
      size: 'M',
      color: 'Black',
      stockOnHand: 12,
      stockReserved: 0,
      product: { name: 'Heavyweight Tee' },
    });
    prismaMock.productVariant.update.mockResolvedValue({
      id: 'v1',
      sku: 'VST-LOW-1',
      stockOnHand: 8,
      stockReserved: 0,
    });
    prismaMock.inventoryMovement.create.mockResolvedValue({});

    const result = await service.adjustStock('v1', {
      quantity: -4,
      reason: 'DAMAGED',
    });

    expect(result.availableStock).toBe(8);
    expect(emailMock.sendLowStockAlertEmail).toHaveBeenCalledWith([
      {
        productName: 'Heavyweight Tee',
        sku: 'VST-LOW-1',
        color: 'Black',
        size: 'M',
        availableStock: 8,
      },
    ]);
  });
});
