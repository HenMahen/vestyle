import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  InventoryMovementType,
  OrderRefundStatus,
  OrderStatus,
  Prisma,
  ProductStatus,
} from '@prisma/client';
import { randomBytes } from 'crypto';
import { PrismaService } from '../../database/prisma.service';
import { StoredFileResult, UploadsService } from '../uploads/uploads.service';
import { CreateProductDto } from './dto/create-product.dto';
import { CreateVariantDto } from './dto/create-variant.dto';
import { QueryProductsDto } from './dto/query-products.dto';
import { ReorderImagesDto } from './dto/reorder-images.dto';
import { UpdateProductStatusDto } from './dto/update-product-status.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { UpdateVariantDto } from './dto/update-variant.dto';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const PRODUCT_INCLUDE = {
  category: {
    select: { id: true, name: true, slug: true },
  },
  subcategory: {
    select: { id: true, name: true, slug: true },
  },
  images: {
    orderBy: [{ isPrimary: 'desc' as const }, { sortOrder: 'asc' as const }, { createdAt: 'asc' as const }],
  },
  variants: {
    orderBy: [{ createdAt: 'asc' as const }],
  },
} satisfies Prisma.ProductInclude;

type ProductWithRelations = Prisma.ProductGetPayload<{
  include: typeof PRODUCT_INCLUDE;
}>;

export interface SerializedProductImage {
  id: string;
  fileName: string;
  url: string;
  isPrimary: boolean;
  sortOrder: number;
}

export interface SerializedProductVariant {
  id: string;
  productId: string;
  sku: string;
  size: string | null;
  color: string | null;
  price: number;
  stockOnHand: number;
  stockReserved: number;
  availableStock: number;
  isActive: boolean;
}

export interface SerializedProduct {
  id: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  basePrice: number;
  status: ProductStatus;
  inStock: boolean;
  totalAvailableStock: number;
  category: { id: string; name: string; slug: string };
  subcategory: { id: string; name: string; slug: string };
  images: SerializedProductImage[];
  variants: SerializedProductVariant[];
  createdAt: Date;
  updatedAt: Date;
}

function slugify(value: string): string {
  const base = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 180);
  return base || 'product';
}

function buildGeneratedSku(productSlug: string, size?: string, color?: string): string {
  const prefix = productSlug
    .replace(/[^a-z0-9]/gi, '')
    .toUpperCase()
    .slice(0, 6) || 'ITEM';
  const sizePart = size ? size.replace(/[^a-z0-9]/gi, '').toUpperCase().slice(0, 4) : 'STD';
  const colorPart = color ? color.replace(/[^a-z0-9]/gi, '').toUpperCase().slice(0, 4) : 'DEF';
  const suffix = randomBytes(2).toString('hex').toUpperCase();
  return `VST-${prefix}-${colorPart}-${sizePart}-${suffix}`;
}

