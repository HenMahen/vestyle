import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { ProductStatus, UserRole } from '@prisma/client';
import * as argon2 from 'argon2';
import { randomUUID } from 'crypto';
import { mkdtemp, rm } from 'fs/promises';
import { tmpdir } from 'os';
import { join } from 'path';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import { PrismaService } from '../src/database/prisma.service';
import { EmailService } from '../src/modules/email/email.service';
import { UploadsService } from '../src/modules/uploads/uploads.service';

const VALID_PNG_BYTES = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
  0x49, 0x48, 0x44, 0x52,
]);

interface MemCategory {
  id: string;
  name: string;
  slug: string;
}

interface MemSubcategory {
  id: string;
  categoryId: string;
  name: string;
  slug: string;
}

interface MemProduct {
  id: string;
  categoryId: string;
  subcategoryId: string;
  name: string;
  slug: string;
  description: string;
  basePrice: number;
  status: ProductStatus;
  createdAt: Date;
  updatedAt: Date;
  orderItemCount: number;
}

interface MemVariant {
  id: string;
  productId: string;
  sku: string;
  size: string | null;
  color: string | null;
  price: number;
  stockOnHand: number;
  stockReserved: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

interface MemImage {
  id: string;
  productId: string;
  fileName: string;
  filePath: string;
  isPrimary: boolean;
  sortOrder: number;
  createdAt: Date;
}

interface MemUser {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
}

function createCatalogPrismaHarness() {
  const users = new Map<string, MemUser>();
  const categories = new Map<string, MemCategory>();
  const subcategories = new Map<string, MemSubcategory>();
  const products = new Map<string, MemProduct>();
  const variants = new Map<string, MemVariant>();
  const images = new Map<string, MemImage>();
  const movements: Array<Record<string, unknown>> = [];

  const menId = randomUUID();
  const topsId = randomUUID();
  categories.set(menId, { id: menId, name: 'Men', slug: 'men' });
  subcategories.set(topsId, {
    id: topsId,
    categoryId: menId,
    name: 'Tops',
    slug: 'tops',
  });

  const hydrateProduct = (product: MemProduct) => ({
    ...product,
    category: categories.get(product.categoryId)!,
    subcategory: subcategories.get(product.subcategoryId)!,
    images: Array.from(images.values())
      .filter((i) => i.productId === product.id)
      .sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary) || a.sortOrder - b.sortOrder),
    variants: Array.from(variants.values()).filter(
      (v) => v.productId === product.id,
    ),
    _count: { orderItems: product.orderItemCount },
  });

  const matchesProductWhere = (
    product: MemProduct,
    where?: Record<string, unknown>,
  ): boolean => {
    if (!where) return true;
    if (where.id && product.id !== where.id) return false;
    if (where.slug && product.slug !== where.slug) return false;
    if (where.status && product.status !== where.status) return false;
    if (where.categoryId && product.categoryId !== where.categoryId) return false;
    if (where.subcategoryId && product.subcategoryId !== where.subcategoryId) return false;
    if (where.basePrice && typeof where.basePrice === 'object') {
      const bp = where.basePrice as { gte?: number; lte?: number };
      if (bp.gte !== undefined && product.basePrice < bp.gte) return false;
      if (bp.lte !== undefined && product.basePrice > bp.lte) return false;
    }
    if (Array.isArray(where.OR)) {
      const searchCond = (where.OR[0] as { name?: { contains?: string } })?.name?.contains;
      if (searchCond) {
        const q = searchCond.toLowerCase();
        const prodVariants = Array.from(variants.values()).filter(
          (v) => v.productId === product.id,
        );
        const matched =
          product.name.toLowerCase().includes(q) ||
          product.description.toLowerCase().includes(q) ||
          prodVariants.some((v) => v.sku.toLowerCase().includes(q));
        if (!matched) return false;
      }
    }
    return true;
  };

  const harness = {
    isHealthy: jest.fn().mockResolvedValue(true),
    user: {
      findUnique: jest.fn(async ({ where }) =>
        Array.from(users.values()).find(
          (u) => (where.id ? u.id === where.id : u.email === where.email),
        ) ?? null,
      ),
    },
    refreshToken: {
      create: jest.fn(async ({ data }) => data),
    },
    category: {
      findMany: jest.fn(async () =>
        Array.from(categories.values()).map((c) => ({
          ...c,
          _count: {
            products: Array.from(products.values()).filter(
              (p) => p.categoryId === c.id && p.status === ProductStatus.ACTIVE,
            ).length,
          },
          subcategories: Array.from(subcategories.values())
            .filter((s) => s.categoryId === c.id)
            .map((s) => ({
              ...s,
              _count: {
                products: Array.from(products.values()).filter(
                  (p) => p.subcategoryId === s.id && p.status === ProductStatus.ACTIVE,
                ).length,
              },
            })),
        })),
      ),
    },
    subcategory: {
      findUnique: jest.fn(async ({ where }) => subcategories.get(where.id) ?? null),
    },
    product: {
      findMany: jest.fn(async ({ where, orderBy, skip = 0, take = 50 }) => {
        let list = Array.from(products.values()).filter((p) =>
          matchesProductWhere(p, where),
        );
        if (orderBy?.basePrice) {
          list.sort((a, b) =>
            orderBy.basePrice === 'asc'
              ? a.basePrice - b.basePrice
              : b.basePrice - a.basePrice,
          );
        } else if (orderBy?.name) {
          list.sort((a, b) =>
            orderBy.name === 'asc'
              ? a.name.localeCompare(b.name)
              : b.name.localeCompare(a.name),
          );
        }
        list = list.slice(skip, skip + take);
        return list.map(hydrateProduct);
      }),
      count: jest.fn(async ({ where }) =>
        Array.from(products.values()).filter((p) =>
          matchesProductWhere(p, where),
        ).length,
      ),
      findFirst: jest.fn(async ({ where }) => {
        const found = Array.from(products.values()).find((p) =>
          matchesProductWhere(p, where),
        );
        return found ? hydrateProduct(found) : null;
      }),
      findUnique: jest.fn(async ({ where }) => {
        const found = where.id
          ? products.get(where.id)
          : Array.from(products.values()).find((p) => p.slug === where.slug);
        return found ? hydrateProduct(found) : null;
      }),
      findUniqueOrThrow: jest.fn(async ({ where }) => {
        const found = products.get(where.id);
        if (!found) throw new Error('Product not found');
        return hydrateProduct(found);
      }),
      create: jest.fn(async ({ data }) => {
        const now = new Date();
        const product: MemProduct = {
          id: randomUUID(),
          categoryId: data.categoryId,
          subcategoryId: data.subcategoryId,
          name: data.name,
          slug: data.slug,
          description: data.description,
          basePrice: Number(data.basePrice),
          status: data.status ?? ProductStatus.DRAFT,
          createdAt: now,
          updatedAt: now,
          orderItemCount: 0,
        };
        products.set(product.id, product);
        return hydrateProduct(product);
      }),
      update: jest.fn(async ({ where, data }) => {
        const existing = products.get(where.id);
        if (!existing) throw new Error('Product not found');
        const updated: MemProduct = {
          ...existing,
          ...data,
          basePrice:
            data.basePrice !== undefined
              ? Number(data.basePrice)
              : existing.basePrice,
          updatedAt: new Date(),
        };
        products.set(updated.id, updated);
        return hydrateProduct(updated);
      }),
      delete: jest.fn(async ({ where }) => {
        products.delete(where.id);
      }),
    },
    productVariant: {
      findUnique: jest.fn(async ({ where }) => {
        const found = where.id
          ? variants.get(where.id)
          : Array.from(variants.values()).find((v) => v.sku === where.sku);
        if (!found) return null;
        return {
          ...found,
          product: products.get(found.productId),
          inventoryMovements: movements.filter((m) => m.variantId === found.id),
        };
      }),
      findFirst: jest.fn(async ({ where }) => {
        const found = Array.from(variants.values()).find(
          (v) => v.id === where.id && v.productId === where.productId,
        );
        return found ? { ...found, _count: { orderItems: 0, inventoryMovements: 0 } } : null;
      }),
      findMany: jest.fn(async () =>
        Array.from(variants.values())
          .filter((v) => v.isActive)
          .map((v) => ({
            ...v,
            product: products.get(v.productId)!,
          })),
      ),
      create: jest.fn(async ({ data }) => {
        const now = new Date();
        const variant: MemVariant = {
          id: randomUUID(),
          productId: data.productId,
          sku: data.sku,
          size: data.size ?? null,
          color: data.color ?? null,
          price: Number(data.price),
          stockOnHand: data.stockOnHand,
          stockReserved: data.stockReserved ?? 0,
          isActive: data.isActive ?? true,
          createdAt: now,
          updatedAt: now,
        };
        variants.set(variant.id, variant);
        return variant;
      }),
      update: jest.fn(async ({ where, data }) => {
        const existing = variants.get(where.id);
        if (!existing) throw new Error('Variant not found');
        const updated = { ...existing, ...data, updatedAt: new Date() };
        variants.set(updated.id, updated);
        return updated;
      }),
      delete: jest.fn(async ({ where }) => {
        variants.delete(where.id);
      }),
      deleteMany: jest.fn(async ({ where }) => {
        for (const id of where.id?.in ?? []) {
          variants.delete(id);
        }
      }),
    },
    productImage: {
      create: jest.fn(async ({ data }) => {
        const image: MemImage = {
          id: randomUUID(),
          productId: data.productId,
          fileName: data.fileName,
          filePath: data.filePath,
          isPrimary: data.isPrimary,
          sortOrder: data.sortOrder,
          createdAt: new Date(),
        };
        images.set(image.id, image);
        return image;
      }),
      findFirst: jest.fn(async ({ where }) => {
        const list = Array.from(images.values()).filter((img) => {
          if (where.id && img.id !== where.id) return false;
          if (where.productId && img.productId !== where.productId) return false;
          return true;
        });
        return list[0] ?? null;
      }),
      findMany: jest.fn(async ({ where }) =>
        Array.from(images.values())
          .filter((img) => img.productId === where.productId)
          .sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary) || a.sortOrder - b.sortOrder),
      ),
      updateMany: jest.fn(async ({ where, data }) => {
        for (const [id, img] of images.entries()) {
          if (img.productId === where.productId) {
            images.set(id, { ...img, ...data });
          }
        }
      }),
      update: jest.fn(async ({ where, data }) => {
        const existing = images.get(where.id)!;
        const updated = { ...existing, ...data };
        images.set(updated.id, updated);
        return updated;
      }),
      delete: jest.fn(async ({ where }) => {
        images.delete(where.id);
      }),
    },
    inventoryMovement: {
      create: jest.fn(async ({ data }) => {
        movements.push(data);
        return data;
      }),
      deleteMany: jest.fn(async () => ({ count: 0 })),
    },
    $transaction: jest.fn(),
    _seed: { users, products, menId, topsId },
  };

  harness.$transaction.mockImplementation(async (arg: unknown) => {
    if (typeof arg === 'function') {
      return (arg as (tx: unknown) => Promise<unknown>)(harness);
    }
    if (Array.isArray(arg)) {
      return Promise.all(arg);
    }
    return arg;
  });

  return harness;
}

