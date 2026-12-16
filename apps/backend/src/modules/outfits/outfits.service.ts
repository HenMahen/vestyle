import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, ProductStatus } from '@prisma/client';
import { randomBytes } from 'crypto';
import { MAX_OUTFIT_PRODUCTS } from '../../common/constants/app.constants';
import { PrismaService } from '../../database/prisma.service';
import { UploadsService } from '../uploads/uploads.service';
import {
  CreateOutfitDto,
  QueryOutfitsDto,
  UpdateOutfitDto,
} from './dto/outfit.dto';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const OUTFIT_INCLUDE = {
  outfitProducts: {
    orderBy: { displayOrder: 'asc' as const },
    include: {
      product: {
        include: {
          category: true,
          subcategory: true,
          images: {
            orderBy: [{ isPrimary: 'desc' as const }, { sortOrder: 'asc' as const }],
          },
          variants: {
            where: { isActive: true },
            orderBy: { sku: 'asc' as const },
          },
        },
      },
    },
  },
} satisfies Prisma.OutfitInclude;

type OutfitWithRelations = Prisma.OutfitGetPayload<{
  include: typeof OUTFIT_INCLUDE;
}>;

function slugify(value: string): string {
  const base = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
  const suffix = randomBytes(2).toString('hex');
  return `${base || 'outfit'}-${suffix}`;
}