@Injectable()
export class ProductsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly uploadsService: UploadsService,
  ) {}

  async listCategories() {
    const categories = await this.prisma.category.findMany({
      orderBy: { name: 'asc' },
      include: {
        subcategories: {
          orderBy: { name: 'asc' },
          include: {
            _count: {
              select: {
                products: {
                  where: { status: ProductStatus.ACTIVE },
                },
              },
            },
          },
        },
        _count: {
          select: {
            products: {
              where: { status: ProductStatus.ACTIVE },
            },
          },
        },
      },
    });

    return categories.map((category) => ({
      id: category.id,
      name: category.name,
      slug: category.slug,
      activeProductCount: category._count.products,
      subcategories: category.subcategories.map((sub) => ({
        id: sub.id,
        categoryId: sub.categoryId,
        name: sub.name,
        slug: sub.slug,
        activeProductCount: sub._count.products,
      })),
    }));
  }

  async listProducts(query: QueryProductsDto, includeNonActive = false) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 12;

    if (
      query.minPrice !== undefined &&
      query.maxPrice !== undefined &&
      query.minPrice > query.maxPrice
    ) {
      throw new BadRequestException('minPrice cannot exceed maxPrice');
    }

    const where = this.buildWhereClause(query, includeNonActive);
    const sortBy = query.sortBy ?? 'createdAt';
    const sortOrder = (query.sortOrder ?? 'DESC').toLowerCase() as 'asc' | 'desc';

    const needsInMemoryFilteringOrPopularity =
      query.availability === 'in_stock' ||
      query.availability === 'out_of_stock' ||
      sortBy === 'popularity';

    if (!needsInMemoryFilteringOrPopularity) {
      const orderBy = this.buildPrismaOrderBy(sortBy, sortOrder);
      const [products, totalItems] = await this.prisma.$transaction([
        this.prisma.product.findMany({
          where,
          include: PRODUCT_INCLUDE,
          orderBy,
          skip: (page - 1) * limit,
          take: limit,
        }),
        this.prisma.product.count({ where }),
      ]);

      return {
        data: products.map((product) =>
          this.serializeProduct(product, !includeNonActive),
        ),
        meta: {
          page,
          limit,
          totalItems,
          totalPages: Math.max(1, Math.ceil(totalItems / limit)),
        },
      };
    }

    const allMatched = await this.prisma.product.findMany({
      where,
      include: PRODUCT_INCLUDE,
      orderBy: this.buildPrismaOrderBy(
        sortBy === 'popularity' ? 'createdAt' : sortBy,
        sortOrder,
      ),
    });

    let serialized = allMatched.map((product) =>
      this.serializeProduct(product, !includeNonActive),
    );

    if (query.availability === 'in_stock') {
      serialized = serialized.filter((item) => item.inStock);
    } else if (query.availability === 'out_of_stock') {
      serialized = serialized.filter((item) => !item.inStock);
    }

    if (sortBy === 'popularity' && serialized.length > 1) {
      const productIds = serialized.map((item) => item.id);
      const soldRows = await this.prisma.orderItem.groupBy({
        by: ['productId'],
        where: {
          productId: { in: productIds },
          order: {
            status: {
              in: [
                OrderStatus.PAID,
                OrderStatus.PROCESSING,
                OrderStatus.SHIPPED,
                OrderStatus.DELIVERED,
              ],
            },
            refundStatus: {
              not: OrderRefundStatus.REFUNDED,
            },
          },
        },
        _sum: { quantity: true },
      });

      const soldMap = new Map<string, number>(
        soldRows.map((row) => [row.productId, row._sum.quantity ?? 0]),
      );

      serialized.sort((a, b) => {
        const diff = (soldMap.get(a.id) ?? 0) - (soldMap.get(b.id) ?? 0);
        if (diff !== 0) {
          return sortOrder === 'asc' ? diff : -diff;
        }
        return b.createdAt.getTime() - a.createdAt.getTime();
      });
    }

    const totalItems = serialized.length;
    const paged = serialized.slice((page - 1) * limit, page * limit);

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

  async getProductDetail(
    idOrSlug: string,
    includeNonActive = false,
  ): Promise<SerializedProduct> {
    const isUuid = UUID_REGEX.test(idOrSlug);
    const product = await this.prisma.product.findFirst({
      where: {
        ...(isUuid ? { id: idOrSlug } : { slug: idOrSlug }),
        ...(includeNonActive ? {} : { status: ProductStatus.ACTIVE }),
      },
      include: PRODUCT_INCLUDE,
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    return this.serializeProduct(product, !includeNonActive);
  }

  async createProduct(dto: CreateProductDto): Promise<SerializedProduct> {
    await this.assertValidCategoryPair(dto.categoryId, dto.subcategoryId);

    const slug = await this.generateUniqueSlug(dto.name);

    const created = await this.prisma.$transaction(async (tx) => {
      const product = await tx.product.create({
        data: {
          name: dto.name,
          slug,
          description: dto.description,
          categoryId: dto.categoryId,
          subcategoryId: dto.subcategoryId,
          basePrice: dto.price,
          status: dto.status ?? ProductStatus.DRAFT,
        },
      });

      if (dto.sku || dto.initialStock !== undefined) {
        const sku = dto.sku || buildGeneratedSku(slug);
        const existingSku = await tx.productVariant.findUnique({
          where: { sku },
          select: { id: true },
        });
        if (existingSku) {
          throw new ConflictException(`SKU "${sku}" is already in use`);
        }

        const stockOnHand = dto.initialStock ?? 0;
        const variant = await tx.productVariant.create({
          data: {
            productId: product.id,
            sku,
            price: dto.price,
            stockOnHand,
            stockReserved: 0,
            isActive: true,
          },
        });

        if (stockOnHand > 0) {
          await tx.inventoryMovement.create({
            data: {
              variantId: variant.id,
              movementType: InventoryMovementType.STOCK_IN,
              quantity: stockOnHand,
              referenceKey: `INIT_VARIANT_${variant.id}`,
              note: 'Initial variant stock on product creation',
            },
          });
        }
      }

      return tx.product.findUniqueOrThrow({
        where: { id: product.id },
        include: PRODUCT_INCLUDE,
      });
    });

    return this.serializeProduct(created, false);
  }

  async updateProduct(
    id: string,
    dto: UpdateProductDto,
  ): Promise<SerializedProduct> {
    const existing = await this.prisma.product.findUnique({
      where: { id },
      select: { id: true, categoryId: true, subcategoryId: true },
    });

    if (!existing) {
      throw new NotFoundException('Product not found');
    }

    const nextCategoryId = dto.categoryId ?? existing.categoryId;
    const nextSubcategoryId = dto.subcategoryId ?? existing.subcategoryId;
    if (dto.categoryId !== undefined || dto.subcategoryId !== undefined) {
      await this.assertValidCategoryPair(nextCategoryId, nextSubcategoryId);
    }

    const updated = await this.prisma.product.update({
      where: { id },
      data: {
        ...(dto.name !== undefined ? { name: dto.name } : {}),
        ...(dto.description !== undefined ? { description: dto.description } : {}),
        ...(dto.categoryId !== undefined ? { categoryId: dto.categoryId } : {}),
        ...(dto.subcategoryId !== undefined
          ? { subcategoryId: dto.subcategoryId }
          : {}),
        ...(dto.price !== undefined ? { basePrice: dto.price } : {}),
        ...(dto.status !== undefined ? { status: dto.status } : {}),
      },
      include: PRODUCT_INCLUDE,
    });

    return this.serializeProduct(updated, false);
  }

  async updateProductStatus(
    id: string,
    dto: UpdateProductStatusDto,
  ): Promise<{ id: string; status: ProductStatus }> {
    const existing = await this.prisma.product.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existing) {
      throw new NotFoundException('Product not found');
    }

    const updated = await this.prisma.product.update({
      where: { id },
      data: { status: dto.status },
      select: { id: true, status: true },
    });

    return updated;
  }

  async deleteOrArchiveProduct(id: string): Promise<{
    id: string;
    status: ProductStatus;
    archived: boolean;
  }> {
    const existing = await this.prisma.product.findUnique({
      where: { id },
      include: {
        images: true,
        variants: { select: { id: true } },
        _count: { select: { orderItems: true } },
      },
    });

    if (!existing) {
      throw new NotFoundException('Product not found');
    }

    if (existing._count.orderItems > 0) {
      const archived = await this.prisma.product.update({
        where: { id },
        data: { status: ProductStatus.ARCHIVED },
        select: { id: true, status: true },
      });

      return {
        id: archived.id,
        status: archived.status,
        archived: true,
      };
    }

    const variantIds = existing.variants.map((v) => v.id);

    await this.prisma.$transaction(async (tx) => {
      if (variantIds.length > 0) {
        await tx.inventoryMovement.deleteMany({
          where: { variantId: { in: variantIds } },
        });
        await tx.productVariant.deleteMany({
          where: { id: { in: variantIds } },
        });
      }
      await tx.product.delete({ where: { id } });
    });

    for (const image of existing.images) {
      await this.uploadsService.deleteFile(image.filePath);
    }

    return {
      id,
      status: ProductStatus.ARCHIVED,
      archived: false,
    };
  }

  async createVariant(
    productId: string,
    dto: CreateVariantDto,
  ): Promise<SerializedProductVariant> {
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
      include: {
        variants: {
          where: { isActive: true },
        },
      },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    const normalizedSize = dto.size || null;
    const normalizedColor = dto.color || null;

    const duplicateCombo = product.variants.some(
      (variant) =>
        (variant.size ?? null)?.toLowerCase() ===
          (normalizedSize?.toLowerCase() ?? null) &&
        (variant.color ?? null)?.toLowerCase() ===
          (normalizedColor?.toLowerCase() ?? null),
    );

    if (duplicateCombo) {
      throw new ConflictException(
        'A variant with this size and color already exists for this product',
      );
    }

    const sku =
      dto.sku || buildGeneratedSku(product.slug, dto.size, dto.color);

    const existingSku = await this.prisma.productVariant.findUnique({
      where: { sku },
      select: { id: true },
    });

    if (existingSku) {
      throw new ConflictException(`SKU "${sku}" is already in use`);
    }

    const price = dto.price ?? Number(product.basePrice);

    const created = await this.prisma.$transaction(async (tx) => {
      const variant = await tx.productVariant.create({
        data: {
          productId,
          sku,
          size: normalizedSize,
          color: normalizedColor,
          price,
          stockOnHand: dto.stockOnHand,
          stockReserved: 0,
          isActive: true,
        },
      });

      if (dto.stockOnHand > 0) {
        await tx.inventoryMovement.create({
          data: {
            variantId: variant.id,
            movementType: InventoryMovementType.STOCK_IN,
            quantity: dto.stockOnHand,
            referenceKey: `INIT_VARIANT_${variant.id}`,
            note: 'Initial variant stock',
          },
        });
      }

      return variant;
    });

    return this.serializeVariant(created);
  }

  async updateVariant(
    productId: string,
    variantId: string,
    dto: UpdateVariantDto,
  ): Promise<SerializedProductVariant> {
    const variant = await this.prisma.productVariant.findFirst({
      where: { id: variantId, productId },
    });

    if (!variant) {
      throw new NotFoundException('Product variant not found');
    }

    if (dto.sku && dto.sku !== variant.sku) {
      const skuTaken = await this.prisma.productVariant.findUnique({
        where: { sku: dto.sku },
        select: { id: true },
      });
      if (skuTaken) {
        throw new ConflictException(`SKU "${dto.sku}" is already in use`);
      }
    }

    const updated = await this.prisma.productVariant.update({
      where: { id: variantId },
      data: {
        ...(dto.sku !== undefined ? { sku: dto.sku } : {}),
        ...(dto.size !== undefined ? { size: dto.size || null } : {}),
        ...(dto.color !== undefined ? { color: dto.color || null } : {}),
        ...(dto.price !== undefined ? { price: dto.price } : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
      },
    });

    return this.serializeVariant(updated);
  }

  async deleteOrDisableVariant(
    productId: string,
    variantId: string,
  ): Promise<{ id: string; disabled: boolean }> {
    const variant = await this.prisma.productVariant.findFirst({
      where: { id: variantId, productId },
      include: {
        _count: {
          select: { orderItems: true, inventoryMovements: true },
        },
      },
    });

    if (!variant) {
      throw new NotFoundException('Product variant not found');
    }

    if (variant._count.orderItems > 0) {
      await this.prisma.productVariant.update({
        where: { id: variantId },
        data: { isActive: false },
      });
      return { id: variantId, disabled: true };
    }

    await this.prisma.$transaction(async (tx) => {
      if (variant._count.inventoryMovements > 0) {
        await tx.inventoryMovement.deleteMany({ where: { variantId } });
      }
      await tx.productVariant.delete({ where: { id: variantId } });
    });

    return { id: variantId, disabled: false };
  }

  async uploadProductImages(
    productId: string,
    files: Express.Multer.File[],
  ): Promise<SerializedProductImage[]> {
    if (!files || files.length === 0) {
      throw new BadRequestException('At least one image file is required');
    }

    const product = await this.prisma.product.findUnique({
      where: { id: productId },
      include: {
        images: {
          orderBy: { sortOrder: 'desc' },
        },
      },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    // Validate all files up front before persisting anything to disk.
    for (const file of files) {
      this.uploadsService.validateImageFile(file);
    }

    const savedFiles: StoredFileResult[] = [];
    try {
      for (const file of files) {
        const stored = await this.uploadsService.saveImage(file, 'products');
        savedFiles.push(stored);
      }

      const hasPrimary = product.images.some((img) => img.isPrimary);
      const startOrder =
        product.images.length > 0 ? product.images[0].sortOrder + 1 : 0;

      const createdImages = await this.prisma.$transaction(
        savedFiles.map((stored, index) =>
          this.prisma.productImage.create({
            data: {
              productId,
              fileName: stored.fileName,
              filePath: stored.filePath,
              isPrimary: !hasPrimary && index === 0,
              sortOrder: startOrder + index,
            },
          }),
        ),
      );

      return createdImages.map((img) => this.serializeImage(img));
    } catch (error) {
      for (const stored of savedFiles) {
        await this.uploadsService.deleteFile(stored.filePath);
      }
      throw error;
    }
  }

  async setPrimaryImage(
    productId: string,
    imageId: string,
  ): Promise<SerializedProductImage> {
    const image = await this.prisma.productImage.findFirst({
      where: { id: imageId, productId },
    });

    if (!image) {
      throw new NotFoundException('Product image not found');
    }

    // Unset current primary first to satisfy partial unique index one_primary_image_per_product.
    const updated = await this.prisma.$transaction(async (tx) => {
      await tx.productImage.updateMany({
        where: { productId, isPrimary: true },
        data: { isPrimary: false },
      });

      return tx.productImage.update({
        where: { id: imageId },
        data: { isPrimary: true },
      });
    });

    return this.serializeImage(updated);
  }

  async reorderImages(
    productId: string,
    dto: ReorderImagesDto,
  ): Promise<SerializedProductImage[]> {
    const productImages = await this.prisma.productImage.findMany({
      where: { productId },
      select: { id: true },
    });

    if (productImages.length === 0) {
      throw new NotFoundException('Product has no images to reorder');
    }

    const ownedIds = new Set(productImages.map((img) => img.id));
    const uniqueRequested = new Set(dto.imageIds);

    if (uniqueRequested.size !== dto.imageIds.length) {
      throw new BadRequestException('Duplicate image IDs are not allowed');
    }

    for (const id of dto.imageIds) {
      if (!ownedIds.has(id)) {
        throw new BadRequestException(
          `Image "${id}" does not belong to this product`,
        );
      }
    }

    await this.prisma.$transaction(
      dto.imageIds.map((id, index) =>
        this.prisma.productImage.update({
          where: { id },
          data: { sortOrder: index },
        }),
      ),
    );

    const updated = await this.prisma.productImage.findMany({
      where: { productId },
      orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }],
    });

    return updated.map((img) => this.serializeImage(img));
  }

  async deleteImage(productId: string, imageId: string): Promise<{ id: string }> {
    const image = await this.prisma.productImage.findFirst({
      where: { id: imageId, productId },
    });

    if (!image) {
      throw new NotFoundException('Product image not found');
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.productImage.delete({ where: { id: imageId } });

      if (image.isPrimary) {
        const nextImage = await tx.productImage.findFirst({
          where: { productId },
          orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
        });

        if (nextImage) {
          await tx.productImage.update({
            where: { id: nextImage.id },
            data: { isPrimary: true },
          });
        }
      }
    });

    await this.uploadsService.deleteFile(image.filePath);

    return { id: imageId };
  }

  private async assertValidCategoryPair(
    categoryId: string,
    subcategoryId: string,
  ): Promise<void> {
    const subcategory = await this.prisma.subcategory.findUnique({
      where: { id: subcategoryId },
      select: { id: true, categoryId: true },
    });

    if (!subcategory || subcategory.categoryId !== categoryId) {
      throw new BadRequestException(
        'Selected subcategory does not belong to the specified category',
      );
    }
  }

  private async generateUniqueSlug(name: string): Promise<string> {
    const base = slugify(name);
    const existing = await this.prisma.product.findUnique({
      where: { slug: base },
      select: { id: true },
    });

    if (!existing) {
      return base;
    }

    return `${base}-${randomBytes(3).toString('hex')}`;
  }

  private buildWhereClause(
    query: QueryProductsDto,
    includeNonActive: boolean,
  ): Prisma.ProductWhereInput {
    const where: Prisma.ProductWhereInput = {};

    if (!includeNonActive) {
      where.status = ProductStatus.ACTIVE;
    } else if (query.status) {
      where.status = query.status;
    }

    if (query.categoryId) {
      where.categoryId = query.categoryId;
    } else if (query.categorySlug) {
      where.category = { slug: query.categorySlug };
    }

    if (query.subcategoryId) {
      where.subcategoryId = query.subcategoryId;
    } else if (query.subcategorySlug) {
      where.subcategory = { slug: query.subcategorySlug };
    }

    if (query.minPrice !== undefined || query.maxPrice !== undefined) {
      where.basePrice = {
        ...(query.minPrice !== undefined ? { gte: query.minPrice } : {}),
        ...(query.maxPrice !== undefined ? { lte: query.maxPrice } : {}),
      };
    }

    if (query.size || query.color) {
      where.variants = {
        some: {
          isActive: true,
          ...(query.size
            ? { size: { equals: query.size, mode: 'insensitive' } }
            : {}),
          ...(query.color
            ? { color: { equals: query.color, mode: 'insensitive' } }
            : {}),
        },
      };
    }

    if (query.search) {
      where.OR = [
        { name: { contains: query.search, mode: 'insensitive' } },
        { description: { contains: query.search, mode: 'insensitive' } },
        { category: { name: { contains: query.search, mode: 'insensitive' } } },
        {
          subcategory: {
            name: { contains: query.search, mode: 'insensitive' },
          },
        },
        {
          variants: {
            some: {
              sku: { contains: query.search, mode: 'insensitive' },
            },
          },
        },
      ];
    }

    return where;
  }

  private buildPrismaOrderBy(
    sortBy: 'createdAt' | 'price' | 'name',
    sortOrder: 'asc' | 'desc',
  ): Prisma.ProductOrderByWithRelationInput {
    if (sortBy === 'price') {
      return { basePrice: sortOrder };
    }
    if (sortBy === 'name') {
      return { name: sortOrder };
    }
    return { createdAt: sortOrder };
  }

  private serializeImage(img: {
    id: string;
    fileName: string;
    filePath: string;
    isPrimary: boolean;
    sortOrder: number;
  }): SerializedProductImage {
    const normalized = img.filePath.replace(/\\/g, '/').replace(/^\/+/, '');
    const url = normalized.startsWith('uploads/')
      ? `/${normalized}`
      : `/uploads/${normalized}`;

    return {
      id: img.id,
      fileName: img.fileName,
      url,
      isPrimary: img.isPrimary,
      sortOrder: img.sortOrder,
    };
  }

  private serializeVariant(variant: {
    id: string;
    productId: string;
    sku: string;
    size: string | null;
    color: string | null;
    price: Prisma.Decimal;
    stockOnHand: number;
    stockReserved: number;
    isActive: boolean;
  }): SerializedProductVariant {
    const availableStock = Math.max(0, variant.stockOnHand - variant.stockReserved);
    return {
      id: variant.id,
      productId: variant.productId,
      sku: variant.sku,
      size: variant.size,
      color: variant.color,
      price: Number(variant.price),
      stockOnHand: variant.stockOnHand,
      stockReserved: variant.stockReserved,
      availableStock,
      isActive: variant.isActive,
    };
  }

  private serializeProduct(
    product: ProductWithRelations,
    onlyActiveVariants: boolean,
  ): SerializedProduct {
    const filteredVariants = onlyActiveVariants
      ? product.variants.filter((v) => v.isActive)
      : product.variants;
    const variants = filteredVariants.map((v) => this.serializeVariant(v));
    const totalAvailableStock = variants.reduce(
      (sum, v) => sum + (v.isActive ? v.availableStock : 0),
      0,
    );
    const activePrices = variants
      .filter((v) => v.isActive)
      .map((v) => v.price);
    const basePrice = Number(product.basePrice);
    const displayPrice =
      activePrices.length > 0 ? Math.min(...activePrices) : basePrice;

    return {
      id: product.id,
      name: product.name,
      slug: product.slug,
      description: product.description,
      price: displayPrice,
      basePrice,
      status: product.status,
      inStock: totalAvailableStock > 0,
      totalAvailableStock,
      category: product.category,
      subcategory: product.subcategory,
      images: product.images.map((img) => this.serializeImage(img)),
      variants,
      createdAt: product.createdAt,
      updatedAt: product.updatedAt,
    };
  }
}