describe('Products, Variants, Uploads & Inventory (e2e)', () => {
  let app: INestApplication;
  let prisma: ReturnType<typeof createCatalogPrismaHarness>;
  let tempUploadDir: string;
  let adminToken: string;
  let customerToken: string;

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    tempUploadDir = await mkdtemp(join(tmpdir(), 'vestyle-e2e-uploads-'));
    prisma = createCatalogPrismaHarness();

    const adminHash = await argon2.hash('AdminPass123!');
    const customerHash = await argon2.hash('CustomerPass123!');
    const adminId = randomUUID();
    const customerId = randomUUID();

    prisma._seed.users.set(adminId, {
      id: adminId,
      name: 'Admin',
      email: 'admin@catalog.test',
      passwordHash: adminHash,
      role: UserRole.ADMIN,
    });
    prisma._seed.users.set(customerId, {
      id: customerId,
      name: 'Customer',
      email: 'customer@catalog.test',
      passwordHash: customerHash,
      role: UserRole.CUSTOMER,
    });

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(prisma)
      .overrideProvider(EmailService)
      .useValue({
        sendWelcomeEmail: jest.fn(),
        sendPasswordResetEmail: jest.fn(),
      })
      .overrideProvider(UploadsService)
      .useValue(
        new UploadsService(
          new ConfigService({
            UPLOAD_DIR: tempUploadDir,
            MAX_FILE_SIZE: 5 * 1024 * 1024,
          }),
        ),
      )
      .compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();

    const adminLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'admin@catalog.test', password: 'AdminPass123!' })
      .expect(200);
    adminToken = adminLogin.body.data.accessToken as string;

    const customerLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'customer@catalog.test', password: 'CustomerPass123!' })
      .expect(200);
    customerToken = customerLogin.body.data.accessToken as string;
  });

  afterAll(async () => {
    await app.close();
    await rm(tempUploadDir, { recursive: true, force: true });
  });

  it('serves seeded categories publicly and restricts product creation to Admin', async () => {
    const catRes = await request(app.getHttpServer())
      .get('/api/v1/categories')
      .expect(200);
    expect(catRes.body.data).toHaveLength(1);
    expect(catRes.body.data[0].name).toBe('Men');

    await request(app.getHttpServer())
      .post('/api/v1/products')
      .send({
        name: 'Unauthorized Tee',
        description: 'Should fail without token',
        categoryId: prisma._seed.menId,
        subcategoryId: prisma._seed.topsId,
        price: 150000,
      })
      .expect(401);

    await request(app.getHttpServer())
      .post('/api/v1/products')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        name: 'Forbidden Tee',
        description: 'Customer cannot create product',
        categoryId: prisma._seed.menId,
        subcategoryId: prisma._seed.topsId,
        price: 150000,
      })
      .expect(403);
  });

  it('handles full product CRUD, DRAFT visibility, variants, image upload validation, search, and inventory adjustment', async () => {
    // Admin creates DRAFT product.
    const created = await request(app.getHttpServer())
      .post('/api/v1/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Minimalist Linen Shirt',
        description: 'Breathable linen shirt for daily styling',
        categoryId: prisma._seed.menId,
        subcategoryId: prisma._seed.topsId,
        price: 295000,
        status: 'DRAFT',
      })
      .expect(201);

    const productId = created.body.data.id as string;
    const productSlug = created.body.data.slug as string;

    // DRAFT product is hidden from public catalog.
    const emptyPublic = await request(app.getHttpServer())
      .get('/api/v1/products')
      .expect(200);
    expect(emptyPublic.body.data).toHaveLength(0);

    // Publish product to ACTIVE.
    await request(app.getHttpServer())
      .patch(`/api/v1/products/${productId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'ACTIVE' })
      .expect(200);

    // Add variant + verify duplicate variant rejection.
    const variantRes = await request(app.getHttpServer())
      .post(`/api/v1/products/${productId}/variants`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        size: 'M',
        color: 'Ivory',
        sku: 'VST-LIN-IVR-M',
        stockOnHand: 3,
      })
      .expect(201);

    const variantId = variantRes.body.data.id as string;
    expect(variantRes.body.data.price).toBe(295000);
    expect(variantRes.body.data.availableStock).toBe(3);

    await request(app.getHttpServer())
      .post(`/api/v1/products/${productId}/variants`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        size: 'M',
        color: 'Ivory',
        stockOnHand: 5,
      })
      .expect(409);

    // Valid PNG upload succeeds; spoofed text file fails 400; Customer upload fails 403.
    const uploadRes = await request(app.getHttpServer())
      .post(`/api/v1/products/${productId}/images`)
      .set('Authorization', `Bearer ${adminToken}`)
      .attach('files', VALID_PNG_BYTES, {
        filename: 'front.png',
        contentType: 'image/png',
      })
      .expect(201);

    expect(uploadRes.body.data).toHaveLength(1);
    expect(uploadRes.body.data[0].isPrimary).toBe(true);

    await request(app.getHttpServer())
      .post(`/api/v1/products/${productId}/images`)
      .set('Authorization', `Bearer ${adminToken}`)
      .attach('files', Buffer.from('not-an-image-file'), {
        filename: 'fake.png',
        contentType: 'image/png',
      })
      .expect(400);

    await request(app.getHttpServer())
      .post(`/api/v1/products/${productId}/images`)
      .set('Authorization', `Bearer ${customerToken}`)
      .attach('files', VALID_PNG_BYTES, {
        filename: 'unauth.png',
        contentType: 'image/png',
      })
      .expect(403);

    // Public search, filter & detail by slug.
    const searchRes = await request(app.getHttpServer())
      .get('/api/v1/products?search=VST-LIN-IVR-M&page=1&limit=12')
      .expect(200);
    expect(searchRes.body.data).toHaveLength(1);
    expect(searchRes.body.meta.totalItems).toBe(1);

    const detailRes = await request(app.getHttpServer())
      .get(`/api/v1/products/${productSlug}`)
      .expect(200);
    expect(detailRes.body.data.name).toBe('Minimalist Linen Shirt');

    // Low-stock detection (< 5) & inventory adjustment.
    const lowStockRes = await request(app.getHttpServer())
      .get('/api/v1/inventory/low-stock')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(lowStockRes.body.data).toHaveLength(1);

    // Customer cannot access inventory.
    await request(app.getHttpServer())
      .get('/api/v1/inventory')
      .set('Authorization', `Bearer ${customerToken}`)
      .expect(403);

    // Restock +5 -> availableStock becomes 8.
    const adjustRes = await request(app.getHttpServer())
      .patch(`/api/v1/inventory/${variantId}/adjust`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ quantity: 5, reason: 'RESTOCK' })
      .expect(200);
    expect(adjustRes.body.data.availableStock).toBe(8);

    // Negative stock adjustment rejected.
    await request(app.getHttpServer())
      .patch(`/api/v1/inventory/${variantId}/adjust`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ quantity: -10, reason: 'CORRECTION' })
      .expect(400);

    // Product with historical order gets ARCHIVED instead of hard-deleted.
    prisma._seed.products.get(productId)!.orderItemCount = 2;
    const archiveRes = await request(app.getHttpServer())
      .delete(`/api/v1/products/${productId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(archiveRes.body.data.archived).toBe(true);
    expect(archiveRes.body.data.status).toBe('ARCHIVED');
  });

  it('covers admin listing, product/variant updates, multi-image primary/reorder/delete, oversized 413, inventory detail, and safe hard delete', async () => {
    const created = await request(app.getHttpServer())
      .post('/api/v1/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Oversized Poplin Shirt',
        description: 'Crisp cotton poplin with concealed placket.',
        categoryId: prisma._seed.menId,
        subcategoryId: prisma._seed.topsId,
        price: 310000,
        status: 'ACTIVE',
      })
      .expect(201);
    const productId = created.body.data.id as string;

    // Admin product directory & single admin detail.
    const adminList = await request(app.getHttpServer())
      .get('/api/v1/admin/products?page=1&limit=10')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(adminList.body.data.length).toBeGreaterThanOrEqual(1);

    await request(app.getHttpServer())
      .get(`/api/v1/admin/products/${productId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    // Update product metadata & price.
    const updatedProduct = await request(app.getHttpServer())
      .patch(`/api/v1/products/${productId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Oversized Poplin Shirt v2',
        price: 330000,
      })
      .expect(200);
    expect(updatedProduct.body.data.name).toBe('Oversized Poplin Shirt v2');
    expect(updatedProduct.body.data.price).toBe(330000);

    // Create, update, inspect inventory, and delete variant.
    const vRes = await request(app.getHttpServer())
      .post(`/api/v1/products/${productId}/variants`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        size: 'L',
        color: 'White',
        sku: 'VST-POP-WHT-L',
        stockOnHand: 4,
      })
      .expect(201);
    const variantId = vRes.body.data.id as string;

    await request(app.getHttpServer())
      .patch(`/api/v1/products/${productId}/variants/${variantId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ color: 'Off White', price: 335000 })
      .expect(200);

    await request(app.getHttpServer())
      .get('/api/v1/inventory?page=1&limit=10&lowStock=true')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    const invDetail = await request(app.getHttpServer())
      .get(`/api/v1/inventory/${variantId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(invDetail.body.data.sku).toBe('VST-POP-WHT-L');

    // Public price filter & sorting.
    const filteredPublic = await request(app.getHttpServer())
      .get(
        '/api/v1/products?minPrice=300000&maxPrice=400000&availability=in_stock&sortBy=price&sortOrder=ASC',
      )
      .expect(200);
    expect(filteredPublic.body.data.length).toBeGreaterThanOrEqual(1);

    // Upload 2 valid PNG images, switch primary, reorder, delete one, and reject >5MB upload (413).
    const multiUpload = await request(app.getHttpServer())
      .post(`/api/v1/products/${productId}/images`)
      .set('Authorization', `Bearer ${adminToken}`)
      .attach('files', VALID_PNG_BYTES, {
        filename: 'angle-1.png',
        contentType: 'image/png',
      })
      .attach('files', VALID_PNG_BYTES, {
        filename: 'angle-2.png',
        contentType: 'image/png',
      })
      .expect(201);
    expect(multiUpload.body.data).toHaveLength(2);
    const [img1, img2] = multiUpload.body.data as Array<{ id: string }>;

    await request(app.getHttpServer())
      .patch(`/api/v1/products/${productId}/images/${img2.id}/primary`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    await request(app.getHttpServer())
      .patch(`/api/v1/products/${productId}/images/reorder`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ imageIds: [img2.id, img1.id] })
      .expect(200);

    await request(app.getHttpServer())
      .delete(`/api/v1/products/${productId}/images/${img1.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    const oversizedBuffer = Buffer.concat([
      VALID_PNG_BYTES,
      Buffer.alloc(5 * 1024 * 1024 + 64),
    ]);
    await request(app.getHttpServer())
      .post(`/api/v1/products/${productId}/images`)
      .set('Authorization', `Bearer ${adminToken}`)
      .attach('files', oversizedBuffer, {
        filename: 'huge.png',
        contentType: 'image/png',
      })
      .expect(413);

    // Delete variant and safely hard-delete product with zero order history.
    await request(app.getHttpServer())
      .delete(`/api/v1/products/${productId}/variants/${variantId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    const deletedProduct = await request(app.getHttpServer())
      .delete(`/api/v1/products/${productId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(deletedProduct.body.data.archived).toBe(false);
    expect(prisma._seed.products.has(productId)).toBe(false);
  });
});