@Injectable()
export class OutfitsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly uploadsService: UploadsService,
  ) {}

  async listPublicOutfits(query: QueryOutfitsDto) {
    const outfits = await this.prisma.outfit.findMany({
      where: {
        status: ProductStatus.ACTIVE,
        ...(query.genderTag ? { genderTag: query.genderTag } : {}),
      },
      include: OUTFIT_INCLUDE,
      orderBy: { createdAt: 'desc' },
    });

    return outfits.map((outfit) => this.serializeOutfit(outfit));
  }

  async getPublicOutfit(idOrSlug: string) {
    const where: Prisma.OutfitWhereInput = UUID_REGEX.test(idOrSlug)
      ? { id: idOrSlug, status: ProductStatus.ACTIVE }
      : { slug: idOrSlug, status: ProductStatus.ACTIVE };

    const outfit = await this.prisma.outfit.findFirst({
      where,
      include: OUTFIT_INCLUDE,
    });

    if (!outfit) {
      throw new NotFoundException('Outfit not found');
    }

    return this.serializeOutfit(outfit);
  }

  async listAdminOutfits(query: QueryOutfitsDto) {
    const outfits = await this.prisma.outfit.findMany({
      where: {
        ...(query.genderTag ? { genderTag: query.genderTag } : {}),
        ...(query.status ? { status: query.status } : {}),
      },
      include: OUTFIT_INCLUDE,
      orderBy: { createdAt: 'desc' },
    });

    return outfits.map((outfit) => this.serializeOutfit(outfit));
  }

  async createOutfit(adminId: string, dto: CreateOutfitDto) {
    const uniqueProductIds = Array.from(new Set(dto.productIds));
    if (
      uniqueProductIds.length < 1 ||
      uniqueProductIds.length > MAX_OUTFIT_PRODUCTS
    ) {
      throw new BadRequestException(
        `An outfit must contain between 1 and ${MAX_OUTFIT_PRODUCTS} unique products`,
      );
    }

    const outfit = await this.prisma.$transaction(async (tx) => {
      const existingProducts = await tx.product.findMany({
        where: { id: { in: uniqueProductIds } },
        select: { id: true },
      });

      if (existingProducts.length !== uniqueProductIds.length) {
        throw new BadRequestException(
          'One or more selected products do not exist',
        );
      }

      return tx.outfit.create({
        data: {
          createdBy: adminId,
          name: dto.name,
          slug: slugify(dto.name),
          description: dto.description || null,
          genderTag: dto.genderTag,
          status: dto.status ?? ProductStatus.ACTIVE,
          outfitProducts: {
            create: uniqueProductIds.map((productId, index) => ({
              productId,
              displayOrder: index,
            })),
          },
        },
        include: OUTFIT_INCLUDE,
      });
    });

    return this.serializeOutfit(outfit);
  }

  async updateOutfit(outfitId: string, dto: UpdateOutfitDto) {
    const updated = await this.prisma.$transaction(async (tx) => {
      const existing = await tx.outfit.findUnique({
        where: { id: outfitId },
        select: { id: true },
      });

      if (!existing) {
        throw new NotFoundException('Outfit not found');
      }

      if (dto.productIds) {
        const uniqueProductIds = Array.from(new Set(dto.productIds));
        if (
          uniqueProductIds.length < 1 ||
          uniqueProductIds.length > MAX_OUTFIT_PRODUCTS
        ) {
          throw new BadRequestException(
            `An outfit must contain between 1 and ${MAX_OUTFIT_PRODUCTS} unique products`,
          );
        }

        const existingProducts = await tx.product.findMany({
          where: { id: { in: uniqueProductIds } },
          select: { id: true },
        });
        if (existingProducts.length !== uniqueProductIds.length) {
          throw new BadRequestException(
            'One or more selected products do not exist',
          );
        }

        await tx.outfitProduct.deleteMany({ where: { outfitId } });
        await tx.outfitProduct.createMany({
          data: uniqueProductIds.map((productId, index) => ({
            outfitId,
            productId,
            displayOrder: index,
          })),
        });
      }

      return tx.outfit.update({
        where: { id: outfitId },
        data: {
          ...(dto.name !== undefined ? { name: dto.name } : {}),
          ...(dto.description !== undefined
            ? { description: dto.description || null }
            : {}),
          ...(dto.genderTag !== undefined ? { genderTag: dto.genderTag } : {}),
          ...(dto.status !== undefined ? { status: dto.status } : {}),
        },
        include: OUTFIT_INCLUDE,
      });
    });

    return this.serializeOutfit(updated);
  }

  async uploadCoverImage(outfitId: string, file?: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('Cover image file is required');
    }

    const existing = await this.prisma.outfit.findUnique({
      where: { id: outfitId },
      select: { id: true, coverImagePath: true },
    });

    if (!existing) {
      throw new NotFoundException('Outfit not found');
    }

    const stored = await this.uploadsService.saveImage(file, 'outfits');

    try {
      const updated = await this.prisma.outfit.update({
        where: { id: outfitId },
        data: { coverImagePath: stored.filePath },
        include: OUTFIT_INCLUDE,
      });

      if (existing.coverImagePath) {
        await this.uploadsService.deleteFile(existing.coverImagePath);
      }

      return this.serializeOutfit(updated);
    } catch (error) {
      await this.uploadsService.deleteFile(stored.filePath);
      throw error;
    }
  }

  async deleteOutfit(outfitId: string) {
    const existing = await this.prisma.outfit.findUnique({
      where: { id: outfitId },
      select: { id: true, coverImagePath: true },
    });

    if (!existing) {
      throw new NotFoundException('Outfit not found');
    }

    await this.prisma.outfit.delete({
      where: { id: outfitId },
    });

    if (existing.coverImagePath) {
      await this.uploadsService.deleteFile(existing.coverImagePath);
    }

    return { id: outfitId, deleted: true };
  }

  private serializeOutfit(outfit: OutfitWithRelations) {
    const products = outfit.outfitProducts.map((link) => {
      const product = link.product;
      const variants = product.variants.map((v) => ({
        id: v.id,
        sku: v.sku,
        size: v.size,
        color: v.color,
        price: Number(v.price),
        availableStock: Math.max(0, v.stockOnHand - v.stockReserved),
      }));
      const totalAvailableStock = variants.reduce(
        (sum, v) => sum + v.availableStock,
        0,
      );
      const isPurchasable =
        product.status === ProductStatus.ACTIVE && totalAvailableStock > 0;
      const primaryImage = product.images[0];

      return {
        id: product.id,
        name: product.name,
        slug: product.slug,
        status: product.status,
        price: Number(product.basePrice),
        inStock: isPurchasable,
        categoryName: product.category.name,
        subcategoryName: product.subcategory.name,
        primaryImageUrl: primaryImage ? `/uploads/${primaryImage.filePath}` : null,
        displayOrder: link.displayOrder,
        variants,
      };
    });

    // Dynamic total price of constituent active products (no bundle discounts in MVP).
    const totalPrice = products
      .filter((p) => p.status === ProductStatus.ACTIVE)
      .reduce((sum, p) => sum + p.price, 0);

    return {
      id: outfit.id,
      name: outfit.name,
      slug: outfit.slug,
      description: outfit.description,
      genderTag: outfit.genderTag,
      status: outfit.status,
      coverImageUrl: outfit.coverImagePath
        ? `/uploads/${outfit.coverImagePath}`
        : null,
      totalPrice,
      products,
      createdAt: outfit.createdAt,
      updatedAt: outfit.updatedAt,
    };
  }
}
