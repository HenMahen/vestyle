import {
  BadRequestException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { InventoryMovementType, Prisma } from '@prisma/client';
import { LOW_STOCK_THRESHOLD } from '../../common/constants/app.constants';
import { PrismaService } from '../../database/prisma.service';
import { EmailService } from '../email/email.service';
import { AdjustInventoryDto } from './dto/adjust-inventory.dto';
import { QueryInventoryDto } from './dto/query-inventory.dto';

export interface InventoryItemSummary {
  variantId: string;
  productId: string;
  productName: string;
  productStatus: string;
  sku: string;
  size: string | null;
  color: string | null;
  price: number;
  stockOnHand: number;
  stockReserved: number;
  availableStock: number;
  status: 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK';
}

function classifyStock(availableStock: number): 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK' {
  if (availableStock <= 0) return 'OUT_OF_STOCK';
  if (availableStock < LOW_STOCK_THRESHOLD) return 'LOW_STOCK';
  return 'IN_STOCK';
}

@Injectable()
export class InventoryService {
  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly emailService?: EmailService,
  ) {}

  async listInventory(query: QueryInventoryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 12;

    const where: Prisma.ProductVariantWhereInput = {
      isActive: true,
      ...(query.productId ? { productId: query.productId } : {}),
      ...(query.search
        ? {
            OR: [
              { sku: { contains: query.search, mode: 'insensitive' } },
              { color: { contains: query.search, mode: 'insensitive' } },
              { size: { contains: query.search, mode: 'insensitive' } },
              {
                product: {
                  name: { contains: query.search, mode: 'insensitive' },
                },
              },
            ],
          }
        : {}),
    };

    const variants = await this.prisma.productVariant.findMany({
      where,
      include: {
        product: {
          select: {
            id: true,
            name: true,
            status: true,
          },
        },
      },
      orderBy: [{ updatedAt: 'desc' }, { sku: 'asc' }],
    });

    let mapped: InventoryItemSummary[] = variants.map((variant) => {
      const availableStock = Math.max(
        0,
        variant.stockOnHand - variant.stockReserved,
      );
      return {
        variantId: variant.id,
        productId: variant.productId,
        productName: variant.product.name,
        productStatus: variant.product.status,
        sku: variant.sku,
        size: variant.size,
        color: variant.color,
        price: Number(variant.price),
        stockOnHand: variant.stockOnHand,
        stockReserved: variant.stockReserved,
        availableStock,
        status: classifyStock(availableStock),
      };
    });

    if (query.outOfStock) {
      mapped = mapped.filter((item) => item.availableStock === 0);
    } else if (query.lowStock) {
      mapped = mapped.filter(
        (item) =>
          item.availableStock > 0 && item.availableStock < LOW_STOCK_THRESHOLD,
      );
    }

    const totalItems = mapped.length;
    const paged = mapped.slice((page - 1) * limit, page * limit);

    return {
      data: paged,
      meta: {
        page,
        limit,
        totalItems,
        totalPages: Math.max(1, Math.ceil(totalItems / limit)),
      },
    };
  }

  async getLowStockVariants(): Promise<InventoryItemSummary[]> {
    const variants = await this.prisma.productVariant.findMany({
      where: { isActive: true },
      include: {
        product: {
          select: { id: true, name: true, status: true },
        },
      },
      orderBy: { stockOnHand: 'asc' },
    });

    return variants
      .map((variant) => {
        const availableStock = Math.max(
          0,
          variant.stockOnHand - variant.stockReserved,
        );
        return {
          variantId: variant.id,
          productId: variant.productId,
          productName: variant.product.name,
          productStatus: variant.product.status,
          sku: variant.sku,
          size: variant.size,
          color: variant.color,
          price: Number(variant.price),
          stockOnHand: variant.stockOnHand,
          stockReserved: variant.stockReserved,
          availableStock,
          status: classifyStock(availableStock),
        };
      })
      .filter((item) => item.availableStock < LOW_STOCK_THRESHOLD);
  }

  async getVariantInventory(variantId: string) {
    const variant = await this.prisma.productVariant.findUnique({
      where: { id: variantId },
      include: {
        product: {
          select: { id: true, name: true, status: true },
        },
        inventoryMovements: {
          orderBy: { createdAt: 'desc' },
          take: 25,
        },
      },
    });

    if (!variant) {
      throw new NotFoundException('Product variant not found');
    }

    const availableStock = Math.max(
      0,
      variant.stockOnHand - variant.stockReserved,
    );

    return {
      variantId: variant.id,
      productId: variant.productId,
      productName: variant.product.name,
      sku: variant.sku,
      size: variant.size,
      color: variant.color,
      stockOnHand: variant.stockOnHand,
      stockReserved: variant.stockReserved,
      availableStock,
      status: classifyStock(availableStock),
      movements: variant.inventoryMovements,
    };
  }

  async adjustStock(variantId: string, dto: AdjustInventoryDto) {
    const result = await this.prisma.$transaction(async (tx) => {
      const variant = await tx.productVariant.findUnique({
        where: { id: variantId },
        include: {
          product: { select: { name: true } },
        },
      });

      if (!variant) {
        throw new NotFoundException('Product variant not found');
      }

      const nextStockOnHand = variant.stockOnHand + dto.quantity;
      if (nextStockOnHand < 0) {
        throw new BadRequestException('Stock on hand cannot become negative');
      }

      if (nextStockOnHand < variant.stockReserved) {
        throw new BadRequestException(
          `Stock on hand (${nextStockOnHand}) cannot be lower than reserved stock (${variant.stockReserved})`,
        );
      }

      const updated = await tx.productVariant.update({
        where: { id: variantId },
        data: { stockOnHand: nextStockOnHand },
      });

      const movementType =
        dto.quantity > 0
          ? InventoryMovementType.STOCK_IN
          : InventoryMovementType.STOCK_ADJUSTMENT;

      const movementNote = [dto.reason, dto.note].filter(Boolean).join(': ') || null;

      await tx.inventoryMovement.create({
        data: {
          variantId,
          movementType,
          quantity: dto.quantity,
          note: movementNote,
        },
      });

      const availableStock = Math.max(
        0,
        updated.stockOnHand - updated.stockReserved,
      );

      return {
        response: {
          variantId: updated.id,
          sku: updated.sku,
          stockOnHand: updated.stockOnHand,
          stockReserved: updated.stockReserved,
          availableStock,
          status: classifyStock(availableStock),
        },
        productName: variant.product?.name ?? updated.sku,
        color: variant.color ?? null,
        size: variant.size ?? null,
      };
    });

    if (
      dto.quantity < 0 &&
      result.response.availableStock < LOW_STOCK_THRESHOLD
    ) {
      await this.emailService?.sendLowStockAlertEmail?.([
        {
          productName: result.productName,
          sku: result.response.sku,
          color: result.color,
          size: result.size,
          availableStock: result.response.availableStock,
        },
      ]);
    }

    return result.response;
  }
}
